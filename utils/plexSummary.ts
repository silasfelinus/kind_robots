export type PlexCounts = {
  sessions: number
  uniqueViewers: number | null
  playing: number
  paused: number
  buffering: number
  unknownState: number
  transcoding: number | null
}

export type PlexSummary =
  | {
      state: 'active' | 'idle' | 'stale'
      refreshedAt: string
      counts: PlexCounts
    }
  | {
      state: 'unconfigured' | 'unavailable' | 'unauthorized'
      refreshedAt: null
      counts: null
    }

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

// Plex's JSON /status/sessions response. Do not retain titles, usernames,
// IP addresses, device identifiers, or the raw upstream response.
export function plexCounts(raw: unknown): PlexCounts | null {
  const container = record(record(raw)?.MediaContainer)
  if (!container) return null
  const size = container.size
  if (
    typeof size !== 'number' ||
    !Number.isSafeInteger(size) ||
    size < 0 ||
    size > 1000
  )
    return null
  const rows = container.Metadata ?? []
  if (!Array.isArray(rows) || rows.length !== size) return null

  const viewers = new Set<string>()
  let unknownViewer = false
  let unknownTranscode = false
  const counts: PlexCounts = {
    sessions: size,
    uniqueViewers: 0,
    playing: 0,
    paused: 0,
    buffering: 0,
    unknownState: 0,
    transcoding: 0,
  }
  for (const entry of rows) {
    const row = record(entry)
    if (!row) return null
    const user = record(row.User)
    const id = user?.id
    if (
      (typeof id === 'string' && id.trim()) ||
      (typeof id === 'number' && Number.isSafeInteger(id))
    )
      viewers.add(String(id))
    else unknownViewer = true
    const player = record(row.Player)
    switch (player?.state) {
      case 'playing':
        counts.playing++
        break
      case 'paused':
        counts.paused++
        break
      case 'buffering':
        counts.buffering++
        break
      default:
        counts.unknownState++
    }
    const transcode = record(row.TranscodeSession)
    // A transcode session can also be a direct stream. Only count a known
    // audio/video transcode, and do not infer missing decisions.
    if (transcode) {
      if (
        transcode.videoDecision === 'transcode' ||
        transcode.audioDecision === 'transcode'
      )
        counts.transcoding = (counts.transcoding ?? 0) + 1
      else if (
        !['copy', 'directplay'].includes(String(transcode.videoDecision)) &&
        !['copy', 'directplay'].includes(String(transcode.audioDecision))
      )
        unknownTranscode = true
    } else if (
      row.TranscodeSession !== undefined &&
      row.TranscodeSession !== null
    ) {
      unknownTranscode = true
    }
  }
  counts.uniqueViewers = unknownViewer ? null : viewers.size
  if (unknownTranscode) counts.transcoding = null
  return counts
}

export function plexSnapshot(
  counts: PlexCounts,
  refreshedAt: string,
): PlexSummary {
  return { state: counts.sessions ? 'active' : 'idle', refreshedAt, counts }
}

export function plexFailure(
  state: 'unavailable' | 'unauthorized' | 'unconfigured',
  previous: PlexSummary | null,
): PlexSummary {
  // Never serve retained private data after authentication/configuration loss.
  if (state === 'unavailable' && previous?.counts && previous.refreshedAt)
    return { ...previous, state: 'stale' }
  return { state, refreshedAt: null, counts: null }
}
