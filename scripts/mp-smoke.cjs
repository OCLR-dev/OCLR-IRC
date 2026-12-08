// Desktop UI integration QA. Transport is replaced in this process only, before
// loading the built Main. No production environment flag or renderer host override.
const { app, BrowserWindow, shell, powerMonitor } = require('electron')
const net = require('node:net')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
// Synthetic capture must also work with an occluded window / virtual display.
// Keep the renderer sandbox enabled; avoid platform GPU capture failures.
app.disableHardwareAcceleration()
app.setPath('userData', process.env.OCLR_QA_TEMP)
require('./mock-system-locale.cjs')
const output = path.resolve('artifacts')
fs.mkdirSync(output, { recursive: true })
const sent = []
let username = ''
let playing = false
let peer
const opened = []
shell.openExternal = async url => { opened.push(url) }
const server = net.createServer(socket => {
  peer = socket
  let pending = ''
  socket.on('data', chunk => {
    pending += chunk.toString()
    let end
    while ((end = pending.indexOf('\r\n')) >= 0) {
      const line = pending.slice(0, end); pending = pending.slice(end + 2)
      sent.push(line.startsWith('PASS ') ? 'PASS <synthetic-redacted>' : line)
      if (line.startsWith('PART ')) socket.write(`:${username}!u@h PART ${line.slice(5)} :leaving\n`)
      if (line.startsWith('PING :')) socket.write(':server PONG server :' + line.slice(6) + '\n')
      if (line.startsWith('NICK ')) username = line.slice(5)
      if (line.startsWith('USER ')) socket.write(`:server 001 ${username} :Welcome\r\n`)
      if (/^JOIN (?:#mp_90000000[123]|#osu)$/.test(line)) socket.write(`:server 366 ${username} ${line.slice(5)} :End\r\n`)
      if (line.startsWith('PRIVMSG BanchoBot :!mp make ')) socket.write(`:BanchoBot PRIVMSG ${username} :Created the tournament match https://osu.ppy.sh/mp/900000003 ${line.slice('PRIVMSG BanchoBot :!mp make '.length)}\n`)
      const channel = line.split(' ')[1]
      const id = channel?.replace('#mp_', '')
      if (line.endsWith(':!mp settings')) socket.write(`:BanchoBot PRIVMSG ${channel} :Room name: SYNTHETIC QA ROOM, History: https://osu.ppy.sh/mp/${id}\n:BanchoBot PRIVMSG ${channel} :Beatmap: https://osu.ppy.sh/b/123 Synthetic Artist - Map\n:BanchoBot PRIVMSG ${channel} :Team mode: TeamVs, Win condition: ScoreV2\n:BanchoBot PRIVMSG ${channel} :Active mods: None\n:BanchoBot PRIVMSG ${channel} :Players: 2\n:BanchoBot PRIVMSG ${channel} :Slot 1 ${playing ? 'Playing' : 'Ready'} https://osu.ppy.sh/u/101 Synthetic Red [Host / Team Red]\n:BanchoBot PRIVMSG ${channel} :Slot 4 Not Ready https://osu.ppy.sh/u/102 Synthetic Blue [Team Blue]\n`)
      if (line.endsWith(':!mp listrefs')) socket.write(`:BanchoBot PRIVMSG ${channel} :Match referees:\n:BanchoBot PRIVMSG ${channel} :${username}\n`)
      if (line.endsWith(':!mp map 123')) socket.write(`:BanchoBot PRIVMSG ${channel} :Changed beatmap to https://osu.ppy.sh/b/123 Synthetic\n`)
      if (line.endsWith(':!mp mods None')) socket.write(`:BanchoBot PRIVMSG ${channel} :Disabled all mods, disabled FreeMod\n`)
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
async function until(fn, attempts = 60) {
  for (let i = 0; i < attempts; i++) { if (await fn()) return; await delay(100) }
  throw new Error('UI condition timed out')
}
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  net.createConnection = function(options, ...rest) {
    if (options.host !== 'irc.ppy.sh') throw new Error('Unexpected network target')
    return originalConnect.call(net, { host: '127.0.0.1', port }, ...rest)
  }
  require('./mock-beatmap-fetch.cjs')
  require('./mock-avatar-fetch.cjs')
  require('../out/main/index.js')
  await app.whenReady()
  await until(() => BrowserWindow.getAllWindows().length > 0)
  const window = BrowserWindow.getAllWindows()[0]
  // Keep virtualized UI measurement active when the test window is occluded.
  window.webContents.setBackgroundThrottling(false)
  async function capture() {
    // Native compositor can briefly invalidate a frame during resize/show.
    for (let attempt = 0; ; attempt++) {
      try { return await window.webContents.capturePage() }
      catch (error) {
        if (attempt >= 2 || !String(error).includes('UnknownVizError')) throw error
        window.show(); await delay(200)
      }
    }
  }
  await until(() => !window.webContents.isLoading())
  const js = code => window.webContents.executeJavaScript(code).catch(error => { throw new Error(`Synthetic UI evaluation failed: ${code.slice(0, 200)}; ${error.message}; console: ${errors.join(' | ')}`) })
  await until(() => js('Boolean(document.querySelector("input[name=username]"))'))
  assert.equal(await js('typeof window.oclr.login'), 'function')
  assert.equal(await js('typeof window.require'), 'undefined')
  assert.equal(window.webContents.getLastWebPreferences().sandbox, true)
  assert.equal((await js('window.oclr.login({username:"SyntheticRef",password:"SYNTHETIC_PASSWORD_ONLY"})')).ok, true)
  await until(() => js('Boolean(document.querySelector(".referee-workbench .connected-panel"))'))
  await js('document.querySelector(".connected-panel .primary-button").click()')
  await until(() => js('Boolean(document.querySelector(".join-room-button"))'))
  assert.equal((await js('window.oclr.join("900000001")')).ok, true)
  await until(() => js('(async () => (await window.oclr.snapshot()).room?.joined)()'))
  await refresh()
  await until(() => js('Boolean(document.querySelector(".quick-commands button"))'))
  assert.equal(await js('document.querySelector(".mp-controls").open'), false)
  assert.deepEqual(await js('Array.from(document.querySelectorAll(".quick-cmd-timers button")).map(b => b.textContent)'), ['60s', '90s', '120s'])
  assert.deepEqual(await js('Array.from(document.querySelectorAll(".quick-cmd-grid button")).map(b => b.textContent)'), ['!mp start 10', '!mp aborttimer', '!mp mods NF', '!mp abort', '!mp close'])
  const sentBeforeQuick = sent.length
  await js('Array.from(document.querySelectorAll(".quick-cmd-timers button")).find(b => b.textContent === "60s").click()')
  await until(() => js('document.querySelector("[name=chat]").value === "!mp timer 60"'))
  await js('Array.from(document.querySelectorAll(".quick-cmd-grid button")).find(b => b.textContent === "!mp start 10").click()')
  await until(() => js('document.querySelector("[name=chat]").value === "!mp start 10"'))
  await delay(150)
  fs.writeFileSync(path.join(output, 'quick-commands-synthetic.png'), (await capture()).toPNG())
  assert.deepEqual(sent.slice(sentBeforeQuick).filter(line => !/^(?:PING|PONG) /.test(line)), [], 'quick command buttons only draft commands without sending')
  await js(`(() => {const e=document.querySelector('[name=chat]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await js('document.querySelector(".mp-controls").open = true')
  await until(() => js('!Array.from(document.querySelectorAll(".mp-controls button")).find(b => b.textContent === "預覽指令").disabled'))
  await js(`(() => {const e=document.querySelector('input[name=beatmapId]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'456');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await js('Array.from(document.querySelectorAll(".mp-controls button")).find(b => b.textContent === "預覽指令").click()')
  await until(() => js('Boolean(document.querySelector(".mp-confirm"))'))
  assert.ok(sent.includes('PRIVMSG #mp_900000001 :!mp settings'))
  assert.ok(sent.includes('PRIVMSG #mp_900000001 :!mp listrefs'))
  assert.equal(sent.some(line => line === 'PRIVMSG #mp_900000001 :!mp map 456'), false, 'on-demand preview reads state without dispatching a mutation')
  await js('Array.from(document.querySelectorAll(".mp-confirm button")).find(b => b.textContent === "取消").click()')
  async function refresh() {
    for (const kind of ['settings']) {
      await delay(1100)
      const before = sent.filter(line => line.endsWith(':!mp '+kind)).length
      await until(async () => (await js(`(async () => { const s = await window.oclr.snapshot(); return window.oclr.query({roomId:s.room.id,roomEpoch:s.room.epoch,kind:${JSON.stringify(kind)}}) })()`)).ok)
      await until(() => sent.filter(line => line.endsWith(':!mp '+kind)).length > before)
      await until(() => js('(async () => !(await window.oclr.snapshot()).pending)()'))
    }
    await delay(1100)
  }
  async function button(text) {
    await until(() => js(`Array.from(document.querySelectorAll('.room-actions-panel button')).some(b => b.textContent === ${JSON.stringify(text)} && !b.disabled)`))
    await js(`Array.from(document.querySelectorAll('.room-actions-panel button')).find(b => b.textContent === ${JSON.stringify(text)}).click()`)
  }
  const beforeTools = sent.length
  await js(`document.querySelector('.mp-controls').open = false; document.querySelector('[name=chat]').focus(); document.querySelector('[name=chat]').dispatchEvent(new KeyboardEvent('keydown', {key:'k',ctrlKey:true,bubbles:true}))`)
  assert.equal(await js('document.querySelector(".mp-controls").open'), false)
  await js(`document.activeElement.blur(); window.dispatchEvent(new KeyboardEvent('keydown', {key:'k',ctrlKey:true,isComposing:true,bubbles:true}))`)
  assert.equal(await js('document.querySelector(".mp-controls").open'), false)
  await js(`window.dispatchEvent(new KeyboardEvent('keydown', {key:'k',metaKey:true,bubbles:true,cancelable:true}))`)
  await until(() => js('document.activeElement === document.querySelector(".command-search input")'))
  await js(`(() => {const e=document.querySelector('.command-search input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'開賽');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await until(() => js('document.querySelector(".command-results button")?.textContent === "開始比賽"'))
  await js('document.querySelector(".command-results button").click()')
  assert.deepEqual(sent.slice(beforeTools).filter(line=>!/^PRIVMSG #mp_\d+ :!mp (?:settings|listrefs)$/.test(line)), [])
  for (const [query,label,selector] of [['圖池','手動圖池與連續換圖','.profile-controls'],['password','房間設定','.lobby-controls'],['初始化','連續設定房名與規則','.room-initialization'],['invite','手動玩家操作','.player-controls']]) {
    await js(`(() => {const e=document.querySelector('.command-search input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(query)});e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
    await until(()=>js(`Array.from(document.querySelectorAll('.command-results button')).some(b=>b.textContent===${JSON.stringify(label)})`))
    await js(`Array.from(document.querySelectorAll('.command-results button')).find(b=>b.textContent===${JSON.stringify(label)}).click()`)
    await until(()=>js(`document.querySelector(${JSON.stringify(selector)}).open && document.querySelector(${JSON.stringify(selector)}).contains(document.activeElement)`))
    assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'),true)
    await js(`document.querySelector(${JSON.stringify(selector)}).open = false`)
  }
  await js(`Array.from(document.querySelectorAll('[role=tab]')).find(b=>b.textContent==='玩家').click()`)
  await until(() => js('document.querySelector(".player-slots")?.getBoundingClientRect().width > 0'))
  assert.equal(await js('document.querySelector(".manual-lineup")'), null)
  assert.equal(await js('document.querySelectorAll(".player-slot").length'), 16)
  await js(`Array.from(document.querySelectorAll('[role=tab]')).find(b=>b.textContent==='操作').click()`)
  await until(() => js('document.querySelector(".mp-controls").closest("[role=tabpanel]") !== null'))
  assert.deepEqual(sent.slice(beforeTools).filter(line=>!/^PRIVMSG #mp_\d+ :!mp (?:settings|listrefs)$/.test(line)), [],'panel navigation sends no mutations or chat')
  await js('document.querySelector(".composer-templates").open = true')
  await js('Array.from(document.querySelectorAll(".composer-templates button")).find(b => b.textContent === "插入草稿").click()')
  await until(() => js('document.querySelector("[name=chat]").value.includes("Ready")'))
  assert.deepEqual(sent.slice(beforeTools).filter(line=>!/^PRIVMSG #mp_\d+ :!mp (?:settings|listrefs)$/.test(line)), [], 'search and templates never send mutations or chat')
  await js('document.querySelector(".composer-templates").open = false')
  async function choose(kind) {
    await js(`document.querySelector('button[aria-label="房內操作"]').click()`)
    await until(() => js('Boolean(document.querySelector("[role=option]"))'))
    const labels = { map: '換圖', mods: '設定 Mods', start: '開始比賽', timer: '一般計時', aborttimer: '取消倒數', abort: '中止比賽' }
    await js(`Array.from(document.querySelectorAll('[role=option]')).find(e => e.textContent === ${JSON.stringify(labels[kind])}).click()`)
  }
  const settingsReads = () => sent.filter(line => line.endsWith(':!mp settings')).length
  for (const [kind, command] of [['map','!mp map 456'],['mods','!mp mods HD HR'],['start','!mp start'],['abort','!mp abort'],['timer','!mp timer 30'],['aborttimer','!mp aborttimer'],['start','!mp start 30']]) {
    await choose(kind)
    if (kind === 'map') await js(`(() => {const e=document.querySelector('input[name=beatmapId]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'456');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
    if (command === '!mp start 30') await js('document.querySelector(".mp-controls fieldset input[type=checkbox]").click()')
    if (kind === 'mods') await js(`Array.from(document.querySelectorAll('.mp-controls > fieldset .mp-mods label')).filter(e => ['HD','HR'].includes(e.textContent)).forEach(e => e.querySelector('input').click())`)
    await button('預覽指令')
    await until(() => js('Boolean(document.querySelector(".mp-confirm"))'))
    assert.equal(await js('document.querySelector(".mp-confirm code").textContent'), command)
    assert.equal(await js('Array.from(document.querySelectorAll(".mp-confirm button")).find(b => b.textContent === "確認送出").disabled'), true)
    assert.ok(!sent.some(line => line === 'PRIVMSG #mp_900000001 :' + command))
    if (kind === 'start') {
      window.setSize(900, 640); await delay(200)
      await js('document.querySelector(".mp-confirm").scrollIntoView({block:"nearest"})')
      assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
      fs.writeFileSync(path.join(output,'mp-confirm-synthetic.png'), (await capture()).toPNG())
    }
    await js('document.querySelector(".mp-confirm input[type=checkbox]").click()')
    const readsBeforeExecution = settingsReads()
    await button('確認送出')
    await until(() => sent.includes('PRIVMSG #mp_900000001 :' + command))
    await until(() => js('!document.querySelector(".mp-confirm")'))
    if (kind === 'map') {
      await js('document.querySelector("nav [data-page=records]").click()')
      await until(() => js('Boolean(document.querySelector("[data-records-tab=operations]"))'))
      await js('document.querySelector("[data-records-tab=operations]").click()')
      await until(() => js('Boolean(document.querySelector(".operations-view"))'))
      assert.equal(await js('document.querySelector(".records-view h1").textContent'), '記錄中心')
      await until(() => js('Array.from(document.querySelectorAll("main button")).some(b => b.textContent === "人工核對")'))
      await js('Array.from(document.querySelectorAll("main button")).find(b => b.textContent === "人工核對").click()')
      await until(() => js('Boolean(document.querySelector(".journal-confirm input"))'))
      assert.equal(await js('Array.from(document.querySelectorAll("main button")).find(b => b.textContent === "完成核對").disabled'), true)
      await js('document.querySelector("[data-records-tab=chat]").click()')
      await until(() => js('!document.querySelector(".operations-view")'))
      await js('document.querySelector("[data-records-tab=operations]").click()')
      await until(() => js('Boolean(document.querySelector(".operations-view"))'))
      assert.equal(await js('Boolean(document.querySelector(".operations-view .journal-confirm"))'), false)
      await js('Array.from(document.querySelectorAll(".operations-view button")).find(b => b.textContent === "人工核對").click()')
      await until(() => js('Boolean(document.querySelector(".operations-view .journal-confirm input"))'))
      await js('document.querySelector(".journal-confirm input").click()')
      await js('Array.from(document.querySelectorAll("main button")).find(b => b.textContent === "完成核對").click()')
      await until(() => js('document.body.textContent.includes("結果不明 · 已人工核對")'))
      await delay(200)
      fs.writeFileSync(path.join(output, 'operations-synthetic.png'), (await capture()).toPNG())
      await js('document.querySelector("nav [data-page=room]").click()')
      await until(() => js('Boolean(document.querySelector(".mp-controls"))'))
      await js('document.querySelector(".mp-controls").open = true')
    } else {
      await js('(async () => { const operation = (await window.oclr.snapshot()).operations.records.at(-1); return window.oclr.reviewOperation({id: operation.id, reviewed: true}) })()')
    }
    assert.equal(sent.filter(line => line === 'PRIVMSG #mp_900000001 :' + command).length, 1)
    const lifecycle = command === '!mp start' ? 'The match has started!' : kind === 'abort' ? 'Aborted the match' : null
    if (lifecycle) {
      assert.equal(settingsReads(), readsBeforeExecution)
      playing = kind === 'start'
      peer.write(`:BanchoBot PRIVMSG #mp_900000001 :${lifecycle}\n`)
    }
    assert.equal(settingsReads(), readsBeforeExecution)
    if (lifecycle || kind === 'map' || kind === 'mods' || kind === 'start') await refresh()
  }
  assert.equal(sent.filter(line => line.endsWith(':!mp listrefs')).length, 1, 'all manual operations reuse initial referee discovery')
  // The preceding delayed start invalidates the settings snapshot. Render fresh settings before opening the cancel preview.
  const readsBeforeCancel = settingsReads()
  assert.equal((await js('(async () => { const s = await window.oclr.snapshot(); return window.oclr.query({roomId:s.room.id,roomEpoch:s.room.epoch,kind:"settings"}) })()')).ok, true)
  await until(() => settingsReads() > readsBeforeCancel)
  await until(() => js('!document.querySelector(".mp-controls > .slots-caption")'))
  await button('預覽指令')
  const withoutHeartbeats = () => sent.filter(line => !/^(?:PING|PONG) /.test(line))
  const beforeCancel = withoutHeartbeats()
  peer.write('PING :cancel-preview-proof\n')
  await until(() => js(`(() => {
    const cancel = [...document.querySelectorAll('.mp-controls > .mp-confirm button')].find(button => button.textContent === '取消')
    if (!cancel || cancel.disabled) return false
    cancel.click()
    return true
  })()`))
  await until(() => js('!document.querySelector(".mp-controls > .mp-confirm")'))
  await until(() => sent.some(line => line === 'PONG :cancel-preview-proof'))
  assert.deepEqual(withoutHeartbeats(), beforeCancel)
  assert.equal((await js('window.oclr.executeMp({roomId:900000001,roomEpoch:0,token:"forged",reviewed:true})')).ok,false)
  assert.ok(!sent.some(line => /!mp (close|password)/.test(line)))
  peer.write(':BanchoBot PRIVMSG #mp_900000001 :Countdown ends in 1 second\n:BanchoBot PRIVMSG #mp_900000001 :Match starts in 1 second\n')
  await until(() => js('document.querySelector(".match-status").textContent.includes("一般計時") && document.querySelector(".match-status").textContent.includes("開賽倒數")'))
  await until(() => js('document.querySelector(".match-status").textContent.includes("等待伺服器確認")'))
  assert.equal((await js('window.oclr.snapshot()')).room.phase, 'idle')
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  assert.equal(await js('Array.from(document.querySelectorAll(".countdown-status span")).every(e => e.getBoundingClientRect().right <= document.querySelector(".match-status").getBoundingClientRect().right)'), true)
  fs.writeFileSync(path.join(output, 'countdown-synthetic.png'), (await capture()).toPNG())
  peer.write(':BanchoBot PRIVMSG #mp_900000001 :Countdown aborted\n:BanchoBot PRIVMSG #mp_900000001 :Aborted the match start timer\n')
  await until(() => js('(async () => (await window.oclr.snapshot()).room.startCountdown?.status === "cancelled")()'))
  const readsBeforeStart = sent.filter(line => line.endsWith(':!mp settings')).length
  const announce = text => js(`(async () => { const { room } = await window.oclr.snapshot(); return window.oclr.chat({ roomId: room.id, roomEpoch: room.epoch, text: ${JSON.stringify(text)} }) })()`)
  assert.equal((await announce('[OCLR BP #16] PICK DT4 | 紅隊 | https://osu.ppy.sh/b/123')).ok, true)
  peer.write(':BanchoBot PRIVMSG #mp_900000001 :Changed beatmap to https://osu.ppy.sh/b/123 Synthetic Artist - Map\n:BanchoBot PRIVMSG #mp_900000001 :Enabled NoFail, DoubleTime, disabled FreeMod\n')
  await until(() => js('document.querySelector(".match-status").textContent.includes("選圖 · DT4 · 紅隊")'))
  playing = true
  peer.write(':BanchoBot PRIVMSG #mp_900000001 :The match has started!\n')
  await until(() => js('window.oclr.snapshot().then(s => s.room.phase === "playing")'))
  assert.equal(settingsReads(), readsBeforeStart)
  await refresh()
  await until(() => js('document.querySelector(".match-status")?.textContent.includes("In progress") && document.querySelector(".slot-status")?.textContent.includes("Playing")'))
  assert.ok(await js('document.querySelector(".match-status").textContent.includes("DT4 · Synthetic Artist - Map")'))
  assert.ok(await js('document.querySelector(".match-status").textContent.includes("NF, DT")'))
  assert.equal(await js('document.querySelector(".match-status").textContent.includes("一般計時")'), false)
  await until(() => js('document.querySelector(".match-status").textContent.includes("剩餘約")'))
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  fs.writeFileSync(path.join(output, 'match-status-synthetic.png'), (await capture()).toPNG())
  playing = false
  peer.write(':BanchoBot PRIVMSG #mp_900000001 :Aborted the match\n')
  await until(() => js('window.oclr.snapshot().then(s => s.room.phase === "idle")'))
  assert.equal((await announce('[OCLR SCORE #17] DT4 | 紅隊 1 - 0 藍隊 | Next: BAN BLUE 藍隊')).ok, true)
  await until(() => js('document.querySelector(".match-status").textContent.includes("下一步 · 禁圖 · 藍隊")'))
  await refresh()
  await js('document.querySelector(".lobby-controls").open = true')
  await js(`(() => {const e=document.querySelector('.lobby-controls input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'SYNTHETIC renamed');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await button('預覽房間設定')
  await until(() => js('Boolean(document.querySelector(".lobby-controls .mp-confirm"))'))
  assert.equal(await js('Array.from(document.querySelectorAll(".lobby-controls button")).find(b => b.textContent === "確認變更").disabled'), true)
  assert.ok(await js('document.querySelector(".lobby-controls code").textContent.includes("!mp name SYNTHETIC renamed")'))
  await js('Array.from(document.querySelectorAll(".lobby-controls button")).find(b => b.textContent === "取消預覽").click()')
  assert.equal(sent.some(line => line.includes(':!mp name ')), false)
  await js('document.querySelector(".lobby-controls").open = false')
  await js('document.querySelector(".map-profile").open = true')
  await js(`(() => {const e=document.querySelector('input[name=profileMap]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'123');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await js(`(() => {const e=document.querySelector('input[name=poolLabel]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'NM1');e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
  await button('保存圖池槽位')
  await until(() => js('(async () => (await window.oclr.snapshot()).manualPool?.entries[0]?.label === "NM1")()'))
  await until(() => js('document.querySelector("button[aria-label=手動圖池槽位]").textContent.includes("NM1")'))
  await button('預覽選圖計畫')
  await until(() => js('Boolean(document.querySelector(".profile-confirm"))'))
  const profileBefore = sent.filter(line => /:!mp (map|mods) /.test(line)).length
  assert.equal(await js('Array.from(document.querySelectorAll(".profile-confirm button")).find(b => b.textContent === "開始套用").disabled'), true)
  await js('document.querySelector(".profile-confirm input[type=checkbox]").click()')
  await button('開始套用')
  await until(() => js('(async () => (await window.oclr.snapshot()).mapPlan?.state === "observed")()'), 120)
  assert.equal(sent.filter(line => /:!mp (map|mods) /.test(line)).length, profileBefore + 2)
  await until(() => js('document.querySelector(".profile-progress")?.textContent.includes("已核對設定")'))
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  fs.writeFileSync(path.join(output, 'map-profile-synthetic.png'), (await capture()).toPNG())
  await js('document.querySelector(".map-profile").open = false')
  await refresh()
  await js('document.querySelector(".player-controls").open = true')
  assert.equal(await js('document.querySelectorAll(".player-controls input").length'), 1)
  for (const [target, command] of [['#999', '!mp invite #999'], ['Synthetic Invite', '!mp invite Synthetic_Invite']]) {
    await js(`(() => {const e=document.querySelector('input[name=inviteTarget]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(target)});e.dispatchEvent(new Event('input',{bubbles:true}))})()`)
    await button('預覽玩家操作')
    await until(() => js('Boolean(document.querySelector(".player-controls .mp-confirm"))'))
    assert.equal(await js('document.querySelector(".player-controls .mp-confirm code").textContent'), command)
    assert.equal(await js('document.querySelector(".player-controls .mp-confirm input")'), null)
    assert.equal(await js('Array.from(document.querySelectorAll(".player-controls button")).find(b => b.textContent === "確認邀請").disabled'), false)
    assert.equal(sent.some(line => line.includes(':!mp invite ')), false)
    await button(target.startsWith('#') ? '取消預覽' : '確認邀請')
    await until(() => js('!document.querySelector(".player-controls .mp-confirm")'))
  }
  const expectedInvite = 'PRIVMSG #mp_900000001 :!mp invite Synthetic_Invite'
  await until(() => sent.includes(expectedInvite))
  assert.deepEqual(sent.filter(line => line.includes(':!mp invite ')), [expectedInvite])
  assert.deepEqual(errors, [])
  const report = { evidence: 'synthetic-manual-mp-ui', platform: process.platform, arch: process.arch, recordedAt: new Date().toISOString(), passed: ['manual pool slot saves in Main and applies two observed steps through UI', 'disabled before room/permission sync', 'map/mods/start/abort/timer/aborttimer and delayed start preview exact target and wire text', 'separate countdowns expire to waiting, not playing', 'explicit confirmation checkbox', 'single send per operation', 'settings refresh after map, Mods and trusted lifecycle changes, not timers', '900x640 composer remains visible', 'cancel sends nothing', 'one invitation field accepts a #UID or name and sends by name without retyping it', 'forged IPC rejected', 'no close/password commands or renderer errors'], sent, limitation: 'Local synthetic IRC only; no real Bancho mutation or server acknowledgement validation.' }
  fs.writeFileSync(path.join(output,'mp-smoke.json'), JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report,null,2)); app.exit(0)
}
main().catch(error => { console.error(error.stack); app.exit(1) })
