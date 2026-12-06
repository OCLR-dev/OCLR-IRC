// Only the stored numeric room ID selects the public osu! match endpoint.
export async function readMpRoomStatus(
  fetcher: typeof fetch,
  id: number,
): Promise<{ status: 'closed'; at: number } | { status: 'open' | 'unknown' }> {
  if (!Number.isSafeInteger(id) || id <= 0) return { status: 'unknown' }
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
    if (!response.ok) return { status: 'unknown' }
    const data = await response.json()
    if (data.match?.id !== id) return { status: 'unknown' }
    const end = data.match.end_time
    const endAt = Date.parse(typeof end === 'string' ? end : '')
    if (data.current_game_id === null && Number.isFinite(endAt) && endAt <= Date.now()) {
      return { status: 'closed', at: endAt }
    }
    // Departures and an unfinished game can remain in the history after disband.
    if (Array.isArray(data.events)) {
      for (const event of data.events.slice(-20).reverse()) {
        if (!Number.isSafeInteger(event?.id) || event.id <= 0 ||
            !Number.isSafeInteger(data.latest_event_id) || event.id > data.latest_event_id ||
            (Number.isSafeInteger(data.first_event_id) && event.id < data.first_event_id) ||
            event.game != null) continue
        const type = event.detail?.type
        const systemEnding = event.user_id === null && (type === 'match-abandoned' ||
          (type === 'other' && typeof event.detail.text === 'string' &&
            /^(?:DISBAND|ABANDON|(?:The )?match (?:was )?(?:disbanded|abandoned)[.!]?)$/i.test(event.detail.text.trim())))
        if (type !== 'match-disbanded' && !systemEnding) continue
        const at = Date.parse(typeof event.timestamp === 'string' ? event.timestamp : '')
        return Number.isFinite(at) && at <= Date.now() ? { status: 'closed', at } : { status: 'unknown' }
      }
    }
    if (
      end === null &&
      (data.current_game_id === null ||
        (Number.isSafeInteger(data.current_game_id) &&
          data.current_game_id > 0))
    )
      return { status: 'open' }
  } catch {
    /* Timeouts, denied access and invalid JSON provide no evidence of closure. */
  }
  return { status: 'unknown' }
}
