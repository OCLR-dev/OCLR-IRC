export type MatchStage =
  | { kind: 'bp'; action: 'BAN' | 'PICK' | 'TB'; slot: string; team: string; beatmapId: number; withdrawn: boolean }
  | { kind: 'next'; action: 'BAN' | 'PICK'; team: string }
  | { kind: 'tb' | 'complete' | 'no_next' | 'ruling' }

const bpPattern = /^\[OCLR BP #\d{1,6}\] (WITHDRAW )?(BAN|PICK|TB) ([A-Z]{2}\d{1,4}) \| ([^|\p{Cc}\p{Cf}\u2028\u2029]{1,64}) \| https:\/\/osu\.ppy\.sh\/b\/([1-9]\d{0,9})$/u
const scorePattern = /^\[OCLR SCORE #\d{1,6}\] [A-Z]{2}\d{1,4} \| [^|\p{Cc}\p{Cf}\u2028\u2029]{1,80} \d+ - \d+ [^|\p{Cc}\p{Cf}\u2028\u2029]{1,80} \| (?:Next: (BAN|PICK) (?:RED|BLUE) ([^|\p{Cc}\p{Cf}\u2028\u2029]{1,48})|(Next: TB|Series complete|No next step|Awaiting referee ruling))(?![\s\S])/u
const withinLimit = (text: string) => new TextEncoder().encode(text).length <= 380

export function isBpNotice(text: string) {
  return bpPattern.test(text) && withinLimit(text)
}

export function isScoreNotice(text: string) {
  return text.length <= 300 && scorePattern.test(text) && withinLimit(text)
}

export function matchStage(text: string): MatchStage | null {
  const bp = bpPattern.exec(text)
  if (bp && withinLimit(text)) {
    const [, withdrawn, action, slot, team, id] = bp
    if (action === 'BAN' || action === 'PICK' || action === 'TB') return { kind: 'bp', action, slot, team, beatmapId: Number(id), withdrawn: Boolean(withdrawn) }
  }
  const score = text.length <= 300 ? scorePattern.exec(text) : null
  if (!score || !withinLimit(text)) return null
  const [, action, team, result] = score
  if (action === 'BAN' || action === 'PICK') return { kind: 'next', action, team }
  if (result === 'Next: TB') return { kind: 'tb' }
  if (result === 'Series complete') return { kind: 'complete' }
  if (result === 'Awaiting referee ruling') return { kind: 'ruling' }
  return { kind: 'no_next' }
}
