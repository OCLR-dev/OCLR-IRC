import { tr, uiLocale } from './i18n'
import { Icon } from './icons'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@heroui/react'
import { Virtuoso } from 'react-virtuoso'
import type { JournalEntry, JournalState } from '../../shared/types'
import { WorkspaceCheckbox, WorkspaceSelect, RefreshButton } from './controls'

export function JournalView({ embedded = false, active = true }: { embedded?: boolean; active?: boolean }) {
  const [state, setState] = useState<JournalState | null>(null)
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [loaded, setLoaded] = useState(false)
  const [room, setRoom] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'disable' | 'clear' | null>(null)
  const [error, setError] = useState('')
  const generation = useRef(0)
  const api = window.oclr?.journal
  useEffect(() => { if (!active) setConfirm(null) }, [active])
  useEffect(() => api?.onInvalidate(() => { generation.current++; setEntries([]); setLoaded(false); setConfirm(null); setRoom(undefined) }), [api])
  useEffect(() => { let active = true; void api?.status().then(value => { if (active) setState(value) }); return () => { active = false } }, [api])
  async function readHistory() {
    const expected = generation.current
    const result = await api!.read()
    const next = result.entries
    if (result.ok && next && expected === generation.current) {
      setEntries(next)
      setLoaded(true)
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
  const filtered = entries.filter(entry => room === undefined || entry.room === room)
  const statusTone = state?.status === 'saving' ? 'ok' : state?.status === 'failed' ? 'warn' : 'muted'
  const renderEntry = (entry: JournalEntry, index: number) => <li className="journal-entry-item" key={`${entry.time}-${index}`}>
    <div className="journal-entry-meta">
      <time>{new Date(entry.time).toLocaleString(uiLocale())}</time>
      <span className="journal-room-pill">{entry.room}</span>
    </div>
    <p>{entry.text}</p>
  </li>
  return <section className="journal-view chat-journal-view enter">
    {!embedded && <h1>{tr("本機日誌")}</h1>}
    <div className="journal-controls-card">
      <div className="journal-toolbar journal-toolbar-top">
        <WorkspaceCheckbox selected={state?.enabled ?? true} disabled={!api || busy || !state} onChange={enabled => { if (!enabled) setConfirm('disable'); else if (api) void run(() => api.setEnabled(true)) }}>{tr("保存加密 IRC 日誌 · 7 天")}</WorkspaceCheckbox>
        <div className="journal-toolbar-status">
          <span className={`records-status-pill tone-${statusTone}`} role="status">{state && ({ saving: tr("加密保存已啟用"), memory_only: tr("僅記憶體"), failed: tr("保存失敗") })[state.status]}</span>
          <RefreshButton variant="secondary" label={tr("讀取歷史")} disabled={!state?.account} busy={busy} onPress={() => api && void run(readHistory)} />
        </div>
      </div>
      <div className="journal-toolbar journal-toolbar-scope">
        <WorkspaceSelect label={tr("日誌範圍")} value={room === undefined ? 'account' : `room:${room}`} disabled={busy}
          onChange={key => { setRoom(key === 'account' ? undefined : key.slice('room:'.length)); setConfirm(null) }}
          options={[{ value: 'account', label: tr("本帳號所有對話") }, ...rooms.map(name => ({ value: `room:${name}`, label: name }))]} />
        <div className="journal-scope-actions">
          <Button variant="secondary" size="sm" isDisabled={!state?.account || busy || state.status !== 'saving'} onPress={() => api && void run(() => api.export(room))}>{tr("匯出所選範圍")}</Button>
          <Button variant="danger" size="sm" className="journal-clear-button" isDisabled={!state?.account || busy} onPress={() => setConfirm('clear')}>{tr("清除所選範圍")}</Button>
        </div>
      </div>
    </div>
    {confirm && <div className="journal-confirm"><strong>{confirm === 'disable' ? tr("關閉保存並刪除所有帳號日誌？") : tr("刪除 {{v0}} 的日誌？", { v0: room ?? tr("本帳號所有對話") })}</strong><div className="journal-confirm-actions"><Button variant="danger" size="sm" isDisabled={busy} onPress={confirmRemoval}>{tr("確認刪除")}</Button><Button variant="ghost" size="sm" onPress={() => setConfirm(null)}>{tr("取消")}</Button></div></div>}
    {error && <p className="error-message" role="alert">{tr(error)}</p>}
    <div className="journal-list-card">
      <div className="journal-list-header">
        <h2>{state?.account ?? tr("尚未登入")}</h2>
        <span className="records-count-pill">{loaded ? tr("共 {{v0}} 則", { v0: filtered.length }) : tr("全部記錄")}</span>
      </div>
      {filtered.length === 0 ? <>
        <ol className="journal-entries journal-entries-empty" aria-hidden="true" />
        <div className="empty-state records-empty-state">
          <div className="empty-icon" aria-hidden="true"><Icon name="history" /></div>
          <p>{loaded ? tr("目前範圍沒有聊天記錄。") : tr("點擊上方「讀取歷史」載入本帳號已保存的加密聊天記錄。")}</p>
        </div>
      </> : filtered.length > 300 ? <div className="journal-entries journal-entries-virtual">
        <Virtuoso style={{ height: 480 }} data={filtered} itemContent={(index, entry) => <div className="journal-entry-item journal-entry-virtual"><div className="journal-entry-meta"><time>{new Date(entry.time).toLocaleString(uiLocale())}</time><span className="journal-room-pill">{entry.room}</span></div><p>{entry.text}</p></div>} />
      </div> : <ol className="journal-entries">{filtered.map(renderEntry)}</ol>}
    </div>
  </section>
}
