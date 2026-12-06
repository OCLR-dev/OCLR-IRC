import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import { IrcSession } from '../src/main/irc.ts'
import { Lines } from '../src/main/protocol.ts'
import { chatLines } from '../src/shared/chat.ts'

async function until(check: () => boolean) {
  for (let i = 0; i < 300; i++) { if (check()) return; await new Promise(r => setTimeout(r, 5)) }
  throw new Error('Synthetic chat condition timed out')
}
async function fixture() {
  const sockets = new Set<net.Socket>(), sent: {line: string; time: number}[] = []
  let peer: net.Socket
  let after: ((line: string) => void) | undefined
  const server = net.createServer(socket => {
    peer = socket
    sockets.add(socket); socket.on('close', () => sockets.delete(socket))
    const parser = new Lines()
    socket.on('data', data => { for (const line of parser.feed(data)) {
      sent.push({line, time: Date.now()})
      if (line.startsWith('USER ')) socket.write(':server 001 Example :Welcome\n')
      if (line.startsWith('JOIN ')) socket.write(`:Example!x JOIN :${line.slice(5)}\n`)
      if (line.endsWith(':!mp settings')) socket.write(':BanchoBot PRIVMSG #mp_9 :Room name: Synthetic, History: https://osu.ppy.sh/mp/9\n:BanchoBot PRIVMSG #mp_9 :Beatmap: https://osu.ppy.sh/b/75 Synthetic map\n:BanchoBot PRIVMSG #mp_9 :Team mode: TeamVs, Win condition: ScoreV2\n:BanchoBot PRIVMSG #mp_9 :Active mods: None\n:BanchoBot PRIVMSG #mp_9 :Players: 0\n')
      if (line.endsWith(':!mp listrefs')) socket.write(':BanchoBot PRIVMSG #mp_9 :Match referees: Example\n')
      after?.(line)
    } })
  })
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r))
  const session = new IrcSession(() => net.createConnection({host:'127.0.0.1', port:(server.address() as net.AddressInfo).port}), {floodMs:30, queryMs:100, retryBaseMs:20, loginMs:1000})
  session.login({username:'Example', password:'SYNTHETIC_ONLY'})
  await until(() => session.state.connection === 'online')
  session.join('9')
  await until(() => session.state.room?.referee === 'listed' && !session.state.pending)
  return {session, sent, peer: () => peer, target: () => ({roomId:9, roomEpoch:session.state.rooms.find(r => r.id === 9)!.epoch}), onLine(fn: (line: string) => void) {after=fn}, async close() {session.logout(); for (const socket of sockets) socket.destroy(); await new Promise<void>(r => server.close(() => r()))}}
}

test('chat commands and multiline drafts validate every line before creating any IRC frames', () => {
  assert.deepEqual(chatLines('!mp map 3645174 0\r\n!mp mods HD\n\nready', '#mp_9'), ['!mp map 3645174 0','!mp mods HD','ready'])
  assert.deepEqual(chatLines('hello\nQUIT', '#mp_9'), ['hello','QUIT'])
  for (const text of ['hello\n\x00QUIT','hello\n\t!mp close','\x01ACTION x\x01','a\n'+'測'.repeat(200),Array(11).fill('hello').join('\n'),'x'.repeat(6001)]) assert.throws(() => chatLines(text, '#mp_9'))
})

test('only correlated query replies share a display row, with interleaved chat and errors kept in order', async () => {
  const f = await fixture()
  try {
    await until(() => f.session.state.room?.referee === 'listed' && !f.session.state.pending)
    f.peer().pause()
    f.session.requestQuery({ ...f.target(), kind: 'settings' })
    await until(() => f.session.state.pending === 'settings')
    const start = f.session.state.messages.length
    f.peer().write([
      ':BanchoBot PRIVMSG #mp_9 :Room name: Synthetic, History: https://osu.ppy.sh/mp/9',
      ':BanchoBot PRIVMSG #mp_9 :Beatmap: https://osu.ppy.sh/b/75 Synthetic map',
      ':Player PRIVMSG #mp_9 :Active mods: HD',
      ':BanchoBot PRIVMSG #mp_9 :Team mode: TeamVs, Win condition: ScoreV2',
      ':BanchoBot PRIVMSG #mp_9 :Active mods: None',
      ':BanchoBot PRIVMSG #mp_9 :Query warning!',
      ':BanchoBot PRIVMSG #mp_9 :Players: 0',
      ':BanchoBot PRIVMSG #mp_9 :All players are ready!'
    ].join('\n') + '\n')
    await until(() => f.session.state.messages.at(-1)?.text === 'All players are ready!')
    const messages = f.session.state.messages.slice(start)
    const first = messages[0].rowIndex
    assert.deepEqual(messages.map(message => [message.rowIndex - first, message.queryReply]), [
      [0, 'settings'], [0, 'settings'], [1, undefined], [2, 'settings'], [2, 'settings'],
      [3, undefined], [4, 'settings'], [5, undefined]
    ])
    const dropped = start + 1
    const added = 1000 - f.session.state.messages.length + dropped
    f.peer().write(Array.from({ length: added }, (_, i) => `:Player PRIVMSG #mp_9 :retained ${i}\n`).join(''))
    await until(() => f.session.state.messages.at(-1)?.text === `retained ${added - 1}`)
    assert.equal(f.session.state.messages[0].id, messages[1].id)
    assert.equal(f.session.state.messageStartIndex, dropped + 1)
    assert.equal(f.session.state.foldedMessageStartIndex, first)
  } finally { await f.close() }
})

test('typed MP commands and multiline content are sent once to the fixed room with shared flood control', async () => {
  const f = await fixture()
  try {
    const overrides: unknown[]=[]
    f.session.on('manual-command', target=>overrides.push(target))
    const result = await f.session.chatBatch({...f.target(),text:'!mp map 3645174 0\r\nready\nQUIT'})
    assert.deepEqual(overrides,[f.target()])
    assert.equal(result.ok,true)
    await until(() => f.sent.some(s => s.line.endsWith(':QUIT')))
    const messages = f.sent.filter(s => /:(?:!mp map 3645174 0|ready|QUIT)$/.test(s.line))
    assert.deepEqual(messages.map(s => s.line),['PRIVMSG #mp_9 :!mp map 3645174 0','PRIVMSG #mp_9 :ready','PRIVMSG #mp_9 :QUIT'])
    assert.ok(messages.slice(1).every((s,i) => s.time-messages[i].time >= 25))
    assert.equal(f.sent.some(s => s.line==='QUIT'),false)
    assert.equal(f.session.state.messages.find(m => m.text==='!mp map 3645174 0')?.delivery,'unconfirmed')
    assert.equal(f.session.state.messages.find(m => m.text==='ready')?.delivery,'sent')
    const before=f.sent.length
    await assert.rejects(f.session.chatBatch({...f.target(),text:'valid\n'+'測'.repeat(200)}))
    assert.equal(f.sent.slice(before).some(s => s.line.endsWith(':valid')),false)
  } finally {await f.close()}
})

test('typed !mp set checks every requested setting and only accepts BanchoBot in the same room', async () => {
  const f = await fixture()
  try {
    const command = '!mp set 2 3 16'
    const reply = 'Changed match settings to 16 slots, TeamVs, ScoreV2'
    assert.equal((await f.session.chatBatch({ ...f.target(), text: command })).ok, true)
    const row = () => f.session.state.messages.find(message => message.kind === 'self' && message.text === command)!
    const id = row().id
    f.peer().write([
      `:Player PRIVMSG #mp_9 :${reply}`,
      `:BanchoBot PRIVMSG #mp_10 :${reply}`,
      ':BanchoBot PRIVMSG #mp_9 :Changed match settings to TeamVs, ScoreV2',
      ':BanchoBot PRIVMSG #mp_9 :Changed match settings to 8 slots, TeamVs, ScoreV2',
      ':BanchoBot PRIVMSG #mp_9 :Changed match settings to 16 slots, HeadToHead, ScoreV2',
      ':BanchoBot PRIVMSG #mp_9 :Changed match settings to 16 slots, TeamVs, Score',
      ':Player PRIVMSG #mp_9 :negative replies processed'
    ].join('\n') + '\n')
    await until(() => f.session.state.messages.some(message => message.text === 'negative replies processed'))
    assert.equal(row().delivery, 'unconfirmed')

    f.peer().write(`:BanchoBot PRIVMSG #mp_9 :${reply}\n`)
    await until(() => f.session.state.messages.some(message => message.kind === 'bot' && message.text === reply))
    assert.equal(row().id, id)
    assert.equal(row().delivery, 'observed')
    assert.equal(f.sent.filter(message => message.line === `PRIVMSG #mp_9 :${command}`).length, 1)
  } finally { await f.close() }
})

test('website relay updates the original !mp set row from the BanchoBot reply', async () => {
  const f = await fixture()
  try {
    const target = f.target()
    const command = '!mp set 2 3 16'
    const reply = 'Changed match settings to 16 slots, TeamVs, ScoreV2'
    await until(() => f.session.relayReady(target, command))
    f.session.relaySend({...target, text: command})
    const row = () => f.session.state.messages.find(message => message.kind === 'self' && message.text === command)
    assert.equal(row()?.delivery, 'unconfirmed')
    assert.equal(row()?.source, 'auto')
    f.peer().write(`:BanchoBot PRIVMSG #mp_9 :${reply}\n`)
    await until(() => f.session.state.messages.some(message => message.kind === 'bot' && message.text === reply))
    assert.equal(row()?.delivery, 'observed')
    assert.equal(f.sent.some(message => message.line.endsWith(':!mp settings')), false)
  } finally { await f.close() }
})

test('typed !mp addref and !mp invite check the named recipient without inferring player arrival', async () => {
  const f = await fixture()
  try {
    const addref = '!mp addref Synthetic_Ref'
    const invite = '!mp invite SyntheticPlayer'
    const inviteUid = '!mp invite #123456'
    assert.equal((await f.session.chatBatch({ ...f.target(), text: [addref, invite, inviteUid].join('\n') })).ok, true)
    const delivery = (command: string) => f.session.state.messages.find(message => message.kind === 'self' && message.text === command)?.delivery
    f.peer().write([
      ':BanchoBot PRIVMSG #mp_9 :Added Different Ref to the match referees',
      ':BanchoBot PRIVMSG #mp_9 :Invited DifferentPlayer to the room'
    ].join('\n') + '\n')
    await until(() => f.session.state.messages.some(message => message.text === 'Invited DifferentPlayer to the room'))
    assert.deepEqual([delivery(addref), delivery(invite), delivery(inviteUid)], ['unconfirmed', 'unconfirmed', 'unconfirmed'])

    f.peer().write([
      ':BanchoBot PRIVMSG #mp_9 :Invited SyntheticPlayer to the room',
      ':BanchoBot PRIVMSG #mp_9 :Added Synthetic Ref to the match referees'
    ].join('\n') + '\n')
    await until(() => f.session.state.messages.some(message => message.text === 'Added Synthetic Ref to the match referees'))
    assert.deepEqual([delivery(addref), delivery(invite), delivery(inviteUid)], ['observed', 'observed', 'unconfirmed'])
    assert.equal(f.session.state.room?.slots.length, 0)
  } finally { await f.close() }
})

test('typed !mp timer verifies the requested duration even when BanchoBot cancels the old timer first', async () => {
  const f = await fixture()
  try {
    const examples = [[60, '1 minute'], [90, '1 minute and 30 seconds'], [120, '2 minutes']] as const
    for (const [seconds, duration] of examples) {
      const command = `!mp timer ${seconds}`
      const reply = `Countdown ends in ${duration}`
      assert.equal((await f.session.chatBatch({ ...f.target(), text: command })).ok, true)
      const delivery = () => f.session.state.messages.find(message => message.kind === 'self' && message.text === command)?.delivery
      const before = f.session.state.messages.length
      f.peer().write([
        ':BanchoBot PRIVMSG #mp_9 :Countdown aborted',
        ':BanchoBot PRIVMSG #mp_9 :Countdown ends in 30 seconds',
        `:BanchoBot PRIVMSG #mp_9 :Match starts in ${duration}`
      ].join('\n') + '\n')
      await until(() => f.session.state.messages.slice(before).some(message => message.text === `Match starts in ${duration}`))
      assert.equal(delivery(), 'unconfirmed')

      f.peer().write(`:BanchoBot PRIVMSG #mp_9 :${reply}\n`)
      await until(() => f.session.state.messages.some(message => message.text === reply))
      assert.equal(delivery(), 'observed')
      assert.equal(f.sent.filter(message => message.line === `PRIVMSG #mp_9 :${command}`).length, 1)
    }
  } finally { await f.close() }
})

test('typed !mp map and !mp mods verify the beatmap ID, full Mods and FreeMod status', async () => {
  const f = await fixture()
  try {
    const map = '!mp map 2442178 0'
    const commands = [map, '!mp mods NF HD', '!mp mods NF DT', '!mp mods NF HR', '!mp mods NF', '!mp mods NF Freemod']
    assert.equal((await f.session.chatBatch({ ...f.target(), text: commands.join('\n') })).ok, true)
    const delivery = (command: string) => f.session.state.messages.find(message => message.kind === 'self' && message.text === command)?.delivery
    f.peer().write([
      ':BanchoBot PRIVMSG #mp_9 :Changed beatmap to https://osu.ppy.sh/b/1 Synthetic title https://osu.ppy.sh/b/2442178',
      ':BanchoBot PRIVMSG #mp_9 :Enabled Hidden, disabled FreeMod',
      ':BanchoBot PRIVMSG #mp_9 :Enabled NoFail, DoubleTime, enabled FreeMod',
      ':BanchoBot PRIVMSG #mp_9 :Enabled HardRock, disabled FreeMod',
      ':BanchoBot PRIVMSG #mp_9 :Disabled all mods, disabled FreeMod'
    ].join('\n') + '\n')
    await until(() => f.session.state.messages.some(message => message.text === 'Disabled all mods, disabled FreeMod'))
    assert.deepEqual(commands.map(delivery), commands.map(() => 'unconfirmed'))

    f.peer().write([
      ':BanchoBot PRIVMSG #mp_9 :Changed beatmap to https://osu.ppy.sh/b/2442178 Synthetic title',
      ':BanchoBot PRIVMSG #mp_9 :Disabled all mods, enabled FreeMod',
      ':BanchoBot PRIVMSG #mp_9 :Enabled NoFail, disabled FreeMod',
      ':BanchoBot PRIVMSG #mp_9 :Enabled NoFail, HardRock, disabled FreeMod',
      ':BanchoBot PRIVMSG #mp_9 :Enabled NoFail, DoubleTime, disabled FreeMod',
      ':BanchoBot PRIVMSG #mp_9 :Enabled NoFail, Hidden, disabled FreeMod'
    ].join('\n') + '\n')
    await until(() => f.session.state.messages.some(message => message.text === 'Enabled NoFail, Hidden, disabled FreeMod'))
    assert.deepEqual(commands.map(delivery), commands.map(() => 'observed'))
  } finally { await f.close() }
})

test('typed !mp start and !mp abort distinguish the start countdown from match lifecycle events', async () => {
  const f = await fixture()
  try {
    const delayed = '!mp start 10'
    const immediate = '!mp start'
    assert.equal((await f.session.chatBatch({ ...f.target(), text: [delayed, immediate].join('\n') })).ok, true)
    const delivery = (command: string) => f.session.state.messages.find(message => message.kind === 'self' && message.text === command)?.delivery
    f.peer().write([
      ':BanchoBot PRIVMSG #mp_9 :Countdown aborted',
      ':BanchoBot PRIVMSG #mp_9 :Match starts in 5 seconds',
      ':BanchoBot PRIVMSG #mp_9 :Countdown ends in 10 seconds'
    ].join('\n') + '\n')
    await until(() => f.session.state.messages.some(message => message.text === 'Countdown ends in 10 seconds'))
    assert.deepEqual([delivery(delayed), delivery(immediate)], ['unconfirmed', 'unconfirmed'])

    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Match starts in 10 seconds\n')
    await until(() => f.session.state.messages.some(message => message.text === 'Match starts in 10 seconds'))
    assert.deepEqual([delivery(delayed), delivery(immediate)], ['observed', 'unconfirmed'])
    assert.notEqual(f.session.state.room?.phase, 'playing')

    f.peer().write(':BanchoBot PRIVMSG #mp_9 :The match has started!\n')
    await until(() => f.session.state.room?.phase === 'playing')
    assert.equal(delivery(immediate), 'observed')

    const abort = '!mp abort'
    assert.equal((await f.session.chatBatch({ ...f.target(), text: abort })).ok, true)
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Aborted the match start timer\n')
    await until(() => f.session.state.messages.some(message => message.text === 'Aborted the match start timer'))
    assert.equal(delivery(abort), 'unconfirmed')
    assert.equal(f.session.state.room?.phase, 'playing')

    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Aborted the match\n')
    await until(() => f.session.state.room?.phase === 'idle')
    assert.equal(delivery(abort), 'observed')
  } finally { await f.close() }
})

test('ambiguous and late BanchoBot replies leave typed commands unconfirmed', async () => {
  const f = await fixture()
  try {
    const set = '!mp set 2 3 16'
    const invite = '!mp invite SyntheticPlayer'
    assert.equal((await f.session.chatBatch({ ...f.target(), text: [set, set, invite].join('\n') })).ok, true)
    const settingsReply = 'Changed match settings to 16 slots, TeamVs, ScoreV2'
    f.peer().write(`:BanchoBot PRIVMSG #mp_9 :${settingsReply}\n`)
    await until(() => f.session.state.messages.some(message => message.text === settingsReply))
    assert.deepEqual(f.session.state.messages.filter(message => message.text === set).map(message => message.delivery), ['unconfirmed', 'unconfirmed'])

    const now = performance.now.bind(performance)
    const clock = mock.method(performance, 'now', () => now() + 15000)
    try {
      const inviteReply = 'Invited SyntheticPlayer to the room'
      f.peer().write(`:BanchoBot PRIVMSG #mp_9 :${inviteReply}\n`)
      await until(() => f.session.state.messages.some(message => message.text === inviteReply))
      assert.equal(f.session.state.messages.find(message => message.text === invite)?.delivery, 'unconfirmed')
    } finally { clock.mock.restore() }
  } finally { await f.close() }
})

test('a BanchoBot reply after reconnect leaves the previous !mp set row unconfirmed', async () => {
  const f = await fixture()
  try {
    const command = '!mp set 2 3 16'
    const epoch = f.target().roomEpoch
    assert.equal((await f.session.chatBatch({ ...f.target(), text: command })).ok, true)
    await until(() => f.sent.some(message => message.line === `PRIVMSG #mp_9 :${command}`))
    f.session.suspend()
    f.session.resume()
    await until(() => Boolean(f.session.state.room?.joined && f.target().roomEpoch !== epoch && !f.session.state.pending))
    const reply = 'Changed match settings to 16 slots, TeamVs, ScoreV2'
    f.peer().write(`:BanchoBot PRIVMSG #mp_9 :${reply}\n`)
    await until(() => f.session.state.messages.some(message => message.kind === 'bot' && message.text === reply))
    assert.equal(f.session.state.messages.find(message => message.kind === 'self' && message.text === command)?.delivery, 'unconfirmed')
    assert.equal(f.sent.filter(message => message.line === `PRIVMSG #mp_9 :${command}`).length, 1)
  } finally { await f.close() }
})

test('concurrent submissions are rejected and changing conversation retains only unsent lines', async () => {
  const f=await fixture()
  try {
    f.onLine(line => {if(line.endsWith(':first')) f.session.openConversation({kind:'private',name:'Other'})})
    const batch=f.session.chatBatch({...f.target(),text:'first\nsecond'})
    await assert.rejects(f.session.chatBatch({...f.target(),text:'duplicate'}),/正在傳送/)
    const result=await batch
    assert.equal(result.ok,false);assert.equal(result.remainingText,'second')
    assert.equal(f.sent.some(s => s.line.endsWith(':second') || s.line.endsWith(':duplicate')),false)
  } finally {await f.close()}
})

test('disconnect cancels remaining commands without replay on a new connection', async () => {
  const f=await fixture()
  try {
    f.onLine(line => {if(line.endsWith(':first')) f.session.suspend()})
    const result=await f.session.chatBatch({...f.target(),text:'first\n!mp start 5'})
    assert.equal(result.ok,false);assert.equal(result.remainingText,'!mp start 5')
    f.session.resume()
    await until(() => f.session.state.connection==='online')
    assert.equal(f.sent.some(s => s.line.endsWith(':!mp start 5')),false)
  } finally {await f.close()}
})

test('a transport failure consumes the attempted line as unknown and never retries it', async () => {
  const f=await fixture()
  try {
    const socket=(f.session as unknown as {socket:net.Socket}).socket, original=socket.write
    let attempts=0
    socket.write=(() => {attempts++;throw new Error('Synthetic write failure')}) as typeof socket.write
    const result=await f.session.chatBatch({...f.target(),text:'!mp map 3645174 0\nsecond'})
    socket.write=original
    assert.equal(result.ok,false);assert.equal(result.remainingText,'second');assert.equal(attempts,1)
    assert.equal(f.session.state.messages.at(-1)?.delivery,'unknown')
    assert.equal(f.sent.some(s => s.line.includes(':!mp map 3645174 0')),false)
  } finally {await f.close()}
})


test('join, chat commands, room changes and reconnect never send an automatic settings query', async () => {
  const f=await fixture()
  const count=()=>f.sent.filter(s=>s.line.endsWith(':!mp settings')).length
  const settled=()=>f.session.state.room?.referee==='listed' && !f.session.state.pending
  try {
    assert.equal(count(),0)
    f.session.requestQuery({...f.target(),kind:'settings'})
    await until(()=>count()===1 && f.session.state.room?.syncState==='complete')
    assert.equal((await f.session.chatBatch({...f.target(),text:'!mp map 75'})).ok,true)
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Changed beatmap to https://osu.ppy.sh/b/75 Synthetic\n:BanchoBot PRIVMSG #mp_9 :Player joined in slot 1\n:BanchoBot PRIVMSG #mp_9 :The match has started!\n')
    await until(()=>f.session.state.room?.phase==='playing')
    assert.equal(f.session.state.room?.syncState,'stale')
    f.session.suspend()
    f.session.resume()
    await until(settled)
    assert.equal(count(),1)
    assert.equal(f.sent.filter(s=>s.line.endsWith(':!mp listrefs')).length,2,'referee discovery runs once per join')
  } finally {await f.close()}
})

test('typed settings refresh the room with one request and one chat echo', async () => {
  const f=await fixture()
  try {
    await until(()=>f.session.state.room?.referee==='listed' && !f.session.state.pending)
    f.session.requestQuery({...f.target(),kind:'settings'})
    await until(()=>f.session.relayReady(f.target(),'!mp map 3645174'))
    const preview=f.session.previewMp({...f.target(),intent:{kind:'map',beatmapId:'3645174'}})
    const reads=f.sent.filter(s=>s.line.endsWith(':!mp settings')).length
    await new Promise(r=>setTimeout(r,350))
    assert.equal(f.sent.filter(s=>s.line.endsWith(':!mp settings')).length,reads)
    f.session.executeMp({...f.target(),token:preview.token,reviewed:true})
    await until(()=>f.sent.some(s=>s.line.endsWith(':!mp map 3645174')))
    await until(()=>f.session.state.room?.referee==='listed' && !f.session.state.pending)
    const before=f.sent.filter(s=>s.line.endsWith(':!mp settings')).length
    const echoes=f.session.state.messages.filter(m=>m.text==='!mp settings').length
    assert.equal((await f.session.chatBatch({...f.target(),text:'!mp settings'})).ok,true)
    assert.equal(f.session.state.messages.filter(m=>m.text==='!mp settings').length,echoes+1,'typed reads have only one local echo')
    await until(()=>f.session.state.room?.binding==='verified' && !f.session.state.pending)
    assert.equal(f.sent.filter(s=>s.line.endsWith(':!mp settings')).length,before+1)
  } finally {await f.close()}
})


test('explicit reads queue behind shared flood control without dropping the request', async () => {
  const f=await fixture()
  try {
    await f.session.chatBatch({...f.target(),text:'hello'})
    f.session.requestQuery({...f.target(),kind:'settings'})
    await until(()=>f.sent.some(s=>s.line.endsWith(':!mp settings')) && f.session.state.room?.binding==='verified' && !f.session.state.pending)
    assert.equal(f.sent.filter(s=>s.line.endsWith(':!mp settings')).length,1)
    assert.throws(()=>f.session.requestQuery({...f.target(),roomEpoch:-1,kind:'settings'}))
    assert.throws(()=>f.session.requestQuery({...f.target(),kind:'start'}))
  } finally {await f.close()}
})


test('preparing a preview waits for an explicit settings read without starting one', async () => {
  const f=await fixture()
  const count=()=>f.sent.filter(s=>s.line.endsWith(':!mp settings')).length
  try {
    await Promise.all([f.session.prepareObservation(f.target()), f.session.prepareObservation(f.target())])
    assert.equal(count(),0)
    assert.throws(()=>f.session.previewMp({...f.target(),intent:{kind:'map',beatmapId:'456'}}))
    f.session.requestQuery({...f.target(),kind:'settings'})
    await f.session.prepareObservation(f.target())
    assert.ok(f.session.previewMp({...f.target(),intent:{kind:'map',beatmapId:'456'}}).token)
    assert.equal(count(),1)
  } finally {await f.close()}
})

test('a missing settings response stops after one attempt and requires a new explicit demand', async () => {
  const f=await fixture()
  try {
    await until(()=>f.session.state.room?.referee==='listed' && !f.session.state.pending)
    // Room 10 deliberately has no valid settings response from this room-9 fixture.
    f.session.join('10')
    await until(()=>Boolean(f.session.state.room?.joined))
    f.session.requestQuery({roomId:10,roomEpoch:f.session.state.room!.epoch,kind:'settings'})
    await until(()=>f.sent.some(s=>s.line==='PRIVMSG #mp_10 :!mp settings'))
    await until(()=>Boolean(f.session.state.error) && !f.session.state.pending)
    await new Promise(r=>setTimeout(r,500))
    assert.equal(f.sent.filter(s=>s.line==='PRIVMSG #mp_10 :!mp settings').length,1)
    assert.notEqual(f.session.state.room?.syncState,'complete')
  } finally {await f.close()}
})


test('room changes during a query discard the obsolete snapshot until the next manual read', async () => {
  const f=await fixture()
  const count=()=>f.sent.filter(s=>s.line.endsWith(':!mp settings')).length
  try {
    // Server-side pause keeps the next settings request in flight.
    f.peer().pause()
    await f.session.prepareObservation(f.target())
    f.session.requestQuery({...f.target(),kind:'settings'})
    await until(()=>f.session.state.pending==='settings')
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Player joined in slot 1\n')
    await until(()=>f.session.state.room?.syncState==='stale' && !f.session.state.pending)
    f.peer().resume()
    await until(()=>f.session.state.messages.some(message=>message.text==='Players: 0'))
    assert.equal(count(),1)
    assert.equal(f.session.state.room?.syncState,'stale')
    f.session.requestQuery({...f.target(),kind:'settings'})
    await until(()=>count()===2 && f.session.state.room?.syncState==='complete' && !f.session.state.pending)
  } finally {await f.close()}
})


test('referee discovery survives operations and time; settings refreshes never repeat listrefs', async () => {
  const f=await fixture()
  const count=(kind:string)=>f.sent.filter(s=>s.line.endsWith(':!mp '+kind)).length
  try {
    await until(()=>count('listrefs')===1 && f.session.state.room?.referee==='listed' && !f.session.state.pending)
    f.session.requestQuery({...f.target(),kind:'settings'})
    await until(()=>f.session.relayReady(f.target(),'!mp timer 30'))
    const now=performance.now.bind(performance)
    const clock=mock.method(performance,'now',()=>now()+61000)
    try {
      await f.session.prepareObservation(f.target())
      assert.equal(count('listrefs'),1,'elapsed time does not invalidate room-scoped referee discovery')
      f.session.relaySend({...f.target(),text:'!mp map 75'})
      assert.equal(f.session.state.room?.referee,'listed')
      assert.equal(count('listrefs'),1)
      await f.session.prepareObservation(f.target())
      assert.equal(count('settings'),1)
    } finally {clock.mock.restore()}
    f.session.requestQuery({...f.target(),kind:'listrefs'})
    await until(()=>count('listrefs')===2 && f.session.state.room?.referee==='listed' && !f.session.state.pending)
    f.session.suspend()
    assert.equal(f.session.state.room?.referee,'unknown','disconnect clears room-scoped referee discovery')
  } finally {await f.close()}
})
