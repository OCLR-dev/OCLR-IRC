import { LocalIrcBridge } from './local-irc-bridge.ts'
import { oclrOrigin } from './oclr-origin.ts'
import { WebsiteRoomJoin } from './website-room-join.ts'
import { AccountAvatar, AvatarCache } from './avatar-cache.ts'
import { WebsiteLaunch } from './website-launch.ts'
import { sameLocalPage } from './trusted-page.ts'
import { SqliteOperationStore } from './operation-store.ts'
import { EncryptedJournal } from './encrypted-journal.ts'
import { registerJournal } from './journal-ipc.ts'
import { fetchBeatmapDuration } from './beatmap-duration.ts'
import { app, BrowserWindow, ipcMain, shell, powerMonitor, safeStorage, clipboard, nativeImage, nativeTheme, Notification, session, type Session } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { IrcSession } from './irc.ts'
import { CredentialStore } from './credential-store.ts'
import { credentials } from './protocol.ts'
import { messageLink } from './links.ts'
import { SqliteCreationStore } from './creation-store.ts'
import { OclrRelay } from './oclr-relay.ts'
import { FixtureInvites } from './fixture-invites.ts'
import { OclrSession } from './oclr.ts'
import { OclrError, publicOclrError } from './oclr-http.ts'
import { DesktopBackground } from './background.ts'
import { appIconPath } from './app-icon.ts'
import { PreferencesStore } from './preferences-store.ts'
import { NetworkTransport } from './network.ts'
import { AppUpdates } from './app-updates.ts'
import { RELEASES_URL } from './update-feed.ts'
import { preferencesInput, resolveLocale, resolveTheme, type ResolvedTheme, type ThemePreference } from '../shared/preferences.ts'
import { version as packageVersion } from '../../package.json'

// Preserve the existing profile (and test overrides) when changing the display name.
app.setPath('userData', app.getPath('userData'))
app.setName('OCLR IRC')

let systemSession: Promise<Session> | undefined
function systemNetworkSession() {
  return systemSession ??= app.whenReady().then(async () => {
    const transport = session.fromPartition('oclr-system-network', { cache: false })
    await transport.setProxy({ mode: 'system' })
    return transport
  })
}
const network = new NetworkTransport({
  fetch: async (input, init) => (await systemNetworkSession()).fetch(input instanceof URL ? input.href : input, init),
  resolveProxy: async url => (await systemNetworkSession()).resolveProxy(url)
})
const irc = new IrcSession(signal => network.connectIrc(signal), {}, id => fetchBeatmapDuration(id, network.fetch))
const oclr = new OclrSession({ origin: process.env.OCLR_SERVER_ORIGIN, version: app.getVersion(), platform: process.platform, fetcher: network.fetch, openExternal: url => shell.openExternal(url), writeClipboard: text => clipboard.writeText(text) })
const relay = new OclrRelay(oclr, irc, network.fetch)
const fixtureInvites = new FixtureInvites(oclr, irc, relay)
const websiteRoomJoin = new WebsiteRoomJoin(irc)
const websiteLaunch = new WebsiteLaunch(oclr, () => relay.stop())
let loginGeneration = 0
let persistedLoginGeneration: number | null = null
let autoSaveGeneration: number | null = null
let pendingSave: { username: string; password: string } | null = null
let credentialError: string | null = null
let invalidateRestore = () => {}
function logout(preserveRestore = false) { websiteRoomJoin.clear(); loginGeneration++; pendingSave = null; persistedLoginGeneration = null; if (!preserveRestore) invalidateRestore(); irc.logout(quitting) }
function snapshot() { return { ...irc.state, credentialError } }
let window: BrowserWindow | null = null
let background: DesktopBackground | null = null
let quitting = false
const primaryInstance = app.requestSingleInstanceLock()
if (!primaryInstance) app.quit()
function acceptLaunch(url: unknown) { if (primaryInstance && (websiteRoomJoin.receive(url) || websiteLaunch.receive(url))) background?.show() }
app.on('open-url', (event, url) => { event.preventDefault(); acceptLaunch(url) })
app.on('second-instance', (_event, argv) => { for (const arg of argv ?? []) acceptLaunch(arg); background?.show() })
for (const arg of process.argv) acceptLaunch(arg)
const productionURL = pathToFileURL(join(__dirname, '../renderer/index.html')).href
const devURL = process.env.ELECTRON_RENDERER_URL
function trusted(event: Electron.IpcMainInvokeEvent) {
  if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) throw new Error('Untrusted IPC sender')
  const url = event.senderFrame.url
  if (devURL ? new URL(url).origin !== new URL(devURL).origin : !sameLocalPage(url, productionURL)) throw new Error('Untrusted IPC origin')
}
function action(event: Electron.IpcMainInvokeEvent, fn: () => void) {
  trusted(event)
  try { fn(); return { ok: true } } catch (error) { return { ok: false, error: error instanceof Error ? error.message : '操作未完成，請再試一次。' } }
}
app.whenReady().then(() => {
  if (!primaryInstance) return
  const preferences = new PreferencesStore(join(app.getPath('userData'), 'preferences.json'))
  const windowBackground: Record<ResolvedTheme, string> = { dark: '#111116', light: '#f5f4fa' }
  function syncNativeTheme(preference: ThemePreference) {
    nativeTheme.themeSource = preference
    const resolved = resolveTheme(preference, nativeTheme.shouldUseDarkColors)
    if (window && !window.isDestroyed()) window.setBackgroundColor(windowBackground[resolved])
    return resolved
  }
  syncNativeTheme(preferences.get().theme)
  network.setProxy(preferences.get().networkProxy)
  const updates = new AppUpdates(network.fetch, () => preferences.get().networkProxy, app.isPackaged ? app.getVersion() : packageVersion, state => {
    if (window && !window.isDestroyed()) window.webContents.send('app:updates-state', state)
  })
  ipcMain.handle('app:updates', event => { trusted(event); return updates.state })
  ipcMain.handle('app:updates-check', async event => { trusted(event); await updates.check(); return updates.state })
  ipcMain.handle('app:updates-download', async event => { trusted(event); await updates.download(); return updates.state })
  ipcMain.handle('app:updates-install', async event => { trusted(event); await updates.install(); return updates.state })
  ipcMain.handle('app:updates-releases', event => { trusted(event); return shell.openExternal(`${RELEASES_URL}/latest`) })
  if (app.isPackaged && !process.env.OCLR_QA_TEMP) updates.start()
  app.on('before-quit', () => updates.stop())
  if (process.platform === 'darwin' && !app.isPackaged) app.dock?.setIcon(appIconPath)
  const avatar = new AccountAvatar(new AvatarCache(join(app.getPath('userData'), 'avatar-cache'), bytes => {
    const image = nativeImage.createFromBuffer(bytes)
    if (image.isEmpty()) return null
    const { width, height } = image.getSize()
    if (width < 1 || height < 1 || width > 2048 || height > 2048) return null
    const scale = Math.min(1, 128 / width, 128 / height)
    return image.resize({ width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)), quality: 'best' }).toPNG()
  }, network.fetch))
  irc.on('state', state => avatar.update(state.username, state.connection === 'online', irc.sessionGeneration))
  avatar.on('state', state => { if (window && !window.isDestroyed()) window.webContents.send('app:avatar-state', state) })
  ipcMain.handle('app:avatar', event => { trusted(event); return avatar.state })
  app.on('before-quit', () => avatar.update('', false, 0))
  if (app.isPackaged && !process.env.OCLR_QA_TEMP && process.platform !== 'linux') {
    try { app.setAsDefaultProtocolClient('oclr-irc') } catch { /* OS registration failure must not prevent normal launch. */ }
  }
  websiteRoomJoin.on('state', state => window?.webContents.send('app:website-room-join', state))
  ipcMain.handle('app:website-room-join', event => { trusted(event); return websiteRoomJoin.state })
  ipcMain.handle('app:website-room-join-clear', event => { trusted(event); websiteRoomJoin.clear() })
  ipcMain.handle('app:website-room-join-retry', (event, id: unknown) => { trusted(event); websiteRoomJoin.retry(id) })
  websiteLaunch.on('state', state => window?.webContents.send('app:website-launch', state))
  ipcMain.handle('app:website-launch', event => { trusted(event); return websiteLaunch.state })
  ipcMain.handle('app:website-launch-clear', event => { trusted(event); websiteLaunch.clear() })
  ipcMain.handle('app:website-launch-continue', (event, id: unknown) => { trusted(event); return websiteLaunch.continue(id) })
  oclr.setAutoRefresh(preferences.get().autoRefreshOclr)
  let secureStorageAvailable = false, settingsGeneration = 0
  const settingsSnapshot = () => {
    const current = preferences.get()
    return {
      preferences: current,
      locale: resolveLocale(current.language, app.getPreferredSystemLanguages()),
      theme: resolveTheme(current.theme, nativeTheme.shouldUseDarkColors),
      version: app.getVersion(),
      platform: process.platform,
      secureStorageAvailable
    }
  }
  const roomNotifications = {
    ready: { preference: 'notifyPlayersReady', en: 'All players are ready', 'zh-Hans': '所有玩家已准备就绪', 'zh-Hant': '所有玩家已準備就緒' },
    started: { preference: 'notifyMatchStarted', en: 'The match has started', 'zh-Hans': '比赛已开始', 'zh-Hant': '比賽已開始' },
    finished: { preference: 'notifyMatchFinished', en: 'The map has finished', 'zh-Hans': '本张谱面已结束', 'zh-Hant': '本張譜面已結束' }
  } as const
  irc.on('room-notification', (kind: keyof typeof roomNotifications, channel: string) => {
    try {
      const { preferences: prefs, locale } = settingsSnapshot()
      const notification = roomNotifications[kind]
      if (!prefs[notification.preference]) return
      if (prefs.notifyOnlyInBackground && window && !window.isDestroyed() && window.isVisible() && !window.isMinimized() && window.isFocused()) return
      if (!Notification.isSupported()) return
      new Notification({ title: notification[locale], body: channel }).show()
    } catch { /* A notification failure must not interrupt IRC processing. */ }
  })
  let lastLocale = settingsSnapshot().locale
  let lastTheme = settingsSnapshot().theme
  function refreshSystemLocale() {
    const settings = settingsSnapshot()
    if (settings.locale === lastLocale) return
    lastLocale = settings.locale
    background?.setLocale(settings.locale)
    window?.webContents.send('app:settings-state', settings)
  }
  function refreshSystemTheme() {
    const settings = settingsSnapshot()
    if (settings.theme === lastTheme) return
    lastTheme = settings.theme
    if (window && !window.isDestroyed()) window.setBackgroundColor(windowBackground[settings.theme])
    window?.webContents.send('app:settings-state', settings)
  }
  nativeTheme.on('updated', refreshSystemTheme)
  app.on('before-quit', () => nativeTheme.removeListener('updated', refreshSystemTheme))
  ipcMain.handle('app:settings', event => { trusted(event); return settingsSnapshot() })
  ipcMain.handle('app:settings-update', async (event, input: unknown) => {
    trusted(event)
    const generation = ++settingsGeneration
    try {
      const value = preferencesInput(input), previous = preferences.get().restoreIrcLogin
      if (value.restoreIrcLogin && !previous && !(await store.status()).available) return { ok: false, error: '系統安全儲存不可用，無法啟用自動登入。' }
      if (generation !== settingsGeneration) return { ok: false, error: '設定已變更，請重試。' }
      preferences.set(value)
      syncNativeTheme(value.theme)
      network.setProxy(value.networkProxy)
      oclr.setAutoRefresh(value.autoRefreshOclr)
      if (value.restoreIrcLogin && !previous) autoSaveGeneration = loginGeneration
      if (previous && !value.restoreIrcLogin) { loginGeneration++; pendingSave = null; persistedLoginGeneration = null }
      const settings = settingsSnapshot()
      lastLocale = settings.locale
      lastTheme = settings.theme
      background?.setLocale(settings.locale)
      window?.webContents.send('app:settings-state', settings)
      if (value.restoreIrcLogin && !previous && !(await saveCurrentLogin())) return { ok: false, error: credentialError ?? '無法保存設定，請重試。' }
      if (generation !== settingsGeneration) return { ok: false, error: '設定已變更，請重試。' }
      return { ok: true, settings }
    } catch { return { ok: false, error: '無法保存設定，請重試。' } }
  })
  ipcMain.handle('app:about-link', async (event, kind: unknown) => {
    trusted(event)
    const links = { repository: 'https://github.com/OCLR-dev/OCLR-IRC', license: 'https://github.com/OCLR-dev/OCLR-IRC/blob/main/LICENSE', notices: 'https://github.com/OCLR-dev/OCLR-IRC/blob/main/THIRD_PARTY_NOTICES.md' }
    if (typeof kind !== 'string' || !Object.hasOwn(links, kind)) return { ok: false, error: '無效的連結。' }
    try { await shell.openExternal(links[kind as keyof typeof links]); return { ok: true } }
    catch { return { ok: false, error: '無法開啟此連結。' } }
  })
  try { const operationStore = new SqliteOperationStore(join(app.getPath('userData'), 'operation-recovery.sqlite')); irc.setOperationStore(operationStore); app.on('will-quit', () => operationStore.close()) }
  catch { irc.setOperationStore({ load() { throw new Error('Unavailable') }, save() { throw new Error('Unavailable') }, clear() {} }) }
  irc.setCreationStore(new SqliteCreationStore(join(app.getPath('userData'), 'room-creation.sqlite')))
  const store = new CredentialStore(join(app.getPath('userData'), 'irc-credentials.enc'), {
    // Linux async provider/fallback assurance is still unverified: fail closed.
    available: () => process.platform === 'linux' ? Promise.resolve(false) : safeStorage.isAsyncEncryptionAvailable(),
    encrypt: value => safeStorage.encryptStringAsync(value),
    decrypt: value => safeStorage.decryptStringAsync(value)
  })
  invalidateRestore = () => {
    if (!preferences.ircLoginActive) return
    try { preferences.setIrcLoginActive(false) }
    catch {
      credentialError = '無法停用登入恢復，請檢查本機檔案權限。'
      // A failed eligibility write must not silently keep usable auto-login secrets.
      void store.forget().catch(() => {})
    }
  }
  async function saveCurrentLogin() {
    const auth = irc.authenticatedCredentials, generation = loginGeneration
    if (!auth) return true
    try {
      await store.save(auth)
      if (generation !== loginGeneration) return true
      persistedLoginGeneration = generation
      if (preferences.get().restoreIrcLogin && irc.state.connection === 'online') preferences.setIrcLoginActive(true)
      if (credentialError) { credentialError = null; changed() }
      return true
    } catch {
      if (generation === loginGeneration) { invalidateRestore(); credentialError = '已連線，但系統安全保存失敗；下次請手動登入。'; changed() }
      return false
    }
  }
  void store.status().then(status => { secureStorageAvailable = status.available; if (window && !window.isDestroyed()) window.webContents.send('app:settings-state', settingsSnapshot()) })
  let journal: EncryptedJournal | null = null
  try {
    journal = new EncryptedJournal(join(app.getPath('userData'), 'irc-journal.sqlite'), {
      available: () => process.platform === 'linux' ? Promise.resolve(false) : safeStorage.isAsyncEncryptionAvailable(),
      encrypt: value => safeStorage.encryptStringAsync(value), decrypt: value => safeStorage.decryptStringAsync(value)
    })
  } catch { /* Storage failure is reported without blocking IRC or falling back to plaintext. */ }
  registerJournal(journal, irc, trusted, () => quitting, oclr, () => { if (window && !window.isDestroyed()) window.webContents.send('journal:invalidate') }, () => settingsSnapshot().locale)
  app.on('will-quit', () => { void journal?.close().catch(() => {}) })
  function changed() { if (window && !window.isDestroyed()) window.webContents.send('irc:state', snapshot()) }
  let operationContext = ''
  oclr.on('state', state => {
    const context = `${state.subject?.osuId ?? ''}:${state.selectedFixtureId ?? ''}`
    if (context !== operationContext) { operationContext = context; irc.clearWebsiteOperations() }
  })
  oclr.on('state', state => { if (window && !window.isDestroyed()) window.webContents.send('oclr:state', oclr.state) })
  async function websiteAction(event: Electron.IpcMainInvokeEvent, fn: () => unknown) {
    trusted(event)
    try { await fn(); return { ok: true } } catch (error) { return { ok: false, error: publicOclrError(error) } }
  }
  ipcMain.handle('oclr:relay-start', (event, mode: unknown) => websiteAction(event, () => {
    if(mode !== 'local' && mode !== 'https') throw Error('Invalid relay mode')
    return relay.start(mode === 'local' ? new LocalIrcBridge(oclr, oclrOrigin(process.env.OCLR_SERVER_ORIGIN), network.fetch, {
      cert: process.env.OCLR_IRC_TLS_CERT_FILE, key: process.env.OCLR_IRC_TLS_KEY_FILE,
    }) : undefined)
  }))
  ipcMain.handle('oclr:relay-stop', event => websiteAction(event, () => relay.stop()))
  ipcMain.handle('oclr:snapshot', event => { trusted(event); relay.refreshPairing(); return oclr.state })
  ipcMain.handle('oclr:login', event => websiteAction(event, () => oclr.login()))
  ipcMain.handle('oclr:cancel-login', event => websiteAction(event, () => { websiteLaunch.clear(); oclr.cancelLogin() }))
  ipcMain.handle('oclr:logout', event => websiteAction(event, () => { websiteLaunch.clear(); return oclr.logout() }))
  ipcMain.handle('oclr:fixtures', event => websiteAction(event, () => oclr.loadFixtures()))
  ipcMain.handle('oclr:more-fixtures', event => websiteAction(event, () => oclr.loadFixtures(true)))
  ipcMain.handle('oclr:select-fixture', (event, id: unknown) => websiteAction(event, () => oclr.selectFixture(id)))
  ipcMain.handle('oclr:panel', event => websiteAction(event, () => oclr.readPanel()))
  ipcMain.handle('oclr:select-map', (event, id: unknown) => websiteAction(event, () => oclr.selectMap(id)))
  ipcMain.handle('oclr:copy-command', (event, input: unknown) => websiteAction(event, () => oclr.copyCommand(input)))
  ipcMain.handle('oclr:invite-preview', async (event, input: unknown) => {
    trusted(event)
    try { return {ok: true, preview: await fixtureInvites.prepare(input)} }
    catch (error) { return {ok: false, error: !(error instanceof OclrError) && error instanceof Error && error.name === 'Error' ? error.message : publicOclrError(error)} }
  })
  ipcMain.handle('oclr:invite-execute', async (event, input: unknown) => {
    trusted(event)
    try { await fixtureInvites.execute(input); return {ok: true} }
    catch (error) { return {ok: false, error: !(error instanceof OclrError) && error instanceof Error && error.name === 'Error' ? error.message : publicOclrError(error)} }
  })
  ipcMain.handle('oclr:open-review', (event, id: unknown) => websiteAction(event, () => oclr.openReview(id)))
  ipcMain.handle('oclr:open-referee-panel', (event, id: unknown, section: unknown) => websiteAction(event, () => oclr.openRefereePanel(id, section)))
  irc.on('authenticated', () => {
    const generation = loginGeneration
    const value = pendingSave; pendingSave = null
    void (async () => {
      if (value) { await store.save(value); if (generation === loginGeneration) persistedLoginGeneration = generation }
      else if (autoSaveGeneration === generation && persistedLoginGeneration !== generation && preferences.get().restoreIrcLogin) { await saveCurrentLogin(); return }
      if (generation === loginGeneration && persistedLoginGeneration === generation && preferences.get().restoreIrcLogin && irc.state.connection === 'online') preferences.setIrcLoginActive(true)
    })().catch(() => { if (generation !== loginGeneration) return; invalidateRestore(); credentialError = '已連線，但系統安全保存失敗；下次請手動登入。'; changed() })
  })
  irc.on('state', state => { if (!state.username) pendingSave = null; if (state.connection === 'error') invalidateRestore() })
  ipcMain.handle('irc:snapshot', event => { trusted(event); return snapshot() })
  ipcMain.handle('irc:credential-status', event => { trusted(event); return store.status() })
  ipcMain.handle('irc:forget-credentials', async event => {
    trusted(event); loginGeneration++; pendingSave = null; persistedLoginGeneration = null; invalidateRestore()
    try { await store.forget(); credentialError = null; changed(); return { ok: true } }
    catch { return { ok: false, error: '無法刪除保存資料，請檢查本機檔案權限。' } }
  })
  ipcMain.handle('irc:login', async (event, value: unknown) => {
    trusted(event)
    let auth: { username: string; password: string }
    try { auth = credentials(value) } catch { return { ok: false, error: '請檢查使用者名稱與 IRC 專用密碼。' } }
    const generation = ++loginGeneration
    pendingSave = null; credentialError = null; persistedLoginGeneration = null; invalidateRestore()
    const explicitRemember = (value as { remember?: unknown }).remember === true
    try {
      const available = (explicitRemember || preferences.get().restoreIrcLogin) && (await store.status()).available
      if (explicitRemember && !available) return { ok: false, error: '系統安全儲存不可用，請取消保存後登入。' }
      const remember = explicitRemember || (preferences.get().restoreIrcLogin && available)
      if (!remember) await store.forget()
      if (generation !== loginGeneration) return { ok: false, error: '登入已取消。' }
      irc.login(auth)
      pendingSave = remember ? auth : null
      return { ok: true }
    } catch { return { ok: false, error: '無法更新安全登入資料，請重試。' } }
  })
  ipcMain.handle('irc:login-saved', async event => {
    trusted(event)
    const generation = ++loginGeneration
    pendingSave = null; credentialError = null; persistedLoginGeneration = null; invalidateRestore()
    try {
      const auth = await store.load()
      if (generation !== loginGeneration) return { ok: false, error: '登入已取消。' }
      persistedLoginGeneration = generation; irc.login(auth); return { ok: true }
    } catch { return { ok: false, error: '無法解密已保存的登入資料，請忘記後重新輸入。' } }
  })
  ipcMain.handle('irc:logout', event => { trusted(event); logout() })
  powerMonitor.on('suspend', () => { void relay.stop(); irc.suspend() })
  powerMonitor.on('suspend', () => { websiteRoomJoin.clear(); websiteLaunch.clear(); oclr.suspend() })
  powerMonitor.on('resume', () => irc.resume())
  ipcMain.handle('irc:retry', event => action(event, () => irc.retry()))
  ipcMain.handle('irc:open-conversation', (event, value: unknown) => action(event, () => irc.openConversation(value)))
  ipcMain.handle('irc:join', (event, value: unknown) => action(event, () => irc.join(value)))
  ipcMain.handle('irc:create-room', (event, value: unknown) => action(event, () => irc.createRoom(value)))
  ipcMain.handle('irc:select-room', (event, value: unknown) => action(event, () => irc.selectRoom(value)))
  ipcMain.handle('irc:leave-room', (event, value: unknown) => action(event, () => irc.leaveRoom(value)))
  ipcMain.handle('irc:operation-review', (event, input: unknown) => action(event, () => irc.reviewOperation(input)))
  ipcMain.handle('irc:query', (event, value: unknown) => action(event, () => irc.requestQuery(value)))
  ipcMain.handle('irc:manual-pool-replace', (event, input: unknown) => action(event, () => irc.replaceManualPool(input)))
  ipcMain.handle('irc:pool-entry-preview', async (event, input: unknown) => {
    trusted(event)
    try { await irc.prepareObservation(input); return {ok:true, preview:irc.previewPoolEntry(input)} } catch (error) { return {ok:false, error:error instanceof Error ? error.message : '無法預覽圖池槽位。'} }
  })
  ipcMain.handle('irc:room-plan-preview', async (event, input: unknown) => {
    trusted(event)
    try { await irc.prepareObservation(input); return {ok:true, preview:irc.previewRoomPlan(input)} } catch (error) { return {ok:false, error:error instanceof Error ? error.message : '無法預覽計畫。'} }
  })
  ipcMain.handle('irc:room-plan-execute', (event, input: unknown) => action(event, () => irc.executeRoomPlan(input)))
  ipcMain.handle('irc:room-plan-cancel', (event, input: unknown) => action(event, () => irc.cancelRoomPlan(input)))
  ipcMain.handle('irc:lobby-preview', async (event, value: unknown) => {
    trusted(event)
    try { await irc.prepareObservation(value); return { ok: true, preview: irc.previewLobby(value) } } catch (error) { return { ok: false, error: error instanceof Error ? error.message : '無法預覽房間設定。' } }
  })
  ipcMain.handle('irc:lobby-execute', (event, value: unknown) => action(event, () => irc.executeLobby(value)))
  ipcMain.handle('irc:profile-preview', async (event, value: unknown) => {
    trusted(event)
    try { await irc.prepareObservation(value); return { ok: true, preview: irc.previewProfile(value) } } catch (error) { return { ok: false, error: error instanceof Error ? error.message : '無法預覽選圖計畫。' } }
  })
  ipcMain.handle('irc:profile-execute', (event, value: unknown) => action(event, () => irc.executeProfile(value)))
  ipcMain.handle('irc:profile-cancel', (event, value: unknown) => action(event, () => irc.cancelProfile(value)))
  ipcMain.handle('irc:mp-preview', async (event, value: unknown) => {
    trusted(event)
    try { await irc.prepareObservation(value); return { ok: true, preview: irc.previewMp(value) } }
    catch (error) { return { ok: false, error: error instanceof Error ? error.message : '無法預覽操作。' } }
  })
  ipcMain.handle('irc:mp-execute', (event, value: unknown) => action(event, () => irc.executeMp(value)))
  ipcMain.handle('irc:chat', async (event, value: unknown) => {
    trusted(event)
    try { return await irc.chatBatch(value) }
    catch (error) { return {ok: false, error: error instanceof Error ? error.message : '訊息未送出。'} }
  })
  ipcMain.handle('irc:open-message-link', async (event, value: unknown) => {
    trusted(event)
    try {
      const url = messageLink(value, irc.state.messages)
      await shell.openExternal(url)
      return { ok: true }
    } catch { return { ok: false, error: '無法開啟此訊息連結。' } }
  })
  ipcMain.handle('osu:account-settings', event => { trusted(event); return shell.openExternal('https://osu.ppy.sh/home/account/edit') })
  ipcMain.handle('app:background', event => action(event, () => background?.hide()))
  ipcMain.handle('app:quit', event => { trusted(event); setImmediate(() => app.quit()); return { ok: true } })
  let update: ReturnType<typeof setTimeout> | null = null
  irc.on('state', () => {
    if (update) return
    update = setTimeout(() => {
      update = null
      if (window && !window.isDestroyed()) window.webContents.send('irc:state', snapshot())
    }, 32)
  })
  function create() {
    window = new BrowserWindow({ width: 1180, height: 780, minWidth: 900, minHeight: 640,
      backgroundColor: windowBackground[settingsSnapshot().theme], title: 'OCLR IRC', autoHideMenuBar: true, icon: appIconPath,
      webPreferences: { preload: join(__dirname, '../preload/index.js'), nodeIntegration: false, contextIsolation: true, sandbox: true } })
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event, url) => { if (devURL ? url !== devURL : !sameLocalPage(url, productionURL)) event.preventDefault() })
    window.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
    window.on('focus', () => { oclr.setForeground(true); refreshSystemLocale() })
    window.on('blur', () => oclr.setForeground(false))
    window.on('hide', () => oclr.setForeground(false))
    window.on('minimize', () => oclr.setForeground(false))
    window.on('close', event => {
      if (quitting) return
      event.preventDefault()
      if (preferences.get().closeToBackground && background) background.hide()
      else setImmediate(() => { if (!quitting) app.quit() })
    })
    // The shutdown query may be cancelled by the user; clean up only on confirmed end.
    window.on('session-end', () => { quitting = true; logout(true); oclr.dispose() })
    window.on('closed', () => { window = null; logout(true); oclr.dispose() })
    if (devURL) void window.loadURL(devURL)
    else void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
  create()
  background = new DesktopBackground(() => window, value => oclr.setForeground(value))
  background.setLocale(settingsSnapshot().locale)
  app.on('activate', () => { if (!window) create(); background?.show() })
  // One Main-only cold-start attempt; renderer reload/activation never repeats it.
  if (preferences.get().restoreIrcLogin && preferences.ircLoginActive) {
    const generation = ++loginGeneration
    void store.load().then(auth => {
      if (generation !== loginGeneration || quitting || !preferences.get().restoreIrcLogin || !preferences.ircLoginActive || irc.state.username) return
      persistedLoginGeneration = generation; irc.login(auth)
    }).catch(() => {
      if (generation !== loginGeneration || quitting) return
      invalidateRestore(); credentialError = '無法恢復上次 IRC 登入，請手動登入。'; changed()
    })
  }
})
app.on('before-quit', () => { quitting = true; logout(true); oclr.dispose(); background?.destroy() })
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
