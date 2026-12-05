// Desktop UI integration QA. Transport is replaced in this process only, before
// loading the built Main. No production environment flag or renderer host override.
const { app, BrowserWindow, shell, powerMonitor, Notification } = require('electron')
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
const notifications = []
Notification.isSupported = () => true
Notification.prototype.show = function () { notifications.push({ title: this.title, body: this.body }) }
let username = ''
let peer
let holdSettings = false, releaseSettings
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
      if (line.endsWith(':!mp settings')) { const reply = `:BanchoBot PRIVMSG ${channel} :Room name: SYNTHETIC QA ROOM, History: https://osu.ppy.sh/mp/${id}\n:BanchoBot PRIVMSG ${channel} :Beatmap: https://osu.ppy.sh/b/123 Synthetic Artist - Map\n:BanchoBot PRIVMSG ${channel} :Team mode: TeamVs, Win condition: ScoreV2\n:BanchoBot PRIVMSG ${channel} :Active mods: None\n:BanchoBot PRIVMSG ${channel} :Players: 2\n:BanchoBot PRIVMSG ${channel} :Slot 1 Ready https://osu.ppy.sh/u/101 Synthetic Red [Host / Team Red]\n:BanchoBot PRIVMSG ${channel} :Slot 4 Not Ready https://osu.ppy.sh/u/102 Synthetic Blue [Team Blue]\n`; if (holdSettings) releaseSettings = () => socket.write(reply); else socket.write(reply) }
      if (line.endsWith(':!mp listrefs')) socket.write(`:BanchoBot PRIVMSG ${channel} :Match referees:\n:BanchoBot PRIVMSG ${channel} :${username}\n`)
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
  window.setAlwaysOnTop(true)
  async function capture(rect) {
    // Native compositor can briefly invalidate a frame during resize/show.
    for (let attempt = 0; ; attempt++) {
      try { return await window.webContents.capturePage(rect) }
      catch (error) {
        if (attempt >= 2 || !String(error).includes('UnknownVizError')) throw error
        window.show(); await delay(200)
      }
    }
  }
  await until(() => !window.webContents.isLoading())
  const js = code => window.webContents.executeJavaScript(code).catch(error => { throw new Error(`Synthetic UI evaluation failed: ${code.slice(0, 200)}; ${error.message}; console: ${errors.join(' | ')}`) })
  await until(() => js('Boolean(document.querySelector("input[name=username]"))'))
  window.setSize(900, 640)
  await until(() => js('innerWidth <= 900 && innerHeight <= 640'))
  assert.deepEqual(await js('Array.from(document.querySelectorAll("nav button")).map(button => button.title)'), ['裁判工作臺', 'IRC 聊天', '記錄中心'])
  assert.equal(await js('new Set(Array.from(document.querySelectorAll("nav button svg")).map(svg => svg.innerHTML)).size'), 3)
  assert.equal(await js('Boolean(document.querySelector(".referee-workbench .login-form") && document.querySelector(".referee-workbench .oclr-login"))'), true)
  assert.equal(await js('Array.from(document.querySelectorAll(".workbench-connections .login-button, .workbench-connections .oclr-login .primary-button")).every(button=>{const r=button.getBoundingClientRect();return r.bottom<=innerHeight && r.right<=innerWidth && r.left>=0})'), true)
  assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true)
  assert.equal(await js('typeof window.oclr.login'), 'function')
  assert.equal(await js('typeof window.require'), 'undefined')
  assert.equal(window.webContents.getLastWebPreferences().sandbox, true)
  await delay(400)
  fs.writeFileSync(path.join(output, 'login.png'), (await capture()).toPNG())
  async function fill(selector, value) {
    await js(`(() => {const element=document.querySelector(${JSON.stringify(selector)});Object.getOwnPropertyDescriptor((element instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement).prototype,'value').set.call(element,${JSON.stringify(value)});element.dispatchEvent(new Event('input',{bubbles:true}));element.dispatchEvent(new Event('change',{bubbles:true}));})()`)
    await delay(100)
  }
  function pressKey(keyCode, modifiers = []) {
    window.webContents.sendInputEvent({ type: 'keyDown', keyCode, modifiers })
    window.webContents.sendInputEvent({ type: 'keyUp', keyCode, modifiers })
  }
  async function focusFirstRoomQuery() {
    app.focus({steal:true}); window.show(); window.focus(); window.webContents.focus()
    await until(() => window.isFocused())
    await until(() => js(`(() => {
      const buttons = [...document.querySelectorAll('.query-actions button')]
      if (!document.hasFocus() || buttons.length !== 2 || buttons.some(button => button.disabled)) return false
      buttons[0].focus()
      return document.activeElement === buttons[0]
    })()`))
  }
  await fill('input[name=username]', 'SyntheticRef')
  await fill('input[name=password]', 'SYNTHETIC_PASSWORD_ONLY')
  assert.equal(await js('document.querySelector("button[type=submit]").disabled'), false)
  await js('document.querySelector("button[type=submit]").click()')
  await until(() => js('Boolean(document.querySelector(".referee-workbench .connected-panel"))'))
  await js('document.querySelector(".connected-panel .primary-button").click()')
  await until(() => js('Boolean(document.querySelector(".join-room-button"))'))
  await js('document.querySelector(".join-room-button").click()')
  await until(() => js('Boolean(document.querySelector(".join-form"))'))
  await fill('.join-form input', '900000001')
  await js('document.querySelector(".join-form button[type=submit]").click()')
  await until(() => js('!document.querySelector(".query-actions button").disabled'))
  // Joining schedules settings and referees asynchronously. Wait for both replies
  // before testing keyboard focus: a pending query re-renders the busy buttons.
  await until(() => js('window.oclr.snapshot().then(s => s.room?.referee === "listed" && s.room?.syncState === "complete" && !s.pending)'))
  assert.deepEqual(await js('Array.from(document.querySelectorAll(".query-actions button")).map(b => [b.getAttribute("aria-label"), b.textContent.trim(), Boolean(b.querySelector("svg"))])'), [['讀取設定', '', true], ['裁判名單', '', true]])
  // Inspect the completed join reply before submitting another settings query.
  // The virtual list can otherwise switch its last settings group between clicks.
  const settingsReply = 'Array.from(document.querySelectorAll(\'.query-replies[data-query="settings"]\')).at(-1)'
  await until(() => js(`Boolean((${settingsReply})?.querySelector('summary')?.textContent.includes('7 則'))`))
  assert.equal(await js(`(${settingsReply}).textContent.includes('Room name:')`), false)
  await js(`(${settingsReply}).querySelector('summary').click()`)
  await until(() => js(`Boolean((${settingsReply})?.querySelector('a[href="https://osu.ppy.sh/mp/900000001"]'))`))
  await js(`(${settingsReply}).querySelector('summary').click()`)
  await until(() => js(`!(${settingsReply})?.querySelector('a')`))
  const queryIcons = () => js('Array.from(document.querySelectorAll(".query-actions button svg")).map(svg => svg.innerHTML)')
  const idleQueryIcons = await queryIcons()
  assert.equal(new Set(idleQueryIcons).size, 2, 'room settings and referee queries must have distinct icons')
  await focusFirstRoomQuery()
  pressKey('Tab')
  await until(() => js('document.activeElement?.getAttribute("aria-label") === "裁判名單" && document.querySelector("[role=tooltip]")?.textContent === "裁判名單"')).catch(async error => {console.error(await js('JSON.stringify({active:document.activeElement?.outerHTML,tooltips:Array.from(document.querySelectorAll("[role=tooltip]")).map(e=>e.textContent),focus:document.hasFocus(),buttons:Array.from(document.querySelectorAll(".query-actions button")).map(e=>({label:e.ariaLabel,disabled:e.disabled}))})'));throw error})
  pressKey('Tab', ['shift'])
  await until(() => js('document.activeElement?.getAttribute("aria-label") === "讀取設定" && document.querySelector("[role=tooltip]")?.textContent === "讀取設定"'))
  const beforeSettings = sent.length
  pressKey('Return')
  await until(() => sent.slice(beforeSettings).includes('PRIVMSG #mp_900000001 :!mp settings'))
  await until(() => js('document.body.textContent.includes("History 連結相符")'))
  await until(() => js('document.querySelectorAll(".player-slot").length === 16'))
  assert.equal(await js('document.querySelector(".player-slots header").textContent.includes("準備 1 / 2")'), true)
  assert.equal(await js('document.querySelectorAll(".player-slot.vacant").length'), 14)
  assert.equal(await js('document.querySelector(".player-slot[data-team=red]").textContent.includes("房主")'), true)
  await delay(1100)
  await until(() => js('document.querySelectorAll(".query-actions button")[1]?.disabled === false'))
  await focusFirstRoomQuery()
  pressKey('Tab')
  await until(() => js('document.activeElement?.getAttribute("aria-label") === "裁判名單" && document.querySelector("[role=tooltip]")?.textContent === "裁判名單"')).catch(async error => {console.error(await js('JSON.stringify({active:document.activeElement?.outerHTML,tooltips:Array.from(document.querySelectorAll("[role=tooltip]")).map(e=>e.textContent),focus:document.hasFocus(),buttons:Array.from(document.querySelectorAll(".query-actions button")).map(e=>({label:e.ariaLabel,disabled:e.disabled}))})'));throw error})
  const beforeRefs = sent.length
  pressKey('Return')
  await until(() => sent.slice(beforeRefs).includes('PRIVMSG #mp_900000001 :!mp listrefs'))
  await until(() => js('document.body.textContent.includes("已列於裁判名單")'))
  await until(() => js('Array.from(document.querySelectorAll(\'.query-replies[data-query="listrefs"] summary\')).some(summary => summary.textContent.includes("2 則"))'))
  peer.write(':Player PRIVMSG #mp_900000001 :All players are ready\n:BanchoBot PRIVMSG #mp_900000001 :All players are ready\n')
  await until(() => notifications.length > 0)
  assert.deepEqual(notifications, [{ title: '所有玩家已準備就緒', body: '#mp_900000001' }])
  await delay(1100)
  await fill('[name=chat]', '中文輸入測試')
  const beforeIME = sent.length
  await js(`document.querySelector('[name=chat]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', isComposing: true, bubbles: true, cancelable: true }))`)
  await delay(150)
  assert.equal(sent.slice(beforeIME).some(line=>line.endsWith(':中文輸入測試')),false)
  await js('document.querySelector(".composer button[type=submit]").click()')
  await until(() => sent.some(line => line.endsWith(':中文輸入測試')))
  await until(() => js('document.querySelector("[name=chat]").value === ""'))
  await until(() => js('document.body.textContent.includes("已送出")'))
  await fill('[name=chat]', '!mp map 3645174 0')
  assert.equal(await js('document.querySelector(".composer button[type=submit]").disabled'), false)
  app.focus({steal:true}); window.show(); window.focus(); window.webContents.focus(); await until(() => window.isFocused())
  await js('document.querySelector("[name=chat]").focus()')
  window.webContents.sendInputEvent({type:'keyDown',keyCode:'ENTER'})
  window.webContents.sendInputEvent({type:'keyUp',keyCode:'ENTER'})
  await js('document.querySelector(".composer").requestSubmit()')
  await until(() => sent.some(line => line === 'PRIVMSG #mp_900000001 :!mp map 3645174 0'))
  await until(() => js('document.querySelector("[name=chat]").value === ""'))
  assert.equal(sent.filter(line => line.endsWith(':!mp map 3645174 0')).length, 1)
  assert.equal((await js('window.oclr.snapshot()')).messages.find(m => m.text === '!mp map 3645174 0').delivery, 'unconfirmed')
  await fill('[name=chat]', 'SYNTHETIC first')
  await js('document.querySelector("[name=chat]").focus()')
  window.webContents.sendInputEvent({type:'keyDown',keyCode:'Return',modifiers:['shift']})
  window.webContents.sendInputEvent({type:'char',keyCode:'\r',modifiers:['shift']})
  window.webContents.sendInputEvent({type:'keyUp',keyCode:'Return',modifiers:['shift']})
  await until(() => js('document.querySelector("[name=chat]").value.endsWith(String.fromCharCode(10))'))
  window.webContents.insertText('SYNTHETIC second')
  await until(() => js('document.querySelector("[name=chat]").value.endsWith("second")'))
  window.setSize(900,640)
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'),true)
  fs.writeFileSync(path.join(output, 'composer-commands-synthetic.png'), (await capture()).toPNG())
  app.focus({steal:true}); window.show(); window.focus(); window.webContents.focus(); await until(() => window.isFocused())
  await js('document.querySelector("[name=chat]").focus()')
  window.webContents.sendInputEvent({type:'keyDown',keyCode:'ENTER'})
  window.webContents.sendInputEvent({type:'keyUp',keyCode:'ENTER'})
  await until(() => sent.some(line => line.endsWith(':SYNTHETIC second')))
  assert.deepEqual(sent.filter(line => /:SYNTHETIC (first|second)$/.test(line)), ['PRIVMSG #mp_900000001 :SYNTHETIC first','PRIVMSG #mp_900000001 :SYNTHETIC second'])
  await until(() => js('document.querySelector("[name=chat]").value === ""'))
  await fill('[name=chat]', '\u0001ACTION unsafe\u0001')
  assert.equal(await js('document.querySelector(".composer button[type=submit]").disabled'), true)
  const rejected = await js('window.oclr.chat({roomId:900000001,roomEpoch:0,text:"!mp start"})')
  assert.equal(rejected.ok, false)
  await fill('[name=chat]', '')
  peer.write(':Player PRIVMSG #mp_900000001 :https://osu.ppy.sh/mp/900000001 <img src=x onerror=alert(1)>\n')
  await until(() => js(`Boolean(document.querySelector('.message-text a[href="https://osu.ppy.sh/mp/900000001"]'))`))
  await js(`document.querySelector('.message-text a[href="https://osu.ppy.sh/mp/900000001"]').click()`)
  await until(() => opened.length === 1)
  assert.equal(opened[0], 'https://osu.ppy.sh/mp/900000001')
  assert.equal(await js('Boolean(document.querySelector(".message-text img"))'), false)
  assert.equal((await js('window.oclr.openMessageLink("file:///tmp/test")')).ok, false)
  assert.equal((await js('window.oclr.openMessageLink("https://unknown.invalid")')).ok, false)
  await delay(300)
  fs.writeFileSync(path.join(output, 'workspace-chat-synthetic.png'), (await capture()).toPNG())
  const settingsCommand = '!mp set 2 3 16'
  const settingsConfirmation = 'Changed match settings to 16 slots, TeamVs, ScoreV2'
  const commandLabel = label => js(`Array.from(document.querySelectorAll('.message-row.self .message-text')).some(row =>
    row.textContent.startsWith(${JSON.stringify(settingsCommand)}) && row.querySelector('.delivery-note')?.textContent === ${JSON.stringify(label)})`)
  await fill('[name=chat]', settingsCommand)
  await js('document.querySelector(".composer").requestSubmit()')
  const settingsWire = `PRIVMSG #mp_900000001 :${settingsCommand}`
  await until(() => sent.includes(settingsWire))
  await until(() => commandLabel('執行結果待核對'))
  peer.write(`:BanchoBot PRIVMSG #mp_900000001 :${settingsConfirmation}\n`)
  await until(() => commandLabel('執行結果已核對'))
  assert.equal(sent.filter(line => line === settingsWire).length, 1)
  // Finish the refresh before testing history scrolling. Inspector updates
  // change the viewport height and settings replies append additional rows.
  await until(async () => sent.slice(sent.indexOf(settingsWire) + 1).includes('PRIVMSG #mp_900000001 :!mp settings') &&
    await js('(async () => {const s=await window.oclr.snapshot();return !s.pending && s.room.syncState === "complete" && s.room.referee === "listed"})()'), 120)
  peer.write(Array.from({ length: 1200 }, (_, i) => `:Player PRIVMSG #mp_900000001 :SYNTHETIC row ${i}\n`).join(''))
  await until(() => js('(async () => (await window.oclr.snapshot()).messages.some(m=>m.text === "SYNTHETIC row 1199"))()'))
  // Main can finish receiving before React/Virtuoso renders and measures the
  // burst. Wait for the last row at the bottom before starting a history scroll.
  await until(() => js(`(() => {
    const scroller = document.querySelector('[data-virtuoso-scroller]');
    return scroller && document.body.textContent.includes('SYNTHETIC row 1199') &&
      scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 50 &&
      !document.querySelector('.jump-latest');
  })()`))
  assert.equal((await js('window.oclr.snapshot()')).messages.length, 1000)
  assert.ok(await js('document.querySelectorAll(".message-row").length < 100'))
  await js('document.querySelector("[data-virtuoso-scroller]").scrollTop = 800')
  await until(() => js('Boolean(document.querySelector(".jump-latest")) && document.querySelector("[data-virtuoso-scroller]").scrollTop < 1500'))
  await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const anchor = await js(`(() => {const bounds=document.querySelector('[data-virtuoso-scroller]').getBoundingClientRect();const row=Array.from(document.querySelectorAll('.message-row')).filter(row=>{const r=row.getBoundingClientRect();return r.top>=bounds.top && r.bottom<=bounds.bottom}).at(-2);return row ? {text:row.textContent,index:Number(row.parentElement.dataset.index),offset:row.getBoundingClientRect().top-bounds.top} : null})()`)
  assert.ok(anchor, 'history viewport must contain an anchor row')
  peer.write(':Player PRIVMSG #mp_900000001 :SYNTHETIC newer row\n')
  await until(() => js('(async () => (await window.oclr.snapshot()).messages.some(m=>m.text==="SYNTHETIC newer row"))()'))
  await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const anchored = () => js(`(() => {const bounds=document.querySelector('[data-virtuoso-scroller]').getBoundingClientRect();const row=Array.from(document.querySelectorAll('.message-row')).find(row=>row.textContent===${JSON.stringify(anchor.text)});return !!row && Number(row.parentElement.dataset.index) === ${anchor.index - 1} && !!document.querySelector('.jump-latest') && Math.abs(row.getBoundingClientRect().top-bounds.top-${anchor.offset})<50})()`)
  await until(anchored)
  assert.equal(await anchored(),true,'new messages preserve the visible history anchor')
  await js('document.querySelector(".jump-latest").click()')
  await until(() => js('document.body.textContent.includes("SYNTHETIC newer row")'))
  await js('document.querySelector("[data-virtuoso-scroller]").scrollTop = 800')
  await until(() => js('Boolean(document.querySelector(".jump-latest"))'))
  await fill('[name=chat]', 'SYNTHETIC scroll after send')
  await js('document.querySelector(".composer button[type=submit]").click()')
  await until(() => sent.some(line => line.endsWith(':SYNTHETIC scroll after send')))
  await until(() => js('document.body.textContent.includes("SYNTHETIC scroll after send") && !document.querySelector(".jump-latest")')).catch(async error => {
    const details = await js(`(async () => {
      const scroller = document.querySelector('[data-virtuoso-scroller]');
      const message = (await window.oclr.snapshot()).messages.at(-1);
      return { lastMessage: message?.text, delivery: message?.delivery, scrollTop: scroller.scrollTop, scrollHeight: scroller.scrollHeight, clientHeight: scroller.clientHeight };
    })()`)
    throw new Error(`Sending a message did not return the list to the latest row: ${JSON.stringify(details)}`, { cause: error })
  })
  window.setSize(900, 640)
  await delay(300)
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  const layout = await js(`(() => { const r = e => { const b = document.querySelector(e).getBoundingClientRect(); return {top:b.top,bottom:b.bottom,width:b.width,right:b.right} }; return {tools:r('.room-inspector'),main:r('.room-view'),composer:r('.composer'),chat:r('[name=chat]'),heading:r('.room-heading'),overflow:document.documentElement.scrollWidth>innerWidth} })()`)
  assert.equal(layout.overflow, false)
  assert.ok(Math.abs(layout.tools.top-layout.main.top)<2)
  assert.ok(Math.abs(layout.tools.bottom-layout.main.bottom)<2)
  assert.ok(layout.tools.width>=275 && layout.tools.width<=285)
  assert.ok(layout.chat.width>100 && layout.chat.bottom<=640 && layout.heading.bottom-layout.heading.top<=56)
  assert.equal(await js('Array.from(document.querySelectorAll(".query-actions button")).every(button => {const r=button.getBoundingClientRect();return r.width>=28 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight})'), true)
  await until(() => js('(async () => !(await window.oclr.snapshot()).pending)()'))
  await delay(1100)
  const geometry = () => js(`(() => {const rect = selector => {const r=document.querySelector(selector).getBoundingClientRect();return [r.x,r.y,r.width,r.height]};return [rect('.composer'),rect('.message-area'),rect('.conversation-header'),rect('.room-inspector')]})()`)
  const beforeQuery = await geometry()
  holdSettings = true
  await js('document.querySelectorAll(".query-actions button")[0].click()')
  await until(() => Boolean(releaseSettings), 120)
  await until(() => js('document.querySelector(".query-status").textContent.includes("正在等待伺服器回覆")'))
  assert.equal(await js('Array.from(document.querySelectorAll(".query-actions button")).every(button => button.disabled)'), true)
  assert.deepEqual(await queryIcons(), idleQueryIcons, 'pending queries keep both recognizable icons')
  assert.deepEqual(await geometry(), beforeQuery, 'pending query must not move composer, messages, header or tools')
  assert.equal(await js('!document.querySelector(".app-footer, .topbar, .conversation-footer")'), true)
  assert.equal(await js('document.querySelector(".sidebar-footer").getAttribute("aria-label").includes("已連線")'), true)
  holdSettings = false; releaseSettings(); releaseSettings = null
  await until(() => js('(async () => !(await window.oclr.snapshot()).pending)()'))
  await until(() => js('Array.from(document.querySelectorAll(".query-actions button")).every(button => !button.disabled)'))
  assert.deepEqual(await geometry(), beforeQuery, 'completed query keeps the same geometry')
  await js('document.querySelector("[name=chat]").focus()')
  await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const queryIconBounds = await js('(() => {const r=document.querySelector(".query-actions").getBoundingClientRect();return {x:Math.floor(r.x),y:Math.floor(r.y),width:Math.ceil(r.width),height:Math.ceil(r.height)}})()')
  fs.writeFileSync(path.join(output, 'room-query-icons-synthetic.png'), (await capture(queryIconBounds)).toPNG())
  await js('document.querySelector(".tools-scroll").scrollTop = 9999')
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom'), layout.composer.bottom)
  await js('document.querySelector(".tools-scroll").scrollTop = 0')
  await js(`document.querySelector('button[aria-label="收合房內工具"]').click()`)
  await until(() => js('document.querySelector(".room-inspector").hidden'))
  await js(`document.querySelector('button[aria-label="展開房內工具"]').click()`)
  await until(() => js('!document.querySelector(".room-inspector").hidden'))
  await js(`Array.from(document.querySelectorAll('[role=tab]')).find(b=>b.textContent==='玩家').click()`)
  await until(() => js('document.querySelector(".player-slots").closest("[role=tabpanel]")?.getBoundingClientRect().height > 0'))
  assert.deepEqual(await js('Array.from(document.querySelectorAll(".player-slot .slot-ready")).map(badge => [badge.closest("li").querySelector("strong").textContent, badge.textContent, Boolean(badge.querySelector("svg"))])'), [['Synthetic Red', 'Ready', true]])
  fs.writeFileSync(path.join(output, 'player-slots-synthetic.png'), (await capture()).toPNG())
  assert.equal(await js('document.querySelector(".mp-controls").getBoundingClientRect().height'), 0)
  await js(`Array.from(document.querySelectorAll('[role=tab]')).find(b=>b.textContent==='操作').click()`)
  await until(() => js('document.querySelector(".mp-controls").getBoundingClientRect().height > 0'))
  assert.equal(await js('document.querySelector(".player-slots").getBoundingClientRect().height'), 0)
  fs.writeFileSync(path.join(output, 'workspace-compact-synthetic.png'), (await capture()).toPNG())
  // Preserve A's history while joining B; an inactive A mention is routed to A.
  await js('document.querySelector(".join-room-button").click()')
  await until(() => js('Boolean(document.querySelector(".join-form"))'))
  await fill('.join-form input', '900000002')
  await js('document.querySelector(".join-form button[type=submit]").click()')
  await until(() => js('(async () => (await window.oclr.snapshot()).room?.id === 900000002 && (await window.oclr.snapshot()).room?.joined)()'))
  await until(() => js('document.querySelectorAll(".room-tab").length === 2'))
  peer.write(`:Player PRIVMSG #mp_900000001 :${username}, please check room A\n`)
  await until(() => js('Boolean(document.querySelector(".mention-badge"))'))
  assert.equal(await js('document.querySelector(".message-area").textContent.includes("please check room A")'), false)
  await js(`document.querySelector('button[aria-label="切換至 #mp_900000001"]').click()`)
  await until(() => js('document.querySelector(".message-area").textContent.includes("please check room A")'))
  assert.equal((await js('window.oclr.snapshot()')).rooms[0].unread, 0)
  assert.equal((await js('window.oclr.snapshot()')).room.binding, 'verified')
  await until(() => js(`(() => { const viewport=document.querySelector('[data-virtuoso-scroller]').getBoundingClientRect(); return Array.from(document.querySelectorAll('.message-row')).some(row => { const rect=row.getBoundingClientRect(); return row.textContent.includes('please check room A') && rect.top < viewport.bottom && rect.bottom > viewport.top; }); })()`))
  await delay(300)
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  fs.writeFileSync(path.join(output, 'workspace-tabs-synthetic.png'), (await capture()).toPNG())
  // Reloading the renderer preserves Main's socket, tabs and observations.
  const welcomesBeforeReload = sent.filter(line => line.startsWith('USER ')).length
  const reloaded = new Promise(resolve => window.webContents.once('did-finish-load', resolve))
  window.webContents.reload()
  await reloaded
  await until(() => js('Boolean(document.querySelector(".referee-workbench .connected-panel"))'))
  await js('document.querySelector(".connected-panel .primary-button").click()')
  await until(() => js('document.querySelectorAll(".room-tab").length === 2'))
  assert.equal(sent.filter(line => line.startsWith('USER ')).length, welcomesBeforeReload)
  assert.equal((await js('window.oclr.snapshot()')).room.binding, 'verified')
  await js(`document.querySelector('button[aria-label="離開 #mp_900000002"]').click()`)
  await until(() => js('document.querySelectorAll(".room-tab").length === 1'))
  await until(() => sent.includes('PART #mp_900000002'))
  assert.equal((await js('window.oclr.snapshot()')).room.id, 900000001)
  const beforeRecovery = await js('window.oclr.snapshot()')
  peer.destroy()
  await until(() => js('(async () => (await window.oclr.snapshot()).connection === "reconnecting")()'))
  await until(() => js('document.querySelector("[name=chat]").disabled'))
  assert.equal(await js('document.querySelector(".player-slots").textContent.includes("空位")'), false)
  assert.equal(await js('!document.querySelector(".player-slots .slot-ready")'), true)
  await delay(250)
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  assert.equal(await js('!document.querySelector(".app-footer, .topbar, .conversation-footer")'), true)
  assert.equal(await js('document.querySelector(".sidebar-footer").getBoundingClientRect().bottom <= innerHeight'), true)
  assert.equal(await js('document.querySelector(".sidebar-footer").getAttribute("aria-label").includes("正在重連")'), true)
  fs.writeFileSync(path.join(output, 'workspace-reconnecting-synthetic.png'), (await capture()).toPNG())
  await until(() => js('(async () => { const s = await window.oclr.snapshot(); return s.connection === "online" && s.room?.referee === "listed" && s.room?.syncState === "complete" })()'))
  const afterRecovery = await js('window.oclr.snapshot()')
  assert.notEqual(afterRecovery.room.epoch, beforeRecovery.room.epoch)
  assert.equal(afterRecovery.room.beatmap.id, 123)
  assert.deepEqual(afterRecovery.room.mods, [])
  assert.equal(sent.filter(line => line.endsWith(':中文輸入測試')).length, 1)
  assert.equal((await js(`window.oclr.chat(${JSON.stringify({ roomId: beforeRecovery.room.id, roomEpoch: beforeRecovery.room.epoch, text: 'old draft' })})`)).ok, false)
  await until(() => js('document.querySelector(".room-inspector").textContent.includes("History 連結相符") && !document.body.textContent.includes("狀態快照")'))
  fs.writeFileSync(path.join(output, 'workspace-recovered-synthetic.png'), (await capture()).toPNG())
  powerMonitor.emit('suspend')
  await until(() => js('(async () => (await window.oclr.snapshot()).connection === "suspended")()'))
  powerMonitor.emit('resume')
  await until(() => js('(async () => (await window.oclr.snapshot()).room?.referee === "listed")()'))
  peer.write(`:Operator KICK #mp_900000001 ${username} :synthetic kick\n`)
  await until(() => js('document.querySelector("[name=chat]").disabled'))
  assert.equal(await js('document.querySelector(".query-actions button").disabled'), true)
  // Exercise generic channel/PM entry and completion through the real renderer.
  window.setSize(1180, 780)
  await delay(150)
  await js(`document.querySelector('.tool-resizer').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}))`)
  await until(() => js('document.querySelector(".room-inspector").getBoundingClientRect().width === 336'))
  await js('document.querySelector(".join-room-button").click()')
  await until(() => js('Boolean(document.querySelector(".join-form"))'))
  await js(`document.querySelector('button[aria-label="對話類型"]').click()`)
  await until(() => js('Boolean(document.querySelector("[role=option]"))'))
  await js(`Array.from(document.querySelectorAll('[role=option]')).find(e => e.textContent === 'IRC 頻道').click()`)
  await fill('.join-form input', '#osu')
  await js('document.querySelector(".join-form button[type=submit]").click()')
  await until(() => js('(async () => (await window.oclr.snapshot()).room?.channel === "#osu" && (await window.oclr.snapshot()).room?.joined)()'))
  peer.write(`:server 353 ${username} = #osu :OtherPlayer ${username}\n`)
  await until(() => js('(async () => (await window.oclr.snapshot()).room.members.includes("OtherPlayer"))()'))
  await fill('[name=chat]', 'Oth')
  await js(`(() => { const e = document.querySelector('[name=chat]'); e.focus(); e.setSelectionRange(3,3); e.dispatchEvent(new KeyboardEvent('keydown', { key:'Tab', bubbles:true, cancelable:true })); })()`)
  await until(() => js('document.querySelector("[name=chat]").value === "OtherPlayer: "'))
  assert.equal(await js('document.querySelector(".query-actions button").disabled'), true)
  peer.write(`:OtherPlayer PRIVMSG ${username} :SYNTHETIC PRIVATE MESSAGE\n`)
  await until(() => js(`Boolean(document.querySelector('button[aria-label="切換至 OtherPlayer"]'))`))
  assert.equal((await js('window.oclr.snapshot()')).room.channel, '#osu')
  await js(`document.querySelector('button[aria-label="切換至 OtherPlayer"]').click()`)
  await until(() => js('document.querySelector(".message-area").textContent.includes("SYNTHETIC PRIVATE MESSAGE")'))
  await delay(1100)
  await fill('[name=chat]', 'SYNTHETIC PRIVATE REPLY')
  await js('document.querySelector(".composer button[type=submit]").click()')
  await until(() => sent.includes('PRIVMSG OtherPlayer :SYNTHETIC PRIVATE REPLY'))
  fs.writeFileSync(path.join(output, 'workspace-private-synthetic.png'), (await capture()).toPNG())
  // Create through the real renderer/preload/Main and a local synthetic Bancho reply.
  await delay(1100)
  await js('document.querySelector(".new-room-button").click()')
  await until(() => js('Boolean(document.querySelector("input[name=matchName]"))'))
  await fill('input[name=matchName]', 'OCLR: (甲) vs (乙)')
  assert.equal(await js('document.querySelector(".create-room-form button[type=submit]").disabled'), true)
  assert.equal((await js('window.oclr.createRoom({name:"injection\\nQUIT",requestId:"stale",reviewed:true})')).ok, false)
  await js('document.querySelector("input[name=reviewedCreation]").click()')
  await until(() => js('!document.querySelector(".create-room-form button[type=submit]").disabled'))
  window.setSize(900, 640)
  await delay(250)
  fs.writeFileSync(path.join(output, 'workspace-create-form-synthetic.png'), (await capture()).toPNG())
  const createRequest = (await js('window.oclr.snapshot()')).creation.requestId
  await js('document.querySelector(".create-room-form button[type=submit]").click()')
  await until(() => js('(async () => { const s = await window.oclr.snapshot(); return s.room?.id === 900000003 && s.room.referee === "listed" && s.room.binding === "verified" })()'))
  await until(() => js('!document.querySelector(".create-room-form")'))
  assert.equal(sent.filter(line => line === 'PRIVMSG BanchoBot :!mp make OCLR: (甲) vs (乙)').length, 1)
  assert.equal((await js(`window.oclr.createRoom(${JSON.stringify({ name: 'OCLR: (甲) vs (乙)', reviewed: true, requestId: createRequest })})`)).ok, false)
  assert.equal((await js('window.oclr.snapshot()')).creation.status, 'created')
  assert.equal(await js('document.querySelector(".composer").getBoundingClientRect().bottom <= innerHeight'), true)
  await delay(300)
  fs.writeFileSync(path.join(output, 'workspace-created-synthetic.png'), (await capture()).toPNG())
  peer.write(':BanchoBot PRIVMSG #osu :The match has finished!\n:Player PRIVMSG #mp_900000003 :The match has finished!\n:BanchoBot PRIVMSG #mp_900000003 :The match has finished!\n')
  await until(() => notifications.length > 1)
  assert.deepEqual(notifications.slice(1), [{ title: '本局比賽已結束', body: '#mp_900000003' }])
  assert.ok(!sent.some(line => /!mp (?:start|close|abort)/.test(line)))
  await delay(300)
  fs.writeFileSync(path.join(output, 'workspace-synthetic.png'), (await capture()).toPNG())
  assert.ok(!JSON.stringify(await js('window.oclr.snapshot()')).includes('SYNTHETIC_PASSWORD_ONLY'))
  await js(`document.querySelector('nav [data-page="workbench"]').click()`)
  await until(() => js('Boolean(document.querySelector(".connected-panel"))'))
  await until(() => js('Boolean(document.querySelector(".account-avatar img")?.naturalWidth)'))
  assert.equal(await js('document.querySelector(".account-avatar img").src.startsWith("data:image/png;base64,")'), true)
  assert.equal(await js('document.querySelector(".account-avatar").getBoundingClientRect().width'), 48)
  assert.equal(await js('document.querySelector(".sidebar-footer .logout-button").getBoundingClientRect().bottom < innerHeight'), true)
  const avatarTransport = require('./mock-avatar-fetch.cjs'), avatarRequests = avatarTransport.requests.length
  assert.equal(fs.readdirSync(path.join(app.getPath('userData'), 'avatar-cache')).some(name => /^[a-f0-9]{64}\.json$/.test(name)), true)
  assert.deepEqual(await js('Array.from(document.querySelectorAll(".logout-button")).map(b => [b.getAttribute("aria-label"), b.textContent.trim(), Boolean(b.querySelector("svg"))])'), [['登出 IRC', '', true]])
  await js('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  fs.writeFileSync(path.join(output, 'logout-icons-synthetic.png'), (await capture()).toPNG())
  await js('document.querySelector(".sidebar-footer .logout-button").click()')
  await until(() => js('Boolean(document.querySelector("input[name=password]"))'))
  assert.equal(await js('document.querySelector("input[name=password]").value'), '')
  assert.equal((await js('window.oclr.snapshot()')).connection, 'offline')
  assert.deepEqual(await js('window.oclr.avatar.snapshot()'), { username: '', dataUrl: null })
  avatarTransport.setAvailable(false)
  await js('window.oclr.login({username:"SyntheticRef",password:"SYNTHETIC_PASSWORD_ONLY"})')
  await until(() => js('(async () => Boolean((await window.oclr.avatar.snapshot()).dataUrl))()'))
  assert.equal(avatarTransport.requests.length, avatarRequests)
  // Wait for this cached login to reach the renderer before changing accounts.
  // Main IPC can complete before the connected panel is rendered.
  await until(() => js('document.querySelector(".sidebar-footer")?.getAttribute("aria-label")==="SyntheticRef · 已連線" && Boolean(document.querySelector(".connected-panel"))'))
  await js('document.querySelector(".sidebar-footer .logout-button").click()')
  await until(() => js('Boolean(document.querySelector("input[name=password]")) && document.querySelector(".sidebar-footer")?.getAttribute("aria-label")==="osu! IRC · 未連線"'))
  await js('window.oclr.login({username:"OtherSynthetic",password:"SYNTHETIC_PASSWORD_ONLY"})')
  await until(() => js('(async () => { const s=await window.oclr.snapshot(); return s.connection==="online" && s.username==="OtherSynthetic" })()'))
  await until(() => js('Boolean(document.querySelector(".referee-workbench .connected-panel"))'))
  await until(() => js('document.querySelector(".account-avatar")?.textContent === "O"'))
  assert.equal(await js('Boolean(document.querySelector(".account-avatar img"))'), false)
  await js('window.oclr.logout()')
  assert.deepEqual(errors, [])
  const report = { evidence: 'synthetic-desktop-ui', platform: process.platform, arch: process.arch,
    electron: process.versions.electron, recordedAt: new Date().toISOString(),
    passed: ['renderer and sandboxed preload loaded', 'form login to local fake IRC stays on the referee workbench until chat is opened', 'LF-only settings binding', 'split-line referee membership', 'plain chat sent label without delivery receipt', 'synthetic IME Enter guard', 'typed MP command sent once with execution unconfirmed, Shift+Enter multiline drafts and Enter sending, control characters and unsafe links blocked', 'safe external link and escaped HTML', '1000 retained rows with under 100 DOM rows', 'incoming messages preserve history position and new outgoing messages jump to latest', 'ready and finish notifications require BanchoBot in a match room', '900x640 composer visible', 'multiple room tabs and unread mention routing', 'renderer reload preserves connection and tabs', 'leave sends PART not mp close', 'socket reconnect renews epoch and settings/listrefs without chat replay', 'complete map/mods snapshot after recovery', 'powerMonitor suspend/resume restores reads', 'kick disables room actions', 'generic channel UI with NAMES Tab completion', 'private inbox preserves selection and sends fixed-target reply', 'create form requires explicit existing-room review', 'make confirmation joins actual MP and queries settings/listrefs', 'old create request cannot be submitted twice', 'created room composer visible at 900x640', 'single sidebar IRC logout and secret clearing', 'osu avatar rendered at 900x640, disk cache reused offline and other-account letter fallback', 'no renderer console errors'],
    sent, limitation: 'Local fake server only; no live account credentials, no OCLR OAuth, no Windows/Linux verification; synthetic composition event is not a real IME test.' }
  fs.writeFileSync(path.join(output, 'ui-smoke-recovery.json'), JSON.stringify(report, null, 2) + '\n')
  fs.writeFileSync(path.join(output, 'ui-smoke-creation.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
  app.exit(0)
}
main().catch(error => { console.error(error.stack); app.exit(1) })
