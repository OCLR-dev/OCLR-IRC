// Only the stored numeric room ID selects the public osu! match endpoint.
type MpRoom = {
  match: { id: number; end_time?: string | null }
  current_game_id?: number | null
  first_event_id?: number
  latest_event_id?: number
  events?: {
    id: number
    timestamp: string
    user_id: number | null
    detail?: { type?: string; text?: string }
    game?: { id: number; beatmap_id: number; start_time: string } | null
  }[]
}

export async function readMpRoom(fetcher: typeof fetch, id: number): Promise<MpRoom | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null
  try {
    const response = await fetcher(
      'https://osu.ppy.sh/community/matches/' + id + '?limit=20',
      {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      },
    )
    if (!response.ok) return null
    const data = await response.json()
    return data?.match?.id === id ? data as MpRoom : null
  } catch {
    return null
  }
}

export async function readMpRoomStatus(
  fetcher: typeof fetch,
  id: number,
): Promise<{ status: 'closed'; at: number } | { status: 'open' | 'unknown' }> {
  try {
    const data = await readMpRoom(fetcher, id)
    if (!data) return { status: 'unknown' }
    const end = data.match.end_time
    const currentGame = data.current_game_id
    const endAt = Date.parse(typeof end === 'string' ? end : '')
    if (data.current_game_id === null && Number.isFinite(endAt) && endAt <= Date.now()) {
      return { status: 'closed', at: endAt }
    }
    // Departures and an unfinished game can remain in the history after disband.
    if (Array.isArray(data.events)) {
      for (const event of data.events.slice(-20).reverse()) {
        if (!Number.isSafeInteger(event?.id) || event.id <= 0 ||
            !Number.isSafeInteger(data.latest_event_id) || event.id > Number(data.latest_event_id) ||
            (Number.isSafeInteger(data.first_event_id) && event.id < Number(data.first_event_id)) ||
            event.game != null) continue
        const type = event.detail?.type
        const systemEnding = event.user_id === null && (type === 'match-abandoned' ||
          (type === 'other' && typeof event.detail?.text === 'string' &&
            /^(?:DISBAND|ABANDON|(?:The )?match (?:was )?(?:disbanded|abandoned)[.!]?)$/i.test(event.detail.text.trim())))
        if (type !== 'match-disbanded' && !systemEnding) continue
        const at = Date.parse(typeof event.timestamp === 'string' ? event.timestamp : '')
        return Number.isFinite(at) && at <= Date.now() ? { status: 'closed', at } : { status: 'unknown' }
      }
    }
    if (
      end === null &&
      (data.current_game_id === null ||
        (typeof currentGame === 'number' && Number.isSafeInteger(currentGame) && currentGame > 0))
    )
      return { status: 'open' }
  } catch {
    /* Timeouts, denied access and invalid JSON provide no evidence of closure. */
  }
  return { status: 'unknown' }
}
