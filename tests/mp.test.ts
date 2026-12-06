import { test } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import { IrcSession } from '../src/main/irc.ts'
import { Lines } from '../src/main/protocol.ts'
import { mpCommand } from '../src/shared/mp-command.ts'
import { remainingMatchSeconds } from '../src/shared/match-time.ts'
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
async function until(fn: () => boolean) { for (let i = 0; i < 200; i++) { if (fn()) return; await delay(10) }; throw new Error('Timed out') }
async function fixture(empty: boolean | 'no-mods' = false, durationLookup: (id: number) => Promise<number | null> = async () => null, settingsLines = (lines: string[]) => lines) {
  const sent: string[] = [], sockets = new Set<net.Socket>()
  let peer: net.Socket
  const server = net.createServer(socket => {
    peer = socket; sockets.add(socket); socket.on('close', () => sockets.delete(socket))
    const parser = new Lines()
    socket.on('data', chunk => { for (const line of parser.feed(chunk)) {
      sent.push(line)
      if (line.startsWith('USER ')) socket.write(':server 001 Example :welcome\n')
      if (line.startsWith('JOIN ')) socket.write(`:server 366 Example ${line.slice(5)} :End\n`)
      const channel = line.split(' ')[1]
      if (line.endsWith(':!mp settings')) socket.write(settingsLines([
        `Room name: Synthetic, History: https://osu.ppy.sh/mp/${channel.slice(4)}`,
        ...(empty === true ? ['Team mode: TeamVs, Win condition: ScoreV2', 'Players: 0'] : ['Beatmap: https://osu.ppy.sh/b/123 Synthetic', 'Team mode: TeamVs, Win condition: ScoreV2',
        ...(empty === 'no-mods' ? [] : ['Active mods: None']), 'Players: 1', 'Slot 1 Ready https://osu.ppy.sh/u/101 Synthetic [Host / Team Red]'])
      ]).map(body => `:BanchoBot PRIVMSG ${channel} :${body}\n`).join(''))
      if (line.endsWith(':!mp listrefs')) socket.write(`:BanchoBot PRIVMSG ${channel} :Match referees: Example\n`)
    } })
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const session = new IrcSession(() => net.createConnection({ host: '127.0.0.1', port: (server.address() as net.AddressInfo).port }), { floodMs: 15, retryBaseMs: 30 }, durationLookup)
  session.login({ username: 'Example', password: 'SYNTHETIC_ONLY' })
  await until(() => session.state.connection === 'online')
  const target = () => ({ roomId: session.state.room!.id, roomEpoch: session.state.room!.epoch })
  session.join('9'); await until(() => Boolean(session.state.room?.joined))
  async function refresh() {
    for (const kind of ['settings', 'listrefs']) {
      const before=sent.filter(line=>line.endsWith(':!mp '+kind)).length
      const reading=session.state.pending===kind
      session.requestQuery({...target(),kind})
      if (!reading) await until(()=>sent.filter(line=>line.endsWith(':!mp '+kind)).length>before)
      await until(()=>!session.state.pending)
    }
    await until(()=>session.relayReady(target(),'!mp timer 30'))
  }

  return { session, sent, target, refresh, peer: () => peer, async close() { session.logout(); for (const socket of sockets) socket.destroy(); await new Promise<void>(resolve => server.close(() => resolve())) } }
}

test('manual mp builder rejects injection, invalid IDs, unknown mods and conflicts', () => {
  assert.equal(mpCommand({ kind: 'map', beatmapId: '123' }), '!mp map 123')
  assert.equal(mpCommand({ kind: 'mods', mods: [] }), '!mp mods None')
  assert.equal(mpCommand({ kind: 'mods', mods: ['HR', 'HD'] }), '!mp mods HD HR')
  assert.equal(mpCommand({ kind: 'mods', mods: ['Freemod'] }), '!mp mods Freemod')
  for (const beatmapId of ['0', '-1', '1\n!mp close', '1 0', '9007199254740992', 'https://osu.ppy.sh/b/1', 1]) assert.throws(() => mpCommand({ kind: 'map', beatmapId }))
  for (const mods of [['Unknown'], ['HD', 'HD'], ['DT', 'HT'], ['NC', 'DT'], ['EZ', 'HR'], ['NF', 'PF'], ['SD', 'PF'], ['HD\r\nQUIT'], 'HD']) assert.throws(() => mpCommand({ kind: 'mods', mods }))
  for (const kind of ['close', 'password', 'start\nQUIT']) assert.throws(() => mpCommand({ kind }))
})

test('four manual commands require scoped one-use preview and explicit confirmation; no success inference', async () => {
  const f = await fixture()
  try {
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'start' } }))
    for (const intent of [{ kind: 'map', beatmapId: '456' }, { kind: 'mods', mods: ['HD', 'HR'] }, { kind: 'start' }, { kind: 'abort' }]) {
      await f.refresh()
      const preview = f.session.previewMp({ ...f.target(), intent })
      const before = f.sent.length
      await delay(20); assert.equal(f.sent.length, before, 'preview must not send')
      f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true, command: '!mp close' })
      await until(() => f.sent.includes(`PRIVMSG #mp_9 :${preview.command}`))
      assert.equal(f.session.state.room?.syncState, 'stale')
      assert.equal(f.session.state.room?.referee, 'listed')
      assert.ok(f.session.state.messages.some(m => m.text === preview.command && m.delivery === 'unconfirmed'))
      assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
      assert.throws(() => f.session.previewMp({ ...f.target(), intent }))
      const operation = f.session.state.operations!.records.at(-1)!
      f.session.reviewOperation({ id: operation.id, reviewed: true })
    }
    assert.equal(f.sent.filter(line => /:!mp (?:map|mods|start|abort)(?: |$)/.test(line)).length, 4)
    assert.ok(!f.sent.some(line => line.includes('!mp close')))
  } finally { await f.close() }
})

test('changed snapshots, unchecked confirmation, wrong epoch, room switching and disconnect invalidate previews', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    let preview = f.session.previewMp({ ...f.target(), intent: { kind: 'start' } })
    assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: false }))
    assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
    preview = f.session.previewMp({ ...f.target(), intent: { kind: 'start' } })
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Synthetic room update.\n')
    await until(() => f.session.state.room?.syncState !== 'complete')
    assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
    await until(() => f.session.state.pending === null)
    await f.refresh()
    preview = f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } })
    assert.throws(() => f.session.executeMp({ ...f.target(), roomEpoch: -1, token: preview.token, reviewed: true }))
    preview = f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } })
    f.session.selectRoom(f.target())
    assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
    preview = f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } })
    const oldTarget = f.target()
    f.peer().destroy()
    await until(() => f.session.state.connection !== 'online')
    assert.throws(() => f.session.executeMp({ ...oldTarget, token: preview.token, reviewed: true }))
    await until(() => f.session.state.connection === 'online' && f.session.state.pending === null)
    assert.ok(!f.sent.some(line => /:!mp (?:map|mods|start|abort)(?: |$)/.test(line)))
  } finally { await f.close() }
})

test('freshness, referee permission, empty lobby, active play and send failure gates fail closed', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    // state getter is Main-internal; renderer only receives cloned IPC snapshots.
    const room = f.session.state.room!
    room.referee = 'unknown'; assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'start' } }))
    room.referee = 'listed'; room.observedAt = new Date(Date.now() - 11000).toISOString()
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } }))
    await f.refresh()
    const expiring = f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } })
    ;(f.session as unknown as { mpPreview: { deadline: number } }).mpPreview.deadline = performance.now() - 1
    assert.throws(() => f.session.executeMp({ ...f.target(), token: expiring.token, reviewed: true }))
    room.slots = []; assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'start' } }))
    await f.refresh()
    room.slots[0].status = 'Playing'
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'map', beatmapId: '1' } }))
    const preview = f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } })
    const socket = (f.session as unknown as { socket: net.Socket }).socket
    const originalWrite = socket.write
    socket.write = (() => { throw new Error('Synthetic write failure') }) as typeof socket.write
    assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
    socket.write = originalWrite
    assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
    assert.equal(room.syncState, 'stale')
  } finally { await f.close() }
})

test('website relay uses the existing verified room transport and never accepts raw IRC', async () => {
  const f = await fixture()
  try {
    assert.throws(() => f.session.relaySend({...f.target(), text: '!mp map 456 0'}))
    await f.refresh()
    assert.throws(() => f.session.relaySend({...f.target(), text: '!mp password secret'}))
    f.session.relaySend({...f.target(), text: '!mp map 456 0'})
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp map 456 0'))
    assert.equal(f.sent.filter(line => line.endsWith(':!mp map 456 0')).length, 1)
    assert.ok(f.session.state.messages.some(m => m.text === '!mp map 456 0' && m.delivery === 'unconfirmed'))
    assert.throws(() => f.session.relaySend({...f.target(), roomEpoch: -1, text: '!mp abort'}))
  } finally {await f.close()}
})

test('Main evidence blocks forged complete state and obsolete connection generations', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    const internals = f.session as unknown as { generation: number }
    internals.generation++
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } }))
    internals.generation--
    const room = f.session.state.room!
    const originalEpoch = room.epoch
    room.epoch++
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } }))
    room.epoch = originalEpoch
    assert.ok(f.session.previewMp({ ...f.target(), intent: { kind: 'abort' } }).token)
  } finally { await f.close() }
})
test('observed empty-room format permits map replacement without inferring missing mods', async () => {
  const f = await fixture(true)
  try {
    await f.refresh()
    assert.equal(f.session.state.room!.mods, null)
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'start' } }))
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'mods', mods: [] } }))
    const preview = f.session.previewMp({ ...f.target(), intent: { kind: 'map', beatmapId: '456' } })
    f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true })
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp map 456'))
    assert.equal(f.sent.filter(line => line === 'PRIVMSG #mp_9 :!mp map 456').length, 1)
  } finally { await f.close() }
})
test('explicit mods replacement does not require old mods but start still does', async () => {
  const f = await fixture('no-mods')
  try {
    await f.refresh()
    assert.equal(f.session.state.room!.mods, null)
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'start' } }))
    const preview = f.session.previewMp({ ...f.target(), intent: { kind: 'mods', mods: ['HD'] } })
    f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true })
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp mods HD'))
    assert.equal(f.session.state.room!.mods, null, 'sending must not infer observed effect')
    assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
  } finally { await f.close() }
})
test('a relayed map reply permits the following Mods command without reading settings', async () => {
  const f = await fixture()
  try {
    await until(() => f.session.relayReady(f.target(), '!mp map 456'))
    assert.equal(f.session.state.room?.binding, 'unknown')
    const mods = '!mp mods NF HD'
    f.session.relaySend({ ...f.target(), text: '!mp map 456' })
    assert.equal(f.session.relayBlocked(f.target(), mods), true)
    await until(() => f.session.relayReady(f.target(), mods))
    assert.throws(() => f.session.relaySend({ ...f.target(), text: mods }))
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Changed beatmap to https://osu.ppy.sh/b/456 Synthetic\n')
    await until(() => !f.session.relayBlocked(f.target(), mods))
    f.session.relaySend({ ...f.target(), text: mods })
    await until(() => f.sent.includes(`PRIVMSG #mp_9 :${mods}`))
    assert.equal(f.sent.some(line => line.endsWith(':!mp settings')), false)
  } finally { await f.close() }
})

test('the match card uses scoped Bancho replies and correlates BP and score notices without settings', async () => {
  const beatmapId = 3346896
  const f = await fixture(false, async id => id === beatmapId ? 180000 : null)
  try {
    const target = f.target()
    const notice = '[OCLR BP #16] PICK DT4 | 紅隊 | https://osu.ppy.sh/b/3346896'
    const changedMap = 'Changed beatmap to https://osu.ppy.sh/b/3346896 Synthetic Artist - DT Map'
    const changedMods = 'Enabled NoFail, DoubleTime, disabled FreeMod'
    const room = () => f.session.state.room!
    const bot = (...lines: string[]) => f.peer().write(lines.map(text => `:BanchoBot PRIVMSG #mp_9 :${text}\n`).join(''))
    f.peer().write(`:Player PRIVMSG #mp_9 :${notice}\n:Player PRIVMSG #mp_9 :${changedMap}\n:BanchoBot PRIVMSG #mp_10 :${changedMods}\n`)
    await until(() => f.session.state.messages.some(message => message.text === changedMap))
    assert.equal(room().stage, null)
    assert.equal(room().beatmap, null)
    assert.equal(room().mods, null)

    await until(() => f.session.relayNoticeReady(target))
    f.session.relayNotice({ ...target, text: notice })
    assert.deepEqual(room().pick, { beatmapId, slot: 'DT4' })
    assert.equal(room().stage?.kind, 'bp')
    assert.equal(room().mods, null)
    assert.equal(room().beatmap, null)

    const map = `!mp map ${beatmapId} 0`
    await until(() => f.session.relayReady(target, map))
    f.session.relaySend({ ...target, text: map })
    assert.equal(room().beatmap, null)
    bot(changedMap)
    await until(() => room().duration?.beatmapId === beatmapId)
    assert.deepEqual(room().beatmap, { id: beatmapId, title: 'Synthetic Artist - DT Map' })

    const mods = '!mp mods NF DT'
    await until(() => f.session.relayReady(target, mods))
    f.session.relaySend({ ...target, text: mods })
    assert.equal(room().mods, null)
    bot(changedMods, 'Countdown ends in 30 seconds')
    await until(() => room().timer?.status === 'active')
    assert.deepEqual(room().mods, ['NF', 'DT'])

    const start = '!mp start 10'
    await until(() => f.session.relayReady(target, start))
    f.session.relaySend({ ...target, text: start })
    bot('Countdown aborted', 'Match starts in 10 seconds', 'Queued the match to start in 10 seconds')
    await until(() => room().startCountdown?.status === 'active')
    assert.equal(room().timer, null)
    assert.equal(room().match, null)
    bot('The match has started!')
    await until(() => room().phase === 'playing')
    assert.deepEqual(room().match?.pick, { beatmapId, slot: 'DT4' })
    assert.equal(remainingMatchSeconds(room().duration!.milliseconds, 0, room().match?.mods), 120)
    assert.equal(room().startCountdown, null)
    assert.equal(room().binding, 'unknown')
    assert.throws(() => f.session.previewMp({ ...target, intent: { kind: 'abort' } }))

    bot('Enabled HardRock, disabled FreeMod', 'The match has finished!')
    await until(() => room().phase === 'idle')
    assert.deepEqual(room().mods, ['HR'])
    const score = '[OCLR SCORE #17] DT4 | 紅隊 1 - 0 藍隊 | Next: BAN BLUE 藍隊'
    f.session.relayNotice({ ...target, text: score })
    assert.deepEqual(room().stage, { kind: 'next', action: 'BAN', team: '藍隊' })
    assert.equal(f.sent.some(line => line.endsWith(':!mp settings')), false)

    f.session.suspend()
    assert.equal(room().pick, null)
    assert.equal(room().stage, null)
  } finally { await f.close() }
})

test('trusted match start updates phase without an automatic settings read; fake start cannot', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    const before = f.sent.filter(line => line.endsWith(':!mp settings')).length
    f.session.relaySend({ ...f.target(), text: '!mp start 5' })
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp start 5'))
    f.peer().write(':Someone PRIVMSG #mp_9 :The match has started!\n')
    await delay(1300) // A dispatch or an untrusted message must not schedule a refresh.
    assert.equal(f.session.state.room!.phase, 'unknown')
    assert.equal(f.sent.filter(line => line.endsWith(':!mp settings')).length, before)
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :The match has started!\n')
    await until(() => f.session.state.room!.phase === 'playing')
    assert.equal(f.sent.filter(line => line.endsWith(':!mp settings')).length, before)
    assert.equal(f.session.state.room!.phase, 'playing')
    assert.equal(f.session.state.room!.match!.beatmap!.id, 123)
    assert.deepEqual(f.session.state.room!.match!.mods, [])
    assert.equal(f.session.state.room!.slots[0].osuId, 101)
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Aborted the match\n')
    await until(() => f.session.state.room!.phase === 'idle')
    assert.equal(f.session.state.room!.syncState, 'stale')
    assert.equal(f.session.state.room!.match, null)
    assert.deepEqual(f.sent.filter(line => /:!mp (start|abort)/.test(line)), ['PRIVMSG #mp_9 :!mp start 5'])
  } finally { await f.close() }
})

test('player moves and team changes update the verified roster without a settings read', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    const settingsCount = () => f.sent.filter(line => line.endsWith(':!mp settings')).length
    const before = settingsCount()
    const initial = { ...f.session.state.room!.slots[0] }
    const observedAt = f.session.state.room!.observedAt
    const fake = 'Synthetic moved to slot 2'
    f.peer().write(`:Someone PRIVMSG #mp_9 :${fake}\n`)
    await until(() => f.session.state.messages.some(message => message.text === fake))
    assert.deepEqual(f.session.state.room!.slots, [initial])

    f.peer().write(':BanchoBot PRIVMSG #mp_9 :SYNTHETIC moved to slot 16\n')
    await until(() => f.session.state.room?.slots[0]?.slot === 16)
    assert.deepEqual(f.session.state.room!.slots, [{ ...initial, slot: 16 }])
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Synthetic changed to Blue\n')
    await until(() => f.session.state.room?.slots[0]?.team === 'blue')
    assert.deepEqual(f.session.state.room!.slots, [{ ...initial, slot: 16, team: 'blue', status: 'Not Ready' }])
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Synthetic changed to Red\n')
    await until(() => f.session.state.room?.slots[0]?.team === 'red')
    await delay(1300) // Give any unintended queued read time to reach the wire.
    assert.equal(settingsCount(), before)
    assert.equal(f.session.state.room!.observedAt, observedAt)
    assert.equal(f.session.state.room!.slotsVerified, true)
    assert.equal(f.session.state.room!.syncState, 'complete')
  } finally { await f.close() }
})

test('settings replies retain intervening player changes without guessing occupied slots', async () => {
  const f = await fixture(false, undefined, lines => [
    ...lines.slice(0, -2),
    'Players: 2',
    'Synthetic moved to slot 3',
    'Slot 1 Ready https://osu.ppy.sh/u/101 Synthetic [Host / Team Red]',
    'Synthetic changed to Blue',
    'Slot 4 Not Ready https://osu.ppy.sh/u/102 Other Player [Team Red]'
  ])
  try {
    const settingsCount = () => f.sent.filter(line => line.endsWith(':!mp settings')).length
    f.session.requestQuery({...f.target(),kind:'settings'})
    await until(() => f.session.state.room?.syncState === 'complete' && f.session.state.room.referee === 'listed')
    assert.deepEqual(f.session.state.room!.slots.map(({ osuId, slot, team }) => ({ osuId, slot, team })), [
      { osuId: 101, slot: 3, team: 'blue' },
      { osuId: 102, slot: 4, team: 'red' }
    ])
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Other_Player moved to slot 16\n')
    await until(() => f.session.state.room?.slots[1]?.slot === 16)
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Synthetic moved to slot 16\n')
    await until(() => f.session.state.room?.slotsVerified === false)
    assert.deepEqual(f.session.state.room!.slots.map(player => player.slot), [3, 16])
    await delay(1300)
    assert.equal(settingsCount(), 1)
  } finally { await f.close() }
})

test('manual, typed and relayed timer commands reuse the verified settings snapshot', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    const settingsCount = () => f.sent.filter(line => line.endsWith(':!mp settings')).length
    const before = settingsCount()
    const preview = f.session.previewMp({ ...f.target(), intent: { kind: 'timer', seconds: '30' } })
    f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true })
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp timer 30'))
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Countdown ends in 30 seconds\n')
    await until(() => f.session.state.room?.timer?.status === 'active' && f.session.relayReady(f.target(), '!mp aborttimer'))
    f.session.relaySend({ ...f.target(), text: '!mp aborttimer' })
    assert.equal(f.session.state.room?.timer?.status, 'unknown')
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp aborttimer'))
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Countdown aborted\n')
    await until(() => f.session.relayReady(f.target(), '!mp timer 60'))
    f.session.chat({ ...f.target(), text: '!mp timer 60' })
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp timer 60'))
    await delay(1300) // Let any scheduled settings query reach the wire.
    assert.equal(settingsCount(), before)
    assert.equal(f.session.state.room?.syncState, 'complete')
    f.session.requestQuery({ ...f.target(), kind: 'settings' })
    await until(() => settingsCount() === before + 1 && f.session.state.room?.syncState === 'complete')
  } finally { await f.close() }
})

test('late duration response cannot attach to a different room epoch', async () => {
  let resolve!: (value: number) => void
  const f = await fixture(false, () => new Promise<number>(done => { resolve = done }))
  try {
    await f.refresh()
    f.session.state.room!.epoch++
    resolve(120000)
    await delay(20)
    assert.equal(f.session.state.room!.duration, null)
  } finally { await f.close() }
})

test('timer controls work in a verified empty room without inventing map or mods', async () => {
  const f = await fixture(true)
  try {
    for (const intent of [{ kind: 'timer', seconds: '30' }, { kind: 'aborttimer' }]) {
      await f.refresh()
      const preview = f.session.previewMp({ ...f.target(), intent })
      f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true })
      await until(() => f.sent.includes(`PRIVMSG #mp_9 :${preview.command}`))
      assert.throws(() => f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true }))
      assert.equal(f.session.state.room?.phase, 'unknown')
    }
    await f.refresh()
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'start', seconds: '10' } }))
  } finally { await f.close() }
})

test('trusted countdowns, cancellation, external start and reconnect do not replay or infer success', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    f.peer().write(':Other PRIVMSG #mp_9 :Match starts in 10 seconds\n:BanchoBot PRIVMSG #mp_10 :Countdown ends in 30 seconds\n')
    await delay(30)
    assert.equal(f.session.state.room?.startCountdown === null, true)
    assert.equal(f.session.state.room?.timer === null, true)
    const preview = f.session.previewMp({ ...f.target(), intent: { kind: 'start', seconds: '10' } })
    f.session.executeMp({ ...f.target(), token: preview.token, reviewed: true })
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp start 10'))
    assert.equal(f.session.state.room?.startCountdown === null, true, 'write is not acknowledgement')
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Match starts in 10 seconds\n:BanchoBot PRIVMSG #mp_9 :Countdown ends in 30 seconds\n')
    await until(() => f.session.state.room?.timer?.status === 'active')
    assert.equal(f.session.state.room?.startCountdown?.status, 'active')
    assert.notEqual(f.session.state.room?.phase, 'playing')
    await f.refresh()
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'map', beatmapId: '456' } }))
    const cancel = f.session.previewMp({ ...f.target(), intent: { kind: 'aborttimer' } })
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Match starts in 5 seconds\n')
    await delay(30)
    f.session.executeMp({ ...f.target(), token: cancel.token, reviewed: true })
    assert.equal(f.session.state.room?.startCountdown?.status, 'unknown')
    assert.equal(f.session.state.room?.timer?.status, 'unknown')
    await f.refresh()
    assert.throws(() => f.session.previewMp({ ...f.target(), intent: { kind: 'map', beatmapId: '456' } }), /倒數/)
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Aborted the match start timer\n')
    await until(() => f.session.state.room?.startCountdown?.status === 'cancelled')
    assert.equal(f.session.state.room?.timer?.status, 'unknown', 'one reply must not confirm both timers')
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :The match has started!\n')
    await until(() => f.session.state.room?.phase === 'playing')
    assert.equal(f.session.state.room?.startCountdown === null, true)
    const writes = f.sent.filter(line => /:!mp (start|timer|aborttimer)/.test(line))
    f.peer().destroy()
    await until(() => f.session.state.connection !== 'online')
    assert.equal(f.session.state.room?.timer === null, true)
    await until(() => f.session.state.connection === 'online' && f.session.state.room?.joined === true)
    assert.deepEqual(f.sent.filter(line => /:!mp (start|timer|aborttimer)/.test(line)), writes)
  } finally { await f.close() }
})

 test('external map or lineup changes invalidate countdown observations and previews', async () => {
  const f = await fixture()
  try {
    for (const change of ['Changed beatmap to https://osu.ppy.sh/b/456 Synthetic', 'Synthetic joined in slot 2']) {
      await f.refresh()
      f.peer().write(':BanchoBot PRIVMSG #mp_9 :Match starts in 30 seconds\n')
      await until(() => f.session.state.room?.startCountdown?.status === 'active')
      const cancel = f.session.previewMp({ ...f.target(), intent: { kind: 'aborttimer' } })
      f.peer().write(`:BanchoBot PRIVMSG #mp_9 :${change}\n`)
      await until(() => f.session.state.room?.startCountdown?.status === 'unknown')
      assert.throws(() => f.session.executeMp({ ...f.target(), token: cancel.token, reviewed: true }))
      await until(() => f.session.state.pending === null)
    }
    assert.equal(f.sent.some(line => line.includes(':!mp aborttimer')), false)
  } finally { await f.close() }
})


test('website relay permits configuration and timers while blocking a known empty start', async () => {
  for (const text of ['!mp map 75', '!mp timer 30', '!mp aborttimer']) {
    const f = await fixture(true)
    try {
      await f.refresh()
      assert.equal(f.session.relayReady(f.target(), text), true)
      assert.equal(f.session.relayReady(f.target(), '!mp start 5'), false)
      assert.equal(f.session.relayReady(f.target(), '!mp mods HD'), true)
      assert.equal(f.session.relayReady(f.target(), 'PASS invalid'), false)
      assert.throws(() => f.session.relaySend({ ...f.target(), text: '!mp start 5' }))
      f.session.relaySend({ ...f.target(), text })
      await until(() => f.sent.includes(`PRIVMSG #mp_9 :${text}`))
      assert.equal(f.sent.filter(line => line === `PRIVMSG #mp_9 :${text}`).length, 1)
      assert.equal(f.session.state.room!.beatmap, null)
      assert.equal(f.session.state.room!.mods, null)
    } finally { await f.close() }
  }
})

test('website relay does not require existing Mods to replace them or prepare a start', async () => {
  const f = await fixture('no-mods')
  try {
    await f.refresh()
    assert.equal(f.session.relayReady(f.target(), '!mp mods HD'), true)
    assert.equal(f.session.relayReady(f.target(), '!mp start 5'), true)
    f.session.relaySend({ ...f.target(), text: '!mp mods HD' })
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp mods HD'))
    assert.equal(f.sent.filter(line => line === 'PRIVMSG #mp_9 :!mp mods HD').length, 1)
    assert.equal(f.session.state.room!.mods, null)
  } finally { await f.close() }
})

test('website start can dispatch after a verified empty roster changes or an observed match finishes', async () => {
  for (const empty of [true, false]) {
    const f = await fixture(empty, undefined, lines => lines.map(line => line.replace('Slot 1 Ready', 'Slot 1 Playing')))
    try {
      await f.refresh()
      const target = f.target()
      const text = '!mp start 10'
      const wire = `PRIVMSG #mp_9 :${text}`
      const settings = f.sent.filter(line => line.endsWith(':!mp settings')).length
      assert.equal(f.session.relayReady(target, text), false)
      if (empty) {
        f.peer().write(':BanchoBot PRIVMSG #mp_9 :Synthetic joined in slot 1\n')
      } else {
        f.peer().write(':BanchoBot PRIVMSG #mp_9 :The match has started!\n:BanchoBot PRIVMSG #mp_9 :Changed beatmap to https://osu.ppy.sh/b/456 Synthetic\n')
        await until(() => f.session.state.room?.beatmap?.id === 456)
        assert.equal(f.session.relayReady(target, text), false)
        f.peer().write(':BanchoBot PRIVMSG #mp_9 :The match has finished!\n:BanchoBot PRIVMSG #mp_9 :Changed beatmap to https://osu.ppy.sh/b/789 Synthetic\n')
        await until(() => f.session.state.room?.beatmap?.id === 789)
      }
      await until(() => f.session.relayReady(target, text))
      f.session.relaySend({ ...target, text })
      await until(() => f.sent.includes(wire))
      f.peer().write(':BanchoBot PRIVMSG #mp_9 :Queued the match to start in 10 seconds\n')
      await until(() => f.session.state.messages.some(message => message.text === text && message.delivery === 'observed'))
      assert.equal(f.sent.filter(line => line === wire).length, 1)
      assert.equal(f.sent.filter(line => line.endsWith(':!mp settings')).length, settings)
    } finally { await f.close() }
  }
})

test('Main rejects conflicting website Mods before operation tracking or wire writes', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    const before = f.session.state.operations!.records.length
    for (const text of ['!mp mods HD HD', '!mp mods EZ HR', '!mp mods DT HT', '!mp mods NF PF']) {
      assert.equal(f.session.relayReady(f.target(), text), false)
      assert.throws(() => f.session.relaySend({...f.target(), text}))
    }
    assert.equal(f.session.state.operations!.records.length, before)
    assert.equal(f.sent.some(line => line.includes(':!mp mods ')), false)
  } finally { await f.close() }
})

test('empty room relay can add referees without a map and blocks pending operations before dispatch', async () => {
  const f = await fixture(true)
  try {
    await f.refresh()
    assert.equal(f.session.relayReady(f.target(), '!mp addref SyntheticRef'), true)
    assert.equal(f.session.relayReady(f.target(), '!mp start 5'), false)
    let attempted = 0
    f.session.relaySend({...f.target(), text: '!mp addref SyntheticRef'}, () => attempted++)
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp addref SyntheticRef'))
    assert.equal(attempted, 1)
    assert.equal(f.session.relayBlocked(f.target(), '!mp timer 30'), true)
    await until(() => f.session.relayReady(f.target(), '!mp timer 30'))
    assert.throws(() => f.session.relaySend({...f.target(), text: '!mp timer 30'}, () => attempted++))
    assert.equal(attempted, 1)
    assert.equal(f.sent.filter(line => line.endsWith(':!mp timer 30')).length, 0)
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Added SyntheticRef to the match referees\n')
    await until(() => !f.session.relayBlocked(f.target(), '!mp timer 30'))
    await until(() => f.session.relayReady(f.target(), '!mp timer 30'))
    f.session.relaySend({...f.target(), text: '!mp timer 30'}, () => attempted++)
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp timer 30'))
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Countdown ends in 30 seconds\n')
    await until(() => !f.session.relayBlocked(f.target(), '!mp addref Other'))
    assert.equal(attempted, 2)
    assert.equal(f.session.state.operations!.records.every(r => r.state === 'observed'), true)
  } finally {await f.close()}
})

test('BP notification uses the current joined room and verified referee without settings', async () => {
  const f = await fixture()
  try {
    const text = '[OCLR BP #2] BAN NM1 | Synthetic | https://osu.ppy.sh/b/10001'
    await until(() => f.session.relayNoticeReady(f.target()))
    for (const invalid of ['!mp start 1', text + '\n!mp abort', text.replace('osu.ppy.sh', 'invalid.test')]) assert.throws(() => f.session.relayNotice({...f.target(), text: invalid}))
    assert.throws(() => f.session.relayNotice({...f.target(), roomEpoch: -1, text}))
    const operations = f.session.state.operations!.records.length
    f.session.relayNotice({...f.target(), text})
    await until(() => f.sent.includes(`PRIVMSG #mp_9 :${text}`))
    assert.equal(f.session.state.operations!.records.length, operations)
    assert.equal(f.sent.filter(line => line.includes('[OCLR BP #2]')).length, 1)
    assert.equal(f.sent.some(line => line.endsWith(':!mp settings')), false)
  } finally {await f.close()}
})

test('Mods reply confirms only matching Mods and freemod, not a generic success', async () => {
  const { relayReply } = await import('../src/shared/relay-command.ts')
  assert.equal(relayReply('!mp mods NF HD', 'Enabled Hidden, NoFail, disabled FreeMod'), 'confirmed')
  assert.equal(relayReply('!mp mods NF Freemod', 'Enabled NoFail, enabled FreeMod'), 'confirmed')
  assert.equal(relayReply('!mp mods NF', 'Enabled Hidden, disabled FreeMod'), null)
  assert.equal(relayReply('!mp mods NF', 'Enabled NoFail, enabled FreeMod'), null)
  assert.equal(relayReply('!mp mods NF', 'Enabled Unknown, disabled FreeMod'), null)
})


test('expired unknown room operation does not permanently block a new intent or replay the previous command', async () => {
  const f=await fixture(true)
  try {
    await f.refresh()
    f.session.relaySend({...f.target(),text:'!mp addref SyntheticRef'})
    await until(()=>f.sent.includes('PRIVMSG #mp_9 :!mp addref SyntheticRef'))
    assert.equal(f.session.relayBlocked(f.target(),'!mp timer 30'),true)
    const pending=f.session.state.operations!.records.at(-1)!
    const tracker=(f.session as unknown as {operations:import('../src/main/operations.ts').Operations}).operations
    tracker.extend(pending.id,30)
    await until(()=>f.session.state.operations!.records.at(-1)?.state==='unknown')
    assert.equal(f.session.relayBlocked(f.target(),'!mp timer 30'),false)
    await until(()=>f.session.relayReady(f.target(),'!mp timer 30'))
    f.session.relaySend({...f.target(),text:'!mp timer 30'})
    await until(()=>f.sent.includes('PRIVMSG #mp_9 :!mp timer 30'))
    assert.equal(f.sent.filter(line=>line.endsWith(':!mp addref SyntheticRef')).length,1)
    assert.equal(f.session.state.operations!.records.find(r=>r.id===pending.id)?.state,'unknown')
    assert.equal(f.session.state.operations!.records.find(r=>r.id===pending.id)?.reviewed,false)
  } finally {await f.close()}
})

test('BP notice readiness fences pending reads, cooldown and queued reads without mutating state', async () => {
  const f = await fixture()
  try {
    await f.refresh()
    assert.equal(f.session.relayNoticeReady(f.target()), true)
    const before = f.session.state.operations!.records.length
    f.session.query({...f.target(),kind:'settings'})
    assert.equal(f.session.relayNoticeReady(f.target()), false)
    await until(() => f.session.relayNoticeReady(f.target()))
    const text='[OCLR BP #58] PICK DT4 | Synthetic | https://osu.ppy.sh/b/2145491'
    f.session.relayNotice({...f.target(),text})
    assert.equal(f.session.relayNoticeReady(f.target()), false)
    assert.equal(f.session.relayNoticeReady({...f.target(),roomEpoch:-1}),false)
    await until(() => f.session.relayNoticeReady(f.target()))
    f.session.requestQuery({...f.target(),kind:'settings'})
    assert.equal(f.session.relayNoticeReady(f.target()), false)
    await until(() => f.session.relayNoticeReady(f.target()))
    assert.equal(f.session.state.operations!.records.length,before)
    assert.equal(f.sent.filter(line=>line.includes('[OCLR BP #58]')).length,1)
  } finally {await f.close()}
})


test('website close keeps scoped room checks without settings and cannot interrupt a map or countdown', async () => {
  const f = await fixture()
  try {
    await until(() => f.session.relayReady(f.target(), '!mp close'))
    assert.throws(() => f.session.relaySend({...f.target(), roomEpoch: -1, text: '!mp close'}))
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :The match has started!\n')
    await until(() => f.session.state.room?.phase === 'playing')
    assert.throws(() => f.session.relaySend({...f.target(), text: '!mp close'}))
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :The match has finished!\n')
    await until(() => f.session.state.room?.phase !== 'playing')
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Queued the match to start in 10 seconds\n')
    await until(() => f.session.state.room?.startCountdown?.status === 'active')
    assert.throws(() => f.session.relaySend({...f.target(), text: '!mp close'}))
    f.peer().write(':BanchoBot PRIVMSG #mp_9 :Aborted the match start timer\n')
    await until(() => f.session.state.room?.startCountdown?.status === 'cancelled')
    f.session.relaySend({...f.target(), text: '!mp close'})
    await until(() => f.sent.includes('PRIVMSG #mp_9 :!mp close'))
    assert.equal(f.sent.filter(line => line.endsWith(':!mp close')).length, 1)
    assert.ok(f.session.state.messages.some(m => m.text === '!mp close' && m.delivery === 'unconfirmed'))
    assert.equal(f.sent.some(line => line.endsWith(':!mp settings')), false)
  } finally { await f.close() }
})
