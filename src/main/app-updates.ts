import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { NsisUpdater } from 'electron-updater'
import type { ProviderRuntimeOptions } from 'electron-updater/out/providers/Provider'
import type { AppUpdateState } from '../shared/app-updates.ts'
import type { NetworkProxy } from '../shared/network-proxy.ts'
import { decodeUpdatePublicKey, publicRelease, windowsUpdate } from './update-feed.ts'

type WindowsInfo = Awaited<ReturnType<typeof windowsUpdate>>
type Sparkle = { start(): void; check(): boolean }

async function verifyInstaller(path: string, info: WindowsInfo['files'][number]) {
  const file = await stat(path)
  if (!file.isFile() || file.size !== info.size) throw new Error('Invalid update size')
  const hash = createHash('sha512')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  if (hash.digest('base64') !== info.sha512) throw new Error('Invalid update checksum')
}

export class AppUpdates {
  state: AppUpdateState = { mode: 'manual', status: 'idle', version: null, progress: null }
  private windows: NsisUpdater | null = null
  private sparkle: Sparkle | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private verifiedFile: { path: string; info: WindowsInfo['files'][number] } | null = null

  private readonly fetcher: typeof fetch
  private readonly proxy: () => NetworkProxy
  private readonly version: string
  private readonly publish: (state: AppUpdateState) => void

  constructor(fetcher: typeof fetch, proxy: () => NetworkProxy, version: string, publish: (state: AppUpdateState) => void) {
    this.fetcher = fetcher
    this.proxy = proxy
    this.version = version
    this.publish = publish
  }

  start() {
    try {
      if (process.platform === 'darwin') {
        this.sparkle = require(join(process.resourcesPath, 'oclr-sparkle.node')) as Sparkle
        this.sparkle.start()
        this.update({ mode: 'sparkle' })
      } else if (process.platform === 'win32' && process.arch === 'x64') {
        this.startWindows()
      }
    } catch { this.sparkle = null; this.windows = null }
  }

  private startWindows() {
    const installDirectory = dirname(process.execPath)
    if (!existsSync(join(installDirectory, 'Uninstall OCLR IRC.exe'))) return
    const publicKey = decodeUpdatePublicKey(readFileSync(join(process.resourcesPath, 'oclr-update-key.txt'), 'utf8'))
    const { NsisUpdater, Provider } = require('electron-updater') as typeof import('electron-updater')
    const fetcher = this.fetcher
    class GitHubUpdates extends Provider<WindowsInfo> {
      constructor(_options: unknown, _updater: unknown, options: ProviderRuntimeOptions) { super(options) }
      getLatestVersion() { return windowsUpdate(fetcher, publicKey) }
      resolveFiles(info: WindowsInfo) { return info.files.map(file => ({ url: new URL(file.url), info: file })) }
    }
    const windows = new NsisUpdater({ provider: 'custom', updateProvider: GitHubUpdates })
    windows.logger = null
    windows.allowPrerelease = false
    windows.allowDowngrade = false
    windows.disableDifferentialDownload = true
    windows.disableWebInstaller = true
    windows.autoDownload = false
    windows.autoInstallOnAppQuit = false
    windows.installDirectory = installDirectory
    windows.on('error', () => { if (this.state.status === 'installing') this.downloadFailed() })
    windows.on('download-progress', progress => {
      if (this.state.status === 'downloading') this.update({ progress: Math.min(100, Math.max(0, Math.floor(progress.percent))) })
    })
    this.windows = windows
    this.update({ mode: 'windows' })
    const schedule = (delay: number) => {
      this.timer = setTimeout(() => {
        if (!this.state.retryDownload && ['idle', 'current', 'error', 'available'].includes(this.state.status)) void this.check()
        schedule(6 * 60 * 60 * 1000)
      }, delay).unref()
    }
    schedule(15000)
  }

  stop() { if (this.timer) clearTimeout(this.timer) }

  private update(patch: Partial<AppUpdateState>) {
    const next = { ...this.state, ...patch }
    if (patch.status && patch.status !== 'error') delete next.retryDownload
    this.state = next
    this.publish(this.state)
  }

  private downloadFailed() {
    this.verifiedFile = null
    this.update({ status: 'error', progress: null, retryDownload: true })
  }

  private async verifyCachedInstaller(path: string, info: WindowsInfo['files'][number]) {
    try { await verifyInstaller(path, info) }
    catch (error) {
      // electron-updater can reuse an existing download without hashing it again during the same run.
      await rm(path, { force: true }).catch(() => {})
      throw error
    }
  }

  async check() {
    if (this.sparkle) {
      this.update({ status: this.sparkle.check() ? 'idle' : 'error' })
      return
    }
    if (['checking', 'downloading', 'ready', 'installing'].includes(this.state.status)) return
    this.update({ status: 'checking', version: null, progress: null })
    try {
      let version: string | null
      if (this.windows) {
        const result = await this.windows.checkForUpdates()
        version = result?.isUpdateAvailable ? result.updateInfo.version : null
      } else version = await publicRelease(this.fetcher, this.version)
      this.update({ status: version ? 'available' : 'current', version })
    } catch { this.update({ status: 'error' }) }
  }

  async download() {
    if (!this.windows || (this.state.status !== 'available' && !(this.state.status === 'error' && this.state.retryDownload))) return
    this.update({ status: 'downloading', progress: 0 })
    try {
      const result = await this.windows.checkForUpdates()
      if (!result?.isUpdateAvailable) { this.update({ status: 'current', version: null, progress: null }); return }
      this.update({ version: result.updateInfo.version })
      const [info] = result.updateInfo.files
      if (!info?.size) throw new Error('Incomplete update file metadata')
      const installer = { url: info.url, size: info.size, sha512: info.sha512 }
      const proxy = this.proxy()
      const session = this.windows.netSession
      if (proxy.mode === 'direct') await session.setProxy({ mode: 'direct' })
      else {
        const host = proxy.host.includes(':') ? `[${proxy.host}]` : proxy.host
        await session.setProxy({ mode: 'fixed_servers', proxyRules: `${proxy.mode}://${host}:${proxy.port}` })
      }
      await session.closeAllConnections()
      const [path] = await this.windows.downloadUpdate()
      if (!path) throw new Error('Missing downloaded installer')
      await this.verifyCachedInstaller(path, installer)
      this.verifiedFile = { path, info: installer }
      this.update({ status: 'ready', progress: null })
    } catch { this.downloadFailed() }
  }

  async install() {
    if (!this.windows || !this.verifiedFile || this.state.status !== 'ready') return
    const { path, info } = this.verifiedFile
    this.update({ status: 'installing' })
    try {
      await this.verifyCachedInstaller(path, info)
      this.windows.quitAndInstall(true, true)
    } catch { this.downloadFailed() }
  }
}
