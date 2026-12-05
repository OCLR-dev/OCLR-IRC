import type { RefereePanel } from '../shared/oclr-contracts.ts'
import { refereeCommands } from '../shared/oclr-website/referee-commands.ts'
import {
  bpFollowUp,
  bpSyncSource,
  scoreNoticeSource,
  selectionSyncSuperseded,
} from '../shared/oclr-website/referee-sync.ts'

/** Derive room operations from the authorized saved event, including its current successors. */
export function localEventPlan(
  w: RefereePanel['workspace'],
  eventId: string,
  subject: number,
): string[] {
  const event = w.events.find((item) => item.id === eventId)
  if (
    !event ||
    event.actorId !== subject ||
    !w.canRecord ||
    w.session?.dependencyFingerprint !== w.dependencyFingerprint
  )
    throw Error('Stale event')
  const payload = event.payload
  const source = bpSyncSource(w, eventId)
  const plan: string[] = []
  if (source) {
    if (
      source.selection.voided !== source.withdrawn ||
      selectionSyncSuperseded(w, event, source.selectionId)
    )
      return []
    plan.push(source.text)
    if (
      !source.withdrawn &&
      w.projection.lastSelectionId === source.selectionId
    ) {
      const generated = refereeCommands({
        settings: w.defaultSettings,
        policy: w.policy?.commands ?? null,
        rules: w.rules,
        teams: w.teams,
        selectedMap: source.map,
      })
      for (const kind of source.selection.kind === 'ban'
        ? ['map']
        : ['map', 'mods']) {
        const text = generated.find((item) => item.kind === kind)?.text
        if (!text) throw Error('Missing command')
        plan.push(text)
      }
    }
  } else if (payload.type === 'attempt_resolved') {
    const prior = w.events
      .slice()
      .reverse()
      .find(
        (e) =>
          e.ordinal < event.ordinal &&
          e.payload.type === 'attempt_resolved' &&
          e.payload.attemptId === payload.attemptId,
      )?.payload
    if (
      prior?.type === 'attempt_resolved' &&
      prior.status === payload.status &&
      prior.winnerTeamId === payload.winnerTeamId
    )
      return []
    const score = scoreNoticeSource(w, event, true)
    if (!score) return []
    plan.push(score)
  } else if (payload.type === 'order_set') {
    const prior = w.events
      .slice()
      .reverse()
      .find(
        (e) => e.ordinal < event.ordinal && e.payload.type === 'order_set',
      )?.payload
    if (
      prior?.type === 'order_set' &&
      prior.firstPickTeamId === payload.firstPickTeamId &&
      prior.firstBanTeamId === payload.firstBanTeamId &&
      !!prior.skipBans === !!payload.skipBans
    )
      return []
  } else return []
  return [...plan, ...bpFollowUp(w, event).map((item) => item.text)]
}
