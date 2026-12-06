// Synthetic UI verification for IRC command color-coded text boxes, workflow bar, and legend.
const { app, BrowserWindow } = require('electron')
const net = require('node:net')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

app.disableHardwareAcceleration()
app.setPath('userData', process.env.OCLR_QA_TEMP)
require('./mock-system-locale.cjs')

const output = path.resolve('artifacts')
fs.mkdirSync(output, { recursive: true })
let username = ''
let peer

const server = net.createServer(socket => {
  peer = socket
  let pending = ''
  socket.on('data', chunk => {
    pending += chunk.toString()
    let end
    while ((end = pending.indexOf('\r\n')) >= 0) {
      const line = pending.slice(0, end)
      pending = pending.slice(end + 2)
      if (line.startsWith('NICK ')) username = line.slice(5)
      if (line.startsWith('USER ')) socket.write(`:server 001 ${username} :Welcome\r\n`)
      if (line.startsWith('JOIN #mp_')) socket.write(`:server 366 ${username} ${line.slice(5)} :End\r\n`)
      const channel = line.split(' ')[1]
      if (line.endsWith(':!mp listrefs')) {
        socket.write(`:BanchoBot PRIVMSG ${channel} :Match referees:\n:BanchoBot PRIVMSG ${channel} :${username}\n`)
      }
      if (line.endsWith(':!mp map 2442178 0')) {
        socket.write(`:BanchoBot PRIVMSG ${channel} :Changed beatmap to https://osu.ppy.sh/b/2442178 Synthetic Artist - Map\n`)
      }
      if (line.endsWith(':!mp mods NF Freemod')) {
        socket.write(`:BanchoBot PRIVMSG ${channel} :Disabled all mods, enabled FreeMod\n`)
      }
      if (line.endsWith(':!mp timer 120')) {
        socket.write(`:BanchoBot PRIVMSG ${channel} :Countdown ends in 2 minutes\n`)
      }
    }
  })
})

const originalConnect = net.createConnection
const errors = []
app.on('web-contents-created', (_event, contents) => {
  contents.on('console-message', event => { if (event.level === 'error') errors.push(event.message) })
  contents.on('preload-error', () => errors.push('preload failed'))
})

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(fn, attempts = 80) {
  for (let i = 0; i < attempts; i++) {
    if (await fn()) return
    await delay(100)
  }
  throw new Error('Command highlight UI condition timed out')
}

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  net.createConnection = function (options, ...rest) {
    if (options.host !== 'irc.ppy.sh') throw new Error('Unexpected network target')
    return originalConnect.call(net, { host: '127.0.0.1', port }, ...rest)
  }
  require('./mock-beatmap-fetch.cjs')
  require('./mock-avatar-fetch.cjs')
  require('../out/main/index.js')

  await app.whenReady()
  await until(() => BrowserWindow.getAllWindows().length > 0)
  const window = BrowserWindow.getAllWindows()[0]
  window.webContents.setBackgroundThrottling(false)
  window.setSize(1180, 960)
  await until(() => !window.webContents.isLoading())
  const js = code => window.webContents.executeJavaScript(code)

  await until(() => js('Boolean(document.querySelector("input[name=username]"))'))
  assert.equal((await js('window.oclr.login({username:"SyntheticRef",password:"SYNTHETIC_PASSWORD_ONLY"})')).ok, true)
  await until(() => js('Boolean(document.querySelector(".referee-workbench .connected-panel"))'))
  await js('document.querySelector(".connected-panel .primary-button").click()')
  await until(() => js('Boolean(document.querySelector(".join-room-button"))'))
  assert.equal((await js('window.oclr.join("900000001")')).ok, true)
  await until(() => js('window.oclr.snapshot().then(s => s.room?.referee === "listed" && !s.pending)'))

  // Simulate realistic OCLR automated workflow + BanchoBot receipts + FreeMod + error alert
  peer.write([
    ':CoRef PRIVMSG #mp_900000001 :[OCLR BP #1] PICK FM1 | Red Team | https://osu.ppy.sh/b/2442178',
    ':CoRef PRIVMSG #mp_900000001 :!mp set 2 3 16',
    ':BanchoBot PRIVMSG #mp_900000001 :Changed match settings to 16 slots, TeamVs, ScoreV2',
    ':CoRef PRIVMSG #mp_900000001 :!mp invite #123456',
    ':BanchoBot PRIVMSG #mp_900000001 :Invited RedPlayer to the room',
    ':CoRef PRIVMSG #mp_900000001 :[OCLR SCORE #2] BP2 | RED 1 - 0 BLUE | Next: PICK BLUE Blue Team',
    ':RedPlayer PRIVMSG #mp_900000001 :ready in a sec!',
  ].join('\n') + '\n')

  await until(() => js('document.body.textContent.includes("ready in a sec!")'))
  const earlyCategories = await js(`Array.from(document.querySelectorAll('.command-box')).map(el => el.dataset.commandCategory)`)
  for (const expected of ['bp-notice', 'room', 'player', 'score-notice']) {
    assert.ok(earlyCategories.includes(expected), `Missing early command highlight category: ${expected} (found: ${earlyCategories.join(', ')})`)
  }
  await js('(async () => { const { room } = await window.oclr.snapshot(); return window.oclr.chat({ roomId: room.id, roomEpoch: room.epoch, text: "!mp map 2442178 0\\n!mp mods NF Freemod\\n!mp timer 120" }) })()')
  await until(() => js('document.body.textContent.includes("Countdown ends in 2 minutes")'))

  peer.write([
    ':BanchoBot PRIVMSG #mp_900000001 :All players are ready!',
    ':CoRef PRIVMSG #mp_900000001 :!mp start 10',
    ':BanchoBot PRIVMSG #mp_900000001 :Match starts in 10 seconds',
    ':BanchoBot PRIVMSG #mp_900000001 :Beatmap not found',
  ].join('\n') + '\n')

  await until(() => js('document.body.textContent.includes("Beatmap not found")'))

  const categories = [...new Set([...earlyCategories, ...(await js(`Array.from(document.querySelectorAll('.command-box')).map(el => el.dataset.commandCategory)`))])]
  for (const expected of ['bp-notice', 'room', 'player', 'score-notice', 'map', 'mods', 'timer', 'match', 'alert']) {
    assert.ok(categories.includes(expected), `Missing command highlight category: ${expected} (found: ${categories.join(', ')})`)
  }

  // Verify flow bar shows manual intervention required after BanchoBot error
  const flowState = await js(`(() => {
    const bar = document.querySelector('.command-flow-bar');
    return bar ? { intervention: bar.dataset.intervention, text: bar.textContent } : null;
  })()`)
  assert.equal(flowState?.intervention, 'required')
  assert.ok(flowState?.text.includes('需手動介入'))

  await delay(250)
  fs.writeFileSync(path.join(output, 'command-highlight-chat.png'), (await window.webContents.capturePage()).toPNG())

  // Open legend and verify it renders without shifting message area
  const beforeLegend = await js(`(() => { const r = document.querySelector('.message-area').getBoundingClientRect(); return [r.y, r.height]; })()`)
  await js('document.querySelector(".flow-legend-toggle").click()')
  await until(() => js('Boolean(document.querySelector(".command-legend-panel"))'))
  const afterLegend = await js(`(() => { const r = document.querySelector('.message-area').getBoundingClientRect(); return [r.y, r.height]; })()`)
  assert.deepEqual(afterLegend, beforeLegend, 'opening legend must not shift message area')

  await delay(200)
  fs.writeFileSync(path.join(output, 'command-highlight-legend.png'), (await window.webContents.capturePage()).toPNG())

  // Verify 900x640 compact viewport keeps composer visible and no horizontal overflow
  window.setSize(900, 640)
  await delay(250)
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true)
  assert.deepEqual(errors, [])

  console.log('command-highlight-smoke passed:', { categories: [...new Set(categories)], flowState })
  app.exit(0)
}

main().catch(error => {
  console.error(error.stack)
  app.exit(1)
})
