import { RoomCreationError } from './room-creation-error.ts'
import { readMpRoom, readMpRoomStatus } from './mp-room-status.ts'
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import {
  createServer as createHttpServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
import { WebSocketServer, WebSocket } from 'ws'
import { z } from 'zod'
import type { OclrSession } from './oclr.ts'
import { relayCommand, relayReply } from '../shared/relay-command.ts'
import { isSavedTurnNotice } from '../shared/oclr-website/referee-sync.ts'
import { localEventPlan } from './local-relay-plan.ts'

export const localPort = 24819
export const localTlsPort = 24820
type TlsFiles = { cert?: string; key?: string }
const path = '/oclr-irc/v1'
const message = z.object({
  id: z.string(),
  at: z.string(),
  sender: z.string(),
  text: z.string(),
})
const receiptStatus = z.enum([
  'sent',
  'notified',
  'confirmed',
  'failed',
  'unknown',
])
const action = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('queue'),
      requestKey: z.uuid(),
      text: z.string().min(1).max(300),
      forceFromCommandId: z.uuid().optional(),
    })
    .strict(),
  z.object({ action: z.literal('sync_selection'), eventId: z.uuid() }).strict(),
  z.object({ action: z.literal('status') }).strict(),
  z.object({ action: z.literal('detach') }).strict(),
])
const sync = z.object({
  sequence: z.number(),
  roomId: z.number().optional(),
  projection: z.object({
    status: z.enum(['connected', 'disconnected']),
    messages: z.array(message),
  }),
  receipts: z.array(
    z.object({
      commandId: z.uuid(),
      status: receiptStatus,
      reason: z.string().optional(),
      retryable: z.literal(true).optional(),
    }),
  ),
})
type Status = z.infer<typeof receiptStatus> | 'queued' | 'sending'
type Command = {
  id: string
  requestKey: string
  text: string
  target: string
  createdAt: string
  status: Status
  recordError: string | null
  automation: null
  group: string | null
  predecessor?: string
  dispatchedAt?: number
  retryAt?: number
  awaitingMpClosure?: true
  start?: {
    pickId: string
    attemptId: string
    beatmapId: number
    dependencyFingerprint: string
    expectedRevision: number
  }
  startObserved?: true
  startCheckAt?: number
  baseline?: string[]
  forceFromCommandId?: string
}

function observed(
  messages: z.infer<typeof message>[],
  command: Command,
  username: string,
  start?: Command['start'],
) {
  const nick = (s: string) => s.replace(/ /g, '_').toLowerCase()
  let own = false,
    map: number | null = null,
    scheduled = false,
    cancelled = false,
    started = false
  for (const m of messages) {
    const changed =
      m.sender === 'BanchoBot' &&
      /^(?:Beatmap changed to:?|Changed beatmap to|Beatmap:) /i.test(m.text)
    if (changed) {
      if (own && !m.text.startsWith('Beatmap:') && start) return false
      map =
        Number(
          /https:\/\/osu\.ppy\.sh\/(?:b|beatmaps)\/([1-9]\d*)(?=[\s\])]|$)/.exec(
            m.text,
          )?.[1],
        ) || null
    }
    if (
      command.baseline?.includes(m.id) ||
      Date.parse(m.at) < command.dispatchedAt!
    )
      continue
    if (/^!mp(?:\s|$)/i.test(m.text)) {
      if (own) return false
      own = m.text === command.text && nick(m.sender) === nick(username)
      continue
    }
    if (!own || m.sender !== 'BanchoBot') continue
    if (start) {
      if (/^(?:Aborted the match start timer|Aborted the match)[!.]?$/.test(m.text)) return false
      if (/^Countdown aborted[!.]?$/.test(m.text)) {
        if (scheduled) return false
        cancelled = true
      } else if (relayReply(command.text, m.text) === 'confirmed') {
        scheduled = true
        cancelled = false
      } else if (/^The match has started[!.]?$/.test(m.text)) {
        if (cancelled) return false
        started = true
      }
      if (started && map === start.beatmapId) return true
    } else if (
      /^!mp (?:map |mods |set |invite |addref |timer |start |abort$|aborttimer$)/.test(command.text) &&
      relayReply(command.text, m.text) === 'confirmed'
    )
      return true
  }
  return false
}

function replyWindow(command: Command) {
  if (command.group) return 120000
  return Math.max(45000, Number(/^!mp start (\d+)$/.exec(command.text)?.[1] ?? 0) * 1000 + 10000)
}

function recoverableReply(command: Command) {
  return command.status === 'unknown' && command.recordError !== 'relay:target_changed' ||
    command.group !== null && command.status === 'failed' && command.recordError === 'relay:bancho_rejected'
}

class RetryableQueueError extends Error {}

export class LocalIrcBridge {
  private readonly id = randomUUID()
  private server?: WebSocketServer
  private listeners: Server[] = []
  private readonly listening = new AbortController()
  private tlsFiles?: TlsFiles
  private peer?: WebSocket
  private fixture = ''
  private subject = 0
  private room = 0
  private username = ''
  private online = false
  private messages: z.infer<typeof message>[] = []
  private commands: Command[] = []
  private accepted = new Map<string, string>()
  private closed = false
  private closeCheckAt = 0
  private checkingClose = false
  private refreshAt = 0
  markWritten(id: string) {
    const c = this.commands.find((item) => item.id === id)
    if (c) c.dispatchedAt = Date.now()
  }
  confirmed(id: string) {
    return this.commands.some((c) => c.id === id && c.status === 'confirmed')
  }
  private currentStep(
    w: NonNullable<OclrSession['state']['panel']>['workspace'],
    c: Command,
  ) {
    try {
      return (
        !c.group || localEventPlan(w, c.group, this.subject).includes(c.text)
      )
    } catch {
      return false
    }
  }
  canDispatch(id: string) {
    const state = this.oclr.state,
      w = state.panel?.workspace
    const c = this.commands.find((item) => item.id === id)
    if (
      c?.status !== 'sending' ||
      !this.peer ||
      this.peer.readyState !== WebSocket.OPEN ||
      this.closed ||
      state.panelState !== 'fresh' ||
      state.subject?.osuId !== this.subject ||
      !w?.canRecord ||
      w.fixture.id !== this.fixture
    )
      return false
    if (c.text === '!mp close' && !w.projection.complete) return false
    return this.currentStep(w, c)
  }
  canRetryUnwritten(id: string, roomChecks: boolean) {
    const c = this.commands.find((item) => item.id === id)
    return c?.status === 'sending' && !this.closed && c.dispatchedAt === undefined &&
      (roomChecks ? c.group !== null : !this.peer || this.oclr.state.panelState === 'stale')
  }
  private oclr: OclrSession
  private origin: string
  private fetcher: typeof fetch
  constructor(
    oclr: OclrSession,
    origin: string,
    fetcher: typeof fetch,
    tlsFiles?: TlsFiles,
  ) {
    this.tlsFiles = tlsFiles
    this.oclr = oclr
    this.origin = origin
    this.fetcher = fetcher
  }
  get awaitingRoomClosure() {
    return this.commands.some(
      (c) =>
        c.text === '!mp close' &&
        c.dispatchedAt !== undefined &&
        c.status !== 'failed',
    )
  }
  private snapshot() {
    return {
      connection: {
        id: this.id,
        roomId: this.room,
        ircUsername: this.username,
        status: this.online ? 'connected' : 'disconnected',
        connected: this.online,
        bpSync: true,
        lastSeenAt: new Date().toISOString(),
      },
      messages: this.messages,
      commands: this.commands
        .slice(-50)
        .map(
          ({ baseline: _baseline, predecessor: _predecessor, group: _group, retryAt: _retryAt, dispatchedAt: _sent, forceFromCommandId: _force, start, startObserved, startCheckAt: _startCheckAt, ...c }) => ({
            ...c,
            ...(startObserved ? { start } : {}),
            ...(c.status === 'failed' && c.recordError === 'relay:make_force_available'
              ? { forceMakeAvailable: true, recordError: 'relay:make_mp_unavailable' }
              : {}),
          }),
        ),
    }
  }
  private publish() {
    if (this.peer?.readyState === WebSocket.OPEN) {
      if (this.peer.bufferedAmount > 512000) this.peer.terminate()
      else
        this.peer.send(JSON.stringify({ type: 'state', view: this.snapshot() }))
    }
  }
  private async listen() {
    const rejectHttp = (_req: IncomingMessage, res: ServerResponse) => {
      res.writeHead(404).end()
    }
    const endpoints = [
      { listener: createHttpServer(rejectHttp), port: localPort },
    ]
    const { cert, key } = this.tlsFiles ?? {}
    if (cert || key) {
      if (!cert || !key)
        throw Error('Local WSS requires both certificate and key files')
      const listener = createHttpsServer(
        {
          cert: readFileSync(cert),
          key: readFileSync(key),
          minVersion: 'TLSv1.2',
          handshakeTimeout: 10000,
        },
        rejectHttp,
      )
      endpoints.push({ listener, port: localTlsPort })
    }
    const server = new WebSocketServer({
      noServer: true,
      path,
      maxPayload: 4096,
      perMessageDeflate: false,
      verifyClient: ({
        origin,
        req,
      }: {
        origin: string
        req: IncomingMessage
      }) =>
        !this.closed &&
        !this.peer &&
        server.clients.size < 4 &&
        origin === this.origin &&
        req.url === path &&
        req.headers.host === '127.0.0.1:' + req.socket.localPort &&
        req.socket.remoteAddress === '127.0.0.1',
    })
    this.server = server
    server.on('connection', (socket) => {
      const nonce = randomBytes(24).toString('hex')
      const timeout = setTimeout(() => socket.terminate(), 15000)
      let clientNonce: string | undefined
      let busy = false
      socket.on('error', () => socket.terminate())
      socket.once('close', () => {
        clearTimeout(timeout)
        if (this.peer === socket) this.peer = undefined
      })
      socket.on('message', async (data, binary) => {
        try {
          if (
            binary ||
            this.closed ||
            busy ||
            socket.readyState !== WebSocket.OPEN
          )
            throw Error()
          const input = JSON.parse(data.toString())
          if (this.peer !== socket) {
            if (this.peer) throw Error()
            if (!clientNonce) {
              if (
                input.type !== 'hello' ||
                input.fixtureId !== this.fixture ||
                input.subject !== this.subject ||
                typeof input.nonce !== 'string' ||
                !/^[a-f0-9]{48}$/.test(input.nonce)
              )
                throw Error()
              clientNonce = input.nonce as string
              const { sessionId, desktopProof } = this.oclr.localPairingProofs(
                this.fixture,
                this.subject,
                nonce,
                clientNonce,
              )
              socket.send(
                JSON.stringify({
                  type: 'authorize',
                  sessionId,
                  nonce,
                  proof: desktopProof,
                }),
              )
              return
            }
            if (
              input.type !== 'pair' ||
              typeof input.proof !== 'string' ||
              !/^[a-f0-9]{64}$/.test(input.proof)
            )
              throw Error()
            // Recheck current account, access token and fixture after the HTTPS round trip.
            const { browserProof, finishProof } = this.oclr.localPairingProofs(
              this.fixture,
              this.subject,
              nonce,
              clientNonce,
            )
            if (
              !timingSafeEqual(
                Buffer.from(browserProof, 'hex'),
                Buffer.from(input.proof, 'hex'),
              )
            )
              throw Error()
            this.peer = socket
            clearTimeout(timeout)
            socket.send(
              JSON.stringify({
                type: 'paired',
                recovery: true,
                proof: finishProof,
              }),
            )
            this.publish()
          } else {
            if (
              input.type !== 'request' ||
              !z.uuid().safeParse(input.id).success
            )
              throw Error()
            busy = true
            try {
              const request = action.parse(input.body)
              if (request.action === 'status' || request.action === 'detach') {
                const state = this.oclr.state
                if (state.subject?.osuId !== this.subject || state.selectedFixtureId !== this.fixture ||
                    !state.panel?.workspace.canRecord) throw Error('Authorization changed')
                if (request.action === 'detach') {
                  for (const command of this.commands) {
                    if ((command.status === 'queued' || command.status === 'sending') && command.dispatchedAt === undefined) {
                      command.status = 'failed'
                      command.recordError = 'relay:target_changed'
                    }
                  }
                }
              } else await this.enqueue(request, socket)
              socket.send(
                JSON.stringify({
                  type: 'reply',
                  id: input.id,
                  ok: true,
                  view: this.snapshot(),
                }),
              )
            } catch (error) {
              if (socket.readyState === WebSocket.OPEN)
                socket.send(
                  JSON.stringify({
                    type: 'reply',
                    id: input.id,
                    ok: false,
                    ...(error instanceof RetryableQueueError ? { retryable: true } : {}),
                    ...(error instanceof RoomCreationError
                      ? { reason: error.reason }
                      : {}),
                  }),
                )
            } finally {
              busy = false
            }
          }
        } catch {
          socket.close(1008)
        }
      })
    })
    try {
      await Promise.all(
        endpoints.map(({ listener, port }) => {
          this.listeners.push(listener)
          listener.on('upgrade', (req, socket, head) => {
            server.handleUpgrade(req, socket, head, (peer) =>
              server.emit('connection', peer, req),
            )
          })
          const ready = once(listener, 'listening', {
            signal: this.listening.signal,
          })
          listener.listen({
            host: '127.0.0.1',
            port,
            signal: this.listening.signal,
          })
          return ready
        }),
      )
    } catch (error) {
      this.stop()
      throw error
    }
  }
  private async enqueue(input: Extract<z.infer<typeof action>, { action: 'queue' | 'sync_selection' }>, peer: WebSocket) {
    const make =
      input.action === 'queue' && /^!mp make(?:\s|$)/i.test(input.text)
    const rejectAccess = () =>
      make
        ? new RoomCreationError('make_access')
        : Error('Authorization changed')
    const key = input.action === 'queue' ? input.requestKey : input.eventId
    const signature = JSON.stringify(input)
    const access = this.oclr.state
    if (
      this.closed ||
      this.peer !== peer ||
      !access.panel?.workspace.canRecord ||
      access.subject?.osuId !== this.subject ||
      access.selectedFixtureId !== this.fixture
    )
      throw rejectAccess()
    if (this.accepted.has(key)) {
      if (this.accepted.get(key) !== signature) throw Error()
      return
    }
    if (this.accepted.size >= 2000) throw make ? new RoomCreationError('make_busy') : Error()
    if (this.commands.filter((c) => c.status === 'queued').length > 15) throw new RetryableQueueError()
    // Refresh the saved fixture and current grants, independently of browser input.
    const cached = this.oclr.state
    if (
      cached.panelState !== 'fresh' ||
      (input.action === 'sync_selection' &&
        !cached.panel?.workspace.events.some((e) => e.id === input.eventId)) ||
      (input.action === 'queue' &&
        (input.text === '!mp close' || input.text.startsWith('!mp start ')))
    )
      await this.oclr.readPanel(true).catch(() => {
        throw rejectAccess()
      })
    const state = this.oclr.state,
      w = state.panel?.workspace
    if (state.panelState !== 'fresh' && ['stale', 'loading'].includes(state.panelState) &&
        this.peer === peer && state.selectedFixtureId === this.fixture &&
        state.subject?.osuId === this.subject && w?.canRecord)
      throw new RetryableQueueError()
    if (
      this.closed ||
      this.peer !== peer ||
      !this.online ||
      state.panelState !== 'fresh' ||
      !w?.canRecord ||
      w.fixture.id !== this.fixture ||
      state.subject?.osuId !== this.subject
    )
      throw rejectAccess()
    if (make && this.room) throw new RoomCreationError('make_bound_room')
    const forceFromCommandId = input.action === 'queue' ? input.forceFromCommandId : undefined
    if (forceFromCommandId) {
      const previous = this.commands.at(-1)
      if (!make || !previous || previous.id !== forceFromCommandId ||
          previous.target !== 'BanchoBot' || previous.status !== 'failed' ||
          previous.recordError !== 'relay:make_force_available' || previous.text !== input.text) {
        throw new RoomCreationError('make_review')
      }
    }
    if (
      make &&
      this.commands.some(
        (c) =>
          c.target === 'BanchoBot' &&
          !(c.status === 'failed' && c.recordError?.startsWith('relay:make_')),
      )
    ) {
      throw new RoomCreationError('make_review')
    }
    let texts: string[]
    if (input.action === 'sync_selection') {
      if (!this.room) throw Error()
      texts = localEventPlan(w, input.eventId, this.subject)
    } else {
      if (!this.room) {
        if (!/^!mp make [^\p{Cc}\p{Cf}\u2028\u2029]{1,200}$/u.test(input.text))
          throw make ? new RoomCreationError('make_name') : Error()
      } else if (!isSavedTurnNotice(w, input.text)) {
        if (relayCommand(input.text) !== input.text)
          throw Error('Invalid command')
        const countdown = /^!mp (?:timer|start) (\d+)$/.exec(input.text)
        if (countdown && Number(countdown[1]) > 3600)
          throw Error('Invalid countdown')
        if (input.text === '!mp close' && !w.projection.complete) throw Error()
      }
      texts = [input.text]
    }
    let predecessor: string | undefined
    for (const text of texts) {
      const pick = w.projection.activeSelections.at(-1),
        attempt = pick?.attempts.at(-1)
      const start =
        text.startsWith('!mp start ') &&
        pick &&
        attempt?.status === 'pending' &&
        w.session
          ? {
              pickId: pick.id,
              attemptId: attempt.id,
              beatmapId: pick.beatmapId,
              expectedRevision: w.session.revision,
              dependencyFingerprint: w.dependencyFingerprint,
            }
          : undefined
      const id = randomUUID()
      this.commands.push({
        id,
        predecessor,
        requestKey: key,
        text,
        target: this.room ? '#mp_' + this.room : 'BanchoBot',
        createdAt: new Date().toISOString(),
        status: 'queued',
        recordError: null,
        automation: null,
        group: input.action === 'sync_selection' ? key : null,
        start,
        forceFromCommandId,
      })
      predecessor = id
    }
    this.accepted.set(key, signature)
    this.publish()
  }
  private latestWrite() {
    return this.commands.reduce<Command | undefined>((latest, item) =>
      item.dispatchedAt !== undefined && item.dispatchedAt >= (latest?.dispatchedAt ?? 0) ? item : latest, undefined)
  }
  private startStillCurrent(c: Command) {
    const w = this.oclr.state.panel?.workspace
    const pick = w?.projection.activeSelections.at(-1)
    const attempt = pick?.attempts.at(-1)
    if (!c.start || c.startObserved || this.closed || !this.online ||
        this.oclr.state.panelState !== 'fresh' || !w?.canRecord || w.fixture.id !== this.fixture ||
        w.dependencyFingerprint !== c.start.dependencyFingerprint ||
        this.latestWrite() !== c || c.target !== '#mp_' + this.room ||
        pick?.id !== c.start.pickId || attempt?.id !== c.start.attemptId || attempt.status !== 'pending')
      return false
    // A later command or cancellation invalidates the association with this start.
    let own = false
    let cancelled = false
    for (const m of this.messages) {
      if (c.baseline?.includes(m.id) || Date.parse(m.at) < c.dispatchedAt!) continue
      if (/^!mp(?:\s|$)/i.test(m.text)) {
        if (own) return false
        own = m.text === c.text && m.sender.replace(/ /g, '_').toLowerCase() === this.username.replace(/ /g, '_').toLowerCase()
      }
      if (!own || m.sender !== 'BanchoBot') continue
      if (/^(?:Aborted the match(?: start timer)?|Changed beatmap to|Beatmap changed to)\b/i.test(m.text)) return false
      if (/^Countdown aborted[!.]?$/.test(m.text)) cancelled = true
      if (relayReply(c.text, m.text) === 'confirmed') cancelled = false
    }
    return own && !cancelled
  }
  private async checkMpStart(c: Command) {
    if (!c.start || !c.dispatchedAt || !['sent', 'unknown', 'confirmed'].includes(c.status)) return
    const scheduled = c.dispatchedAt + Number(c.text.slice('!mp start '.length)) * 1000
    const now = Date.now()
    if (now < scheduled || now - scheduled > 120000 || now < (c.startCheckAt ?? 0) ||
        !this.startStillCurrent(c)) return
    c.startCheckAt = now + 15000
    const matchId = this.room
    const data = await readMpRoom(this.fetcher, matchId)
    if (!data || this.room !== matchId || !this.startStillCurrent(c) || !Array.isArray(data.events)) return
    const games = data.events.flatMap(event => {
      const game = event?.game
      if (!game || !Number.isSafeInteger(game.id) || game.id <= 0) return []
      const start = Date.parse(game.start_time)
      return start >= Math.max(c.dispatchedAt!, scheduled - 3000) && start <= scheduled + 45000 &&
        start <= Date.now() ? [game] : []
    })
    if (games.length !== 1 || games[0].beatmap_id !== c.start.beatmapId) return
    c.startObserved = true
    c.status = 'confirmed'
    c.recordError = null
    this.publish()
  }
  private async checkClosure(c: Command) {
    if (
      !c.dispatchedAt ||
      this.checkingClose ||
      Date.now() < this.closeCheckAt ||
      Date.now() - c.dispatchedAt > 600000
    )
      return
    this.checkingClose = true
    this.closeCheckAt = Date.now() + 15000
    try {
      const id = Number(c.target.slice(4))
      const result = await readMpRoomStatus(this.fetcher, id)
      if (
        !this.closed &&
        result.status === 'closed' &&
        result.at >= Math.floor(c.dispatchedAt / 1000) * 1000
      ) {
        c.status = 'confirmed'
        c.recordError = null
        delete c.awaitingMpClosure
        this.publish()
      }
    } catch {
      /* The MP source is read-only and can be checked again. */
    } finally {
      this.checkingClose = false
    }
  }
  async request(fixture: string, body: unknown) {
    const b = z.object({ action: z.string() }).parse(body)
    let sequence = 0,
      command: Command | undefined
    if (b.action === 'bind') {
      const bind = z
        .object({ roomId: z.number(), ircUsername: z.string() })
        .parse(body)
      this.fixture = fixture
      this.subject = this.oclr.state.subject!.osuId
      this.room = bind.roomId
      this.username = bind.ircUsername
      this.online = true
      if (!this.oclr.state.panel?.workspace.canRecord) throw Error()
      await this.listen()
    } else if (b.action === 'sync') {
      const state = this.oclr.state
      if (state.panelState !== 'fresh' && Date.now() >= this.refreshAt) {
        this.refreshAt = Date.now() + 3000
        void this.oclr.readPanel(true)
      }
      if (
        !state.panel?.workspace.canRecord ||
        state.selectedFixtureId !== this.fixture ||
        state.subject?.osuId !== this.subject
      )
        throw Error('Authorization changed')
      const s = sync.parse(body)
      sequence = s.sequence
      this.online = s.projection.status === 'connected'
      if (s.projection.messages.length || this.online)
        this.messages = s.projection.messages
      if (s.roomId) this.room = s.roomId
      for (const receipt of s.receipts) {
        const c = this.commands.find((item) => item.id === receipt.commandId)
        if (!c || c.status === 'confirmed' || c.status === 'failed') continue
        if (receipt.status === 'failed' && receipt.retryable && c.dispatchedAt === undefined) {
          c.status = 'queued'
          c.retryAt = Date.now() + 3000
          c.recordError = null
          continue
        }
        c.status = receipt.status
        c.recordError = receipt.reason ? 'relay:' + receipt.reason : null
        if (
          c.text === '!mp close' &&
          c.dispatchedAt &&
          receipt.status !== 'failed'
        ) {
          c.status = 'unknown'
          c.awaitingMpClosure = true
        }
        if (c.target === 'BanchoBot' && s.roomId) c.status = 'confirmed'
      }
      const latest = this.latestWrite()
      if (latest?.dispatchedAt) {
        const c = latest
        const awaitingReply = c.status === 'sent' || recoverableReply(c)
        if (
          this.online &&
          c.target === '#mp_' + this.room &&
          Date.now() - latest.dispatchedAt <= replyWindow(c)
        ) {
          // The browser saves the pinned attempt only after the actual start.
          if (c.start && !c.startObserved && (awaitingReply || c.status === 'confirmed') &&
              observed(this.messages, c, this.username, c.start)) {
            c.startObserved = true
            c.status = 'confirmed'
            c.recordError = null
          } else if (awaitingReply && observed(this.messages, c, this.username)) {
            c.status = 'confirmed'
            c.recordError = null
          }
        }
        if (!c.startObserved) void this.checkMpStart(c)
      }
      const closing = this.commands
        .slice()
        .reverse()
        .find((c) => c.awaitingMpClosure)
      if (closing) void this.checkClosure(closing)
      const active = this.commands.some(
        (c) => c.status === 'sent' || c.status === 'sending',
      )
      if (
        !active &&
        state.panelState === 'fresh' &&
        this.online &&
        this.peer?.readyState === WebSocket.OPEN
      ) {
        for (const c of this.commands.filter(
          (item) => item.status === 'queued',
        )) {
          const w = this.oclr.state.panel?.workspace
          const previous = c.predecessor && this.commands.find((p) => p.id === c.predecessor)
          const recovering = previous && recoverableReply(previous) &&
            previous.dispatchedAt !== undefined && Date.now() - previous.dispatchedAt <= replyWindow(previous)
          const previousFailed = previous && !recovering &&
            (previous.status === 'failed' || previous.status === 'unknown')
          if (
            !w?.canRecord ||
            previousFailed ||
            !this.currentStep(w, c) ||
            (!c.group && Date.now() - Date.parse(c.createdAt) > 120000)
          ) {
            c.status = 'failed'
            c.recordError =
              'Automatic BP sync stopped. Check the saved BP event and preceding IRC step.'
            continue
          }
          if ((c.retryAt ?? 0) > Date.now() ||
              (previous && previous.status !== 'confirmed' && previous.status !== 'notified'))
            continue
          c.status = 'sending'
          c.baseline = this.messages.map((m) => m.id)
          command = c
          break
        }
      }
      this.publish()
    } else this.stop()
    return {
      value: {
        data: {
          connectionId: this.id,
          sequence,
          command: command
            ? { id: command.id, text: command.text, target: command.target, forceFromCommandId: command.forceFromCommandId }
            : null,
          bpSync: true,
          scoreNotices: true,
          namedScoreNotices: true,
          receiptReasons: true,
          creationReasons: true,
          forceMake: true,
        },
        meta: {
          apiVersion: '1',
          contractVersion: '1.1.0',
          requestId: randomUUID(),
          serverTime: new Date().toISOString(),
        },
      },
    }
  }
  stop() {
    this.closed = true
    this.listening.abort()
    for (const listener of this.listeners) listener.closeAllConnections()
    for (const peer of this.server?.clients ?? []) peer.terminate()
    this.server?.close()
    this.peer = undefined
  }
}
