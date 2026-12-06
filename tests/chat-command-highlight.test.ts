import test from 'node:test'
import assert from 'node:assert/strict'
import {
  classifyChatMessage,
  COMMAND_LEGEND,
  commandSourceLabel,
  deriveCommandFlowStatus,
} from '../src/shared/chat-command-highlight.ts'
import { messages as localeMessages } from '../src/shared/locales/messages.ts'
import type { Message, Room, Snapshot } from '../src/shared/types.ts'

function msg(overrides: Partial<Message>): Message {
  return {
    id: 1,
    rowIndex: 1,
    time: '2026-12-06T00:00:00.000Z',
    sender: 'RefUser',
    text: '',
    kind: 'self',
    ...overrides,
  }
}

function snapshot(overrides: Partial<Snapshot> = {}, roomOverrides: Partial<Room> = {}): Snapshot {
  const room: Room = {
    id: 1001,
    epoch: 1,
    channel: '#mp_1001',
    joined: true,
    binding: 'verified',
    referee: 'listed',
    name: 'OCLR: Red vs Blue',
    mode: 'TeamVs · ScoreV2',
    players: 2,
    kind: 'match',
    members: ['RefUser'],
    syncState: 'complete',
    observedAt: '2026-12-06T00:00:00.000Z',
    beatmap: null,
    mods: null,
    slots: [],
    phase: 'idle',
    ...roomOverrides,
  }
  return {
    creation: { status: 'unreviewed', requestId: '', roomId: null, message: null },
    retryAttempt: 0,
    retryAt: null,
    connection: 'online',
    username: 'RefUser',
    error: null,
    room,
    rooms: [],
    leavingChannels: [],
    pending: null,
    messageStartIndex: 1,
    foldedMessageStartIndex: 1,
    messages: [],
    ...overrides,
  }
}

test('classifies every IRC command type into its distinct color category and attention level', () => {
  assert.deepEqual(
    classifyChatMessage(msg({ text: '[OCLR BP #1] PICK HD1 | Red Team | https://osu.ppy.sh/b/2442178', source: 'auto' })),
    { category: 'bp-notice', label: 'BP 選圖', isBotReply: false },
  )
  assert.deepEqual(
    classifyChatMessage(msg({ text: '[OCLR BP #2] WITHDRAW PICK HD1 | Red Team | https://osu.ppy.sh/b/2442178', source: 'auto' })),
    { category: 'alert', label: 'BP 撤回', isBotReply: false, attention: 'required', attentionLabel: '需手動介入' },
  )
  assert.deepEqual(
    classifyChatMessage(msg({ text: '[OCLR SCORE #3] BP2 | RED 0 - 0 BLUE | Next: BAN BLUE TeamB', source: 'auto' })),
    { category: 'score-notice', label: '輪次提示', isBotReply: false },
  )
  assert.deepEqual(
    classifyChatMessage(msg({ text: '[OCLR SCORE #4] HD1 | Red 1 - 0 Blue | Awaiting referee ruling', source: 'auto' })),
    { category: 'alert', label: '等待裁定', isBotReply: false, attention: 'required', attentionLabel: '需手動介入' },
  )
  assert.equal(classifyChatMessage(msg({ text: '!mp map 2442178 0' }))?.category, 'map')
  assert.deepEqual(
    classifyChatMessage(msg({ text: '!mp mods NF Freemod' })),
    { category: 'mods', label: 'Mods · FreeMod', isBotReply: false, attention: 'check', attentionLabel: '需核對個人 Mods' },
  )
  assert.equal(classifyChatMessage(msg({ text: '!mp timer 120' }))?.category, 'timer')
  assert.equal(classifyChatMessage(msg({ text: '!mp start 10' }))?.category, 'match')
  assert.equal(classifyChatMessage(msg({ text: '!mp set 2 3 16' }))?.category, 'room')
  assert.equal(classifyChatMessage(msg({ text: '!mp invite #12345' }))?.category, 'player')
  assert.equal(classifyChatMessage(msg({ text: '!mp settings' }))?.category, 'query')
  assert.equal(classifyChatMessage(msg({ text: '!mp abort' }))?.category, 'alert')
  assert.equal(classifyChatMessage(msg({ text: '!roll 100' }))?.category, 'other')
  assert.equal(classifyChatMessage(msg({ text: 'glhf everyone!' })), null)
})

test('classifies BanchoBot receipts, lifecycle events, and errors while ignoring folded query replies', () => {
  assert.equal(
    classifyChatMessage(msg({ kind: 'bot', sender: 'BanchoBot', text: 'Changed beatmap to https://osu.ppy.sh/b/2442178 Map Title' }))?.category,
    'map',
  )
  assert.deepEqual(
    classifyChatMessage(msg({ kind: 'bot', sender: 'BanchoBot', text: 'Disabled all mods, enabled FreeMod' })),
    { category: 'mods', label: 'Mods 回執 · FreeMod', isBotReply: true, attention: 'check', attentionLabel: '需核對個人 Mods' },
  )
  assert.deepEqual(
    classifyChatMessage(msg({ kind: 'bot', sender: 'BanchoBot', text: 'Beatmap not found' })),
    { category: 'alert', label: 'Bancho 錯誤', isBotReply: true, attention: 'required', attentionLabel: '需手動介入' },
  )
  assert.deepEqual(
    classifyChatMessage(msg({ kind: 'bot', sender: 'BanchoBot', text: 'All players are ready!' })),
    { category: 'match', label: '全員就緒', isBotReply: true, attention: 'check', attentionLabel: '可確認開賽' },
  )
  assert.equal(
    classifyChatMessage(msg({ kind: 'bot', sender: 'BanchoBot', text: 'Room name: Synthetic', queryReply: 'settings' })),
    null,
  )
  assert.equal(
    classifyChatMessage(msg({ kind: 'bot', sender: 'BanchoBot', text: 'Player joined in slot 1' })),
    null,
  )
  assert.equal(
    classifyChatMessage(msg({ kind: 'system', sender: '系統', text: '已加入頻道。' })),
    null,
  )
})

test('escalates unknown delivery commands and maps command source labels', () => {
  const unknownMap = classifyChatMessage(msg({ text: '!mp map 2442178 0', delivery: 'unknown' }))
  assert.equal(unknownMap?.category, 'map')
  assert.equal(unknownMap?.attention, 'required')
  assert.equal(unknownMap?.attentionLabel, '傳送不明 · 需介入')
  assert.equal(commandSourceLabel('auto'), '自動')
  assert.equal(commandSourceLabel('plan'), '計畫')
  assert.equal(commandSourceLabel('manual'), null)
  assert.equal(commandSourceLabel(undefined), null)
})

test('derives next step and manual intervention status across the automated match workflow', () => {
  const mapSent = deriveCommandFlowStatus(snapshot({
    messages: [msg({ text: '!mp map 2442178 0', delivery: 'observed', source: 'auto' })],
  }))
  assert.equal(mapSent?.intervention, 'none')
  assert.equal(mapSent?.currentCategory, 'map')
  assert.equal(mapSent?.nextStep, '下一步：套用並核對 Mods')

  const freemodSet = deriveCommandFlowStatus(snapshot({
    messages: [
      msg({ id: 1, text: '!mp map 2442178 0', delivery: 'observed', source: 'auto' }),
      msg({ id: 2, text: '!mp mods NF Freemod', delivery: 'observed', source: 'auto' }),
      msg({ id: 3, text: '!mp settings', delivery: 'sent' }),
    ],
  }))
  assert.equal(freemodSet?.intervention, 'check')
  assert.equal(freemodSet?.currentCategory, 'mods')
  assert.equal(freemodSet?.interventionLabel, '需核對個人 Mods')

  const botError = deriveCommandFlowStatus(snapshot({
    messages: [
      msg({ id: 1, text: '!mp map 9999999 0', delivery: 'unconfirmed', source: 'auto' }),
      msg({ id: 2, kind: 'bot', sender: 'BanchoBot', text: 'Beatmap not found' }),
    ],
  }))
  assert.equal(botError?.intervention, 'required')
  assert.equal(botError?.interventionLabel, '需手動介入')

  const activePlan = deriveCommandFlowStatus(snapshot({
    mapPlan: {
      id: 'plan-1',
      roomId: 1001,
      roomEpoch: 1,
      revision: 'rev1',
      state: 'awaiting',
      steps: [
        { command: '!mp map 2442178', state: 'awaiting' },
        { command: '!mp mods NF HD', state: 'queued' },
      ],
    },
  }))
  assert.equal(activePlan?.intervention, 'none')
  assert.equal(activePlan?.currentStepCommand, '!mp map 2442178')
  assert.equal(activePlan?.nextStepCommand, '!mp mods NF HD')

  const interruptedPlan = deriveCommandFlowStatus(snapshot({
    mapPlan: {
      id: 'plan-2',
      roomId: 1001,
      roomEpoch: 1,
      revision: 'rev2',
      state: 'unknown',
      steps: [{ command: '!mp map 2442178', state: 'unknown' }],
    },
  }))
  assert.equal(interruptedPlan?.intervention, 'required')
  assert.equal(interruptedPlan?.currentStep, '自動計畫已中斷')

  const nonMatch = deriveCommandFlowStatus(snapshot({}, { kind: 'channel', channel: '#osu' }))
  assert.equal(nonMatch, null)
})

test('all legend and command highlight Chinese labels exist in the localization catalog', () => {
  for (const item of COMMAND_LEGEND) {
    assert.ok(Object.hasOwn(localeMessages, item.label) || !/[\u4e00-\u9fff]/.test(item.label), item.label)
  }
  const samples: Message[] = [
    msg({ text: '[OCLR BP #1] BAN NM1 | TeamA | https://osu.ppy.sh/b/1' }),
    msg({ text: '[OCLR BP #2] PICK HD1 | TeamA | https://osu.ppy.sh/b/2' }),
    msg({ text: '[OCLR BP #3] TB TB1 | TB | https://osu.ppy.sh/b/3' }),
    msg({ text: '[OCLR BP #4] WITHDRAW PICK HD1 | TeamA | https://osu.ppy.sh/b/2' }),
    msg({ text: '[OCLR SCORE #5] BP2 | RED 0 - 0 BLUE | Next: PICK RED TeamA' }),
    msg({ text: '[OCLR SCORE #6] HD1 | Red 1 - 0 Blue | Series complete' }),
    msg({ text: '[OCLR SCORE #7] HD1 | Red 1 - 0 Blue | Awaiting referee ruling' }),
    msg({ text: '!mp map 123', delivery: 'unknown' }),
    msg({ text: '!mp mods NF Freemod' }),
    msg({ text: '!mp timer 120' }),
    msg({ text: '!mp aborttimer' }),
    msg({ text: '!mp start 10' }),
    msg({ text: '!mp abort' }),
    msg({ text: '!mp close' }),
    msg({ text: '!mp set 2 3 16' }),
    msg({ text: '!mp kick #123' }),
    msg({ text: '!mp settings' }),
    msg({ kind: 'bot', sender: 'BanchoBot', text: 'Beatmap not found' }),
    msg({ kind: 'bot', sender: 'BanchoBot', text: 'Countdown finished' }),
    msg({ kind: 'bot', sender: 'BanchoBot', text: 'All players are ready!' }),
    msg({ kind: 'bot', sender: 'BanchoBot', text: 'The match has finished!' }),
  ]
  for (const sample of samples) {
    const h = classifyChatMessage(sample)
    assert.ok(h, sample.text)
    if (/[\u4e00-\u9fff]/.test(h.label)) assert.ok(Object.hasOwn(localeMessages, h.label), h.label)
    if (h.attentionLabel && /[\u4e00-\u9fff]/.test(h.attentionLabel)) {
      assert.ok(Object.hasOwn(localeMessages, h.attentionLabel), h.attentionLabel)
    }
  }
})
