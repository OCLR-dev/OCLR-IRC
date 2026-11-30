import { tr, uiLocale } from './i18n'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@heroui/react'
import type { JournalEntry, JournalState } from '../../shared/types'
import { WorkspaceCheckbox, WorkspaceSelect, RefreshButton } from './controls'

export function JournalView({ embedded = false, active = true }: { embedded?: boolean; active?: boolean }) {
  const [state, setState] = useState<JournalState | null>(null)
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [room, setRoom] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'disable' | 'clear' | null>(null)
  const [error, setError] = useState('')
  const generation = useRef(0)
  const api = window.oclr?.journal
  useEffect(() => { if (!active) setConfirm(null) }, [active])
  useEffect(() => api?.onInvalidate(() => { generation.current++; setEntries([]); setConfirm(null); setRoom(undefined) }), [api])
  useEffect(() => { let active = true; void api?.status().then(value => { if (active) setState(value) }); return () => { active = false } }, [api])
  async function readHistory() {
    const expected = generation.current
    const result = await api!.read()
    const next = result.entries
    if (result.ok && next && expected === generation.current) {
      setEntries(next)
      setRoom(current => next.some(entry => entry.room === current) ? current : undefined)
    }
    return result
  }
  async function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true); setError(''); setConfirm(null)
    try {
      const result = await action()
      if (!result.ok) setError(result.error || '操作未完成。')
      if (api) setState(await api.status())
    } catch { setError('桌面服務無法回應。') }
    finally { setBusy(false) }
  }
  function confirmRemoval() {
    if (!api || !confirm) return
    void run(async () => {
      if (confirm === 'disable') return api.setEnabled(false)
      const result = await api.clear(room)
      // Main invalidates the old history on clear. Re-read the remaining rooms
      // after a scoped deletion, using the current visibility rules.
      return result.ok && room !== undefined ? readHistory() : result
    })
  }
  const rooms = [...new Set(entries.map(entry => entry.room))]
  return <section className="journal-view chat-journal-view enter">
    {!embedded && <h1>{tr("本機日誌")}</h1>}
    <div className="journal-toolbar">
      <WorkspaceCheckbox selected={state?.enabled ?? true} disabled={!api || busy || !state} onChange={enabled => { if (!enabled) setConfirm('disable'); else if (api) void run(() => api.setEnabled(true)) }}>{tr("保存加密 IRC 日誌 · 7 天")}</WorkspaceCheckbox>
      <span role="status">{state && ({ saving: tr("加密保存已啟用"), memory_only: tr("僅記憶體"), failed: tr("保存失敗") })[state.status]}</span>
      <RefreshButton variant="secondary" label={tr("讀取歷史")} disabled={!state?.account} busy={busy} onPress={() => api && void run(readHistory)} />
    </div>
    <div className="journal-toolbar">
      <WorkspaceSelect label={tr("日誌範圍")} value={room === undefined ? 'account' : `room:${room}`} disabled={busy}
        onChange={key => { setRoom(key === 'account' ? undefined : key.slice('room:'.length)); setConfirm(null) }}
        options={[{ value: 'account', label: tr("本帳號所有對話") }, ...rooms.map(name => ({ value: `room:${name}`, label: name }))]} />
      <Button variant="secondary" size="sm" isDisabled={!state?.account || busy || state.status !== 'saving'} onPress={() => api && void run(() => api.export(room))}>{tr("匯出所選範圍")}</Button>
      <Button variant="danger" size="sm" isDisabled={!state?.account || busy} onPress={() => setConfirm('clear')}>{tr("清除所選範圍")}</Button>
    </div>
    {confirm && <div className="journal-confirm"><strong>{confirm === 'disable' ? tr("關閉保存並刪除所有帳號日誌？") : tr("刪除 {{v0}} 的日誌？", { v0: room ?? tr("本帳號所有對話") })}</strong><Button variant="danger" size="sm" isDisabled={busy} onPress={confirmRemoval}>{tr("確認刪除")}</Button><Button variant="ghost" size="sm" onPress={() => setConfirm(null)}>{tr("取消")}</Button></div>}
    {error && <p className="error-message" role="alert">{tr(error)}</p>}
    <h2>{state?.account ?? tr("尚未登入")}{tr("· 最近 1,000 則")}</h2>
    <ol className="journal-entries">{entries.filter(entry => room === undefined || entry.room === room).map((entry, index) => <li key={`${entry.time}-${index}`}><time>{new Date(entry.time).toLocaleString(uiLocale())}</time><span>{entry.room}</span><p>{entry.text}</p></li>)}</ol>
  </section>
}
