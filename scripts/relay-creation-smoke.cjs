// Real Main/preload with isolated profile, synthetic HTTP/IRC and crypto provider.
const { app, BrowserWindow, safeStorage, shell, clipboard, ipcMain } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const net = require('node:net')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
app.disableHardwareAcceleration()
const profile = path.join(process.env.OCLR_QA_TEMP, 'relay-creation')
fs.mkdirSync(profile, { recursive: true })
app.setPath('userData', profile)
require('./mock-system-locale.cjs')
safeStorage.isAsyncEncryptionAvailable = async () => true
safeStorage.encryptStringAsync = async value => Buffer.from(value)
safeStorage.decryptStringAsync = async value => ({ result: value.toString(), shouldReEncrypt: false })
const opened = []
shell.openExternal = async url => {opened.push(url)}
const fixtures = JSON.parse(fs.readFileSync('tests/fixtures/oclr-fixtures.json', 'utf8'))
const panel = JSON.parse(fs.readFileSync('tests/fixtures/oclr-panel.json', 'utf8'))
const meta = fixtures.meta, fixtureId = fixtures.data.items[0].fixtureId
const roomId = 900000007, name = 'SYNTHETIC RELAY PRIVATE'
const commandId = '00000000-0000-4000-8000-000000000090'
const command = {id: commandId, text: `!mp make ${name}`, target: 'BanchoBot'}
const json = (data, status = 200) => new Response(JSON.stringify({data, meta}), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-OCLR-Desktop-Contract': '1.1.0', 'X-OCLR-Referee-Contract': '1.1.0', 'X-Request-Id': meta.requestId}})
const nativeFetch = global.fetch, syncs = [], sent = []
let auth, peer, username, invitePhase = false, dependenciesChanged = false
const inviteOutcomes = []
const handle = ipcMain.handle.bind(ipcMain)
ipcMain.handle = (channel, listener) => handle(channel, channel === 'oclr:invite-execute' ? async (...args) => {
  const result = await listener(...args)
  inviteOutcomes.push({ok: result.ok, error: result.error})
  return result
} : listener)
global.fetch = async (value, init = {}) => {
  const url = new URL(String(value))
  assert.equal(url.origin, 'https://oclr.org')
  if (url.pathname.endsWith('/auth/requests')) {
    auth = JSON.parse(init.body)
    return json({authorization_request_id: meta.requestId, authorization_url: `https://oclr.org/desktop/authorize?request_id=${meta.requestId}`, verification_code: 'ABCD-2345', expires_at: '2026-10-28T08:10:00.000Z'}, 201)
  }
  if (url.pathname.endsWith('/auth/exchange')) return json({token_type: 'Bearer', access_token: 'oclr_desk_at_' + 'A'.repeat(43), refresh_token: 'oclr_desk_rt_' + 'D'.repeat(43), expires_in: 600, access_expires_at: '2026-10-28T08:10:00.000Z', refresh_expires_at: '2026-10-28T10:00:00.000Z', session_expires_at: '2026-10-28T20:00:00.000Z', session_id: meta.requestId, scope: auth.scope, subject: panel.data.viewer})
  if (url.pathname.endsWith('/auth/revoke')) return new Response(null, {status: 204})
  if (url.pathname.includes('/me/fixtures')) return json(fixtures.data)
  if (url.pathname.endsWith('/panel')) {
    const data = structuredClone(panel.data)
    if (dependenciesChanged) {
      const w = data.workspace
      w.session = {revision: w.events.length, firstBanTeamId: null, firstPickTeamId: null, settings: w.defaultSettings, dependencyFingerprint: 'b'.repeat(64), basis: {policy: w.policy, teamIds: w.teams.map(t => t.id), maps: w.maps.map(({metadata, ...map}) => map), series: w.series, tiedMapPolicy: w.rules?.tiedMapPolicy ?? 'require_replay'}}
    }
    return json(data)
  }
  if (url.pathname.endsWith('/relay')) {
    const body = JSON.parse(init.body)
    if (body.action === 'sync') syncs.push(body)
    if (body.action === 'bind') assert.equal(body.roomId, invitePhase ? roomId : 0)
    return json({connectionId: meta.requestId, receiptReasons: true, sequence: body.sequence ?? 0, command: body.action === 'sync' && !invitePhase ? command : null})
  }
  throw Error('Unexpected synthetic endpoint')
}
const server = net.createServer(socket => {
  peer = socket; let pending = ''
  socket.on('data', chunk => {
    pending += chunk.toString()
    let end
    while ((end = pending.indexOf('\r\n')) >= 0) {
      const line = pending.slice(0, end); pending = pending.slice(end + 2)
      if (!line.startsWith('PASS ')) sent.push(line)
      if (line.startsWith('NICK ')) username = line.slice(5)
      if (line.startsWith('USER ')) socket.write(`:server 001 ${username} :welcome\n`)
      if (line.startsWith('PING :')) socket.write(`:server PONG server :${line.slice(6)}\n`)
      if (line.startsWith('JOIN ')) socket.write(`:${username}!x JOIN :${line.slice(5)}\n`)
      if (line.endsWith(':!mp settings')) socket.write(`:BanchoBot PRIVMSG #mp_${roomId} :Room name: ${name}, History: https://osu.ppy.sh/mp/${roomId}\n:BanchoBot PRIVMSG #mp_${roomId} :Team mode: TeamVs, Win condition: ScoreV2\n:BanchoBot PRIVMSG #mp_${roomId} :Players: 0\n`)
      if (line.endsWith(':!mp listrefs')) socket.write(`:BanchoBot PRIVMSG #mp_${roomId} :Match referees: ${username}\n`)
    }
  })
})
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(fn) { for (let i = 0; i < 150; i++) { if (await fn()) return; await delay(50) } throw Error('Relay creation condition timed out') }
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const connect = net.createConnection
  net.createConnection = options => { assert.equal(options.host, 'irc.ppy.sh'); return connect({host: '127.0.0.1', port: server.address().port}) }
  require('./mock-avatar-fetch.cjs')
  require('../out/main/index.js')
  await app.whenReady()
  await until(() => BrowserWindow.getAllWindows().length)
  const window = BrowserWindow.getAllWindows()[0]
  await until(() => !window.webContents.isLoading())
  const js = code => window.webContents.executeJavaScript(code)
  await until(() => js('Boolean(window.oclr?.website)'))
  assert.equal((await js('window.oclr.login({username:"Synthetic_Referee",password:"SYNTHETIC_ONLY"})')).ok, true)
  await until(() => js('(async () => (await window.oclr.snapshot()).connection === "online")()'))
  assert.equal((await js('window.oclr.website.login()')).ok, true)
  assert.equal((await nativeFetch(`${auth.redirect_uri}?state=${auth.state}&code=${'C'.repeat(43)}`)).status, 200)
  await until(() => js('(async () => (await window.oclr.website.snapshot()).fixtures.length === 2)()'))
  assert.equal((await js(`window.oclr.website.selectFixture(${JSON.stringify(fixtureId)})`)).ok, true)
  await until(() => js('(async () => (await window.oclr.website.snapshot()).panelState === "fresh")()'))
  assert.equal((await js('window.oclr.website.snapshot()')).pairing.status, 'nickname_matched')
  assert.equal((await js('window.oclr.openConversation({kind:"private",name:"SyntheticFriend"})')).ok, true)
  assert.equal((await js('window.oclr.website.startRelay("https")')).ok, true)
  await until(() => syncs.some(body => body.receipts.some(r => r.commandId === commandId && r.status === 'sent')))
  await until(() => syncs.length >= 3)
  assert.equal(sent.filter(line => line.startsWith('PRIVMSG BanchoBot :!mp make ')).length, 1)
  assert.equal((await js('window.oclr.snapshot()')).operations.records.at(-1).source, 'oclr')
  assert.equal((await js('window.oclr.website.stopRelay()')).ok, true)
  peer.write(`:BanchoBot PRIVMSG ${username} :Created the tournament match https://osu.ppy.sh/mp/${roomId} ${name}\n`)
  await until(() => js(`(async () => (await window.oclr.snapshot()).room?.referee === 'listed')()`))
  assert.equal((await js('(async () => {const {room}=await window.oclr.snapshot(); return window.oclr.query({roomId:room.id,roomEpoch:room.epoch,kind:"settings"})})()')).ok, true)
  await until(() => js('window.oclr.snapshot().then(s => s.room?.binding === "verified" && !s.pending)'))
  await js('document.querySelector("nav [data-page=room]").click()')
  await until(() => js('Boolean(document.querySelector(".room-inspector") && document.querySelector(".composer"))'))
  assert.equal((await js('window.oclr.website.snapshot()')).relay.status, 'off')
  peer.write(`:Player PRIVMSG #mp_${roomId} :SYNTHETIC_MATCH_CHAT\n`)
  await until(() => js('(async () => (await window.oclr.snapshot()).messages.some(m => m.text === "SYNTHETIC_MATCH_CHAT"))()'))
  // Room tools share the authenticated round pool and both rosters.
  window.setSize(900, 640)
  await js('Array.from(document.querySelectorAll("[role=tab]")).find(b => b.textContent === "圖池").click()')
  await until(() => js('Boolean(document.querySelector(".fixture-map"))'))
  assert.equal(await js('document.querySelector(".fixture-pool").textContent.includes("Synthetic song <img src=x>")'), true)
  assert.equal(await js('Boolean(document.querySelector(".fixture-pool img"))'), false)
  await js('document.querySelector(".fixture-map").click()')
  await until(() => js('document.querySelectorAll(".fixture-map-commands button").length === 2'))
  await js('document.querySelector(".fixture-map-commands button").click()')
  await until(async () => (await clipboard.readText()).includes('!mp map 900000101'))
  assert.equal(sent.some(line => /:!mp (map|mods) /.test(line)), false, 'sync and pool selection cannot send IRC')
  await js('Array.from(document.querySelectorAll("[role=tab]")).find(b => b.textContent === "玩家").click()')
  await until(() => js('document.querySelectorAll(".fixture-team").length === 2'))
  assert.equal(await js('document.querySelectorAll(".fixture-player").length'), 2)
  assert.equal(await js('document.querySelector(".fixture-player button").disabled'), true, 'unbound room cannot invite')
  invitePhase = true
  assert.equal((await js('window.oclr.website.startRelay("https")')).ok, true)
  await until(() => js('!document.querySelector(".fixture-player button").disabled'))
  await js('document.querySelector(".fixture-player button").click()')
  await until(() => js('Boolean(document.querySelector(".fixture-invite-confirm"))'))
  assert.equal(sent.some(line => line.includes('!mp invite')), false, 'preview is not dispatch')
  assert.equal(await js('document.querySelector(".fixture-invite-confirm").textContent.includes("Team A")'), true)
  assert.equal(await js('document.querySelector(".fixture-invite-confirm code").textContent'), '!mp invite #900000011')
  assert.equal(await js('Boolean(document.querySelector(".fixture-invite-confirm input"))'), false, 'UID invitations need no typed name or identity checkbox')
  await until(() => js('!document.querySelector(".fixture-invite-confirm .primary-button").disabled'))
  await js('document.querySelector(".fixture-invite-confirm").scrollIntoView({block:"nearest"})')
  fs.mkdirSync(path.resolve('artifacts'), {recursive: true})
  fs.writeFileSync(path.resolve('artifacts/fixture-uid-invite-synthetic.png'), (await window.webContents.capturePage()).toPNG())
  await js('document.querySelector(".fixture-invite-confirm .primary-button").click()')
  await until(() => inviteOutcomes.length > 0)
  assert.equal(inviteOutcomes[0].ok, true, `Synthetic invitation rejected: ${inviteOutcomes[0].error}`)
  await until(() => sent.includes(`PRIVMSG #mp_${roomId} :!mp invite #900000011`))
  assert.equal(sent.filter(line => line.includes('!mp invite')).length, 1)
  assert.equal((await js('window.oclr.snapshot()')).room.players, 0, 'invitation does not imply arrival')
  const activeRoom = (await js('window.oclr.snapshot()')).room
  assert.equal((await js(`window.oclr.chat(${JSON.stringify({roomId, roomEpoch: activeRoom.epoch, text: 'SYNTHETIC_OUTGOING_MATCH_CHAT'})})`)).ok, true)
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true)
  await js('document.querySelector(".tools-scroll").scrollTop=0')
  fs.mkdirSync(path.resolve('artifacts'), {recursive: true})
  fs.writeFileSync(path.resolve('artifacts/fixture-tools-compact-synthetic.png'), (await window.webContents.capturePage()).toPNG())
  // Contextual website recheck opens a fixed anchor without dispatching or reconfirming here.
  dependenciesChanged = true
  await js('window.oclr.website.refreshPanel()')
  await until(() => js('document.querySelectorAll(".fixture-dependency-check").length === 1'))
  await js('Array.from(document.querySelectorAll("[role=tab]")).find(b => b.textContent === "圖池").click()')
  await until(() => js('document.querySelectorAll(".fixture-map-commands button").length === 2'))
  assert.equal(await js('Array.from(document.querySelectorAll(".fixture-map-commands button")).every(b => b.disabled)'), true)
  assert.equal(await js('document.querySelector(".fixture-map-commands").textContent.includes("網站場次依賴已變更")'), false)
  const beforeRecheck = opened.length, beforeSend = sent.filter(line => line.startsWith('PRIVMSG ')).length
  await js('document.querySelector(".fixture-dependency-check button").click()')
  await until(() => opened.length === beforeRecheck + 1)
  assert.equal(opened.at(-1), fixtures.data.items[0].reviewUrl + '/referee#referee-dependencies')
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth'), true)
  await js('document.querySelector(".tools-scroll").scrollTop=0')
  fs.writeFileSync(path.resolve('artifacts/dependency-recheck-compact-synthetic.png'), (await window.webContents.capturePage()).toPNG())
  dependenciesChanged = false
  await js('window.oclr.website.refreshPanel()')
  await until(() => js('!document.querySelector(".fixture-dependency-check") && Array.from(document.querySelectorAll(".fixture-map-commands button")).every(b => !b.disabled)'))
  assert.equal(sent.filter(line => line.startsWith('PRIVMSG ')).length, beforeSend, 'dependency refresh and website navigation never resend commands')
  await js('window.oclr.website.logout()')
  await until(() => js('!document.querySelector(".fixture-team, .fixture-map")'))
  // Once the intent is closed, a duplicate reply becomes ordinary private Bot chat.
  // It must stay private even when IRC varies the sender's case.
  peer.write(`:BaNcHoBoT PRIVMSG ${username} :Created the tournament match https://osu.ppy.sh/mp/${roomId} ${name}\n`)
  await until(() => js('(async () => (await window.oclr.snapshot()).rooms.some(r => r.channel === "BaNcHoBoT"))()'))
  // Positive control: ordinary IRC history still works with the synthetic provider.
  assert.equal((await js('window.oclr.openConversation({kind:"channel",name:"#public-control"})')).ok, true)
  await until(() => js('(async () => (await window.oclr.snapshot()).room?.channel === "#public-control" && (await window.oclr.snapshot()).room.joined)()'))
  peer.write(':Player PRIVMSG #public-control :SYNTHETIC_PUBLIC_CONTROL\n')
  if (process.platform !== 'linux') {
    await until(() => js('(async () => (await window.oclr.journal.read()).entries?.some(e => e.text.includes("SYNTHETIC_PUBLIC_CONTROL")))()'))
    const history = await js('window.oclr.journal.read()')
    assert.equal(history.ok, true)
    assert.deepEqual(history.entries.filter(e => e.room === `#mp_${roomId}`).map(e => e.text), [
      'Player: SYNTHETIC_MATCH_CHAT', `${username}: SYNTHETIC_OUTGOING_MATCH_CHAT`
    ])
    const scoped = await js(`window.oclr.journal.read("#mp_${roomId}")`)
    assert.deepEqual(scoped.entries, history.entries.filter(e => e.room === `#mp_${roomId}`))
    assert.equal(fs.readFileSync(path.join(profile, 'irc-journal.sqlite')).includes(Buffer.from('SYNTHETIC_MATCH_CHAT')), false)
    assert.equal(history.entries.some(e => e.room.toLowerCase() === 'banchobot'), false)
  } else assert.equal((await js('window.oclr.journal.status()')).status, 'memory_only')
  const db = new DatabaseSync(path.join(profile, 'operation-recovery.sqlite'), {readOnly: true})
  try { assert.equal(db.prepare('SELECT COUNT(*) AS count FROM operations').get().count, 0) } finally { db.close() }
  assert.equal(sent.filter(line => line.startsWith('PRIVMSG BanchoBot :!mp make ')).length, 1)
  console.log(JSON.stringify({evidence: 'synthetic-relay-creation', passed: ['pre-creation website relay connects while a private chat is selected', 'single make despite duplicate command ID', 'sent receipt at dispatch boundary', 'late creation after relay stop still joins and reads settings/listrefs', 'round pool and both team rosters in room tools', 'pool selection and command copy send no IRC', 'bound room and automatic roster UID before one explicit invitation without name input', 'invitation never means player arrival', '900x640 composer and independent tools', 'one dependency recheck CTA opens fixed assigned-fixture anchor; refresh restores copying without IRC resend', 'logout clears private roster and pool', 'website operation history stays memory only', ...(process.platform !== 'linux' ? ['encrypted player chat kept and website room automation excluded', 'ordinary IRC history positive control'] : ['Linux journal remains memory only'])], limitation: 'Synthetic HTTP/IRC and crypto provider; real OAuth, Bancho and native provider acceptance remain separate.'}))
  app.exit(0)
}
main().catch(async error => {
  console.error(error)
  const window = BrowserWindow.getAllWindows()[0]
  if (window && !window.isDestroyed()) {
    const status = await window.webContents.executeJavaScript(`(async () => {const s=await window.oclr.snapshot();return {connection:s.connection,pending:s.pending,room:s.room&&{id:s.room.id,epoch:s.room.epoch,syncState:s.room.syncState,referee:s.room.referee},operations:s.operations?.records.map(r=>({kind:r.kind,state:r.state})),notice:document.querySelector('.fixture-roster [role=status]')?.textContent}})()`).catch(() => null)
    console.error(JSON.stringify({syntheticInviteFailure: true, inviteOutcomes, status}))
  }
  app.exit(1)
})
