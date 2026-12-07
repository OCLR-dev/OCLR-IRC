import { isBpNotice, isScoreNotice } from '../shared/bp-notice.ts'
import { AccountPairing } from './account-pairing.ts'
import { z } from 'zod'
import { envelope, uuid } from '../shared/oclr-contracts.ts'
import { hasWebsiteRefereeAccess, relayCommand, relayReply } from '../shared/relay-command.ts'
import type { Message, Snapshot } from '../shared/types.ts'
import type { OclrSession } from './oclr.ts'
import type { IrcSession } from './irc.ts'
import { readMpRoomStatus } from './mp-room-status.ts'
import { RoomCreationError, type CreationFailure } from './room-creation-error.ts'
import { matchName, normalize } from './protocol.ts'
import type { LocalIrcBridge } from './local-irc-bridge.ts'
import { OclrError } from './oclr-http.ts'

const replySchema = envelope(z.object({
  connectionId: uuid,
  receiptReasons: z.boolean().optional(),
  creationReasons: z.boolean().optional(),
  forceMake: z.boolean().optional(),
  bpSync: z.boolean().optional(),
  scoreNotices: z.boolean().optional(),
  namedScoreNotices: z.boolean().optional(),
  sequence: z.number().int().nonnegative(),
  command: z.object({ id: uuid, text: z.string().max(300), target: z.string().regex(/^(?:#mp_[1-9]\d*|BanchoBot)$/), forceFromCommandId: uuid.optional() }).nullable(),
}))
type FailureReason = CreationFailure | 'pending_operation' | 'room_checks' | 'bancho_rejected' | 'reply_timeout' | 'invalid_command' | 'target_changed' | 'local_rejected'
type Receipt = { proof?: NonNullable<ReturnType<typeof projectedMessage>>; commandId: string; status: 'sent' | 'notified' | 'confirmed' | 'failed' | 'unknown'; retryable?: true; reason?: FailureReason; evidence?: {sender: string; target: string; text: string} }
const cleanProjectionText = (value: string) => value.replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, '')
const sensitiveProjectionText = (value: string) => /(?:password|access_token|refresh_token|code_verifier|oclr_desk_(?:at|rt)_|^\s*PASS\s|^\s*AUTHENTICATE\s)/i.test(value)
function projectedMessage(message: Message) {
  const sender = cleanProjectionText(message.sender), text = cleanProjectionText(message.text)
  // Drop before truncation and before HTTP, including markers separated by
  // format characters. The same gate also protects confirmation evidence.
  if ([message.sender, message.text, sender, text].some(sensitiveProjectionText)) return null
  return sender && text ? {id: String(message.id), sender: sender.slice(0, 100), text: text.slice(0, 1000), at: message.time} : null
}

/** Local explicit room binding. No token or IRC password enters the renderer/projection. */
export class OclrRelay {
  private identity = new AccountPairing()
  private binding: {
    subjectId: number; fixtureId: string; connectionId: string; roomId: number; roomEpoch: number;
    username: string; sequence: number; receiptReasons: boolean; creationReasons: boolean; forceMake: boolean; bpSync: boolean;
    scoreNotices: boolean; namedScoreNotices: boolean;
  } | null = null
  private receipts: Receipt[] = []
  private consumed = new Set<string>()
  private pending: {id: string; text: string; after: number; deadline: number} | null = null
  private creation: { id: string; requestId: string; generation: number; roomId: number | null } | null = null
  private forceMakeOffer: { commandId: string; text: string; roomId: number; requestId: string } | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private generation = 0
  private starting = false
  private running = false
  private oclr: OclrSession
  private irc: IrcSession
  private fetcher: typeof fetch
  constructor(oclr: OclrSession, irc: IrcSession, fetcher: typeof fetch) {
    this.fetcher = fetcher
    this.oclr = oclr; this.irc = irc
    irc.on('state', () => this.refreshPairing())
    irc.on('manual-command', ({roomId, roomEpoch}: {roomId:number;roomEpoch:number}) => {
      if (!this.pending || this.binding?.roomId !== roomId || this.binding.roomEpoch !== roomEpoch) return
      // A typed mutation ends the original correlation before its reply can arrive.
      this.receipts.push({commandId:this.pending.id,status:'unknown'})
      this.pending = null
    })
    irc.on('room-created', (created: {source: string; requestId: string; generation: number; roomId: number}) => {
      if (created.source === 'oclr' && this.creation?.requestId === created.requestId && this.creation.generation === created.generation) this.creation.roomId = created.roomId
    })
    irc.on('message', ({roomId, roomEpoch, message}: {roomId: number; roomEpoch: number; message: Message}) => {
      if (!this.pairingReady() || !this.sameRoom(this.irc.state) || !this.binding || roomId !== this.binding.roomId || roomEpoch !== this.binding.roomEpoch || !this.pending || message.kind !== 'bot' || normalize(message.sender) !== 'banchobot' || message.id <= this.pending.after) return
      const projected = projectedMessage(message)
      if (!projected) return
      const status = relayReply(this.pending.text, projected.text)
      if (status) { this.receipts.push({commandId: this.pending.id, status, ...(status === 'confirmed' ? {proof: projected} : {}), ...(status === 'failed' ? {reason: 'bancho_rejected' as const} : {}), evidence: {sender: 'BanchoBot', target: `#mp_${roomId}`, text: projected.text}}); this.pending = null }
    })
    oclr.on('state', () => {
      this.refreshPairing()
      if (this.binding && (!oclr.state.subject || oclr.state.subject.osuId !== this.binding.subjectId || oclr.state.selectedFixtureId !== this.binding.fixtureId || normalize(oclr.state.subject.username) !== this.binding.username)) void this.stop()
    })
  }
  refreshPairing() {
    const irc = this.irc.state, website = this.oclr.state
    if (this.identity.update({ generation: this.irc.sessionGeneration, online: irc.connection === 'online', username: irc.username }, { generation: this.oclr.sessionGeneration, subject: website.subject })) {
      this.oclr.updatePairing(this.identity.state)
      if (this.binding || this.running) void this.stop()
    }
  }
  localBinding(target: {roomId: number; roomEpoch: number}) {
    const binding = this.binding
    if (!this.pairingReady() || !binding || binding.roomId !== target.roomId || binding.roomEpoch !== target.roomEpoch || !this.sameRoom(this.irc.state) || this.pending || this.creation) throw new OclrError('RELAY_LOCAL_NOT_READY')
    return JSON.stringify([this.generation, binding.subjectId, binding.fixtureId, binding.connectionId, binding.roomId, binding.roomEpoch])
  }
  private pairingReady() { this.refreshPairing(); return this.identity.ready }
  private sameRoom(state: Snapshot) { const b = this.binding; return !!b && (b.roomId === 0 ? state.connection === 'online' && normalize(state.username) === b.username : state.room?.joined === true && state.room.kind === 'match' && state.room.id === b.roomId && state.room.epoch === b.roomEpoch && normalize(state.username) === b.username) }
  private hasMatchRoom(state: Snapshot) {
    // A retained, departed tab for the recorded room is checked via MP at dispatch.
    const attached = (room: { id: number; joined: boolean }) =>
      room.joined !== false || (room.id !== state.creation.roomId && !this.irc.wasRoomDisbanded(room.id))
    return (state.room?.kind === 'match' && attached(state.room)) ||
      state.rooms?.some(room => /^#mp_[1-9]\d*$/.test(room.channel) && attached(room)) === true
  }
  private assertCanMake(state: Snapshot) {
    if (this.hasMatchRoom(state)) throw new RoomCreationError('make_bound_room')
    if (this.creation || state.creation.status === 'awaiting') throw new RoomCreationError('make_busy')
    if (state.creation.status === 'blocked') throw new RoomCreationError('make_storage')
    if (state.creation.status === 'unknown' || state.creation.needsReview ||
        (state.creation.status === 'created' && state.creation.roomId === null)) throw new RoomCreationError('make_review')
  }
  private local?: LocalIrcBridge
  private request(fixture: string, body: unknown) {
    return this.local ? this.local.request(fixture, body) : this.oclr.relayRequest(fixture, body)
  }
  async start(local?: LocalIrcBridge) {
    if (this.starting) throw new OclrError('RELAY_ALREADY_ACTIVE')
    this.starting = true
    try { await this.startPrepared(local) } finally { this.starting = false }
  }
  private async startPrepared(local?: LocalIrcBridge) {
    if (!this.pairingReady()) throw new OclrError('RELAY_ACCOUNT_REQUIRED')
    if (this.binding || this.running) throw new OclrError('RELAY_ALREADY_ACTIVE')
    const initial = this.oclr.state, initialIrc = this.irc.state
    if (!initial.selectedFixtureId) throw new OclrError('RELAY_FIXTURE_REQUIRED')
    const initialFixtureId = initial.selectedFixtureId, initialSubjectId = initial.subject?.osuId, initialRoomId = initialIrc.room?.id, initialRoomEpoch = initialIrc.room?.epoch
    const attempt = this.generation, ircGeneration = this.irc.sessionGeneration, websiteGeneration = this.oclr.sessionGeneration
    if (initial.panelState !== 'fresh') {
      await this.oclr.readPanel()
      const current = this.oclr.state, room = this.irc.state.room
      if (attempt !== this.generation || ircGeneration !== this.irc.sessionGeneration || websiteGeneration !== this.oclr.sessionGeneration || current.subject?.osuId !== initialSubjectId || current.selectedFixtureId !== initialFixtureId || room?.id !== initialRoomId || room?.epoch !== initialRoomEpoch) throw new OclrError('CANCELLED')
    }
    const state = this.oclr.state, irc = this.irc.state
    if (!this.pairingReady()) throw new OclrError('RELAY_ACCOUNT_REQUIRED')
    if (state.panelState !== 'fresh') throw new OclrError('RELAY_PANEL_NOT_READY')
    // An idle receiver can connect even if a prior room needs review.
    // Only dispatching a new make requires verifying any previous room.
    const preparing = !this.hasMatchRoom(irc)
    if (!state.subject || !state.selectedFixtureId || irc.connection !== 'online' || (!preparing && !hasWebsiteRefereeAccess(irc.room)) || normalize(irc.username) !== normalize(state.subject.username)) throw new OclrError('RELAY_ROOM_NOT_READY')
    const subjectId = state.subject.osuId, fixtureId = state.selectedFixtureId
    const roomId = preparing ? 0 : irc.room!.id, roomEpoch = preparing ? 0 : irc.room!.epoch, username = normalize(irc.username)
    const generation = ++this.generation
    this.local = local
    this.running = true; this.oclr.updateRelay({status: 'connecting', roomId: roomId || null, error: null})
    try {
      const response = await this.request(state.selectedFixtureId, {action: 'bind', roomId, ircUsername: irc.username})
      const reply = replySchema.parse(response.value).data
      if (generation !== this.generation) return
      const current = this.irc.state, website = this.oclr.state
      if (!this.pairingReady() || generation !== this.generation || website.subject?.osuId !== subjectId || normalize(website.subject?.username ?? '') !== username || website.selectedFixtureId !== fixtureId || website.panelState !== 'fresh' || current.connection !== 'online' || (preparing ? this.hasMatchRoom(current) : !hasWebsiteRefereeAccess(current.room) || current.room.id !== roomId || current.room.epoch !== roomEpoch) || normalize(current.username) !== username) throw new Error('Binding identity changed')
      if (reply.sequence !== 0 || reply.command !== null) throw new Error('Unexpected bind response')
      this.binding = {
        subjectId, fixtureId, connectionId: reply.connectionId, roomId, roomEpoch, username, sequence: 0,
        receiptReasons: reply.receiptReasons === true, creationReasons: reply.creationReasons === true,
        forceMake: reply.forceMake === true,
        bpSync: reply.bpSync === true,
        scoreNotices: reply.scoreNotices === true,
        namedScoreNotices: reply.bpSync === true && reply.scoreNotices === true && reply.namedScoreNotices === true,
      }
      this.consumed.clear(); this.receipts = []; this.pending = null
      this.oclr.updateRelay({status: 'connected', roomId: roomId || null, error: null})
      this.timer = setTimeout(() => void this.tick(), 100)
    } catch { local?.stop(); if (generation === this.generation) this.oclr.updateRelay({status: 'error', roomId: roomId || null, error: '無法建立網站投影，請重新授權或確認場次權限。'}) }
    finally { this.running = false }
  }
  private async tick() {
    const binding = this.binding, generation = this.generation
    if (!binding || this.running) return
    this.running = true
    try {
      if (!this.pairingReady()) { await this.stop(); return }
      const irc = this.irc.state, same = this.sameRoom(irc)
      if (this.pending && (!same || irc.connection !== 'online' || performance.now() >= this.pending.deadline)) { this.receipts.push({commandId: this.pending.id, status: 'unknown', reason: same && irc.connection === 'online' ? 'reply_timeout' : 'target_changed'}); this.pending = null }
      let createdRoomId: number | undefined
      if (same && this.creation && this.creation.generation === this.irc.sessionGeneration &&
          irc.creation.status === 'created' && this.creation.roomId === irc.creation.roomId &&
          hasWebsiteRefereeAccess(irc.room) && irc.room.id === irc.creation.roomId) {
        createdRoomId = irc.room.id; binding.roomId = irc.room.id; binding.roomEpoch = irc.room.epoch
        this.oclr.updateRelay({status: 'connected', roomId: binding.roomId, error: null})
      }
      if (this.creation && (createdRoomId || !['awaiting', 'created'].includes(irc.creation.status))) {
        this.receipts.push({commandId: this.creation.id, status: 'unknown'}); this.creation = null
      }
      const batch = this.receipts.splice(0, 10)
      // Retain the exact observed lines even if the channel closes or busy chat scrolls past them.
      const proofs = batch.flatMap(receipt => receipt.proof ? [receipt.proof] : [])
      const recent = same && binding.roomId !== 0 ? irc.messages.slice(-100).map(projectedMessage).filter(m => m !== null) : []
      const messages = recent.filter(m => !proofs.some(proof => proof.id === m.id)).slice(-(100 - proofs.length))
        .concat(proofs).sort((a, b) => Number(a.id) - Number(b.id))
      const receipts = batch.map(({proof: _proof, reason, ...receipt}) =>
        binding.receiptReasons && reason ? {...receipt, reason: reason.startsWith('make_') && !binding.creationReasons ? 'local_rejected' : reason} : receipt)
      const request = {
        action: 'sync', connectionId: binding.connectionId, sequence: ++binding.sequence,
        ...(binding.bpSync ? {bpSync: true} : {}),
        ...(binding.scoreNotices ? {scoreNotices: true} : {}),
        ...(binding.namedScoreNotices ? {namedScoreNotices: true} : {}),
        ...(createdRoomId ? {roomId: createdRoomId} : {}),
        projection: {
          status: same && irc.connection === 'online' ? 'connected' : 'disconnected',
          messages,
        },
        receipts,
      }
      const sendSync = () => this.request(binding.fixtureId, request)
      let response
      try {
        response = await sendSync()
      } catch (error) {
        if (!(error instanceof OclrError) || !(error.code === 'SERVICE_UNAVAILABLE' || [502, 503, 504].includes(error.status))) throw error
        await new Promise(resolve => setTimeout(resolve, 500))
        if (generation !== this.generation || !this.pairingReady() || (same && !this.sameRoom(this.irc.state))) throw error
        // Same sequence and receipts. The server ignores an already processed sync.
        response = await sendSync()
      }
      const reply = replySchema.parse(response.value).data
      if (!this.pairingReady() || generation !== this.generation) return
      if (reply.connectionId !== binding.connectionId || reply.sequence !== binding.sequence) throw new Error('Unexpected relay generation')
      if (!this.sameRoom(this.irc.state)) {
        if (this.local?.awaitingRoomClosure) return
        // A final bot reply can arrive while this HTTP request is in flight.
        if (same && (this.pending || this.receipts.length)) return
        await this.stop()
        return
      }
      if (this.pending && this.local?.confirmed(this.pending.id)) this.pending = null
      const command = reply.command
      if (command && !this.consumed.has(command.id)) {
        // Consume before validation and socket write. Never retry after ambiguity.
        this.consumed.add(command.id)
        if (this.consumed.size > 2000) throw new Error('Relay session limit')
        if (binding.roomId === 0) {
          let dispatched = false
          const offer = this.forceMakeOffer
          this.forceMakeOffer = null
          try {
            const current = this.irc.state
            const name = /^!mp make (.{1,200})$/u.exec(command.text)?.[1]
            if (!name || /[\p{Cc}\p{Cf}\u2028\u2029]/u.test(name)) throw new RoomCreationError('make_name')
            try { matchName(name) } catch { throw new RoomCreationError('make_name') }
            const checkAccess = () => {
              if (generation !== this.generation || this.binding !== binding || !this.pairingReady() ||
                  !this.sameRoom(this.irc.state) || command.target !== 'BanchoBot' ||
                  this.oclr.state.selectedFixtureId !== binding.fixtureId || this.oclr.state.panelState !== 'fresh' ||
                  (this.local && !this.local.canDispatch(command.id))) throw new RoomCreationError('make_access')
            }
            checkAccess()
            this.assertCanMake(current)
            const requestId = current.creation.requestId
            const previous = current.creation.roomId
            const forcing = command.forceFromCommandId !== undefined
            if (forcing && (!binding.forceMake || !offer || offer.commandId !== command.forceFromCommandId ||
                offer.text !== command.text || offer.roomId !== previous || offer.requestId !== requestId)) {
              throw new RoomCreationError('make_review')
            }
            if (previous !== null && !this.irc.wasRoomDisbanded(previous)) {
              const ircGeneration = this.irc.sessionGeneration
              const websiteGeneration = this.oclr.sessionGeneration
              let result = await readMpRoomStatus(this.fetcher, previous)
              if (result.status === 'unknown' && !forcing) {
                await new Promise(resolve => setTimeout(resolve, 3000))
                checkAccess()
                if (this.irc.sessionGeneration !== ircGeneration || this.oclr.sessionGeneration !== websiteGeneration)
                  throw new RoomCreationError('make_access')
                result = await readMpRoomStatus(this.fetcher, previous)
              }
              checkAccess()
              const latest = this.irc.state
              this.assertCanMake(latest)
              if (this.oclr.sessionGeneration !== websiteGeneration || this.irc.sessionGeneration !== ircGeneration) throw new RoomCreationError('make_access')
              if (latest.creation.requestId !== requestId ||
                  latest.creation.roomId !== previous) throw new RoomCreationError('make_review')
              if (result.status === 'open') throw new RoomCreationError('make_previous_open')
              if (result.status === 'unknown' && !forcing) {
                if (!binding.forceMake) throw new RoomCreationError('make_mp_unavailable')
                this.forceMakeOffer = { commandId: command.id, text: command.text, roomId: previous, requestId }
                throw new RoomCreationError('make_force_available')
              }
            }
            this.irc.createWebsiteRoom({name, requestId, reviewed: true}, () => {
              dispatched = true
              this.local?.markWritten(command.id)
              this.creation = {id: command.id, requestId, generation: this.irc.sessionGeneration, roomId: null}
            })
            this.receipts.push({commandId: command.id, status: 'sent'})
          } catch (error) {
            if (generation !== this.generation) return
            if (dispatched) this.creation = null
            this.receipts.push({commandId: command.id, status: dispatched ? 'unknown' : 'failed',
              reason: dispatched ? 'reply_timeout' : error instanceof RoomCreationError ? error.reason : 'local_rejected',
              ...(error instanceof RoomCreationError && error.reason === 'make_access'
                ? this.retryUnwritten(command.id, dispatched, 'make_access') : {})})
          }
        } else if (command.forceFromCommandId || !same || irc.connection !== 'online' || command.target !== `#mp_${binding.roomId}` || this.pending) this.receipts.push({commandId: command.id, status: 'failed', reason: this.pending ? 'pending_operation' : 'target_changed'})
        else if (isBpNotice(command.text) || isScoreNotice(command.text)) {
          let dispatched = false
          let reason: FailureReason = 'local_rejected'
          try {
            if (!binding.bpSync || (isScoreNotice(command.text) && !binding.scoreNotices) || !this.pairingReady() || !this.sameRoom(this.irc.state)) throw new Error('Invalid BP notice binding')
            const target = {roomId: binding.roomId, roomEpoch: binding.roomEpoch}
            reason = 'room_checks'
            await this.waitForRoom(target, generation)
            if (generation !== this.generation || !this.pairingReady() || !this.sameRoom(this.irc.state)) throw new Error('Binding changed')
            reason = 'local_rejected'
            if(this.local && !this.local.canDispatch(command.id)) throw Error('Local connection changed')
            this.irc.relayNotice({roomId: binding.roomId, roomEpoch: binding.roomEpoch, text: command.text}, () => {
              dispatched = true
              this.local?.markWritten(command.id)
            })
            // This is local transport evidence, never a Bancho room-effect confirmation.
            this.receipts.push({commandId: command.id, status: 'notified'})
          } catch {
            if (generation === this.generation) this.receipts.push({commandId: command.id,
              status: dispatched ? 'unknown' : 'failed', reason: dispatched ? 'reply_timeout' : reason,
              ...this.retryUnwritten(command.id, dispatched, reason)})
          }
        }
        else {
          let reason: FailureReason = 'invalid_command'
          try {
            const text = relayCommand(command.text)
            const target = {roomId: binding.roomId, roomEpoch: binding.roomEpoch}
            reason = 'pending_operation'
            if (this.irc.relayBlocked(target, text)) throw new Error('Pending operation')
            reason = 'room_checks'
            await this.waitForRoom(target, generation, text)
            if (generation !== this.generation || !this.pairingReady() || !this.sameRoom(this.irc.state)) throw new Error('Binding changed')
            if (this.irc.relayBlocked(target, text)) { reason = 'pending_operation'; throw new Error('Pending operation') }
            reason = 'local_rejected'
            if(this.local && !this.local.canDispatch(command.id)) throw Error('Local connection changed')
            this.irc.relaySend({roomId: binding.roomId, roomEpoch: binding.roomEpoch, text}, () => {
              this.local?.markWritten(command.id)
              this.pending = {id: command.id, text, after: this.irc.state.messages.at(-1)?.id ?? 0, deadline: performance.now() + 15000}
            })
            this.receipts.push({commandId: command.id, status: 'sent'})
          } catch {
            if (generation !== this.generation) return
            const dispatched = this.pending !== null
            this.pending = null
            this.receipts.push({commandId: command.id, status: dispatched ? 'unknown' : 'failed',
              reason: dispatched ? 'reply_timeout' : reason, ...this.retryUnwritten(command.id, dispatched, reason)})
          }
        }
      }
      if (!same) { await this.stop(); return }
    } catch {
      if (generation === this.generation) { this.local?.stop(); this.binding = null; this.pending = null; this.receipts = []; this.oclr.updateRelay({status: 'error', roomId: binding.roomId, error: '投影同步中斷，結果不明的指令不會重送。請重新連接。'}) }
    } finally {
      this.running = false
      if (generation === this.generation && this.binding) this.timer = setTimeout(() => void this.tick(), 1000)
    }
  }
  private retryUnwritten(commandId: string, dispatched: boolean, reason: FailureReason): {retryable?: true} {
    if (dispatched || !this.local || !this.sameRoom(this.irc.state) ||
        !this.local.canRetryUnwritten(commandId, reason === 'room_checks')) return {}
    // The bridge issues a new lease for this same ID only on this pre-write signal.
    this.consumed.delete(commandId)
    return {retryable: true}
  }
  private async waitForRoom(target: {roomId: number; roomEpoch: number}, generation: number, command?: string) {
    const started = performance.now()
    while (generation === this.generation && this.pairingReady() && this.sameRoom(this.irc.state)) {
      const ready = command ? this.irc.relayReady(target, command) : this.irc.relayNoticeReady(target)
      if (ready) return
      if (performance.now() - started >= 21000) break
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    throw new Error('Local room checks failed')
  }
  async stop() {
    const binding = this.binding, local = this.local
    this.local = undefined
    local?.stop()
    this.creation = null
    this.forceMakeOffer = null
    this.generation++; this.binding = null; this.pending = null; this.receipts = []; this.consumed.clear()
    if (this.timer) clearTimeout(this.timer); this.timer = null
    this.oclr.updateRelay({status: 'off', roomId: null, error: null})
    if (binding && !local) try { await this.oclr.relayRequest(binding.fixtureId, {action: 'disconnect', connectionId: binding.connectionId}) } catch { /* Local stop always wins; server heartbeat expires. */ }
  }
}
