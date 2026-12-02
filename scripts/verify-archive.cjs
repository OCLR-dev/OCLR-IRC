// Verify and launch the actual extracted distribution, not the development Electron.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { verifyDistribution } = require('./distribution.cjs')
const { appleVerify } = require('./apple-verify.cjs')
const { execFileSync, spawn } = require('node:child_process')
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function verifyIdentity(downloads, platform, arch, commit, version) {
  const label = { darwin: 'macos', win32: 'windows', linux: 'linux' }[platform]
  const checked = await verifyDistribution(downloads, version, commit, label, arch)
  return { filename: checked.archive, metadata: checked.metadata }
}

async function verifyStartup(executable, profile, metadata) {
  let child, ws
  try {
    let endpoint, stderr = '', launchError
    child = spawn(executable, ['--remote-debugging-port=0', `--user-data-dir=${profile}`], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, OCLR_QA_TEMP: profile } })
    child.on('error', error => { launchError = error.message })
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-16384); endpoint = /DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/.exec(stderr)?.[1] })
    for (let i = 0; i < 100 && !endpoint && !launchError && child.exitCode === null; i++) {
      // Windows GUI executables may not emit the DevTools port on the stderr pipe.
      try {
        const [port, target] = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/)
        if (/^[1-9]\d{0,4}$/.test(port) && /^\/devtools\/browser\/[a-f\d-]+$/.test(target)) endpoint = `ws://127.0.0.1:${port}${target}`
      } catch { /* The browser has not written its debugger endpoint yet. */ }
      if (!endpoint) await delay(100)
    }
    if (!endpoint || launchError) throw new Error(`Extracted app failed to start (exit ${child.exitCode ?? 'pending'}): ${launchError || stderr.slice(-2000)}`)
    ws = new WebSocket(endpoint)
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Packaged debugger connection timed out')), 5000)
      ws.addEventListener('open', () => { clearTimeout(timer); resolve() }, { once: true })
      ws.addEventListener('error', error => { clearTimeout(timer); reject(error) }, { once: true })
    })
    let id = 0
    const pending = new Map()
    ws.addEventListener('message', event => { const msg = JSON.parse(event.data); const handler = pending.get(msg.id); if (handler) { pending.delete(msg.id); handler(msg) } })
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const request = ++id, timer = setTimeout(() => { pending.delete(request); reject(new Error('Packaged renderer inspection timed out')) }, 5000)
      pending.set(request, msg => { clearTimeout(timer); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result) })
      ws.send(JSON.stringify({ id: request, method, params, ...(sessionId ? { sessionId } : {}) }))
    })
    let passed = false, lastTargets = [], lastInspection = null
    const diagnostics = []
    ws.addEventListener('message', event => { const msg = JSON.parse(event.data); if (msg.method === 'Runtime.exceptionThrown') diagnostics.push(msg.params.exceptionDetails.text) })
    for (let i = 0; i < 50 && !passed; i++) {
      const targets = await send('Target.getTargets')
      lastTargets = targets.targetInfos.map(({ type, url }) => ({ type, url }))
      const target = targets.targetInfos.find(t => t.type === 'page' && t.url.startsWith('file:') && t.url.includes('/renderer/index.html'))
      if (target) {
        const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true })
        await send('Runtime.enable', {}, sessionId)
        const result = await send('Runtime.evaluate', { expression: `(async () => Boolean(document.querySelector("input[name=username]")) && document.querySelector(".brand img.brand-symbol")?.naturalWidth === 256 && document.querySelector(".brand .brand-wordmark")?.naturalWidth > 0 && typeof window.require === "undefined" && Boolean(window.oclr) && (await window.oclr.snapshot()).connection === "offline" && (await window.oclr.settings.snapshot()).version === ${JSON.stringify(metadata.version)})()`, awaitPromise: true, returnByValue: true }, sessionId)
        passed = result.result?.value === true
        if (!passed) {
          lastInspection = await send('Runtime.evaluate', { expression: `(async () => ({ title: document.title, ready: document.readyState, login: Boolean(document.querySelector('input[name=username]')), node: typeof window.require, bridge: typeof window.oclr, body: document.body?.textContent?.slice(0, 1200), snapshot: await window.oclr?.snapshot().then(s => ({ connection: s.connection })).catch(e => ({ error: String(e) })) }))()`, awaitPromise: true, returnByValue: true }, sessionId)
          if (i === 49) {
            fs.mkdirSync('artifacts', { recursive: true })
            try { const shot = await send('Page.captureScreenshot', { format: 'png' }, sessionId); fs.writeFileSync(`artifacts/${metadata.platform}-packaged-failure.png`, Buffer.from(shot.data, 'base64')) } catch {}
          }
        }
        await send('Target.detachFromTarget', { sessionId })
      }
      if (!passed) await delay(200)
    }
    if (!passed) {
      fs.mkdirSync('artifacts', { recursive: true })
      fs.writeFileSync(`artifacts/${metadata.platform}-packaged-failure.json`, JSON.stringify({ lastTargets, lastInspection, diagnostics, stderr }, null, 2))
      console.error(JSON.stringify({ lastTargets, lastInspection, diagnostics }))
      throw new Error('Packaged app did not reach a usable offline login screen')
    }
  } finally {
    if (ws?.readyState === WebSocket.OPEN) { try { ws.send(JSON.stringify({ id: 999999, method: 'Browser.close' })) } catch {} }
    ws?.close()
    if (child) for (let i = 0; i < 20 && child.exitCode === null && child.signalCode === null; i++) await delay(100)
    if (child && child.exitCode === null) {
      child.kill('SIGTERM')
      for (let i = 0; i < 30 && child.exitCode === null && child.signalCode === null; i++) await delay(100)
      if (child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await delay(300) }
    }
  }
}
async function main() {
  const downloads = path.resolve('release/downloads')
  const { filename, metadata } = await verifyIdentity(downloads, process.platform, process.arch, process.env.GITHUB_SHA, require('../package.json').version)
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'oclr-archive-'))
  try {
    const archive = path.join(downloads, filename)
    if (process.platform === 'darwin') execFileSync('ditto', ['-x', '-k', archive, temp])
    else if (process.platform === 'win32') execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Expand-Archive -LiteralPath $env:OCLR_VERIFY_SOURCE -DestinationPath $env:OCLR_VERIFY_TARGET'], { env: { ...process.env, OCLR_VERIFY_SOURCE: archive, OCLR_VERIFY_TARGET: temp } })
    else execFileSync('tar', ['-xzf', archive, '-C', temp])
    const folder = path.join(temp, `OCLR IRC-${process.platform}-${process.arch}`)
    const innerMetadata = JSON.parse(fs.readFileSync(path.join(folder, 'build-info.json'), 'utf8'))
    if (JSON.stringify(innerMetadata) !== JSON.stringify(metadata)) throw new Error('Extracted metadata differs from archive identity')
    const app = path.join(folder, 'OCLR IRC.app')
    if (process.platform === 'darwin') {
      execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', app], { stdio: 'inherit' })
      if (metadata.signed) {
        await appleVerify('xcrun', ['stapler', 'validate', app])
        await appleVerify('spctl', ['--assess', '--type', 'execute', '--verbose=4', app])
        // Simulate a browser-quarantined copy without disabling Gatekeeper.
        execFileSync('xattr', ['-w', 'com.apple.quarantine', '0083;00000000;OCLR-CI;', app])
        await appleVerify('spctl', ['--assess', '--type', 'execute', '--verbose=4', app])
      }
    }
    const executable = process.platform === 'darwin' ? path.join(app, 'Contents/MacOS/OCLR IRC') : path.join(folder, process.platform === 'win32' ? 'OCLR IRC.exe' : 'OCLR IRC')
    if (process.platform === 'darwin' && metadata.updatePublicKey) {
      const plist = path.join(app, 'Contents', 'Info.plist')
      const key = execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :SUPublicEDKey', plist], { encoding: 'utf8' }).trim()
      if (key !== metadata.updatePublicKey) throw new Error('Sparkle updater key mismatch')
      const bridge = path.join(app, 'Contents', 'Resources', 'oclr-sparkle.node')
      execFileSync(executable, ['-e', 'const bridge = require(process.argv[1]); if (typeof bridge.start !== "function" || bridge.check() !== false) process.exit(1)', bridge], {
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, timeout: 20000
      })
    } else if (process.platform === 'win32' && fs.existsSync(path.join(folder, 'resources', 'oclr-update-key.txt'))) throw new Error('The portable Windows archive must use manual downloads')
    verifyPackagedIcons(folder, process.platform)
    await verifyStartup(executable, path.join(temp, 'profile'), metadata)
    fs.mkdirSync('artifacts', { recursive: true })
    fs.writeFileSync(`artifacts/${metadata.platform}-archive-verification.json`, JSON.stringify({ archive: filename, commit: metadata.commit, platform: process.platform, arch: process.arch, recordedAt: new Date().toISOString(), passed: ['archive SHA256 and build identity', ...(process.platform === 'darwin' ? ['extracted archive strict deep code signature'] : []), 'actual packaged executable launched', 'sandboxed login screen and preload IPC usable', 'offline; no IRC credentials or operations'], signing: metadata.codeSigning, notarized: metadata.notarized, limitation: process.platform !== 'darwin' ? 'CI offline startup only; no real OS IME, provider, sleep, upgrade or user download acceptance.' : metadata.notarized ? 'CI assessment includes stapled ticket and quarantined-copy Gatekeeper checks; user download/first-launch acceptance still required.' : 'Does not establish Gatekeeper approval for a browser-quarantined download or Developer ID identity.' }, null, 2) + '\n')
    console.log(`Extracted ${metadata.platform} archive: identity, checksum and packaged login passed.`)
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
}
function verifyPackagedIcons(folder, platform) {
  const assert = require('node:assert/strict')
  const resources = platform === 'darwin' ? path.join(folder, 'OCLR IRC.app/Contents/Resources') : path.join(folder, 'resources')
  const archive = path.join(resources, 'app.asar')
  const readAsset = file => fs.existsSync(archive) ? require('@electron/asar').extractFile(archive, path.join('resources', 'icons', file)) : fs.readFileSync(path.join(resources, 'app/resources/icons', file))
  for (const file of ['icon.png', 'tray-color.png', 'trayTemplate.png', 'trayTemplate@2x.png', 'LICENSE.txt']) {
    assert.ok(readAsset(file).equals(fs.readFileSync(path.join('resources/icons', file))), `Packaged ${file}`)
  }
  if (platform === 'darwin') {
    const contents = path.join(folder, 'OCLR IRC.app/Contents')
    const icon = execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleIconFile', path.join(contents, 'Info.plist')], { encoding: 'utf8' }).trim()
    assert.ok(icon && path.basename(icon) === icon)
    assert.ok(fs.readFileSync(path.join(contents, 'Resources', icon.endsWith('.icns') ? icon : icon + '.icns')).equals(fs.readFileSync('resources/icons/icon.icns')), 'Bundle ICNS matches Liru artwork')
    const name = execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleIconName', path.join(contents, 'Info.plist')], { encoding: 'utf8' }).trim()
    assert.equal(name, 'Icon', 'Bundle selects the native macOS icon catalog')
    assert.ok(readAsset(path.join('OCLR.icon', 'Assets', 'Liru.png')).equals(fs.readFileSync('resources/icons/icon.png')), 'Icon Composer uses the current Liru artwork')
    const catalog = JSON.parse(execFileSync('xcrun', ['assetutil', '--info', path.join(contents, 'Resources', 'Assets.car')], { encoding: 'utf8' }))
    verifyMacIconCatalog(catalog)
  } else if (platform === 'win32') {
    const ico = fs.readFileSync('resources/icons/icon.ico'), index = 6 + (ico.readUInt16LE(4) - 1) * 16
    const size = ico.readUInt32LE(index + 8), offset = ico.readUInt32LE(index + 12)
    assert.ok(fs.readFileSync(path.join(folder, 'OCLR IRC.exe')).includes(ico.subarray(offset, offset + size)), 'Application EXE embeds Liru icon')
  } else {
    assert.ok(fs.readFileSync(path.join(folder, 'oclr-irc.png')).equals(fs.readFileSync('resources/icons/icon-256.png')), 'Launcher PNG matches Liru artwork')
  }
}
function verifyMacIconCatalog(catalog) {
  const assert = require('node:assert/strict')
  assert.ok(Array.isArray(catalog), 'Readable macOS icon catalog')
  assert.ok(catalog.some(asset => asset.AssetType === 'IconImageStack' && asset.Name === 'Icon'), 'Native layered Icon is compiled')
  assert.ok(catalog.some(asset => asset.AssetType === 'Image' && asset.Name === 'Icon_Assets/Liru' && asset.PixelWidth === 1024 && asset.PixelHeight === 1024), 'Catalog contains the full-resolution Liru layer')
}
module.exports = { main, verifyIdentity, verifyStartup, verifyPackagedIcons, verifyMacIconCatalog }
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1 })
