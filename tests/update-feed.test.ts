import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, verify } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { AppUpdates } from '../src/main/app-updates.ts'
import { decodeUpdatePublicKey, parseWindowsUpdate, publicRelease, windowsUpdate } from '../src/main/update-feed.ts'

const { writeUpdateAssets } = createRequire(import.meta.url)('../scripts/update-assets.cjs')

test('a declined Sparkle check reports failure and a successful retry clears it', async () => {
  const states: string[] = []
  const updates = new AppUpdates(() => assert.fail('Unexpected update request'), () => ({ mode: 'direct' }), '0.9.1', state => states.push(state.status))
  let ready = false
  updates['sparkle'] = { start() {}, check: () => ready }
  await updates.check()
  assert.equal(updates.state.status, 'error')
  ready = true
  await updates.check()
  assert.equal(updates.state.status, 'idle')
  assert.deepEqual(states, ['error', 'idle'])
})

test('only newer stable GitHub releases are reported for manual download', async () => {
  const reply = (tag_name: string, prerelease = false): typeof fetch => async (_input, options) => {
    assert.equal(_input, 'https://api.github.com/repos/OCLR-dev/OCLR-IRC/releases/latest')
    assert.equal(options?.redirect, 'error')
    assert.equal(options?.credentials, 'omit')
    return Response.json({ tag_name, draft: false, prerelease })
  }
  assert.equal(await publicRelease(reply('v0.10.0'), '0.9.9'), '0.10.0')
  assert.equal(await publicRelease(reply('v0.9.0'), '0.9.0'), null)
  assert.equal(await publicRelease(reply('v0.9.0'), '0.10.0'), null)
  assert.equal(await publicRelease(reply('v0.9.0'), '0.9.0-rc.1'), '0.9.0')
  const updates = new AppUpdates(reply('v0.9.0'), () => ({ mode: 'direct' }), '0.9.0', () => {})
  await updates.check()
  assert.deepEqual(updates.state, { mode: 'manual', status: 'current', version: null, progress: null })
  await assert.rejects(publicRelease(reply('v0.9.1-rc.1', true), '0.9.0'))
  await assert.rejects(publicRelease(reply('v0.9.1/installer'), '0.9.0'))
})

test('Windows discards altered cached installers and retries download before explicit installation', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oclr-synthetic-installer-cache-'))
  const installer = join(dir, 'synthetic-setup.exe')
  const expected = Buffer.from('synthetic installer')
  const altered = Buffer.alloc(expected.length)
  const info = { url: 'https://github.com/OCLR-dev/OCLR-IRC/releases', size: expected.length, sha512: createHash('sha512').update(expected).digest('base64') }
  const updates = new AppUpdates(() => assert.fail('Unexpected update request'), () => ({ mode: 'direct' }), '0.9.2', () => {})
  let downloads = 0
  let installations = 0
  Object.assign(updates, { windows: {
    async checkForUpdates() { return { isUpdateAvailable: true, updateInfo: { version: '0.9.3', files: [info] } } },
    netSession: { async setProxy() {}, async closeAllConnections() {} },
    async downloadUpdate() {
      writeFileSync(installer, ++downloads === 1 ? altered : expected)
      return [installer]
    },
    quitAndInstall(silent: boolean, restart: boolean) {
      assert.equal(silent, true)
      assert.equal(restart, true)
      installations++
    }
  } })
  try {
    await updates.check()
    assert.equal(updates.state.status, 'error')
    assert.equal(updates.state.retryDownload, true)
    assert.equal(existsSync(installer), false)

    await updates.download()
    assert.equal(updates.state.status, 'ready')
    assert.equal(Object.hasOwn(updates.state, 'retryDownload'), false)
    writeFileSync(installer, altered)
    await updates.install()
    assert.equal(updates.state.status, 'error')
    assert.equal(updates.state.retryDownload, true)
    assert.equal(existsSync(installer), false)
    assert.equal(installations, 0)

    await updates.download()
    assert.equal(updates.state.status, 'ready')
    assert.equal(installations, 0)
    await updates.install()
    assert.equal(installations, 1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('scheduled Windows checks download a verified update once and wait for an explicit restart', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const dir = mkdtempSync(join(tmpdir(), 'oclr-synthetic-auto-update-'))
  const installer = join(dir, 'synthetic-setup.exe')
  const contents = Buffer.from('synthetic installer')
  writeFileSync(installer, contents)
  let checks = 0, downloads = 0, installations = 0
  let complete!: () => void
  const ready = new Promise<void>(resolve => { complete = resolve })
  const updates = new AppUpdates(() => assert.fail('Unexpected update request'), () => ({ mode: 'system' }), '0.9.13', state => {
    if (state.status === 'ready') complete()
  })
  Object.assign(updates, { windows: {
    async checkForUpdates() {
      checks++
      return { isUpdateAvailable: true, updateInfo: { version: '0.9.14', files: [{ url: '', size: contents.length, sha512: createHash('sha512').update(contents).digest('base64') }] } }
    },
    netSession: { async setProxy(config: unknown) { assert.deepEqual(config, { mode: 'system' }) }, async closeAllConnections() {} },
    async downloadUpdate() { downloads++; return [installer] },
    quitAndInstall() { installations++ }
  } })
  try {
    updates['scheduleWindowsCheck'](15000)
    t.mock.timers.tick(15000)
    await updates.check()
    await ready
    assert.equal(updates.state.version, '0.9.14')
    assert.equal(checks, 1)
    assert.equal(downloads, 1)
    assert.equal(installations, 0)
  } finally { updates.stop(); rmSync(dir, { recursive: true, force: true }) }
})

test('quitting cancels a Windows background download without making it ready or installing', async () => {
  let downloadStarted!: () => void, cancelDownload!: () => void
  const waiting = new Promise<void>(resolve => { downloadStarted = resolve })
  const states: string[] = []
  const updates = new AppUpdates(() => assert.fail('Unexpected update request'), () => ({ mode: 'direct' }), '0.9.13', state => states.push(state.status))
  const cancellationToken = { cancel() { cancelDownload() } }
  Object.assign(updates, { windows: {
    async checkForUpdates() {
      return { isUpdateAvailable: true, cancellationToken, updateInfo: { version: '0.9.14', files: [{ url: '', size: 4, sha512: '' }] } }
    },
    netSession: { async setProxy() {}, async closeAllConnections() {} },
    downloadUpdate(token: unknown) {
      assert.equal(token, cancellationToken)
      return new Promise((_resolve, reject) => {
        cancelDownload = () => reject(new Error('Cancelled'))
        downloadStarted()
      })
    },
    quitAndInstall() { assert.fail('An update must not install when the app quits') }
  } })
  const check = updates.check()
  await waiting
  updates.stop()
  await check
  await updates.install()
  assert.deepEqual(states, ['checking', 'downloading'])
})

test('stable release metadata authenticates both the Windows installer identity and the Sparkle archive', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oclr-synthetic-updates-'))
  const commit = 'd'.repeat(40), version = '0.10.0'
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const edSeed = privateKey.export({ format: 'der', type: 'pkcs8' }).subarray(-32).toString('base64')
  const edPublic = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64')
  const env = { OCLR_UPDATE_PUBLIC_KEY: edPublic, OCLR_UPDATE_PRIVATE_KEY: edSeed }
  const windows = { installer: { file: 'OCLR-IRC-0.10.0-windows-x64-ddddddd-setup.exe' }, metadata: { updatePublicKey: edPublic } }
  const mac = { installer: { file: 'OCLR-IRC-0.10.0-macos-arm64-ddddddd.dmg' }, metadata: { updatePublicKey: edPublic, notarized: true } }
  try {
    assert.deepEqual(writeUpdateAssets(dir, version, commit, windows, mac, {}), [])
    assert.deepEqual(writeUpdateAssets(dir, `${version}-rc.1`, commit, windows, mac, env), [])
    assert.throws(() => writeUpdateAssets(dir, version, commit, windows, mac, { OCLR_UPDATE_PUBLIC_KEY: edPublic }), /both/)
    assert.throws(() => writeUpdateAssets(dir, version, commit, windows, { ...mac, metadata: { ...mac.metadata, notarized: false } }, env), /notarized/)
    assert.equal(existsSync(join(dir, 'appcast.xml')), false)
    writeFileSync(join(dir, windows.installer.file), 'synthetic Windows installer')
    const dmg = Buffer.from('synthetic macOS disk image')
    writeFileSync(join(dir, mac.installer.file), dmg)
    assert.deepEqual(writeUpdateAssets(dir, version, commit, windows, mac, env), ['windows-update.json', 'appcast.xml'])
    const envelope = JSON.parse(readFileSync(join(dir, 'windows-update.json'), 'utf8'))
    const decoded = decodeUpdatePublicKey(edPublic)
    const info = await windowsUpdate(async url => {
      assert.equal(url, 'https://github.com/OCLR-dev/OCLR-IRC/releases/latest/download/windows-update.json')
      return Response.json(envelope)
    }, decoded)
    assert.equal(info.version, version)
    assert.equal(info.files[0].url, `https://github.com/OCLR-dev/OCLR-IRC/releases/download/v${version}/${windows.installer.file}`)
    assert.equal(info.files[0].size, Buffer.byteLength('synthetic Windows installer'))
    const payload = JSON.parse(Buffer.from(envelope.payload, 'base64').toString('utf8'))
    payload.size++
    assert.throws(() => parseWindowsUpdate({ ...envelope, payload: Buffer.from(JSON.stringify(payload)).toString('base64') }, decoded), /signature/)
    assert.throws(() => parseWindowsUpdate(envelope, generateKeyPairSync('ed25519').publicKey), /signature/)
    await assert.rejects(windowsUpdate(async () => new Response('x'.repeat(4097)), decoded), /too large/)
    const appcast = readFileSync(join(dir, 'appcast.xml'), 'utf8')
    const signature = /sparkle:edSignature="([^"]+)"/.exec(appcast)?.[1]
    assert.ok(signature)
    assert.ok(verify(null, dmg, decoded, Buffer.from(signature, 'base64')))
    assert.ok(appcast.includes(`/download/v${version}/${mac.installer.file}`))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
