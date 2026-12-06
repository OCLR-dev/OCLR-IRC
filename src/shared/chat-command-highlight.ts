import { matchStage } from './bp-notice.ts'
import { isChatCommand } from './chat.ts'
import { countdownEvent } from './countdown.ts'
import { confirmedBeatmap, confirmedRoomMods } from './relay-command.ts'
import type { Message, Snapshot } from './types.ts'

export type ChatCommandCategory =
  | 'bp-notice'
  | 'score-notice'
  | 'map'
  | 'mods'
  | 'timer'
  | 'match'
  | 'room'
  | 'player'
  | 'query'
  | 'alert'
  | 'other'

export type CommandAttention = 'none' | 'check' | 'required'

export interface ChatCommandHighlight {
  category: ChatCommandCategory
  label: string
  isBotReply: boolean
  attention?: Exclude<CommandAttention, 'none'>
  attentionLabel?: string
}

export interface CommandFlowStatus {
  intervention: CommandAttention
  interventionLabel: string
  currentCategory: ChatCommandCategory
  currentStep: string
  currentStepCommand?: string
  nextStep: string
  nextStepCommand?: string
}

export const COMMAND_LEGEND: readonly { category: ChatCommandCategory; label: string; sample: string }[] = [
  { category: 'bp-notice', label: 'BP 播報', sample: '[OCLR BP]' },
  { category: 'score-notice', label: '比分／輪次', sample: '[OCLR SCORE]' },
  { category: 'map', label: '換圖', sample: '!mp map' },
  { category: 'mods', label: 'Mods', sample: '!mp mods' },
  { category: 'timer', label: '計時', sample: '!mp timer' },
  { category: 'match', label: '開賽／進程', sample: '!mp start' },
  { category: 'room', label: '房間設定', sample: '!mp set' },
  { category: 'player', label: '玩家操作', sample: '!mp invite' },
  { category: 'query', label: '狀態查詢', sample: '!mp settings' },
  { category: 'alert', label: '中止／需介入', sample: '!mp abort' },
]

const BANCHO_ERROR_PATTERN = /^(?:You (?:are not|must be)|Invalid |Failed to |User not found|No user found|Beatmap not found|The beatmap could not be found|Could not )/i
const ROOM_RECEIPT_PATTERN = /^(?:Changed match settings to |Added .+ to the match referees|Removed .+ from the match referees|Created the tournament match |Changed match name to |Locked the match|Unlocked the match|Changed the match password|Removed the match password|Cleared match host|.+ became the host)/i
const PLAYER_RECEIPT_PATTERN = /^(?:Invited .+ to the room|Moved .+ to slot |Changed .+'s team to |Kicked .+ from the match)/i
const ROOM_VERBS = new Set(['make', 'name', 'set', 'addref', 'removeref', 'password', 'lock', 'unlock', 'host', 'clearhost', 'size'])
const PLAYER_VERBS = new Set(['invite', 'move', 'team', 'kick'])
const QUERY_VERBS = new Set(['settings', 'listrefs'])

function withDeliveryAttention(message: Message, highlight: ChatCommandHighlight): ChatCommandHighlight {
  if (message.delivery === 'unknown') {
    return {
      ...highlight,
      attention: 'required',
      attentionLabel: '傳送不明 · 需介入',
    }
  }
  return highlight
}

export function classifyChatMessage(message: Message): ChatCommandHighlight | null {
  if (message.kind === 'system' || message.queryReply) return null
  const text = message.text.trim()
  if (!text) return null

  if (message.kind === 'bot') {
    if (BANCHO_ERROR_PATTERN.test(text)) {
      return { category: 'alert', label: 'Bancho 錯誤', isBotReply: true, attention: 'required', attentionLabel: '需手動介入' }
    }
    if (/^Aborted the match[!.]?$/i.test(text)) {
      return { category: 'alert', label: '比賽中止', isBotReply: true, attention: 'required', attentionLabel: '需手動介入' }
    }
    if (/^(?:Closed the match|The match was disbanded)[!.]?$/i.test(text)) {
      return { category: 'alert', label: '房間關閉', isBotReply: true }
    }
    if (confirmedBeatmap(text) || /^(?:Changed beatmap to |Beatmap changed to:)/i.test(text)) {
      return { category: 'map', label: '換圖回執', isBotReply: true }
    }
    const mods = confirmedRoomMods(text)
    if (mods) {
      return {
        category: 'mods',
        label: mods.freemod ? 'Mods 回執 · FreeMod' : 'Mods 回執',
        isBotReply: true,
        ...(mods.freemod ? { attention: 'check' as const, attentionLabel: '需核對個人 Mods' } : {}),
      }
    }
    const countdown = countdownEvent(text, 0)
    if (countdown) {
      if (countdown.kind === 'timer') {
        if (countdown.value.status === 'finished') {
          return { category: 'timer', label: '計時結束', isBotReply: true, attention: 'check', attentionLabel: '計時已結束' }
        }
        if (countdown.value.status === 'cancelled') {
          return { category: 'timer', label: '計時取消', isBotReply: true }
        }
        return { category: 'timer', label: '計時回執', isBotReply: true }
      }
      if (countdown.value.status === 'cancelled') {
        return { category: 'alert', label: '開賽倒數取消', isBotReply: true, attention: 'check', attentionLabel: '需核對開賽' }
      }
      return { category: 'match', label: '開賽倒數', isBotReply: true }
    }
    if (/^All players are ready[!.]?$/i.test(text)) {
      return { category: 'match', label: '全員就緒', isBotReply: true, attention: 'check', attentionLabel: '可確認開賽' }
    }
    if (/^(?:The match has started[!.]?|Good luck, have fun!)$/i.test(text)) {
      return { category: 'match', label: '比賽開始', isBotReply: true }
    }
    if (/^The match has finished[!.]?$/i.test(text)) {
      return { category: 'match', label: '譜面結束', isBotReply: true, attention: 'check', attentionLabel: '待記錄比分' }
    }
    if (ROOM_RECEIPT_PATTERN.test(text)) {
      return { category: 'room', label: '房間回執', isBotReply: true }
    }
    if (PLAYER_RECEIPT_PATTERN.test(text)) {
      return { category: 'player', label: '玩家回執', isBotReply: true }
    }
    return null
  }

  const stage = matchStage(text)
  if (stage) {
    if (stage.kind === 'bp') {
      if (stage.withdrawn) {
        return withDeliveryAttention(message, {
          category: 'alert',
          label: 'BP 撤回',
          isBotReply: false,
          attention: 'required',
          attentionLabel: '需手動介入',
        })
      }
      return withDeliveryAttention(message, {
        category: 'bp-notice',
        label: stage.action === 'BAN' ? 'BP 禁圖' : stage.action === 'PICK' ? 'BP 選圖' : 'BP 決勝圖',
        isBotReply: false,
      })
    }
    if (stage.kind === 'ruling') {
      return withDeliveryAttention(message, {
        category: 'alert',
        label: '等待裁定',
        isBotReply: false,
        attention: 'required',
        attentionLabel: '需手動介入',
      })
    }
    if (stage.kind === 'no_next') {
      return withDeliveryAttention(message, {
        category: 'alert',
        label: '無下一步',
        isBotReply: false,
        attention: 'required',
        attentionLabel: '需手動介入',
      })
    }
    const isTurnNotice = /^\[OCLR SCORE #\d{1,6}\] BP\d{1,4}\s*\|/.test(text)
    return withDeliveryAttention(message, {
      category: 'score-notice',
      label: isTurnNotice ? '輪次提示' : '比分播報',
      isBotReply: false,
    })
  }

  const mp = /^!mp(?:\s+([a-z]+))?(?:\s|$)/i.exec(text)
  if (mp) {
    const verb = mp[1]?.toLowerCase() ?? ''
    if (verb === 'map') {
      return withDeliveryAttention(message, { category: 'map', label: '換圖', isBotReply: false })
    }
    if (verb === 'mods') {
      const freemod = /\bfreemod\b/i.test(text)
      return withDeliveryAttention(message, {
        category: 'mods',
        label: freemod ? 'Mods · FreeMod' : 'Mods',
        isBotReply: false,
        ...(freemod ? { attention: 'check' as const, attentionLabel: '需核對個人 Mods' } : {}),
      })
    }
    if (verb === 'timer') {
      return withDeliveryAttention(message, { category: 'timer', label: '計時', isBotReply: false })
    }
    if (verb === 'aborttimer') {
      return withDeliveryAttention(message, {
        category: 'timer',
        label: '取消計時',
        isBotReply: false,
        attention: 'check',
        attentionLabel: '已取消計時',
      })
    }
    if (verb === 'start') {
      return withDeliveryAttention(message, { category: 'match', label: '開賽', isBotReply: false })
    }
    if (verb === 'abort') {
      return withDeliveryAttention(message, {
        category: 'alert',
        label: '中止比賽',
        isBotReply: false,
        attention: 'required',
        attentionLabel: '手動中止',
      })
    }
    if (verb === 'close') {
      return withDeliveryAttention(message, {
        category: 'alert',
        label: '關閉房間',
        isBotReply: false,
        attention: 'check',
        attentionLabel: '關閉房間',
      })
    }
    if (ROOM_VERBS.has(verb)) {
      return withDeliveryAttention(message, { category: 'room', label: '房間設定', isBotReply: false })
    }
    if (PLAYER_VERBS.has(verb)) {
      return withDeliveryAttention(message, {
        category: 'player',
        label: verb === 'kick' ? '移出玩家' : '玩家操作',
        isBotReply: false,
        ...(verb === 'kick' ? { attention: 'check' as const, attentionLabel: '手動移出' } : {}),
      })
    }
    if (QUERY_VERBS.has(verb)) {
      return withDeliveryAttention(message, { category: 'query', label: '狀態查詢', isBotReply: false })
    }
    return withDeliveryAttention(message, { category: 'other', label: '其他指令', isBotReply: false })
  }

  if (isChatCommand(text)) {
    return withDeliveryAttention(message, { category: 'other', label: '其他指令', isBotReply: false })
  }

  return null
}

export function commandSourceLabel(source: Message['source']): string | null {
  if (source === 'auto') return '自動'
  if (source === 'plan') return '計畫'
  return null
}

function activePlanStatus(state: Snapshot): CommandFlowStatus | null {
  const room = state.room
  if (!room) return null
  const plans = [state.mapPlan, state.roomPlan].filter((plan): plan is NonNullable<typeof plan> => plan?.roomId === room.id)
  const running = plans.find(plan => ['queued', 'sending', 'awaiting'].includes(plan.state))
  if (running) {
    const idx = running.steps.findIndex(step => step.state !== 'observed')
    const current = idx >= 0 ? running.steps[idx] : running.steps.at(-1)
    const next = idx >= 0 ? running.steps[idx + 1] : undefined
    const category = current?.command.startsWith('!mp map') ? 'map' : current?.command.startsWith('!mp mods') ? 'mods' : 'room'
    return {
      intervention: 'none',
      interventionLabel: '自動進行中',
      currentCategory: category,
      currentStep: '自動步驟進行中',
      ...(current ? { currentStepCommand: current.command } : {}),
      nextStep: next ? '下一步：{{v0}}' : '等待 BanchoBot 確認後核對房間',
      ...(next ? { nextStepCommand: next.command } : {}),
    }
  }
  const interrupted = plans.find(plan => ['unknown', 'failed', 'cancelled'].includes(plan.state))
  if (interrupted) {
    return {
      intervention: 'required',
      interventionLabel: '需手動介入',
      currentCategory: 'alert',
      currentStep: '自動計畫已中斷',
      nextStep: '請核對房間設定並手動接管剩餘步驟',
    }
  }
  return null
}

export function deriveCommandFlowStatus(state: Snapshot): CommandFlowStatus | null {
  const room = state.room
  if (!room || room.kind !== 'match') return null

  const plan = activePlanStatus(state)
  if (plan) return plan

  if (room.binding === 'mismatch') {
    return {
      intervention: 'required',
      interventionLabel: '需手動介入',
      currentCategory: 'alert',
      currentStep: '房間 History 連結不符',
      nextStep: '請核對房間編號並避免送出錯誤指令',
    }
  }

  const hasUnreviewedUnknown = state.operations?.records.some(
    record => record.roomId === room.id && record.state === 'unknown' && !record.reviewed,
  )
  if (hasUnreviewedUnknown) {
    return {
      intervention: 'required',
      interventionLabel: '需手動介入',
      currentCategory: 'alert',
      currentStep: '有未核對的操作結果',
      nextStep: '請核對 BanchoBot 回覆並確認是否需手動補發',
    }
  }

  let latest: { message: Message; highlight: ChatCommandHighlight } | null = null
  let latestQuery: { message: Message; highlight: ChatCommandHighlight } | null = null
  for (let i = state.messages.length - 1; i >= 0; i--) {
    const message = state.messages[i]
    const highlight = classifyChatMessage(message)
    if (!highlight) continue
    if (highlight.category === 'query') {
      if (!latestQuery) latestQuery = { message, highlight }
      continue
    }
    latest = { message, highlight }
    break
  }

  if (latest?.highlight.attention === 'required') {
    return {
      intervention: 'required',
      interventionLabel: '需手動介入',
      currentCategory: latest.highlight.category,
      currentStep: latest.highlight.label,
      nextStep: latest.highlight.label === 'Bancho 錯誤'
        ? '請核對 BanchoBot 錯誤訊息並手動修正指令'
        : latest.highlight.label === 'BP 撤回'
          ? '請核對已撤回的 BP 與目前地圖／Mods'
          : latest.highlight.label === '比賽中止' || latest.highlight.label === '中止比賽'
            ? '請確認是否需要重賽、換圖或重新開賽'
            : '請核對房間狀態並決定是否手動接管',
    }
  }

  if (room.phase === 'playing') {
    return {
      intervention: 'none',
      interventionLabel: '無需手動介入',
      currentCategory: 'match',
      currentStep: '比賽進行中',
      nextStep: '等待譜面結束後記錄比分',
    }
  }

  const chosen = latest ?? latestQuery
  if (!chosen) {
    return {
      intervention: 'none',
      interventionLabel: '待命',
      currentCategory: 'query',
      currentStep: '尚未執行房內指令',
      nextStep: '可先讀取設定、核對裁判名單或連接網站 IRC',
    }
  }

  const { message, highlight } = chosen
  const pending = message.kind === 'self' && message.delivery === 'unconfirmed'

  switch (highlight.category) {
    case 'bp-notice':
      return {
        intervention: 'none',
        interventionLabel: '按流程進行',
        currentCategory: 'bp-notice',
        currentStep: highlight.label,
        nextStep: highlight.label === 'BP 禁圖'
          ? '等待自動換圖與下一輪次計時'
          : '等待自動換圖、套用 Mods 與準備計時',
      }
    case 'score-notice': {
      const stage = matchStage(message.text)
      if (stage?.kind === 'complete') {
        return {
          intervention: 'check',
          interventionLabel: '賽程已完成',
          currentCategory: 'score-notice',
          currentStep: '系列賽已完成',
          nextStep: '核對最終比分後可關閉房間（!mp close）',
        }
      }
      if (stage?.kind === 'tb') {
        return {
          intervention: 'none',
          interventionLabel: '按流程進行',
          currentCategory: 'score-notice',
          currentStep: '已進入決勝圖輪次',
          nextStep: '等待決勝圖選圖、Mods 與全員就緒',
        }
      }
      return {
        intervention: 'none',
        interventionLabel: '按流程進行',
        currentCategory: 'score-notice',
        currentStep: highlight.label,
        nextStep: '等待隊伍完成下一輪 BP 或準備',
      }
    }
    case 'map':
      return {
        intervention: pending ? 'check' : 'none',
        interventionLabel: pending ? '等待回執' : '按流程進行',
        currentCategory: 'map',
        currentStep: pending ? '換圖指令待核對' : '換圖已核對',
        nextStep: pending ? '等待 BanchoBot 確認換圖，接著套用 Mods' : '下一步：套用並核對 Mods',
      }
    case 'mods': {
      const isFreemod = highlight.attention === 'check'
      return {
        intervention: isFreemod || pending ? 'check' : 'none',
        interventionLabel: isFreemod ? '需核對個人 Mods' : pending ? '等待回執' : '按流程進行',
        currentCategory: 'mods',
        currentStep: pending ? 'Mods 指令待核對' : highlight.label,
        nextStep: isFreemod
          ? '請人工核對玩家個人 Mods，全員就緒後開賽'
          : pending
            ? '等待 BanchoBot 確認 Mods，接著準備計時'
            : '等待準備計時與全員就緒，確認後開賽',
      }
    }
    case 'timer':
      if (highlight.label === '計時結束') {
        return {
          intervention: 'check',
          interventionLabel: '請核對是否介入',
          currentCategory: 'timer',
          currentStep: '倒數計時已結束',
          nextStep: '請核對玩家狀態，決定是否開賽或裁定',
        }
      }
      return {
        intervention: pending ? 'check' : 'none',
        interventionLabel: pending ? '等待回執' : '按流程進行',
        currentCategory: 'timer',
        currentStep: pending ? '計時指令待核對' : highlight.label,
        nextStep: '等待倒數結束或玩家全員就緒',
      }
    case 'match':
      if (highlight.label === '全員就緒') {
        return {
          intervention: 'check',
          interventionLabel: '可確認開賽',
          currentCategory: 'match',
          currentStep: '所有玩家已準備就緒',
          nextStep: '核對地圖、Mods 與陣容後發送 !mp start',
        }
      }
      if (highlight.label === '譜面結束') {
        return {
          intervention: 'check',
          interventionLabel: '待記錄比分',
          currentCategory: 'match',
          currentStep: '本張譜面已結束',
          nextStep: '請在 OCLR 面板記錄比分並核對下一輪次',
        }
      }
      return {
        intervention: pending ? 'check' : 'none',
        interventionLabel: pending ? '等待回執' : '開賽倒數中',
        currentCategory: 'match',
        currentStep: pending ? '開賽指令待核對' : highlight.label,
        nextStep: '等待進入比賽；如需取消可使用 !mp aborttimer',
      }
    case 'room':
      return {
        intervention: pending ? 'check' : 'none',
        interventionLabel: pending ? '等待回執' : '按流程進行',
        currentCategory: 'room',
        currentStep: pending ? '房間設定待核對' : highlight.label,
        nextStep: '核對房名、模式與裁判名單後邀請玩家',
      }
    case 'player':
      return {
        intervention: pending ? 'check' : 'none',
        interventionLabel: pending ? '等待回執' : '按流程進行',
        currentCategory: 'player',
        currentStep: pending ? '玩家指令待核對' : highlight.label,
        nextStep: '核對兩隊到場與槽位後進入 BP 流程',
      }
    case 'alert':
      return {
        intervention: highlight.attention ?? 'check',
        interventionLabel: highlight.attentionLabel ?? '請核對狀態',
        currentCategory: 'alert',
        currentStep: highlight.label,
        nextStep: '請核對房間目前狀態後再繼續操作',
      }
    default:
      return {
        intervention: pending ? 'check' : 'none',
        interventionLabel: pending ? '等待回執' : '待命',
        currentCategory: highlight.category,
        currentStep: highlight.label,
        nextStep: '可核對房間設定並繼續下一步操作',
      }
  }
}
