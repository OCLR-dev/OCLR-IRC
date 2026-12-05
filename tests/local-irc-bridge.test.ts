import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { LocalIrcBridge, localPort } from '../src/main/local-irc-bridge.ts'
import { localIrcProofs } from '../src/main/local-irc-proofs.ts'
import { localEventPlan } from '../src/main/local-relay-plan.ts'
import { panelSchema } from '../src/shared/oclr-contracts.ts'
import type { OclrSession } from '../src/main/oclr.ts'
import { id, subject } from './fixtures/oclr.ts'
import { exhibitionPanel } from './fixtures/exhibition-panel.ts'

test(
  'paired loopback queues once and reports receipts even after a lost acknowledgement',
  { timeout: 10000 },
  async (t) => {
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
    const bridge = new LocalIrcBridge(oclr, origin, async (url) => {
      reads.push(String(url))
      return Response.json({
        match: { id: roomId, end_time: new Date().toISOString() },
        current_game_id: null,
        events: [],
      })
    })
    t.after(() => bridge.stop())
    await bridge.request(fixtureId, {
      action: 'bind',
      roomId,
      ircUsername: subject.username,
    })
    const url = 'ws://127.0.0.1:' + localPort + '/oclr-irc/v1'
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
    const tick = (sequence: number, receipts: unknown[] = []) =>
      bridge.request(fixtureId, {
        action: 'sync',
        sequence,
        projection: { status: 'connected', messages: [] },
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
    state.panel.workspace.projection.complete = true
    const close = {
      action: 'queue',
      requestKey: randomUUID(),
      text: '!mp close',
    }
    assert.equal((await submit(close)).ok, true)
    const closing = (await tick(5)).value.data.command!
    bridge.markWritten(closing.id)
    await bridge.request(fixtureId, {
      action: 'sync',
      sequence: 6,
      projection: { status: 'disconnected', messages: [] },
      receipts: [
        { commandId: closing.id, status: 'unknown', reason: 'target_changed' },
      ],
    })
    for (let i = 0; i < 10 && !bridge.confirmed(closing.id); i++)
      await new Promise((resolve) => setImmediate(resolve))
    assert.equal(bridge.confirmed(closing.id), true)
    assert.deepEqual(reads, [
      'https://osu.ppy.sh/community/matches/123?limit=1',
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
