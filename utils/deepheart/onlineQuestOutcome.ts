/** Derive credit only from a completed, authenticated player's projection. */
export function deepheartOnlineOutcome(match: {
  id: string
  game: string
  status: string
  seatId: string
  result: unknown
}): 'win' | 'completed' | null {
  if (match.game !== 'deepheart' || match.status !== 'finished') return null
  const result = match.result
  if (
    !result ||
    typeof result !== 'object' ||
    !('winners' in result) ||
    !Array.isArray(result.winners) ||
    !result.winners.length ||
    !result.winners.every((winner) => typeof winner === 'string')
  )
    return null
  return result.winners.includes(match.seatId) ? 'win' : 'completed'
}

export function deepheartOnlineQuestCredit(summary: unknown) {
  if (!summary || typeof summary !== 'object') return null
  const row = summary as Record<string, unknown>
  if (
    row.game !== 'deepheart' ||
    row.status !== 'finished' ||
    typeof row.id !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(row.id) ||
    typeof row.seatId !== 'string' ||
    !/^seat-[0-3]$/.test(row.seatId) ||
    (row.completedOutcome !== 'win' && row.completedOutcome !== 'completed')
  )
    return null
  return {
    receipt: 'deepheart-online:' + row.id + ':' + row.seatId,
    metrics:
      row.completedOutcome === 'win'
        ? [
            'online-delve-finished',
            'online-delve-victory',
            'versus-finished',
            'versus-victory',
          ]
        : ['online-delve-finished', 'versus-finished'],
  }
}
