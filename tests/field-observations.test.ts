import test from 'node:test'
import assert from 'node:assert/strict'
import { applySlotChange, SettingsCollector, slotChange } from '../src/main/settings.ts'

// Synthetic protocol fixtures; these do not establish real Bancho defaults.
const header = 'Room name: Synthetic, History: https://osu.ppy.sh/mp/9'
test('empty settings preserve missing fields and query identity', () => {
  const collector = new SettingsCollector(9, 7)
  collector.feed(header)
  collector.feed('Players: 0')
  const fields = collector.observations(3)
  assert.equal(fields.players.value, 0)
  assert.equal(fields.slots.knowledge, 'known')
  assert.deepEqual(fields.slots.value, [])
  for (const field of [fields.mods, fields.beatmap, fields.capacity, fields.phase, fields.timer, fields.individualMods]) assert.equal(field.knowledge, 'unknown')
  assert.equal(fields.players.connectionGeneration, 7)
  assert.equal(fields.players.roomEpoch, 3)
  assert.equal(fields.players.queryId, fields.mods.queryId)
  assert.notEqual(fields.players.queryId, new SettingsCollector(9).observations(3).players.queryId)
  assert.equal(collector.observations(3, true).players.knowledge, 'unknown')
})
test('mismatched history invalidates field evidence', () => {
  const collector = new SettingsCollector(10)
  collector.feed(header)
  collector.feed('Players: 0')
  assert.equal(collector.observations(1).slots.knowledge, 'invalid')
})
test('returned slots cannot mutate collector evidence', () => {
  const collector = new SettingsCollector(9)
  collector.feed(header)
  collector.feed('Players: 0')
  collector.observations(1).slots.value!.push({ slot: 1 } as never)
  assert.deepEqual(collector.observations(1).slots.value, [])
})
test('slot names keep bracketed tags and still match subsequent moves', () => {
  const collector = new SettingsCollector(9)
  collector.feed(header)
  collector.feed('Players: 4')
  for (const row of [
    'Slot 1 Ready https://osu.ppy.sh/u/111 Rookie [TW]',
    'Slot 2 Ready https://osu.ppy.sh/u/112 Player [EN]     [Host / Team Blue / NoFail, Hidden]   ',
    'Slot 3 Ready https://osu.ppy.sh/u/113 Third Player [Hidden]',
    'Slot 4 Ready https://osu.ppy.sh/u/114 Fan [Host Club]'
  ]) collector.feed(row)
  const room = { id: 9, epoch: 1 } as import('../src/shared/types.ts').Room
  collector.apply(room)
  assert.equal(room.slotsVerified, true)
  const slots = room.slots
  assert.deepEqual(slots.map(({ username, host, team }) => [username, host, team]), [
    ['Rookie [TW]', false, null], ['Player [EN]', true, 'blue'],
    ['Third Player', false, null], ['Fan [Host Club]', false, null]
  ])
  assert.equal(applySlotChange(slots, slotChange('Rookie [TW] moved to slot 5')!), true)
  assert.equal(applySlotChange(slots, slotChange('Rookie [TW] changed to Team Red')!), true)
  assert.deepEqual(slots.find(player => player.osuId === 111), {
    slot: 5, osuId: 111, status: 'Not Ready', username: 'Rookie [TW]', team: 'red', host: false
  })
})
test('reading evidence never renews age or shares mutable map/mods', async () => {
  const collector = new SettingsCollector(9)
  collector.feed(header)
  collector.feed('Beatmap: https://osu.ppy.sh/b/123 Synthetic')
  collector.feed('Active mods: HD')
  const first = collector.observations(1)
  first.beatmap.value!.id = 999
  first.mods.value!.push('HR')
  await new Promise(resolve => setTimeout(resolve, 10))
  const second = collector.observations(1)
  assert.equal(second.beatmap.value!.id, 123)
  assert.deepEqual(second.mods.value, ['HD'])
  assert.equal(second.beatmap.observedAt, first.beatmap.observedAt)
})

test('missing mods does not invalidate a complete empty player snapshot', () => {
  const collector = new SettingsCollector(9)
  collector.feed(header); collector.feed('Players: 0')
  const room = { id: 9, epoch: 1 } as import('../src/shared/types.ts').Room
  collector.apply(room)
  assert.equal(room.slotsVerified, true)
  assert.equal(room.mods, null)
  collector.apply(room, true)
  assert.equal(room.slotsVerified, false)
})
