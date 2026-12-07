import { tr } from './i18n'
import { Chip } from '@heroui/react'
import { countdownLabel } from '../../shared/countdown'
import { remainingMatchSeconds } from '../../shared/match-time'
import { useEffect, useState } from 'react'
import type { Room } from '../../shared/types'
import type { MatchStage } from '../../shared/bp-notice'

function stageLabel(stage: MatchStage) {
  switch (stage.kind) {
    case 'bp': {
      const action = stage.action === 'BAN' ? tr("禁圖") : stage.action === 'PICK' ? tr("選圖") : tr("決勝圖")
      return [stage.withdrawn ? tr("已撤回") : null, action, stage.slot, stage.team].filter(Boolean).join(' · ')
    }
    case 'next':
      return [tr("下一步"), stage.action === 'BAN' ? tr("禁圖") : tr("選圖"), stage.team].join(' · ')
    case 'tb': return [tr("下一步"), tr("決勝圖")].join(' · ')
    case 'complete': return tr("系列賽已完成")
    case 'no_next': return tr("沒有下一步")
    case 'ruling': return tr("等待裁判裁定")
  }
}

export function MatchStatus({ room }: { room: Room }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (room.phase !== 'playing' && room.timer?.status !== 'active' && room.startCountdown?.status !== 'active') return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [room.phase, room.match?.startedAt, room.timer?.status, room.startCountdown?.status])
  const elapsed = room.match ? Math.max(0, Math.floor((now - Date.parse(room.match.startedAt)) / 1000)) : null
  const playing = room.phase === 'playing'
  const { beatmap, mods, pick } = playing && room.match ? room.match : room
  const slot = beatmap && pick?.beatmapId === beatmap.id ? pick.slot : null
  const stage = room.stage ? stageLabel(room.stage) : null
  const duration = room.duration?.beatmapId === beatmap?.id ? room.duration?.milliseconds ?? null : null
  const remaining = remainingMatchSeconds(duration, elapsed, mods)
  const slotCategory = slot ? slot.replace(/\d+$/, '').toUpperCase() : undefined
  const modsState = mods == null ? 'unknown' : mods.length ? 'active' : 'nomod'
  return <section className="match-status" data-phase={playing ? 'playing' : room.phase} aria-label={tr("比賽狀態")}>
    <div className="match-status-primary"><strong className="match-stage-heading"><span className="match-status-dot" aria-hidden="true" />{playing ? tr("進行中 · In progress") : stage ?? (room.phase === 'idle' ? tr("比賽未進行") : tr("比賽狀態待核對"))}</strong>
      {playing && elapsed !== null && <time>{remaining === null ? tr("已進行 {{v0}}:{{v1}} · 剩餘未知", { v0: Math.floor(elapsed / 60), v1: String(elapsed % 60).padStart(2, '0') }) : tr("剩餘約 {{v0}}:{{v1}}", { v0: Math.floor(remaining / 60), v1: String(remaining % 60).padStart(2, '0') })}</time>}</div>
    {playing && stage && <div className="match-status-substage"><span>{stage}</span></div>}
    {(room.timer || room.startCountdown) && <div className="countdown-status" role="status">{room.timer && <span>{tr("一般計時 ·")}{tr(countdownLabel(room.timer, now))}</span>}{room.startCountdown && <span>{tr("開賽倒數 ·")}{tr(countdownLabel(room.startCountdown, now))}</span>}</div>}
    <div className="match-status-map"><span>{slot && <><b className="match-slot-badge" data-category={slotCategory}>{slot}</b> · </>}{beatmap?.title ?? tr("歌曲尚未確認")}</span><Chip size="sm" className="mods-chip" data-mods-state={modsState}><Chip.Label>{mods == null ? tr("Mods 未知") : mods.join(', ') || 'NoMod'}</Chip.Label></Chip></div>
  </section>
}
