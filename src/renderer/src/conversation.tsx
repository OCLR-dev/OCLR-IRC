import { chatLines, chatBytes, MAX_CHAT_DRAFT } from '../../shared/chat'
import { classifyChatMessage, COMMAND_LEGEND, commandSourceLabel, deriveCommandFlowStatus } from '../../shared/chat-command-highlight'
import { tr, uiLocale } from './i18n'
import { Icon } from './icons'
import { MESSAGE_TEMPLATES, messageTemplate } from '../../shared/referee-tools'
import { WorkspaceSelect } from './controls'
import React, { useEffect, useRef, useState } from 'react'
import { Button, TextArea, TextField } from '@heroui/react'
import { Virtuoso, type VirtuosoHandle } from 'react-virtuoso'
import Linkify from 'linkify-react'
import type { Message, Snapshot } from '../../shared/types'
import { modifiedEnterLabel, type ChatSendShortcut, type ChatTimestamp } from '../../shared/preferences'
export function CommandFlowBar({ state }: { state: Snapshot }) {
  const [legendOpen, setLegendOpen] = useState(false)
  const flow = deriveCommandFlowStatus(state)
  useEffect(() => { setLegendOpen(false) }, [state.room?.epoch])
  if (!flow) return null
  const currentText = flow.currentStepCommand ?? tr(flow.currentStep)
  const nextText = flow.nextStepCommand ? tr(flow.nextStep, { v0: flow.nextStepCommand }) : tr(flow.nextStep)
  return <div className="command-flow-wrap">
    <div className={`command-flow-bar command-flow-bar--${flow.intervention}`} data-intervention={flow.intervention} role="status" aria-label={tr("指令進度與介入提示")}>
      <span className={`flow-intervention flow-intervention--${flow.intervention}`}>{tr(flow.interventionLabel)}</span>
      <span className={`command-tag command-tag--${flow.currentCategory}`} title={currentText}>{currentText}</span>
      <span className="flow-next" title={nextText}>{nextText}</span>
      <button type="button" className="flow-legend-toggle" aria-expanded={legendOpen} onClick={() => setLegendOpen(open => !open)}>{tr("指令圖例")}</button>
    </div>
    {legendOpen && <div className="command-legend-panel" role="region" aria-label={tr("指令顏色圖例")}>
      <div className="command-legend-grid">
        {COMMAND_LEGEND.map(item => <div key={item.category} className="command-legend-item">
          <span className={`command-box command-box--command command-box--${item.category}`}>{item.sample}</span>
          <span>{tr(item.label)}</span>
        </div>)}
      </div>
      <p className="command-legend-note">{tr("粗左框為送出指令，淺底框為 BanchoBot 回執；紅框或提醒標籤表示需手動核對或介入。")}</p>
    </div>}
  </div>
}
export function MessageList({ state, timestamp, foldQueryReplies, onError }: { state: Snapshot; timestamp: ChatTimestamp; foldQueryReplies: boolean; onError: (message: string) => void }) {
  const list = useRef<VirtuosoHandle>(null)
  const [atBottom, setAtBottom] = useState(true)
  const [expandedReplies, setExpandedReplies] = useState(new Set<number>())
  let latestSentId: number | undefined
  for (let index = state.messages.length - 1; index >= 0; index--) {
    const message = state.messages[index]
    if (message.kind === 'self' && (message.delivery === 'sent' || message.delivery === 'unconfirmed' || message.delivery === 'observed')) {
      latestSentId = message.id
      break
    }
  }
  const [lastFollowedSend, setLastFollowedSend] = useState(latestSentId)
  // Start at the latest row on a new outgoing message, even if the history is
  // full and Virtuoso would otherwise preserve the visible history anchor.
  if (latestSentId !== undefined && latestSentId !== lastFollowedSend) {
    setLastFollowedSend(latestSentId)
    setAtBottom(true)
  }
  async function openLink(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    try {
      const result = await window.oclr?.openMessageLink(event.currentTarget.href)
      if (!result?.ok) onError(result?.error || '無法開啟此連結。')
    } catch { onError('無法開啟此連結。') }
  }
  if (!state.messages.length) return <div className="message-area empty-state chat-empty-state"><div className="empty-icon" aria-hidden="true"><Icon name="room" /></div><h2>{tr("連接你的比賽房間")}</h2><p>{tr("從上方加入既有房間或建立新的比賽房間。")}</p></div>
  const timeFormat = timestamp === 'hidden' ? null : new Intl.DateTimeFormat(uiLocale(), {
    hour12: false, hour: '2-digit', minute: '2-digit', ...(timestamp === 'seconds' ? { second: '2-digit' } : {})
  })
  const rows: Message[][] = []
  for (const message of state.messages) {
    const previous = rows.at(-1)
    if (foldQueryReplies && previous?.[0].rowIndex === message.rowIndex) previous.push(message)
    else rows.push([message])
  }
  const renderTime = (message: Message) => timeFormat && <time dateTime={message.time}>{timeFormat.format(new Date(message.time))}</time>
  const renderMessage = (message: Message) => {
    const highlight = classifyChatMessage(message)
    const sourceLabel = highlight ? commandSourceLabel(message.source) : null
    const content = <Linkify options={{ validate: { email: false, url: (value: string) => !/^(?!https?:)[a-z][a-z\d+.-]*:/i.test(value) }, attributes: { onClick: openLink, onAuxClick: (event: React.MouseEvent) => event.preventDefault() } }}>{message.kind === 'system' ? tr(message.text) : message.text}</Linkify>
    const botSender = message.kind === 'bot' || message.sender.toLowerCase() === 'banchobot'
    return <div className={`message-row ${message.kind}${botSender ? ' bot-sender' : ''}${highlight ? ` has-command-highlight command-row--${highlight.category}` : ''}`} key={message.id}>
      {renderTime(message)}
      <span className="message-sender" title={message.kind === 'system' ? tr(message.sender) : message.sender}>{message.kind === 'system' ? tr(message.sender) : message.sender}</span>
      <span className={`message-text${highlight ? ' message-text--command' : ''}`}>
        {highlight ? <>
          <span className={`command-box command-box--${highlight.category} ${highlight.isBotReply ? 'command-box--reply' : 'command-box--command'}${highlight.attention ? ` command-box--${highlight.attention}` : ''}`} data-command-category={highlight.category}>{content}</span>
          <span className="command-meta">
            <span className={`command-tag command-tag--${highlight.category}`}>{tr(highlight.label)}</span>
            {sourceLabel && <span className="command-source">{tr(sourceLabel)}</span>}
            {highlight.attentionLabel && <span className={`command-attention command-attention--${highlight.attention}`}>{tr(highlight.attentionLabel)}</span>}
          </span>
        </> : content}
        {message.delivery === 'sent' && <span className="delivery-note">{tr("已送出")}</span>}
        {message.delivery === 'unknown' && <span className="delivery-note delivery-note--unknown">{tr("傳送結果待核對")}</span>}
        {message.delivery === 'unconfirmed' && <span className="delivery-note delivery-note--unconfirmed">{tr("執行結果待核對")}</span>}
        {message.delivery === 'observed' && <span className="delivery-note delivery-note--observed">{tr("執行結果已核對")}</span>}
      </span>
    </div>
  }
  return <div className="message-area" data-timestamp={timestamp} role="region" aria-label={tr("IRC 訊息")}>
    <Virtuoso key={`${foldQueryReplies}-${lastFollowedSend}`} ref={list} className="message-list" data={rows}
      firstItemIndex={foldQueryReplies ? state.foldedMessageStartIndex : state.messageStartIndex}
      computeItemKey={(_index, [message]) => foldQueryReplies ? message.rowIndex : message.id}
      initialTopMostItemIndex={{ index: 'LAST', align: 'end' }}
      defaultItemHeight={32} minOverscanItemCount={2} followOutput="auto" atBottomStateChange={setAtBottom} atBottomThreshold={50}
      itemContent={(_index, replies) => {
        const first = replies[0]
        if (!foldQueryReplies || !first.queryReply) return renderMessage(first)
        const open = expandedReplies.has(first.rowIndex)
        return <details className="query-replies" data-query={first.queryReply} open={open} onToggle={event => {
          const expanded = event.currentTarget.open
          setExpandedReplies(current => {
            if (current.has(first.rowIndex) === expanded) return current
            const next = new Set([...current].filter(index => index >= state.foldedMessageStartIndex))
            if (expanded) next.add(first.rowIndex)
            else next.delete(first.rowIndex)
            return next
          })
        }}>
          <summary className="message-row bot">
            {renderTime(first)}
            <span className="message-sender" title={first.sender}>{first.sender}</span>
            <span className="message-text query-replies-label">{tr('!mp {{v0}} 回覆 · {{v1}} 則', { v0: first.queryReply, v1: replies.length })}</span>
          </summary>
          {open && replies.map(renderMessage)}
        </details>
      }} />
    {!atBottom && <button type="button" className="jump-latest" onClick={() => list.current?.scrollToIndex({ index: 'LAST', align: 'end', behavior: 'auto' })}>{tr("回到最新訊息 ↓")}</button>}
  </div>
}
export function Composer({ state, sendShortcut, platform, onError, preparedDraft }: { state: Snapshot; sendShortcut: ChatSendShortcut; platform: string; onError: (message: string | null) => void; preparedDraft?: { id: number; text: string } | null }) {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const draftKey = state.room ? JSON.stringify([state.username, state.room.id]) : ''
  const draft = drafts[draftKey] || ''
  const setDraft = (value: React.SetStateAction<string>) => setDrafts(current => {
    const text = typeof value === 'function' ? value(current[draftKey] || '') : value
    return text === current[draftKey] ? current : {...current, [draftKey]: text}
  })
  useEffect(() => {
    const active = new Set(state.rooms.map(room => JSON.stringify([state.username, room.id])))
    setDrafts(current => Object.keys(current).every(key => active.has(key)) ? current : Object.fromEntries(Object.entries(current).filter(([key]) => active.has(key))))
  }, [state.rooms, state.username])
  const [template, setTemplate] = useState('ready')
  const [sending, setSending] = useState(false)
  const locked = useRef(false)
  const composing = useRef(false)
  const templatesRef = useRef<HTMLDetailsElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const lastPreparedId = useRef(0)
  useEffect(() => {
    if (!preparedDraft || preparedDraft.id === lastPreparedId.current) return
    lastPreparedId.current = preparedDraft.id
    if (state.connection !== 'online' || !state.room?.joined || state.room.kind !== 'match') return
    setDraft(preparedDraft.text)
    onError(null)
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (!el) return
      el.focus()
      const end = preparedDraft.text.length
      el.setSelectionRange(end, end)
    })
  }, [preparedDraft, state.connection, state.room?.joined, state.room?.kind])
  useEffect(() => {
    const closeOutside = (event: MouseEvent) => {
      if (templatesRef.current?.open && event.target instanceof Node && !templatesRef.current.contains(event.target)) {
        const popover = (event.target as Element).closest?.('.select__popover, [role="listbox"]')
        if (!popover) templatesRef.current.open = false
      }
    }
    const closeEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && templatesRef.current?.open) templatesRef.current.open = false
    }
    document.addEventListener('mousedown', closeOutside)
    document.addEventListener('keydown', closeEsc)
    return () => { document.removeEventListener('mousedown', closeOutside); document.removeEventListener('keydown', closeEsc) }
  }, [])
  const room = state.room
  const available = state.connection === 'online' && room?.joined && !(room.kind === 'private' && room.channel.toLowerCase() === 'banchobot')
  const bytes = Math.max(0, ...draft.replace(/\r\n?/g, '\n').split('\n').map(line => chatBytes(line, room?.channel || '')))
  let validation = ''
  try { if (draft.trim()) chatLines(draft, room?.channel || '') } catch (error) { validation = error instanceof Error ? error.message : '訊息未送出。' }
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!window.oclr || !available || !room || locked.current || composing.current || !draft.trim() || Boolean(validation) || bytes > 510) return
    locked.current = true; setSending(true); onError(null)
    const submitted = draft
    try {
      const result = await window.oclr.chat({ roomId: room.id, roomEpoch: room.epoch, text: submitted })
      if (result.ok || result.remainingText !== undefined) setDraft(current => current === submitted ? result.remainingText || '' : current)
      if (!result.ok) onError(result.error || '訊息未送出。')
    } catch { onError('送出結果不明，請先核對房間訊息；不會自動重送。') }
    finally { locked.current = false; setSending(false) }
  }
  return <form className="composer" onSubmit={submit}>
    <div className="composer-controls">
      {room?.kind === 'match' && <details ref={templatesRef} className="composer-templates">
        <summary title={tr("常用訊息")} aria-label={tr("常用訊息")}><Icon name="document" /></summary>
        <div className="composer-templates-popover">
          <span className="composer-templates-title">{tr("常用訊息")}</span>
          <div className="composer-templates-row">
            <WorkspaceSelect label={tr("常用訊息")} value={template} onChange={setTemplate} disabled={!available || sending} options={MESSAGE_TEMPLATES.map(({ value, label }) => ({ value, label: tr(label) }))} />
            <Button type="button" size="sm" variant="secondary" isDisabled={!available || sending} onPress={() => {
              try {
                const text = [draft, messageTemplate(template, room.channel)].filter(Boolean).join(' ')
                chatLines(text, room.channel)
                setDraft(text); onError(null)
                if (templatesRef.current) templatesRef.current.open = false
              } catch { onError('無法插入常用訊息。') }
            }}>{tr("插入草稿")}</Button>
          </div>
        </div>
      </details>}
      <TextField aria-label={tr("房間聊天訊息")} value={draft} onChange={setDraft} isDisabled={!available || sending} className="chat-field">
      <TextArea ref={inputRef} name="chat" rows={Math.min(4, draft.split('\n').length)} placeholder={available ? tr("傳送至 {{v0}}", { v0: room.channel }) : room?.kind === 'private' && room.channel.toLowerCase() === 'banchobot' ? tr("BanchoBot 私訊僅供讀取") : tr("加入房間後即可聊天")} maxLength={MAX_CHAT_DRAFT} autoComplete="off"
        onCompositionStart={() => { composing.current = true }} onCompositionEnd={() => { composing.current = false }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || composing.current || event.keyCode === 229) return
          if (event.key === 'Tab' && event.currentTarget.selectionStart === draft.length) {
            const token = /(?:^|\s)([^\s]+)$/.exec(draft)?.[1]
            const candidates = [...new Set([...(room?.members || []), ...(room?.slots.map(s => s.username.replaceAll(' ', '_')) || []), ...state.messages.filter(m => m.kind === 'chat').map(m => m.sender)])]
            const found = token && candidates.filter(n => n.toLowerCase().startsWith(token.toLowerCase())).sort()[0]
            if (found) { event.preventDefault(); setDraft(draft.slice(0, -token.length) + found + (draft === token ? ': ' : ' ')) }
          }
          if (event.key !== 'Enter' || event.shiftKey || event.altKey) return
          const send = sendShortcut === 'enter' ? !event.ctrlKey && !event.metaKey
            : platform === 'darwin' ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
          if (!send) return
          event.preventDefault()
          if (!event.repeat) event.currentTarget.form?.requestSubmit()
        }} />
    </TextField><Button type="submit" className="primary-button composer-send-button" isDisabled={!available || sending || !draft.trim() || Boolean(validation) || bytes > 510}>{sending ? tr("傳送中…") : tr("傳送")}</Button></div>
    <div className="composer-help"><span>{validation ? tr(validation) : sendShortcut === 'enter'
      ? tr("Enter 傳送 · Shift+Enter 換行")
      : tr("{{v0}} 傳送 · Enter 換行", { v0: modifiedEnterLabel(platform) })}</span><span className={bytes > 510 ? 'over-limit' : bytes > 420 ? 'near-limit' : ''}>{bytes} / 510 bytes</span></div>
  </form>
}
