// Only the stored numeric room ID selects the public osu! match endpoint.
export async function readMpRoomStatus(
  fetcher: typeof fetch,
  id: number,
): Promise<{ status: 'closed'; at: number } | { status: 'open' | 'unknown' }> {
  if (!Number.isSafeInteger(id) || id <= 0) return { status: 'unknown' }
  try {
    const response = await fetcher(
      'https://osu.ppy.sh/community/matches/' + id + '?limit=1',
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
    const event = Array.isArray(data.events) ? data.events.at(-1) : undefined
    const terminal =
      event &&
      Number.isSafeInteger(event.id) &&
      event.id > 0 &&
      event.id === data.latest_event_id &&
      event.user_id === null &&
      event.game == null &&
      (['match-disbanded', 'match-abandoned'].includes(event.detail?.type) ||
        (event.detail?.type === 'other' &&
          /^(?:DISBAND|ABANDON|(?:The )?match (?:was )?(?:disbanded|abandoned)\.?)$/i.test(
            event.detail.text ?? '',
          )))
    const timestamp = end ?? (terminal ? event.timestamp : null)
    if (typeof timestamp === 'string') {
      const at = Date.parse(timestamp)
      if (
        data.current_game_id === null &&
        Number.isFinite(at) &&
        at <= Date.now()
      )
        return { status: 'closed', at }
      return { status: 'unknown' }
    }
    if (
      !terminal &&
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
