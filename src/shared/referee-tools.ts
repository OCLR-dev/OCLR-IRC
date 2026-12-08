import type { MpIntent } from './mp-command.ts'
export const MP_ACTIONS: readonly { value: MpIntent['kind']; label: string; keywords: string; risk: 'change' | 'interrupt' }[] = [
  { value: 'map', label: '換圖', keywords: 'map beatmap 地圖', risk: 'change' },
  { value: 'mods', label: '設定 Mods', keywords: 'mods 模組 freemod', risk: 'change' },
  { value: 'start', label: '開始比賽', keywords: 'start 開賽 倒數', risk: 'change' },
  { value: 'timer', label: '一般計時', keywords: 'timer 計時 倒數', risk: 'change' },
  { value: 'aborttimer', label: '取消倒數', keywords: 'aborttimer 停止計時', risk: 'interrupt' },
  { value: 'abort', label: '中止比賽', keywords: 'abort 停止比賽', risk: 'interrupt' }
]
export function searchMpActions(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return MP_ACTIONS.filter(action => terms.every(term => `${action.label} ${action.keywords}`.toLowerCase().includes(term)))
}
export const PANEL_ACTIONS = [
  { value: 'profile', label: '手動圖池與連續換圖', keywords: 'pool profile freemod 圖池 槽位 連續 mods', target: '.profile-controls' },
  { value: 'lobby', label: '房間設定', keywords: 'name rename configure size password lock unlock host close 房名 規則 容量 密碼 鎖定 房主 關房', target: '.lobby-controls' },
  { value: 'initialization', label: '連續設定房名與規則', keywords: '初始化 initialization 計畫 房名 規則', target: '.room-initialization' },
  { value: 'player', label: '手動玩家操作', keywords: 'invite move team kick 邀請 移位 分隊 移出 玩家', target: '.player-controls' }
] as const
export type WorkspaceAction = typeof MP_ACTIONS[number] | typeof PANEL_ACTIONS[number]
export function searchWorkspaceActions(query: string): WorkspaceAction[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return [...MP_ACTIONS, ...PANEL_ACTIONS].filter(action => terms.every(term => `${action.label} ${action.keywords}`.toLowerCase().includes(term)))
}
export const MESSAGE_TEMPLATES = [
  { value: 'ready', label: '確認準備', text: '請確認地圖與 Mods，準備完成後請按 Ready。' },
  { value: 'wait', label: '稍候開賽', text: '請稍候，確認完成後會通知開賽。' },
  { value: 'room', label: '目前房間', text: '本場比賽房間：{room}' },
  { value: 'thanks', label: '比賽結束', text: '感謝參賽，請等待裁判核對比賽結果。' }
] as const
export function messageTemplate(id: string, room: string) {
  const template = MESSAGE_TEMPLATES.find(item => item.value === id)
  if (!template || !/^#mp_[1-9]\d{0,15}$/.test(room)) throw new Error('無效的常用訊息或房間。')
  return template.text.replace('{room}', room)
}
export function commandSearchShortcut(event: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean; isComposing: boolean; keyCode: number; repeat: boolean }, editing: boolean, composing: boolean) {
  return !editing && !composing && !event.isComposing && event.keyCode !== 229 && !event.repeat && !event.altKey && !event.shiftKey && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'
}

export const DEFAULT_QUICK_TIMERS = [60, 90, 120] as const
export const DEFAULT_QUICK_START_SECONDS = 10
export const DEFAULT_QUICK_MODS_COMMAND = '!mp mods NF'

export interface QuickCommandButton {
  id: string
  label: string
  command: string
  category: 'timer' | 'match' | 'mods' | 'alert'
  danger?: boolean
  disabledReason?: string
}

export interface QuickCommandSource {
  timers?: readonly (number | null | undefined)[]
  startSeconds?: number | null
  selectedMods?: string | null
  matchComplete?: boolean | null
}

const SAFE_MODS_COMMAND = /^!mp mods (?:None|(?:NF|EZ|HD|HR|DT|HT|NC|FL|FI|SD|PF|SO|MR|[1-9]K|Freemod)(?: (?:NF|EZ|HD|HR|DT|HT|NC|FL|FI|SD|PF|SO|MR|[1-9]K|Freemod))*)$/

export function buildQuickCommands(source?: QuickCommandSource): { timers: QuickCommandButton[]; room: QuickCommandButton[] } {
  const validTimers = [...new Set((source?.timers ?? []).filter((seconds): seconds is number => typeof seconds === 'number' && Number.isInteger(seconds) && seconds >= 1 && seconds <= 600))]
  const timerValues = validTimers.length ? validTimers : [...DEFAULT_QUICK_TIMERS]
  const startSeconds = typeof source?.startSeconds === 'number' && Number.isInteger(source.startSeconds) && source.startSeconds >= 1 && source.startSeconds <= 600 ? source.startSeconds : DEFAULT_QUICK_START_SECONDS
  const trimmedMods = typeof source?.selectedMods === 'string' ? source.selectedMods.trim() : ''
  const modsCommand = SAFE_MODS_COMMAND.test(trimmedMods) ? trimmedMods : DEFAULT_QUICK_MODS_COMMAND
  const closeBlocked = source?.matchComplete === false
  return {
    timers: timerValues.map(seconds => ({
      id: `timer:${seconds}`,
      label: `${seconds}s`,
      command: `!mp timer ${seconds}`,
      category: 'timer'
    })),
    room: [
      { id: 'start', label: `!mp start ${startSeconds}`, command: `!mp start ${startSeconds}`, category: 'match' },
      { id: 'aborttimer', label: '!mp aborttimer', command: '!mp aborttimer', category: 'timer' },
      { id: 'mods', label: modsCommand, command: modsCommand, category: 'mods' },
      { id: 'abort', label: '!mp abort', command: '!mp abort', category: 'alert', danger: true },
      { id: 'close', label: '!mp close', command: '!mp close', category: 'alert', danger: true, disabledReason: closeBlocked ? '整場比賽完成後才能關閉房間。' : undefined }
    ]
  }
}
