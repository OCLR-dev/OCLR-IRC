import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { OclrError } from '../src/main/oclr-http.ts'
import { OclrRelay } from '../src/main/oclr-relay.ts'
import { relayCommand, relayReply } from '../src/shared/relay-command.ts'
import { isScoreNotice } from '../src/shared/bp-notice.ts'
import type { OclrSession } from '../src/main/oclr.ts'
import type { IrcSession } from '../src/main/irc.ts'
import { id, meta } from './fixtures/oclr.ts'

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
async function until(predicate: () => boolean) { for (let i = 0; i < 650; i++) { if (predicate()) return; await delay(10) } throw Error('Timed out') }
function harness(receiptReasons = true, bpSync = false, scoreNotices = false, namedScoreNotices = false, fetcher: typeof fetch = async () => { throw Error('No synthetic MP response') }, creationReasons = false, forceMake = false) {
  const requests: any[] = [], writes: any[] = []
  const irc = Object.assign(new EventEmitter(), {sessionGeneration: 1, state: {connection: 'online', username: 'Ref_Name', creation: {status: 'unreviewed', requestId: id(80), roomId: null}, room: {id: 123, epoch: 1, joined: true, kind: 'match', binding: 'verified', referee: 'listed'}, messages: [] as any[]}, relayNoticeReady(): boolean {return true}, relayNotice(input: unknown, onDispatch?: () => void) {onDispatch?.(); writes.push(input)}, relayReady(): boolean {return true}, relayRefresh() {}, relayBlocked(): boolean {return false}, relaySend(input: unknown, onDispatch?: () => void) {onDispatch?.(); writes.push(input)}})
  let command: any = null, fail = false
  Object.assign(irc, { wasRoomDisbanded: () => false })
  const capabilities = {
    ...(creationReasons ? {creationReasons: true} : {}),
    ...(forceMake ? {forceMake: true} : {}),
    ...(receiptReasons ? {receiptReasons: true} : {}),
    ...(bpSync ? {bpSync: true} : {}),
    ...(scoreNotices ? {scoreNotices: true} : {}),
    ...(namedScoreNotices ? {namedScoreNotices: true} : {}),
  }
  const oclr = Object.assign(new EventEmitter(), {sessionGeneration: 1, updatePairing(value: unknown) { this.state.pairing = value }, state: {pairing: null as any, subject: {osuId: 100, username: 'Ref Name'}, selectedFixtureId: id(101), panelState: 'fresh', relay: null as any}, updateRelay(state: unknown) {this.state.relay = state; (this as unknown as EventEmitter).emit('state')}, async relayRequest(_id: string, body: any) {
    requests.push(body)
    if (fail) throw Error('network failure')
    return {value: {data: {...capabilities, connectionId: id(40), sequence: body.sequence ?? 0, command: body.action === 'sync' ? command : null}, meta: meta()}}
  }})
  const relay = new OclrRelay(oclr as unknown as OclrSession, irc as unknown as IrcSession, fetcher)
  relay.refreshPairing()
  return {relay, oclr, irc, requests, writes, command(value: any) {command = value}, fail() {fail = true}}
}

test('relay allowlist rejects raw IRC, secret commands and line injection', () => {
  for (const value of ['!mp map 42 0', '!mp invite Player_Name', '!mp invite #3367476', '!mp invite #9007199254740991', '!mp timer 30', '!mp start 5', '!mp abort', '!mp close', '!mp mods NF HD']) assert.equal(relayCommand(value), value)
  for (const value of ['!mp close 123', '!mp close\n!mp start 1', 'PASS secret', '!mp password secret', '!mp make Test', '!mp map 42\r\nQUIT', '!mp invite player with space', '!mp invite #0', '!mp invite #-1', '!mp invite #9007199254740992', '!mp invite #42\n!mp close', '!mp invite #42 extra', '!mp start 0', '!mp map 4\u202e']) assert.throws(() => relayCommand(value))
})
test('local fixture actions require the exact active paired binding and no remote command in flight', async () => {
  const f = harness()
  try {
    assert.throws(() => f.relay.localBinding({roomId: 123, roomEpoch: 1}))
    await f.relay.start()
    assert.ok(f.relay.localBinding({roomId: 123, roomEpoch: 1}))
    assert.throws(() => f.relay.localBinding({roomId: 999, roomEpoch: 1}))
    assert.throws(() => f.relay.localBinding({roomId: 123, roomEpoch: 2}))
    f.command({id: id(120), text: '!mp map 42', target: '#mp_123'})
    await until(() => f.writes.length === 1)
    assert.throws(() => f.relay.localBinding({roomId: 123, roomEpoch: 1}))
    await f.relay.stop()
    assert.throws(() => f.relay.localBinding({roomId: 123, roomEpoch: 1}))
  } finally {await f.relay.stop()}
})
test('only exact supported Bancho reply confirms, never an unrelated map or socket write', () => {
  assert.equal(relayReply('!mp map 42 0', 'Beatmap changed to: Song (https://osu.ppy.sh/b/42)'), 'confirmed')
  assert.equal(relayReply('!mp map 42 0', 'Beatmap changed to: Song (https://osu.ppy.sh/b/420)'), null)
  assert.equal(relayReply('!mp map 42 0', 'Song https://osu.ppy.sh/b/42'), null)
  assert.equal(relayReply('!mp map 75', 'Changed beatmap to https://osu.ppy.sh/b/75 Kenji Ninuma - DISCO PRINCE'), 'confirmed')
  assert.equal(relayReply('!mp map 75', 'Changed beatmap to https://osu.ppy.sh/b/750 Synthetic'), null)
  assert.equal(relayReply('!mp map 75', 'Player says Changed beatmap to https://osu.ppy.sh/b/75'), null)
  for (const text of [
    'Changed beatmap to https://osu.ppy.sh/b/750 Title https://osu.ppy.sh/b/75',
    'Beatmap changed to: Song (https://osu.ppy.sh/b/750) https://osu.ppy.sh/b/75',
    'Changed beatmap to https://osu.ppy.sh/b/75suffix Song',
    'Changed beatmap to https://example.invalid/?https://osu.ppy.sh/b/75 Song',
    'Beatmap changed to: Song (https://example.invalid/?https://osu.ppy.sh/b/75)',
  ]) assert.equal(relayReply('!mp map 75', text), null, text)
  assert.equal(relayReply('!mp map 75', 'Beatmap changed to: Song (https://osu.ppy.sh/beatmaps/75)'), 'confirmed')
  assert.equal(relayReply('!mp invite Lapis', 'Invited Lapis to the room'), 'confirmed')
  assert.equal(relayReply('!mp invite Lapis', 'Invited AnotherPlayer to the room'), null)
  assert.equal(relayReply('!mp start 5', 'Started the match'), null)
  assert.equal(relayReply('!mp start 10', 'Queued the match to start in 10 seconds'), 'confirmed')
  assert.equal(relayReply('!mp start 10', 'Match starts in 5 seconds'), null)
  assert.equal(relayReply('!mp start 10', 'Countdown ends in 10 seconds'), null)
  assert.equal(relayReply('!mp start 10', 'The match has started!'), null)
})
test('relay confirms the requested start countdown once from BanchoBot in the bound room', async () => {
  const f = harness()
  try {
    await f.relay.start()
    f.command({id: id(191), text: '!mp start 10', target: '#mp_123'})
    await until(() => f.writes.length === 1)
    const text = 'Match starts in 10 seconds'
    f.irc.emit('message', {roomId: 999, roomEpoch: 1, message: {id: 1, kind: 'bot', sender: 'BanchoBot', text}})
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 2, kind: 'chat', sender: 'Player', text}})
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 3, kind: 'bot', sender: 'BanchoBot', text: 'Match starts in 5 seconds'}})
    assert.equal(f.requests.some(r => r.receipts?.some((v: any) => v.status === 'confirmed')), false)
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 4, kind: 'bot', sender: 'BanchoBot', text}})
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 5, kind: 'bot', sender: 'BanchoBot', text: 'Queued the match to start in 10 seconds'}})
    await until(() => f.requests.some(r => r.receipts?.some((v: any) => v.status === 'confirmed')))
    const receipts = f.requests.flatMap(r => r.receipts ?? [])
    assert.deepEqual(receipts.map(r => r.status), ['sent', 'confirmed'])
    assert.deepEqual(receipts[1].evidence, {sender: 'BanchoBot', target: '#mp_123', text})
    assert.equal(f.writes.length, 1)
  } finally { await f.relay.stop() }
})
test('relay binds explicitly, sends once, projects only bound room and correlates bot evidence', async () => {
  const f = harness(); try {
    await f.relay.start(); f.command({id: id(50), text: '!mp map 42 0', target: '#mp_123'})
    await until(() => f.writes.length === 1)
    f.irc.emit('message', {roomId: 999, roomEpoch: 1, message: {id: 1, kind: 'bot', sender: 'BanchoBot', text: 'Beatmap changed to: Song https://osu.ppy.sh/b/42'}})
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 2, kind: 'chat', sender: 'BanchoBot', text: 'Beatmap changed to: Song https://osu.ppy.sh/b/42'}})
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 3, kind: 'bot', sender: 'BanchoBot', text: 'Changed beatmap to https://osu.ppy.sh/b/42 Song'}})
    await until(() => f.requests.some(r => r.receipts?.some((receipt: any) => receipt.status === 'confirmed')))
    assert.equal(f.writes.length, 1)
    assert.deepEqual(f.requests.filter(r => r.sequence).map(r => r.sequence), [1, 2])
    const receipts = f.requests.flatMap(r => r.receipts ?? [])
    assert.deepEqual(receipts.map(r => r.status), ['sent', 'confirmed'])
    assert.equal(receipts[1].evidence.target, '#mp_123')
    f.irc.state.room.id = 999
    await until(() => f.oclr.state.relay.status === 'off')
    const lastSync = f.requests.filter(r => r.action === 'sync').at(-1)
    assert.equal(lastSync.projection.status, 'disconnected'); assert.deepEqual(lastSync.projection.messages, [])
  } finally {await f.relay.stop()}
})
test('identity mismatch, wrong command target and lost response never send or retry', async () => {
  const f = harness(); try {
    f.irc.state.username = 'Other'; await assert.rejects(f.relay.start()); f.irc.state.username = 'Ref_Name'
    f.relay.refreshPairing()
    await f.relay.start(); f.command({id: id(50), text: '!mp map 42', target: '#mp_999'})
    await until(() => f.requests.some(r => r.receipts?.some((receipt: any) => receipt.status === 'failed')))
    assert.equal(f.writes.length, 0)
    f.fail(); await until(() => f.oclr.state.relay.status === 'error')
    const count = f.requests.length; await delay(1100); assert.equal(f.requests.length, count)
  } finally {await f.relay.stop()}
})
test('room projection bounds each chat line and removes control characters without failing sync', async () => {
  const f = harness(); try {
    f.irc.state.messages = [
      {id: 1, sender: 'Player\tName', text: '\u202ehello\tworld' + 'x'.repeat(1100), time: '2026-10-29T12:00:00.000Z'},
      {id: 2, sender: 'Player', text: '\t\n', time: '2026-10-29T12:00:00.000Z'},
      {id: 3, sender: 'R'.repeat(150), text: 'ready', time: '2026-10-29T12:00:00.000Z'},
    ]
    await f.relay.start()
    await until(() => f.requests.some(r => r.action === 'sync'))
    const messages = f.requests.find(r => r.action === 'sync').projection.messages
    assert.equal(messages.length, 2)
    assert.equal(messages[0].sender, 'PlayerName')
    assert.equal(messages[0].text.length, 1000)
    assert.ok(messages[0].text.startsWith('helloworld'))
    assert.equal(messages[1].sender.length, 100)
  } finally {await f.relay.stop()}
})
test('credential-shaped messages and confirmation evidence never leave the local relay', async () => {
  const f = harness(); try {
    const sensitive = [
      '!mp password SYNTHETIC_PASSWORD', 'access_token: SYNTHETIC_ACCESS',
      'refresh_token=SYNTHETIC_REFRESH', 'code_verifier: SYNTHETIC_VERIFIER',
      'oclr_desk_at_SYNTHETIC_ACCESS', 'oclr_desk_rt_SYNTHETIC_REFRESH',
      'PASS SYNTHETIC_IRC', ' AUTHENTICATE SYNTHETIC_AUTH',
      'pass\tSYNTHETIC_IRC', 'access_\u202etoken=SYNTHETIC_FORMAT',
      'x'.repeat(1100) + ' password=SYNTHETIC_SUFFIX',
    ]
    f.irc.state.messages = sensitive.map((text, i) => ({id: i + 1, sender: 'Player', text, time: '2026-10-29T12:00:00.000Z'}))
    f.irc.state.messages.push({id: 20, sender: 'oclr_desk_at_SYNTHETIC_SENDER', text: 'hello', time: '2026-10-29T12:00:00.000Z'})
    f.irc.state.messages.push({id: 21, sender: 'Player', text: 'ready', time: '2026-10-29T12:00:00.000Z'})
    await f.relay.start(); f.command({id: id(50), text: '!mp map 42 0', target: '#mp_123'})
    await until(() => f.writes.length === 1)
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 30, kind: 'bot', sender: 'BanchoBot', text: 'Beatmap changed to: Song (https://osu.ppy.sh/b/42) oclr_desk_at_SYNTHETIC_EVIDENCE'}})
    await until(() => f.requests.filter(r => r.action === 'sync').length === 2)
    const syncs = f.requests.filter(r => r.action === 'sync')
    for (const sync of syncs) assert.deepEqual(sync.projection.messages.map((m: any) => m.text), ['ready'])
    assert.equal(JSON.stringify(syncs).includes('SYNTHETIC_'), false)
    assert.deepEqual(syncs.flatMap(r => r.receipts).map(r => r.status), ['sent'])
  } finally {await f.relay.stop()}
})
test('same nickname with a different OCLR subject invalidates binding', async () => {
  const f = harness()
  try {
    await f.relay.start()
    f.oclr.state.subject.osuId = 200
    f.oclr.emit('state')
    assert.equal(f.oclr.state.relay.status, 'off')
    assert.equal(f.writes.length, 0)
  } finally { await f.relay.stop() }
})
test('late bind cannot attach to a changed room, subject or authenticated session', async () => {
  for (const change of ['room', 'subject', 'irc-login', 'website-login', 'irc-name', 'website-name']) {
    const f = harness()
    let release!: () => void
    const original = f.oclr.relayRequest.bind(f.oclr)
    f.oclr.relayRequest = async (fixture, body) => {
      if (body.action === 'bind') await new Promise<void>(resolve => { release = resolve })
      return original(fixture, body)
    }
    try {
      const starting = f.relay.start()
      if (change === 'room') f.irc.state.room.epoch++
      else if (change === 'subject') f.oclr.state.subject.osuId++
      else if (change === 'irc-login') f.irc.sessionGeneration++
      else if (change === 'website-login') f.oclr.sessionGeneration++
      else if (change === 'irc-name') f.irc.state.username = 'REF_NAME'
      else f.oclr.state.subject.username = 'REF NAME'
      release(); await starting
      assert.equal(f.oclr.state.relay.status, change === 'room' ? 'error' : 'off')
      assert.equal(f.writes.length, 0)
      assert.equal(f.requests.filter(request => request.action === 'sync').length, 0)
    } finally { await f.relay.stop() }
  }
})

test('automatic pairing blocks offline or different accounts and reconnect cannot consume a late sync', async () => {
  const f = harness()
  try {
    f.irc.state.connection = 'connecting'
    await assert.rejects(f.relay.start())
    assert.equal(f.oclr.state.pairing.status, 'unknown')
    f.irc.state.connection = 'online'; f.irc.state.username = 'Other'
    await assert.rejects(f.relay.start())
    assert.equal(f.oclr.state.pairing.status, 'mismatch')
    assert.equal(f.requests.length, 0)
    f.irc.state.username = 'ref_name'
    let release!: () => void
    const original = f.oclr.relayRequest.bind(f.oclr)
    f.oclr.relayRequest = async (fixture, body) => {
      if (body.action === 'sync') await new Promise<void>(resolve => { release = resolve })
      return original(fixture, body)
    }
    await f.relay.start()
    assert.equal(f.oclr.state.pairing.status, 'nickname_matched')
    f.command({ id: id(70), text: '!mp start', target: '#mp_123' })
    await until(() => Boolean(release))
    // A new same-name login may pair automatically, but cannot resume this binding.
    f.irc.sessionGeneration++
    release()
    await until(() => f.oclr.state.relay.status === 'off')
    assert.equal(f.writes.length, 0)
    assert.equal(f.oclr.state.pairing.status, 'nickname_matched')
    const count = f.requests.length
    await delay(1100)
    assert.equal(f.requests.length, count)
  } finally { await f.relay.stop() }
})

test('lost membership rejects late bot evidence and publishes disconnected without replay', async () => {
  const f = harness()
  try {
    await f.relay.start(); f.command({id: id(80), text: '!mp map 42', target: '#mp_123'})
    await until(() => f.writes.length === 1)
    f.irc.state.room.joined = false
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message: {id: 99, kind: 'bot', sender: 'BanchoBot', text: 'Changed beatmap to https://osu.ppy.sh/b/42 Song'}})
    await until(() => f.oclr.state.relay.status === 'off')
    const sync = f.requests.filter(r => r.action === 'sync').at(-1)
    assert.equal(sync.projection.status, 'disconnected')
    assert.deepEqual(sync.projection.messages, [])
    assert.deepEqual(sync.receipts.map((r: any) => r.status), ['sent', 'unknown'])
    assert.equal(f.writes.length, 1)
  } finally { await f.relay.stop() }
})

test('membership lost during HTTP response cannot dispatch a newly received command', async () => {
  const f = harness(); let release!: () => void
  const original = f.oclr.relayRequest.bind(f.oclr)
  f.oclr.relayRequest = async (fixture, body) => {
    if (body.action === 'sync') await new Promise<void>(resolve => { release = resolve })
    return original(fixture, body)
  }
  try {
    await f.relay.start(); f.command({id: id(81), text: '!mp abort', target: '#mp_123'})
    await until(() => Boolean(release)); f.irc.state.room.joined = false; release()
    await until(() => f.oclr.state.relay.status === 'off')
    assert.equal(f.writes.length, 0)
    assert.ok(f.requests.some(r => r.action === 'disconnect'))
  } finally { await f.relay.stop() }
})

test('conflicting relay Mods produce a failure receipt without dispatch or automatic replay', async () => {
  for (const text of ['!mp mods HD HD', '!mp mods EZ HR', '!mp mods DT HT', '!mp mods DT NC', '!mp mods NF SD', '!mp mods SD PF']) assert.throws(() => relayCommand(text))
  for (const text of ['!mp mods None', '!mp mods HD HR', '!mp mods NF NC Freemod', '!mp mods FI SO MR 4K']) assert.equal(relayCommand(text), text)
  const f = harness()
  try {
    await f.relay.start(); f.command({id:id(82),text:'!mp mods DT HT',target:'#mp_123'})
    await until(() => f.requests.some(r => r.receipts?.some((receipt:any) => receipt.commandId === id(82) && receipt.status === 'failed')))
    assert.equal(f.writes.length, 0)
    await until(() => f.requests.filter(r => r.action === 'sync').length >= 3)
    assert.equal(f.writes.length, 0)
    assert.equal(f.requests.flatMap(r => r.receipts ?? []).filter(r => r.commandId === id(82)).length, 1)
  } finally { await f.relay.stop() }
})

test('creation receiver sends make to BanchoBot once without an existing room, never room commands', async () => {
  const f = harness(); const creates: unknown[] = []
  f.irc.state.room = null as any
  ;(f.irc as any).createWebsiteRoom = (input: unknown, dispatch: () => void) => { dispatch(); creates.push(input); f.irc.state.creation.status = 'awaiting' }
  try {
    await f.relay.start()
    assert.equal(f.requests[0].roomId, 0)
    f.command({id: id(90), text: '!mp map 42', target: 'BanchoBot'})
    await until(() => f.requests.some(r => r.receipts?.some((v: any) => v.status === 'failed')))
    assert.equal(creates.length, 0)
    f.command({id: id(91), text: '!mp make Synthetic room', target: 'BanchoBot'})
    await until(() => creates.length === 1)
    await until(() => f.requests.some(r => r.receipts?.some((v: any) => v.status === 'sent')))
    assert.equal(creates.length, 1)
    assert.equal(f.writes.length, 0)
    assert.deepEqual(creates[0], {name: 'Synthetic room', requestId: id(80), reviewed: true})
    f.irc.state.creation.status = 'unknown'
    await until(() => f.requests.some(r => r.receipts?.some((v: any) => v.status === 'unknown')))
    assert.equal(creates.length, 1)
  } finally { await f.relay.stop() }
})

test('the relay binds a confirmed new room after JOIN and listrefs without settings', async () => {
  const f = harness(); f.irc.state.room = null as any
  ;(f.irc as any).createWebsiteRoom = (_input: unknown, dispatch: () => void) => { dispatch(); f.irc.state.creation.status = 'awaiting' }
  try {
    await f.relay.start(); f.command({id: id(92), text: '!mp make Synthetic room', target: 'BanchoBot'})
    await until(() => f.irc.state.creation.status === 'awaiting')
    f.irc.state.creation = {status: 'created', requestId: id(81), roomId: 456} as any
    f.irc.emit('room-created', {source: 'oclr', requestId: id(80), generation: 1, roomId: 456})
    f.command(null)
    const room = {id: 456, epoch: 2, joined: true, kind: 'match', binding: 'unknown', referee: 'listed'}
    for (const unready of [
      {...room, id: 457},
      {...room, joined: false},
      {...room, referee: 'unknown'},
      {...room, binding: 'mismatch'},
    ]) {
      f.irc.state.room = unready
      const count = f.requests.length
      await until(() => f.requests.length > count)
      assert.equal(f.requests.some(r => r.roomId === 456), false)
    }
    f.irc.state.room = room
    await until(() => f.requests.some(r => r.roomId === 456))
    assert.equal(f.oclr.state.relay.roomId, 456)
    f.command({id: id(93), text: '!mp map 42', target: '#mp_456'})
    await until(() => f.writes.length === 1)
    assert.equal(f.writes[0].roomId, 456)
  } finally { await f.relay.stop() }
})

test('creation receipts distinguish a local rejection from an attempted write without replay', async () => {
  for (const attempted of [false, true]) {
    const f = harness(); f.irc.state.room = null as any
    let calls = 0
    ;(f.irc as any).createWebsiteRoom = (_input: unknown, dispatch: () => void) => {
      calls++
      if (attempted) dispatch()
      f.irc.state.creation.status = attempted ? 'unknown' : 'blocked'
      throw Error('synthetic storage or socket failure')
    }
    try {
      await f.relay.start(); f.command({id: id(94), text: '!mp make Synthetic room', target: 'BanchoBot'})
      await until(() => f.requests.some(r => r.receipts?.length))
      const receipts = f.requests.flatMap(r => r.receipts ?? [])
      assert.deepEqual(receipts, [{commandId: id(94), status: attempted ? 'unknown' : 'failed', reason: attempted ? 'reply_timeout' : 'local_rejected'}])
      await until(() => f.requests.filter(r => r.action === 'sync').length >= 3)
      assert.equal(calls, 1)
    } finally { await f.relay.stop() }
  }
})

test('another pending creation neither makes an unsent request unknown nor replaces its correlation', async () => {
  const f = harness(); f.irc.state.room = null as any
  let calls = 0
  ;(f.irc as any).createWebsiteRoom = (_input: unknown, dispatch: () => void) => { calls++; dispatch(); f.irc.state.creation.status = 'awaiting' }
  try {
    await f.relay.start(); f.command({id: id(110), text: '!mp make Synthetic room', target: 'BanchoBot'})
    await until(() => calls === 1)
    f.command({id: id(111), text: '!mp make Another room', target: 'BanchoBot'})
    await until(() => f.requests.some(r => r.receipts?.some((v: any) => v.commandId === id(111))))
    assert.equal(f.requests.flatMap(r => r.receipts ?? []).find(r => r.commandId === id(111)).status, 'failed')
    // Unrelated source/request/generation cannot attach a room to the first make.
    f.irc.state.creation = {status: 'created', requestId: id(81), roomId: 456} as any
    f.irc.state.room = {id: 456, epoch: 2, joined: true, kind: 'match', binding: 'verified', referee: 'listed'}
    for (const event of [
      {source: 'manual', requestId: id(80), generation: 1},
      {source: 'oclr', requestId: id(79), generation: 1},
      {source: 'oclr', requestId: id(80), generation: 0},
    ]) f.irc.emit('room-created', {...event, roomId: 456})
    const count = f.requests.filter(r => r.action === 'sync').length
    f.command(null)
    await until(() => f.requests.filter(r => r.action === 'sync').length > count)
    assert.equal(f.requests.some(r => r.roomId === 456), false)
    f.irc.emit('room-created', {source: 'oclr', requestId: id(80), generation: 1, roomId: 456})
    await until(() => f.requests.some(r => r.roomId === 456))
    assert.equal(calls, 1)
  } finally { await f.relay.stop() }
})

test('local pre-dispatch rejection reports failed with its reason, while a socket attempt stays unknown', async () => {
  for (const attempted of [false, true]) {
    const f = harness()
    f.irc.relaySend = ((_input: unknown, dispatch?: () => void) => {if (attempted) dispatch?.(); throw Error('synthetic failure')}) as any
    try {
      await f.relay.start(); f.command({id: id(95), text: '!mp timer 30', target: '#mp_123'})
      await until(() => f.requests.some(r => r.receipts?.length))
      const receipt = f.requests.flatMap(r => r.receipts ?? [])[0]
      assert.equal(receipt.status, attempted ? 'unknown' : 'failed')
      assert.equal(f.writes.length, 0)
    } finally {await f.relay.stop()}
  }
})
test('pending operations are rejected before refreshing or attempting a socket write', async () => {
  const f = harness(); f.irc.relayBlocked = () => true
  try {
    await f.relay.start(); f.command({id: id(96), text: '!mp timer 30', target: '#mp_123'})
    await until(() => f.requests.some(r => r.receipts?.length))
    assert.equal(f.requests.flatMap(r => r.receipts ?? [])[0].reason, 'pending_operation')
    assert.equal(f.writes.length, 0)
  } finally {await f.relay.stop()}
})

test('legacy website bind replies never receive unsupported diagnostic fields', async () => {
  const f = harness(false); f.irc.relayBlocked = () => true
  try {
    await f.relay.start(); f.command({id: id(97), text: '!mp timer 30', target: '#mp_123'})
    await until(() => f.requests.some(r => r.receipts?.length))
    assert.deepEqual(f.requests.flatMap(r => r.receipts ?? [])[0], {commandId: id(97), status: 'failed'})
  } finally {await f.relay.stop()}
})


test('BP notices use the bound chat route once, without waiting for a Bancho reply', async () => {
  const f = harness(true, true)
  try {
    await f.relay.start()
    const text = '[OCLR BP #2] BAN NM1 | Synthetic Team | https://osu.ppy.sh/b/10001'
    f.command({id: id(98), text, target: '#mp_123'})
    await until(() => f.writes.length === 1)
    await until(() => f.requests.some(r => r.receipts?.some((receipt: any) => receipt.status === 'notified')))
    assert.equal(f.writes[0].text, text)
    assert.ok(f.requests.some(r => r.bpSync === true))
    await delay(1200)
    assert.equal(f.writes.length, 1)
  } finally { await f.relay.stop() }
})
test('score notices require negotiation and use the bound room once', async () => {
  for (const mode of ['legacy', 'named', 'unsupported']) {
    const supported = mode !== 'unsupported', named = mode === 'named'
    const f = harness(true, true, supported, named)
    const score = named ? '銀河隊 1 - 0 天藍隊' : 'RED 1 - 0 BLUE'
    const text = `[OCLR SCORE #4] NM1 | ${score} | Next: PICK BLUE 天藍隊`
    try {
      await f.relay.start()
      f.command({id: id(199), text, target: '#mp_123'})
      await until(() => f.requests.some(r => r.receipts?.length))
      const receipts = f.requests.flatMap(r => r.receipts ?? [])
      assert.equal(receipts[0].status, supported ? 'notified' : 'failed')
      assert.equal(f.requests.some(r => r.scoreNotices === true), supported)
      assert.equal(f.requests.some(r => r.namedScoreNotices === true), named)
      assert.deepEqual(f.writes.map(write => write.text), supported ? [text] : [])
    } finally { await f.relay.stop() }
  }
})

test('score notices reject extra delimiters, line breaks and oversized Unicode names', () => {
  const notice = '[OCLR SCORE #4] NM1 | 銀河隊 1 - 0 天藍隊 | Series complete'
  assert.ok(isScoreNotice(notice))
  assert.ok(!isScoreNotice(notice.replace('銀河隊', '銀河|隊')))
  assert.ok(!isScoreNotice(`${notice}\n`))
  assert.ok(!isScoreNotice(notice.replace('銀河隊', '銀河\u202e隊')))
  assert.ok(!isScoreNotice(`[OCLR SCORE #4] NM1 | ${'🌌'.repeat(48)} 1 - 0 ${'🌠'.repeat(48)} | Series complete`))
})

test('BP notice waits through local read/throttle activity before one dispatch', async () => {
  const f = harness(true, true)
  let ready = false, checked = 0
  f.irc.relayNoticeReady = () => {checked++; return ready}
  try {
    await f.relay.start()
    f.command({id: id(120), text: '[OCLR BP #58] PICK DT4 | Synthetic | https://osu.ppy.sh/b/2145491', target: '#mp_123'})
    await until(() => checked > 1)
    assert.equal(f.writes.length, 0)
    ready = true
    await until(() => f.requests.some(r => r.receipts?.some((v: any) => v.status === 'notified')))
    assert.equal(f.writes.length, 1)
    assert.equal(f.requests.flatMap(r => r.receipts ?? []).some((v: any) => v.status === 'failed'), false)
    await until(() => f.requests.filter(r => r.action === 'sync').length >= 3)
    assert.equal(f.writes.length, 1)
  } finally {await f.relay.stop()}
})
test('a stopped or replaced binding never sends a waiting BP notice to the new session', async () => {
  for (const change of ['stop', 'room', 'subject', 'irc-login']) {
    const f = harness(true, true)
    let checked = 0
    f.irc.relayNoticeReady = () => {checked++; return false}
    try {
      await f.relay.start()
      f.command({id: id(121), text: '[OCLR BP #66] PICK DT2 | Synthetic | https://osu.ppy.sh/b/3558567', target: '#mp_123'})
      await until(() => checked > 1)
      if (change === 'stop') await f.relay.stop()
      else if (change === 'room') f.irc.state.room.epoch++
      else if (change === 'subject') {f.oclr.state.subject.osuId++; f.oclr.emit('state')}
      else {f.irc.sessionGeneration++; f.irc.emit('state')}
      f.irc.relayNoticeReady = () => true
      await until(() => f.oclr.state.relay.status === 'off')
      assert.equal(f.writes.length, 0)
    } finally {await f.relay.stop()}
  }
})
test('a BP socket attempt that throws stays unknown and is never replayed', async () => {
  const f = harness(true, true)
  let attempts = 0
  f.irc.relayNotice = (_input: unknown, dispatch?: () => void) => {attempts++;dispatch?.();throw Error('synthetic socket failure')}
  try {
    await f.relay.start()
    f.command({id: id(122), text: '[OCLR BP #68] TB TB1 | TB | https://osu.ppy.sh/b/1751858', target: '#mp_123'})
    await until(() => f.requests.some(r => r.receipts?.length))
    assert.equal(f.requests.flatMap(r => r.receipts ?? [])[0].status, 'unknown')
    await until(() => f.requests.filter(r => r.action === 'sync').length >= 3)
    assert.equal(attempts, 1)
  } finally {await f.relay.stop()}
})
test('Bancho FreeMod room acknowledgement may omit global NF without dropping speed Mods', () => {
  assert.equal(relayReply('!mp mods NF Freemod', 'Disabled all mods, enabled FreeMod'), 'confirmed')
  assert.equal(relayReply('!mp mods NF DT Freemod', 'Enabled DoubleTime, enabled FreeMod'), 'confirmed')
  for (const [command, reply] of [
    ['!mp mods NF', 'Disabled all mods, disabled FreeMod'],
    ['!mp mods NF DT Freemod', 'Disabled all mods, enabled FreeMod'],
    ['!mp mods NF Freemod', 'Disabled all mods, disabled FreeMod'],
    ['!mp mods Freemod', 'Enabled NoFail, enabled FreeMod'],
    ['!mp mods NF HR Freemod', 'Disabled all mods, enabled FreeMod'],
    ['!mp mods NF Freemod', 'Enabled Unknown, enabled FreeMod'],
  ]) assert.equal(relayReply(command, reply), null)
})
test('a busy BP notice reaches its bounded deadline without writing or replaying', async (t) => {
  const f = harness(true, true)
  let clock = 0
  f.irc.relayNoticeReady = () => false
  t.mock.method(performance, 'now', () => clock += 9000)
  try {
    await f.relay.start()
    f.command({id:id(123),text:'[OCLR BP #66] PICK DT2 | Synthetic | https://osu.ppy.sh/b/3558567',target:'#mp_123'})
    await until(() => f.requests.some(r=>r.receipts?.length))
    assert.equal(f.writes.length,0)
    assert.deepEqual(f.requests.flatMap(r=>r.receipts??[])[0],{commandId:id(123),status:'failed',reason:'room_checks'})
    f.irc.relayNoticeReady = () => true
    await until(() => f.requests.filter(r=>r.action==='sync').length>=3)
    assert.equal(f.writes.length,0)
  } finally {t.mock.restoreAll();await f.relay.stop()}
})
test('the reported NF FreeMod reply confirms only the pending command in its bound room', async () => {
  const f=harness()
  try {
    await f.relay.start()
    f.command({id:id(124),text:'!mp mods NF Freemod',target:'#mp_123'})
    await until(()=>f.writes.length===1)
    const message={id:30,kind:'bot',sender:'BanchoBot',text:'Disabled all mods, enabled FreeMod'}
    f.irc.emit('message',{roomId:456,roomEpoch:1,message})
    f.irc.emit('message',{roomId:123,roomEpoch:1,message:{...message,sender:'Player'}})
    await until(()=>f.requests.filter(r=>r.action==='sync').length>=2)
    assert.equal(f.requests.flatMap(r=>r.receipts??[]).some((r:any)=>r.status==='confirmed'),false)
    f.irc.emit('message',{roomId:123,roomEpoch:1,message})
    await until(()=>f.requests.some(r=>r.receipts?.some((v:any)=>v.status==='confirmed')))
    assert.equal(f.writes.length,1)
  } finally {await f.relay.stop()}
})
test('legacy servers never negotiate BP notices and malformed notice text remains rejected', async () => {
  const f = harness(true, false)
  try {
    await f.relay.start()
    f.command({id: id(99), text: '[OCLR BP #2] BAN NM1 | Synthetic | https://osu.ppy.sh/b/10001', target: '#mp_123'})
    await until(() => f.requests.some(r => r.receipts?.some((receipt: any) => receipt.status === 'failed')))
    assert.equal(f.writes.length, 0)
    assert.ok(f.requests.every(r => r.bpSync === undefined))
  } finally { await f.relay.stop() }
})


test('a typed room mutation ends website reply correlation without replay or false confirmation', async () => {
  const f=harness()
  try {
    await f.relay.start();f.command({id:id(50),text:'!mp map 42',target:'#mp_123'})
    await until(()=>f.writes.length===1)
    f.irc.emit('manual-command',{roomId:999,roomEpoch:1})
    f.irc.emit('manual-command',{roomId:123,roomEpoch:2})
    assert.throws(()=>f.relay.localBinding({roomId:123,roomEpoch:1}))
    f.irc.emit('manual-command',{roomId:123,roomEpoch:1})
    f.irc.emit('message',{roomId:123,roomEpoch:1,message:{id:1,kind:'bot',sender:'BanchoBot',text:'Changed beatmap to https://osu.ppy.sh/b/42 Song'}})
    await until(()=>f.requests.some(r=>r.receipts?.some((receipt:any)=>receipt.status==='unknown')))
    const receipts=f.requests.flatMap(r=>r.receipts??[])
    assert.deepEqual(receipts.map(r=>r.status),['sent','unknown'])
    assert.equal(f.writes.length,1)
    assert.ok(f.relay.localBinding({roomId:123,roomEpoch:1}))
  } finally {await f.relay.stop()}
})

test('pre-creation relay accepts ordinary chats and only creates on an explicit website command', async () => {
  for (const kind of ['private', 'channel']) {
    const f = harness(); const creates: unknown[] = []
    f.irc.state.room = {...f.irc.state.room, id: -1, kind} as any
    ;(f.irc as any).createWebsiteRoom = (input: unknown, dispatch: () => void) => { dispatch(); creates.push(input); f.irc.state.creation.status = 'awaiting' }
    try {
      await f.relay.start()
      assert.equal(f.requests[0].roomId, 0)
      assert.equal(creates.length, 0)
      f.command({id: id(190), text: '!mp make Synthetic room', target: 'BanchoBot'})
      await until(() => creates.length === 1)
      assert.equal(f.writes.length, 0)
    } finally { await f.relay.stop() }
  }
})

test('pre-creation relay refreshes an expired panel once without asking for a nonexistent room', async () => {
  const f = harness(); f.irc.state.room = null as any; f.oclr.state.panelState = 'stale'
  let reads = 0
  ;(f.oclr as any).readPanel = async () => { reads++; f.oclr.state.panelState = 'fresh' }
  try {
    await f.relay.start()
    assert.equal(reads, 1)
    assert.equal(f.requests[0].roomId, 0)
    assert.equal(f.oclr.state.relay.status, 'connected')
    assert.equal(f.writes.length, 0)
  } finally { await f.relay.stop() }
})

test('refreshing before relay bind rejects duplicate starts and cancelled or changed identities', async () => {
  for (const change of ['stop', 'fixture', 'irc-session', 'website-session', 'room']) {
    const f = harness(); f.irc.state.room = null as any; f.oclr.state.panelState = 'stale'
    let release!: () => void
    ;(f.oclr as any).readPanel = async () => { await new Promise<void>(resolve => {release = resolve}); f.oclr.state.panelState = 'fresh' }
    try {
      const starting = f.relay.start()
      await assert.rejects(f.relay.start(), {code: 'RELAY_ALREADY_ACTIVE'})
      if (change === 'stop') await f.relay.stop()
      if (change === 'fixture') f.oclr.state.selectedFixtureId = id(102)
      if (change === 'irc-session') f.irc.sessionGeneration++
      if (change === 'website-session') f.oclr.sessionGeneration++
      if (change === 'room') f.irc.state.room = {id: 456, epoch: 2} as any
      release()
      await assert.rejects(starting, {code: 'CANCELLED'})
      assert.equal(f.requests.length, 0)
    } finally { await f.relay.stop() }
  }
})

test('make checks the recorded MP before writing and reports why an attempt was refused', async () => {
  const closed = {match: {id: 456, end_time: '2020-01-01T00:00:00Z'}, current_game_id: null}
  const terminal = { id: 41, timestamp: '2020-01-01T00:00:00Z', user_id: null, game: null, detail: { type: 'other', text: 'The match was disbanded!' } }
  const afterDisband = {
    match: { id: 456, end_time: null }, current_game_id: 2, first_event_id: 1, latest_event_id: 42,
    events: [terminal, { id: 42, user_id: 50, detail: { type: 'player-left' } }],
  }
  const cases = [
    {name:'closed', data:closed, reason:null},
    {name:'closed in this session', status:'created', data:closed, reason:null},
    {name:'open', data:{match:{id:456, end_time:null},current_game_id:null}, reason:'make_previous_open'},
    {name:'terminal event', data:{match:{id:456,end_time:null},current_game_id:null,latest_event_id:42,events:[{id:42,timestamp:'2020-01-01T00:00:00Z',user_id:null,game:null,detail:{type:'match-disbanded'}}]}, reason:null},
    {name:'legacy disband before departure', data:afterDisband, reason:null},
    {name:'official disband with actor', data:{...afterDisband, events:[{...terminal, user_id: 50, detail: { type: 'match-disbanded' }}]}, reason:null},
    {name:'player text impersonating a disband', data:{...afterDisband, events:[{...terminal, user_id: 50}]}, reason:'make_previous_open'},
    {name:'disband confirmed by IRC', disbanded:true, reason:null},
    {name:'conflicting current game',data:{...closed,current_game_id:2},reason:'make_mp_unavailable'},
    {name:'wrong room', data:{...closed,match:{...closed.match,id:457}}, reason:'make_mp_unavailable'},
    {name:'lookup failed', reason:'make_mp_unavailable'},
    {name:'lookup recovered', data:closed, reason:null, recover:true},
    {name:'fixture changed during read', fixtureChange:true, data:closed, reason:'make_access'},
    {name:'room changed during read', change:true, data:closed, reason:'make_review'},
    {name:'pending creation', status:'awaiting', reason:'make_busy'},
    {name:'result unknown', status:'unknown', reason:'make_review'},
    {name:'storage blocked', status:'blocked', reason:'make_storage'},
    {name:'unresolved record after login', review:true, reason:'make_review'},
    {name:'older HTTPS server', legacy:true, reason:'local_rejected'},
  ]
  await Promise.all(cases.map(async c => {
    const reads: string[] = []
    const f = harness(true,false,false,false, async (url, init) => {
      reads.push(String(url))
      assert.equal(init?.redirect, 'error')
      if (c.fixtureChange) f.oclr.state.selectedFixtureId = id(201)
      if (c.change) f.irc.state.creation.requestId = id(1234)
      if (c.recover && reads.length === 1) return new Response(null, {status:503})
      return c.data ? Response.json(c.data) : new Response(null, {status:404})
    }, !c.legacy)
    f.irc.state.room = null as any
    if (c.disbanded) Object.assign(f.irc, { wasRoomDisbanded: (id: number) => id === 456 })
    Object.assign(f.irc.state.creation,{status:c.status ?? 'unreviewed',roomId:c.review ? null : 456,needsReview:!!c.review})
    ;(f.irc as any).createWebsiteRoom = (input: unknown, dispatch: () => void) => { dispatch(); f.writes.push(input) }
    try {
      await f.relay.start()
      f.command({id:id(191),text:'!mp make OCLR S11: (紅隊) vs (藍隊)', target:'BanchoBot'})
      await until(() => f.requests.some(r => r.receipts?.length))
      const receipt = f.requests.flatMap(r => r.receipts ?? [])[0]
      assert.deepEqual(receipt, {commandId:id(191), status:c.reason ? 'failed' : 'sent', ...(c.reason ? {reason:c.reason} : {})}, c.name)
      assert.equal(f.writes.length,c.reason ? 0 : 1,c.name)
      const unchecked = c.disbanded || c.review || ['awaiting','unknown','blocked'].includes(c.status ?? '')
      const expectedReads = unchecked ? 0 : c.recover || c.reason === 'make_mp_unavailable' || c.legacy ? 2 : 1
      assert.deepEqual(reads, Array(expectedReads).fill('https://osu.ppy.sh/community/matches/456?limit=20'), c.name)
    } finally { await f.relay.stop() }
  }))
})

test('pre-creation relay still requires an available panel and rejects a hidden match tab', async () => {
  for (const reason of ['panel', 'hidden-room']) {
    const f = harness(); f.irc.state.room = null as any
    if (reason === 'panel') {f.oclr.state.panelState = 'stale'; (f.oclr as any).readPanel = async () => {}}
    if (reason === 'hidden-room') (f.irc.state as any).rooms = [{channel: '#mp_456', joined: true}]
    try {
      await assert.rejects(f.relay.start(), {code: reason === 'panel' ? 'RELAY_PANEL_NOT_READY' : 'RELAY_ROOM_NOT_READY'})
      assert.equal(f.requests.length, 0)
      assert.equal(f.writes.length, 0)
    } finally { await f.relay.stop() }
  }
})

test('force make requires a matching unused offer and still refuses a known-open room', async () => {
  await Promise.all(['unknown', 'open', 'changed room', 'invalid offer'].map(async outcome => {
    let reads = 0
    const f = harness(true, false, false, false, async () => {
      if (++reads === 3 && outcome === 'open') {
        return Response.json({ match: { id: 456, end_time: null }, current_game_id: null })
      }
      return new Response(null, { status: 503 })
    }, true, true)
    f.irc.state.room = null as any
    Object.assign(f.irc.state.creation, { roomId: 456 })
    ;(f.irc as any).createWebsiteRoom = (input: unknown, dispatch: () => void) => {
      dispatch()
      f.writes.push(input)
      f.irc.state.creation.status = 'awaiting'
    }
    const first = { id: id(191), target: 'BanchoBot', text: '!mp make Synthetic new room' }
    const receipt = (commandId: string) => f.requests.flatMap(r => r.receipts ?? []).find(r => r.commandId === commandId)
    try {
      await f.relay.start()
      f.command(first)
      await until(() => receipt(first.id) !== undefined)
      assert.equal(receipt(first.id).reason, 'make_force_available')
      assert.deepEqual(f.writes, [])

      if (outcome === 'changed room') f.irc.state.creation.roomId = 457 as any
      const forced = { ...first, id: id(192), forceFromCommandId: outcome === 'invalid offer' ? id(193) : first.id }
      f.command(forced)
      await until(() => receipt(forced.id) !== undefined)
      assert.equal(receipt(forced.id).status, outcome === 'unknown' ? 'sent' : 'failed')
      assert.equal(receipt(forced.id).reason, outcome === 'unknown' ? undefined : outcome === 'open' ? 'make_previous_open' : 'make_review')
      assert.equal(reads, outcome === 'unknown' || outcome === 'open' ? 3 : 2)
      assert.equal(f.writes.length, outcome === 'unknown' ? 1 : 0)

      const duplicate = { ...forced, id: id(194) }
      f.command(duplicate)
      await until(() => receipt(duplicate.id) !== undefined)
      assert.equal(receipt(duplicate.id).status, 'failed')
      assert.equal(f.writes.length, outcome === 'unknown' ? 1 : 0)
    } finally { await f.relay.stop() }
  }))
})

test('a pending Mods command waits for room readiness without requesting any settings reads', async t => {
  const f = harness()
  let clock = 0, reads = 0
  t.mock.method(performance, 'now', () => clock += 1000)
  let ready = false, checked = false
  f.irc.state.room.binding = 'unknown'
  f.irc.relayReady = () => { checked = true; return ready }
  f.irc.relayRefresh = () => { reads++ }
  try {
    await f.relay.start()
    f.command({id: id(131), text: '!mp mods NF HR', target: '#mp_123'})
    await until(() => checked)
    assert.equal(f.writes.length, 0)
    ready = true
    await until(() => f.requests.some(request => request.receipts?.some((r: any) => r.status === 'sent')))
    assert.equal(reads, 0)
    assert.equal(f.writes.length, 1)
  } finally { await f.relay.stop() }
})

test('closing proof survives leaving the room and one lost HTTP receipt without repeating close', async () => {
  const f = harness()
  const original = f.oclr.relayRequest.bind(f.oclr)
  const attempts: any[] = []
  f.oclr.relayRequest = async (fixtureId, request) => {
    if (request.receipts?.some((r: any) => r.status === 'confirmed')) {
      attempts.push(request)
      if (attempts.length === 1) throw new OclrError('SERVICE_UNAVAILABLE')
    }
    return original(fixtureId, request)
  }
  try {
    await f.relay.start()
    f.command({id: id(132), text: '!mp close', target: '#mp_123'})
    await until(() => f.writes.length === 1)
    const message = {id: 7, kind: 'bot', sender: 'BanchoBot', text: 'Closed the match', time: new Date().toISOString()}
    f.irc.emit('message', {roomId: 123, roomEpoch: 1, message})
    f.irc.state.room.joined = false
    f.irc.state.messages = [{...message, id: 8, text: 'Unrelated channel'}]
    await until(() => f.oclr.state.relay.status === 'off')
    assert.equal(f.writes.length, 1)
    assert.equal(attempts.length, 2)
    assert.deepEqual(attempts[0], attempts[1])
    assert.equal(attempts[1].projection.status, 'disconnected')
    assert.deepEqual(attempts[1].projection.messages.map((m: any) => [m.id, m.text]), [['7', 'Closed the match']])
    assert.equal(attempts[1].receipts.at(-1).evidence.target, '#mp_123')
    assert.equal(relayReply('!mp abort', 'Aborted the match!'), 'confirmed')
    assert.equal(relayReply('!mp close', 'The match has finished!'), null)
  } finally { await f.relay.stop() }
})
