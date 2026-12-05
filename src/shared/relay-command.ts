import { countdownEvent, type CountdownEvent } from './countdown.ts'
import { validateModCombination } from './mp-command.ts'
import type { Room } from './types.ts'

export function hasWebsiteRefereeAccess(room: Room | null): room is Room {
  return room?.kind === 'match' && room.joined && room.referee === 'listed' && room.binding !== 'mismatch'
}

/** Website relay commands are bounded MP commands, never raw IRC or credentials. */
export function relayCommand(value: unknown): string {
  if (typeof value !== 'string' || value.length > 300 || /[\p{Cc}\p{Cf}\u2028\u2029]/u.test(value)) throw new Error('無效的網站指令。')
  const text = value.trim()
  if (/^!mp invite #[1-9]\d{0,15}$/.test(text) && Number.isSafeInteger(Number(text.slice('!mp invite #'.length)))) return text
  if (/^!mp (?:map [1-9]\d{0,9}(?: [0-3])?|set [0-3] [0-3](?: (?:[1-9]|1[0-6]))?|(?:invite|addref) [A-Za-z0-9_\[\]-]{1,50}|(?:timer|start) [1-9]\d{0,3}|abort|aborttimer|close|mods (?:None|(?:NF|EZ|HD|HR|DT|HT|NC|FL|FI|SD|PF|SO|MR|[1-9]K|Freemod)(?: (?:NF|EZ|HD|HR|DT|HT|NC|FL|FI|SD|PF|SO|MR|[1-9]K|Freemod))*))$/.test(text)) {
    if (text.startsWith('!mp mods ') && text !== '!mp mods None') validateModCombination(text.slice('!mp mods '.length).split(' '))
    return text
  }
  throw new Error('此網站指令不在允許清單。')
}

/** A wire write is not acceptance. Only a subsequent scoped BanchoBot reply can confirm. */
export function relayReply(command: string, text: string): 'confirmed' | 'failed' | null {
  if (/^(?:You (?:are not|must be)|Invalid |Failed to |User not found|No user found|Beatmap not found|The beatmap could not be found)/i.test(text)) return 'failed'
  if (confirmsSettings(command, text) || confirmsMods(command, text)) return 'confirmed'
  const timer = /^!mp timer ([1-9]\d{0,3})$/.exec(command)
  if (timer && confirmsCountdown('timer', Number(timer[1]), text)) return 'confirmed'
  const addref = /^!mp addref ([A-Za-z0-9_\[\]-]{1,50})$/.exec(command)
  const added = /^Added (.+) to the match referees\.?$/.exec(text)
  if (samePlayer(addref?.[1], added?.[1])) return 'confirmed'
  const map = /^!mp map ([1-9]\d{0,9})(?: [0-3])?$/.exec(command)
  if (map) {
    const modern = /^Changed beatmap to (https?:\/\/[^\s]+)(?:\s|$)/i.exec(text)
    const legacy = /^Beatmap changed to:\s+(.+)$/i.exec(text)
    // Only the actual first link identifies the map. A later URL in its title
    // must not confirm a different requested ID or a lookalike URL suffix.
    const url = modern?.[1] ?? legacy?.[1].match(/https?:\/\/[^\s()[\]<>]+/i)?.[0]
    const observed = url && /^https:\/\/osu\.ppy\.sh\/(?:b|beatmaps)\/([1-9]\d*)$/.exec(url)
    if (observed?.[1] === map[1]) return 'confirmed'
  }
  if (command === '!mp close' && /^Closed the match[.!]?$/i.test(text)) return 'confirmed'
  if (command === '!mp abort' && /^Aborted the match[.!]?$/i.test(text)) return 'confirmed'
  if (command === '!mp aborttimer' && /^(?:Countdown aborted|Aborted the match start timer)\.?$/i.test(text)) return 'confirmed'
  // Other response wordings are deliberately left unconfirmed until an exact
  // correlated response is supported; receipt messages still reach the website.
  return null
}

function samePlayer(requested: string | undefined, observed: string | undefined): boolean {
  const nick = (name: string) => name.trim().replaceAll(' ', '_').toLowerCase()
  return !!requested && !!observed && nick(requested) === nick(observed)
}

function confirmsCountdown(kind: CountdownEvent['kind'], seconds: number, reply: string): boolean {
  const event = countdownEvent(reply, 0)
  return event?.kind === kind && event.value.deadline !== null && Date.parse(event.value.deadline) === seconds * 1000
}

/** Observe the effect mentioned in the chat reply, including a scheduled start or a sent invite. */
export function confirmsCommandReply(command: string, reply: string): boolean {
  if (relayReply(command, reply) === 'confirmed') return true
  if (command === '!mp start') return /^The match has started[!.]?$/.test(reply)
  const start = /^!mp start ([1-9]\d{0,3})$/.exec(command)
  if (start) return confirmsCountdown('start', Number(start[1]), reply)
  const invite = /^!mp invite ([A-Za-z0-9_\[\]-]{1,50})$/.exec(command)
  const invited = /^Invited (.+) to the room\.?$/.exec(reply)
  return samePlayer(invite?.[1], invited?.[1])
}

export function confirmsMods(command: string, reply: string): boolean {
  const requested = /^!mp mods (.+)$/.exec(command);
  const observed = /^(?:Enabled (.+)|Disabled all mods), (enabled|disabled) FreeMod\.?$/i.exec(reply);
  if (!requested || !observed) return false;
  const aliases: Record<string, string | undefined> = {NOFAIL: "NF", EASY: "EZ", HIDDEN: "HD", HARDROCK: "HR", DOUBLETIME: "DT", HALFTIME: "HT", NIGHTCORE: "NC", FLASHLIGHT: "FL", FADEIN: "FI", SUDDENDEATH: "SD", PERFECT: "PF", SPUNOUT: "SO", MIRROR: "MR"};
  const normalize = (value: string) => {
    const name = value.replace(/[ -]/g, "").toUpperCase();
    return aliases[name] ?? (/^(?:NF|EZ|HD|HR|DT|HT|NC|FL|FI|SD|PF|SO|MR|[1-9]K)$/.test(name) ? name : null);
  };
  const words = requested[1].toUpperCase().split(" ");
  const freemod = words.includes("FREEMOD");
  if (freemod !== (observed[2].toLowerCase() === "enabled")) return false;
  const desired = words.filter(m => !["NONE", "FREEMOD"].includes(m)).map(normalize);
  const actual = observed[1] ? observed[1].split(/,\s*/).map(normalize) : [];
  if (desired.includes(null) || actual.includes(null) || new Set(actual).size !== actual.length) return false;
  const matches = (expected: (string | null)[]) => expected.sort().join(",") === actual.sort().join(",");
  // Bancho can omit NF from the global room Mods when FreeMod is enabled.
  // This acknowledges the room setting only; individual NF remains unverified.
  return matches(desired) || freemod && desired.includes("NF") && matches(desired.filter(mod => mod !== "NF"));
}

/** Match every requested setting; occupied player count never proves room capacity. */
export function confirmsSettings(command: string, reply: string): boolean {
  const requested = /^!mp set ([0-3]) ([0-3])(?: (1[0-6]|[1-9]))?$/.exec(command)
  const observed = /^Changed match settings to (?:(\d{1,2}) slots, )?(HeadToHead|TagCoop|TeamVs|TagTeamVs)(?:, (Score|Accuracy|Combo|ScoreV2))?\.?$/.exec(reply)
  if (!requested || !observed) return false
  const teams = ['HeadToHead', 'TagCoop', 'TeamVs', 'TagTeamVs'], scores = ['Score', 'Accuracy', 'Combo', 'ScoreV2']
  return observed[2] === teams[Number(requested[1])] && observed[3] === scores[Number(requested[2])] && (!requested[3] || Number(observed[1]) === Number(requested[3]))
}
