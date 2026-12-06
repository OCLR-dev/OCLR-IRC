import { randomUUID } from 'node:crypto'
import { normalize, redact } from './protocol.ts'
import type { PlayerSlot, Room } from '../shared/types.ts'

type SlotChange = { username: string } & ({ slot: number } | { team: 'red' | 'blue' })

export function slotChange(body: string): SlotChange | null {
  const move = /^(.+) moved to slot (\d+)[.!]?$/.exec(body)
  if (move) return { username: move[1], slot: Number(move[2]) }
  const team = /^(.+) changed to (?:Team )?(Blue|Red)[.!]?$/.exec(body)
  return team ? { username: team[1], team: team[2] === 'Blue' ? 'blue' : 'red' } : null
}

export function applySlotChange(slots: PlayerSlot[], change: SlotChange): boolean {
  const matches = slots.filter(player => normalize(player.username) === normalize(change.username))
  if (matches.length !== 1) return false
  const [player] = matches
  if ('slot' in change) {
    if (change.slot < 1 || change.slot > 16 || slots.some(other => other !== player && other.slot === change.slot)) return false
    player.slot = change.slot
    slots.sort((a, b) => a.slot - b.slot)
  } else if (player.team !== change.team) {
    player.team = change.team
    if (/^ready$/i.test(player.status)) player.status = 'Not Ready'
  }
  return true
}

export function blankObservation(): Pick<Room, 'syncState' | 'observedAt' | 'beatmap' | 'mods' | 'slots' | 'phase' | 'match' | 'slotsVerified' | 'duration' | 'timer' | 'startCountdown' | 'pick' | 'stage'> {
  return { syncState: 'unknown', observedAt: null, beatmap: null, mods: null, slots: [], phase: 'unknown', match: null, slotsVerified: false, duration: null, timer: null, startCountdown: null, pick: null, stage: null }
}
export interface FieldObservation<T> {
  value: T | null
  knowledge: 'known' | 'unknown' | 'invalid'
  observedAt: string
  connectionGeneration: number
  roomEpoch: number
  source: 'settings'
  queryId: string
}

const replyPatterns = {
  header: /^Room name: (.*), History: https:\/\/osu\.ppy\.sh\/(?:mp|community\/matches)\/(\d+)$/,
  map: /^Beatmap: https:\/\/osu\.ppy\.sh\/(?:b|beatmaps)\/(\d+) (.+)$/,
  mode: /^Team mode: (.+), Win condition: (.+)$/,
  mods: /^Active mods: (.*)$/,
  count: /^Players: (\d+)$/,
  slot: /^Slot\s+(\d+)\s+(.+?)\s+https:\/\/osu\.ppy\.sh\/(?:u|users)\/(\d+)\s+(.+)$/
}
const settingsFields = [replyPatterns.map, replyPatterns.mode, replyPatterns.mods, replyPatterns.count, replyPatterns.slot]

// Bancho prints individual mods by their long names in settings replies.
const slotModNames = new Set([
  'none', 'nofail', 'easy', 'touchdevice', 'hidden', 'hardrock', 'suddendeath',
  'doubletime', 'relax', 'halftime', 'nightcore', 'flashlight', 'autoplay', 'spunout',
  'relax2', 'autopilot', 'perfect', 'fadein', 'random', 'cinema', 'target', 'keycoop',
  'key1', 'key2', 'key3', 'key4', 'key5', 'key6', 'key7', 'key8', 'key9', 'scorev2', 'mirror'
])

function slotIdentity(label: string): Pick<PlayerSlot, 'username' | 'team' | 'host'> {
  const name = label.trim()
  const suffix = /\s+\[([^[\]]+)\]$/.exec(name)
  const flags = suffix?.[1].trim().toLowerCase().split(/\s*\/\s*/) ?? []
  if (suffix && flags.every(flag =>
    flag === 'host' || flag === 'team red' || flag === 'team blue' ||
    flag.split(/[,\s]+/).every(mod => slotModNames.has(mod))
  )) {
    return {
      username: redact(name.slice(0, suffix.index)),
      team: flags.includes('team red') ? 'red' : flags.includes('team blue') ? 'blue' : null,
      host: flags.includes('host')
    }
  }
  return { username: redact(name), team: null, host: false }
}

/** A bounded, query-scoped snapshot. No inferred mods, player membership or UID. */
export class SettingsCollector {
  private header = false
  private malformed = false
  private count: number | null = null
  private slotChanges: SlotChange[] = []
  private result: Pick<Room, 'binding' | 'name' | 'mode' | 'players' | 'beatmap' | 'mods' | 'slots'> = {
    binding: 'unknown', name: null, mode: null, players: null, beatmap: null, mods: null, slots: []
  }
  private id: number
  private readonly queryId = randomUUID()
  private readonly capturedAt = new Date().toISOString()
  private readonly connectionGeneration: number
  constructor(id: number, connectionGeneration = 0) { this.id = id; this.connectionGeneration = connectionGeneration }
  isReply(body: string) {
    const header = replyPatterns.header.exec(body)
    if (header) return !this.header && Number(header[2]) === this.id
    return this.result.binding === 'verified' && settingsFields.some(pattern => pattern.test(body))
  }
  recordSlotChange(change: SlotChange) {
    // The settings header starts the snapshot. Replay later events once all rows arrive.
    if (!this.header) return
    if (this.slotChanges.length < 256) this.slotChanges.push(change)
    else this.malformed = true
  }
  observations(roomEpoch: number, timedOut = false) {
    const observedAt = this.capturedAt
    const field = <T>(value: T | null): FieldObservation<T> => ({
      value: structuredClone(value), knowledge: this.malformed || this.result.binding === 'mismatch' ? 'invalid' : timedOut || value === null ? 'unknown' : 'known',
      observedAt, connectionGeneration: this.connectionGeneration, roomEpoch, source: 'settings', queryId: this.queryId
    })
    return {
      name: field(this.result.name), mode: field(this.result.mode), beatmap: field(this.result.beatmap),
      mods: field(this.result.mods), players: field(this.result.players),
      slots: field(this.count !== null && this.result.slots.length === this.count ? this.result.slots.map(slot => ({ ...slot })) : null),
      capacity: field<number>(null), individualMods: field<string[]>(null), phase: field<string>(null), timer: field<number>(null)
    }
  }
  feed(body: string): boolean {
    const header = replyPatterns.header.exec(body)
    if (header) {
      if (this.header) this.malformed = true
      this.header = true; this.result.name = redact(header[1]); this.result.binding = Number(header[2]) === this.id ? 'verified' : 'mismatch'
      return false
    }
    if (!this.header) return false
    const map = replyPatterns.map.exec(body)
    if (map) { if (this.result.beatmap) this.malformed = true; const id = Number(map[1]); if (Number.isSafeInteger(id) && id > 0) this.result.beatmap = { id, title: redact(map[2]) }; else this.malformed = true }
    const mode = replyPatterns.mode.exec(body)
    if (mode) { if (this.result.mode) this.malformed = true; this.result.mode = `${mode[1]} · ${mode[2]}` }
    const mods = replyPatterns.mods.exec(body)
    if (mods) {
      if (this.result.mods !== null) this.malformed = true
      const value = mods[1].trim()
      if (/^(?:None|NoMod|No Mod)$/i.test(value)) this.result.mods = []
      else if (value) { const list = value.split(/,\s*|\s+/); if (list.length <= 32) this.result.mods = list; else this.malformed = true }
      else this.malformed = true
    }
    const count = replyPatterns.count.exec(body)
    if (count) { if (this.count !== null) this.malformed = true; const n = Number(count[1]); if (n <= 16) { this.count = n; this.result.players = n } else this.malformed = true }
    const slot = replyPatterns.slot.exec(body)
    if (slot) {
      const n = Number(slot[1]), osuId = Number(slot[3])
      if (n < 1 || n > 16 || !Number.isSafeInteger(osuId) || osuId < 1 || this.result.slots.some(s => s.slot === n || s.osuId === osuId)) this.malformed = true
      else this.result.slots.push({ slot: n, osuId, status: redact(slot[2].trim()), ...slotIdentity(slot[4]) })
    } else if (body.startsWith('Slot ')) this.malformed = true
    if (!map && !mode && !mods && !count && !slot) this.malformed = true
    return this.count !== null && this.result.slots.length === this.count
  }
  apply(room: Room, timedOut = false) {
    for (const change of this.slotChanges) {
      if (!applySlotChange(this.result.slots, change)) this.malformed = true
    }
    const { beatmap, mods } = room
    Object.assign(room, structuredClone(this.result))
    room.slots.sort((a, b) => a.slot - b.slot)
    room.slotsVerified = !timedOut && !this.malformed && room.binding === 'verified' && this.count !== null && room.slots.length === this.count
    room.observedAt = this.capturedAt
    room.syncState = !timedOut && !this.malformed && room.binding === 'verified' && room.mode !== null && room.beatmap !== null && room.mods !== null && this.count !== null && room.slots.length === this.count ? 'complete' : 'partial'
    // Omitted fields can keep previously observed display values for the same map.
    // The collector's evidence and sync state describe only this query.
    if (!this.malformed && room.binding === 'verified' && (!room.beatmap || room.beatmap.id === beatmap?.id)) {
      room.beatmap ??= beatmap ?? null
      room.mods ??= mods ?? null
    }
  }
}
