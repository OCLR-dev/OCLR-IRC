import test, { type TestContext } from 'node:test'
import { Server, type AddressInfo, type ListenOptions } from 'node:net'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import {
  LocalIrcBridge,
  localPort,
  localTlsPort,
} from '../src/main/local-irc-bridge.ts'
import { localIrcProofs } from '../src/main/local-irc-proofs.ts'
import { localEventPlan } from '../src/main/local-relay-plan.ts'
import { panelSchema } from '../src/shared/oclr-contracts.ts'
import type { OclrSession } from '../src/main/oclr.ts'
import { id, subject } from './fixtures/oclr.ts'
import { exhibitionPanel } from './fixtures/exhibition-panel.ts'

// Bind the actual bridge listeners on ephemeral ports so a running desktop can keep its projection.
function isolatedPorts(t: TestContext) {
  const servers = new Map<number, Server>()
  const listen = Server.prototype.listen
  t.mock.method(Server.prototype, 'listen', function(this: Server, options: ListenOptions) {
    assert.equal(options.host, '127.0.0.1')
    assert.ok(options.port === localPort || options.port === localTlsPort)
    servers.set(options.port, this)
    return listen.call(this, {...options, port:0})
  })
  return (port: number) => (servers.get(port)!.address() as AddressInfo).port
}

test(
  'paired loopback queues once and reports receipts even after a lost acknowledgement',
  { timeout: 10000 },
  async (t) => {
    const portFor = isolatedPorts(t)
    const panel = panelSchema.parse(exhibitionPanel()).data
    const fixtureId = panel.workspace.fixture.id
    const state = {
      subject,
      selectedFixtureId: fixtureId,
      panelState: 'fresh',
      panel,
    }
    const sessionId = id(991),
      digest = randomBytes(32).toString('hex')
    const localPairingProofs = (
      fixture: string,
      user: number,
      desktopNonce: string,
      clientNonce: string,
    ) =>
      localIrcProofs(
        digest,
        sessionId,
        fixture,
        user,
        desktopNonce,
        clientNonce,
      )
    const oclr = {
      state,
      localPairingProofs,
      readPanel: async () => {},
    } as unknown as OclrSession
    const origin = 'https://referee.example.test',
      roomId = 123
    const reads: string[] = []
    let mpGame: { id: number; beatmap_id: number; start_time: string } | undefined
    const bridge = new LocalIrcBridge(oclr, origin, async (url) => {
      reads.push(String(url))
      return Response.json({
        match: { id: roomId, end_time: new Date().toISOString() },
        current_game_id: null,
        events: mpGame ? [{ game: mpGame }] : [],
      })
    })
    t.after(() => bridge.stop())
    await bridge.request(fixtureId, {
      action: 'bind',
      roomId,
      ircUsername: subject.username,
    })
    const url = 'ws://127.0.0.1:' + portFor(localPort) + '/oclr-irc/v1'
    const foreign = new WebSocket(url, { origin: 'https://other.example.test' })
    await assert.rejects(once(foreign, 'open'), /401/)
    const unpaired = new WebSocket(url, { origin })
    const invalid = once(unpaired, 'close')
    await once(unpaired, 'open')
    unpaired.send(
      JSON.stringify({
        type: 'pair',
        fixtureId,
        subject: subject.osuId,
        nonce: '0'.repeat(48),
        proof: '0'.repeat(64),
      }),
    )
    assert.equal((await invalid)[0], 1008)
    const denied = new WebSocket(url, { origin })
    await once(denied, 'open')
    denied.send(
      JSON.stringify({
        type: 'hello',
        fixtureId,
        subject: subject.osuId,
        nonce: 'a'.repeat(48),
      }),
    )
    const [challengeBytes] = await once(denied, 'message')
    const challengeOnly = JSON.parse(challengeBytes.toString())
    // A local listener's public proof cannot stand in for a browser grant.
    denied.send(JSON.stringify({ type: 'pair', proof: challengeOnly.proof }))
    assert.equal((await once(denied, 'close'))[0], 1008)
    const socket = new WebSocket(url, { origin })
    t.after(() => socket.terminate())
    // Adjacent pairing and state frames can arrive before the next await.
    const messages: any[] = []
    socket.on('message', (data) => messages.push(JSON.parse(data.toString())))
    async function receive(type: string) {
      for (let i = 0; i < 100; i++) {
        const index = messages.findIndex((m) => m.type === type)
        if (index !== -1) return messages.splice(index, 1)[0]
        await new Promise((r) => setTimeout(r, 5))
      }
      throw Error('Missing ' + type)
    }
    const nonce = randomBytes(24).toString('hex')
    await once(socket, 'open')
    socket.send(
      JSON.stringify({
        type: 'hello',
        fixtureId,
        subject: subject.osuId,
        nonce,
      }),
    )
    const challenge = await receive('authorize')
    const proofs = localPairingProofs(
      fixtureId,
      subject.osuId,
      challenge.nonce,
      nonce,
    )
    assert.equal(challenge.proof, proofs.desktopProof)
    assert.equal(challenge.sessionId, sessionId)
    assert.equal(challenge.browserProof, undefined)
    socket.send(JSON.stringify({ type: 'pair', proof: proofs.browserProof }))
    assert.equal((await receive('paired')).proof, proofs.finishProof)
    await receive('state')
    const body = {
      action: 'queue',
      text: '!mp timer 90',
      requestKey: randomUUID(),
    }
    async function submit(payload: object) {
      socket.send(
        JSON.stringify({ type: 'request', id: randomUUID(), body: payload }),
      )
      return receive('reply')
    }
    assert.equal((await submit(body)).ok, true)
    assert.equal((await submit(body)).view.commands.length, 1)
    assert.equal((await submit({ ...body, text: '!mp abort' })).ok, false)
    const tick = (sequence: number, receipts: unknown[] = [], messages: unknown[] = []) =>
      bridge.request(fixtureId, {
        action: 'sync',
        sequence,
        projection: { status: 'connected', messages },
        receipts,
      })
    const sent = (await tick(1)).value.data.command!
    assert.equal(sent.text, body.text)
    assert.equal(sent.target, '#mp_123')
    assert.equal(
      (
        await tick(2, [
          { commandId: sent.id, status: 'sent' },
          { commandId: sent.id, status: 'confirmed' },
        ])
      ).value.data.command,
      null,
    )
    const ack = await submit(body)
    assert.equal(ack.view.commands[0].status, 'confirmed')
    assert.equal(
      (await submit({ action: 'sync_selection', eventId: id(401) })).ok,
      true,
    )
    const notice = (await tick(3)).value.data.command!
    assert.match(notice.text, /Next: BAN RED/)
    assert.equal(
      (await tick(4, [{ commandId: notice.id, status: 'failed' }])).value.data
        .command,
      null,
    )
    const stopped = await submit({ action: 'sync_selection', eventId: id(401) })
    assert.equal(stopped.view.commands.at(-1).text, '!mp timer 60')
    assert.equal(stopped.view.commands.at(-1).status, 'failed')
    assert.equal(
      (
        await submit({
          action: 'queue',
          requestKey: randomUUID(),
          text: ' !mp close ',
        })
      ).ok,
      false,
    )
    assert.equal(
      (
        await submit({
          action: 'queue',
          requestKey: randomUUID(),
          text: '!mp close',
        })
      ).ok,
      false,
    )
    assert.deepEqual(reads, [])

    state.panel = panelSchema.parse(exhibitionPanel(false, true)).data
    const bp = { action: 'sync_selection', eventId: id(402) }
    assert.equal((await submit(bp)).ok, true)
    const pickNotice = (await tick(5)).value.data.command!
    assert.match(pickNotice.text, /PICK/)
    const map = (await tick(6, [{ commandId: pickNotice.id, status: 'notified' }])).value.data.command!
    assert.match(map.text, /^!mp map /)
    bridge.markWritten(map.id)
    const line = (id: string, sender: string, text: string) =>
      ({ id, sender, text, at: new Date().toISOString() })
    const echoedMap = line('100', subject.username, map.text)
    const waiting = await tick(7, [{ commandId: map.id, status: 'unknown', reason: 'reply_timeout' }], [echoedMap])
    assert.equal(waiting.value.data.command, null)
    assert.equal((await submit({ action: 'status' })).view.commands.at(-1).status, 'queued')
    const lateReply = line('101', 'BanchoBot', 'Changed beatmap to https://osu.ppy.sh/b/900000101 Synthetic')
    const mods = (await tick(8, [], [echoedMap, lateReply])).value.data.command!
    assert.match(mods.text, /^!mp mods /)
    assert.equal((await submit(bp)).view.commands.filter((c: {id: string}) => c.id === map.id).length, 1)
    bridge.markWritten(mods.id)
    const echoedMods = line('102', subject.username, mods.text)
    assert.equal((await tick(9, [{ commandId: mods.id, status: 'failed', reason: 'bancho_rejected' }], [echoedMods])).value.data.command, null)
    assert.equal(mods.text, '!mp mods NF HD')
    const lateMods = line('103', 'BanchoBot', 'Enabled NoFail, Hidden, disabled FreeMod')
    const timer = (await tick(10, [], [echoedMods, lateMods])).value.data.command!
    assert.equal(timer.text, '!mp timer 120')
    bridge.markWritten(timer.id)
    await tick(11, [{ commandId: timer.id, status: 'confirmed' }])

    const start = { action: 'queue', text: '!mp start 10', requestKey: randomUUID() }
    assert.equal((await submit(start)).ok, true)
    const startCommand = (await tick(12)).value.data.command!
    assert.equal(startCommand.text, start.text)
    bridge.markWritten(startCommand.id)
    const transcript = [
      line('1', subject.username, start.text),
      line('2', 'BanchoBot', 'Match starts in 5 seconds'),
    ]
    await tick(13, [{ commandId: startCommand.id, status: 'sent' }], transcript)
    assert.equal((await submit(start)).view.commands.at(-1).status, 'sent')
    transcript.push(
      line('3', 'BanchoBot', 'Match starts in 10 seconds'),
      line('4', 'BanchoBot', 'Queued the match to start in 10 seconds'),
    )
    assert.equal((await tick(14, [], transcript)).value.data.command, null)
    const scheduled = (await submit(start)).view.commands.at(-1)
    assert.equal(scheduled.status, 'confirmed')
    assert.equal(scheduled.start, undefined, 'a countdown alone cannot record the attempt')
    transcript.push(line('5', 'BanchoBot', 'Good luck, have fun!'))
    await tick(15, [], transcript)
    assert.equal((await submit(start)).view.commands.at(-1).start, undefined)
    transcript.push(line('6', 'BanchoBot', 'The match has started!'))
    await tick(16, [], transcript)
    assert.equal((await submit(start)).view.commands.at(-1).start, undefined)
    transcript.push(line('7', 'BanchoBot', 'Beatmap: https://osu.ppy.sh/b/900000101 Synthetic'))
    await tick(17, [], transcript)
    assert.equal((await submit(start)).view.commands.at(-1).start.pickId, id(402))

    const recovered = { action: 'queue', text: '!mp start 5', requestKey: randomUUID() }
    assert.equal((await submit(recovered)).ok, true)
    const queuedStart = (await tick(18)).value.data.command!
    bridge.markWritten(queuedStart.id)
    const echoedStart = line('110', subject.username, recovered.text)
    const now = Date.now()
    mpGame = { id: 1, beatmap_id: 900000101, start_time: new Date(now + 5000).toISOString() }
    const clock = t.mock.method(Date, 'now', () => now + 6000)
    try {
      await tick(19, [{ commandId: queuedStart.id, status: 'unknown', reason: 'reply_timeout' }], [echoedStart])
      const recoveredView = await submit({ action: 'status' })
      assert.equal(recoveredView.view.commands.at(-1).status, 'confirmed')
      assert.equal(recoveredView.view.commands.at(-1).start.attemptId, state.panel.workspace.projection.activeSelections.at(-1)?.attempts.at(-1)?.id)
      assert.equal(reads.length, 1)
    } finally {
      clock.mock.restore()
      reads.length = 0
    }

    state.panel.workspace.projection.complete = true
    const close = {
      action: 'queue',
      requestKey: randomUUID(),
      text: '!mp close',
    }
    assert.equal((await submit(close)).ok, true)
    const closing = (await tick(20)).value.data.command!
    bridge.markWritten(closing.id)
    await bridge.request(fixtureId, {
      action: 'sync',
      sequence: 21,
      projection: { status: 'disconnected', messages: [] },
      receipts: [
        { commandId: closing.id, status: 'unknown', reason: 'target_changed' },
      ],
    })
    for (let i = 0; i < 10 && !bridge.confirmed(closing.id); i++)
      await new Promise((resolve) => setImmediate(resolve))
    assert.equal(bridge.confirmed(closing.id), true)
    assert.deepEqual(reads, [
      'https://osu.ppy.sh/community/matches/123?limit=20',
    ])
    state.panel.workspace.canRecord = false
    assert.equal(
      (await submit({ ...body, requestKey: randomUUID() })).ok,
      false,
    )
  },
)

test('local pick plans use the saved team, map, mods and preparation timer', () => {
  const input = exhibitionPanel(false, true)
  const w = panelSchema.parse(input).data.workspace
  const plan = localEventPlan(w, id(402), subject.osuId)
  assert.match(plan[0], /PICK HD1/)
  assert.deepEqual(plan.slice(1), [
    '!mp map 900000101 0',
    '!mp mods NF HD',
    '!mp timer 120',
  ])
  assert.throws(() => localEventPlan(w, id(402), subject.osuId + 1))
})

test('trusted WSS pairs with the same account and excludes a second WS controller', async (t) => {
  const portFor = isolatedPorts(t)
  const directory = mkdtempSync(join(tmpdir(), 'oclr-test-tls-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const cert = join(directory, 'cert.pem'),
    key = join(directory, 'key.pem')
  const config = join(directory, 'cert.cnf')
  writeFileSync(
    config,
    '[req]\ndistinguished_name=dn\nx509_extensions=ext\n[dn]\n[ext]\nsubjectAltName=IP:127.0.0.1\n',
  )
  execFileSync(
    'openssl',
    [
      'req',
      '-newkey',
      'rsa:2048',
      '-x509',
      '-nodes',
      '-days',
      '1',
      '-config',
      config,
      '-subj',
      '/CN=synthetic',
      '-out',
      cert,
      '-keyout',
      key,
    ],
    { stdio: 'pipe' },
  )
  const panel = panelSchema.parse(exhibitionPanel()).data
  const fixture = panel.workspace.fixture.id,
    origin = 'https://referee.example.test'
  const digest = randomBytes(32).toString('hex'),
    session = randomUUID()
  const oclr = {
    state: { subject, panel, selectedFixtureId: fixture, panelState: 'fresh' },
    localPairingProofs: (f: string, user: number, d: string, b: string) =>
      localIrcProofs(digest, session, f, user, d, b),
  } as unknown as OclrSession
  const bridge = new LocalIrcBridge(oclr, origin, fetch, { cert, key })
  t.after(() => bridge.stop())
  await bridge.request(fixture, {
    action: 'bind',
    roomId: 0,
    ircUsername: subject.username,
  })
  const url = 'wss://127.0.0.1:' + portFor(localTlsPort) + '/oclr-irc/v1'
  await assert.rejects(
    once(new WebSocket(url, { origin }), 'open'),
    /self.signed/i,
  )
  const ca = readFileSync(cert)
  await assert.rejects(
    once(
      new WebSocket(url, { origin: 'https://other.example.test', ca }),
      'open',
    ),
    /401/,
  )
  const client = new WebSocket(url, { origin, ca })
  t.after(() => client.terminate())
  await once(client, 'open')
  const nonce = randomBytes(24).toString('hex')
  client.send(
    JSON.stringify({
      type: 'hello',
      fixtureId: fixture,
      subject: subject.osuId,
      nonce,
    }),
  )
  const challenge = JSON.parse(String((await once(client, 'message'))[0]))
  const proofs = localIrcProofs(
    digest,
    session,
    fixture,
    subject.osuId,
    challenge.nonce,
    nonce,
  )
  assert.equal(challenge.proof, proofs.desktopProof)
  client.send(JSON.stringify({ type: 'pair', proof: proofs.browserProof }))
  assert.deepEqual(JSON.parse(String((await once(client, 'message'))[0])), {
    type: 'paired',
    recovery: true,
    proof: proofs.finishProof,
  })
  // Exercise pre-creation requests over an actual paired local socket.
  const queue = async (requestKey: string, forceFromCommandId?: string) => {
    const id = randomUUID()
    const reply = new Promise<any>((resolve) => {
      function onMessage(raw: Buffer) {
        const value = JSON.parse(raw.toString())
        if (value.type === 'reply' && value.id === id) {
          client.off('message', onMessage)
          resolve(value)
        }
      }
      client.on('message', onMessage)
    })
    client.send(
      JSON.stringify({
        type: 'request',
        id,
        body: { action: 'queue', requestKey, text: '!mp make Local test', forceFromCommandId },
      }),
    )
    return reply
  }
  const tick = (sequence: number, receipts: unknown[] = []) =>
    bridge.request(fixture, {
      action: 'sync',
      sequence,
      projection: { status: 'connected', messages: [] },
      receipts,
    })
  const requestKey = randomUUID()
  assert.equal((await queue(requestKey)).ok, true)
  const blocked = (await tick(1)).value.data.command!
  assert.equal(blocked.target, 'BanchoBot')
  assert.equal(bridge.canDispatch(blocked.id), true)
  await tick(2, [
    { commandId: blocked.id, status: 'failed', reason: 'make_previous_open' },
  ])
  const replay = await queue(requestKey)
  assert.equal(replay.view.commands[0].recordError, 'relay:make_previous_open')
  assert.equal((await queue(randomUUID(), blocked.id)).reason, 'make_review')
  assert.equal((await tick(3)).value.data.command, null)
  assert.equal((await queue(randomUUID())).ok, true)
  const next = (await tick(4)).value.data.command!
  await tick(12, [
    { commandId: next.id, status: 'failed', reason: 'make_force_available' },
  ])
  const forceKey = randomUUID()
  const forced = await queue(forceKey, next.id)
  assert.equal(forced.ok, true)
  assert.equal(forced.view.commands.find((command: { id: string }) => command.id === next.id).forceMakeAvailable, true)
  assert.equal((await queue(forceKey, next.id)).ok, true)
  assert.equal((await queue(randomUUID(), next.id)).reason, 'make_review')
  const dispatched = (await tick(13)).value.data.command!
  assert.equal(dispatched.forceFromCommandId, next.id)
  await tick(14, [
    { commandId: dispatched.id, status: 'unknown', reason: 'reply_timeout' },
  ])
  assert.equal((await queue(randomUUID())).reason, 'make_review')
  const duplicate = new WebSocket(
    'ws://127.0.0.1:' + portFor(localPort) + '/oclr-irc/v1',
    { origin },
  )
  await assert.rejects(once(duplicate, 'open'), /401/)
})
