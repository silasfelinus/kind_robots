// The "Pause art for chat" hold: while it is on, the art claim hands out no
// new picture, so the home GPU answers chat as soon as the running picture
// finishes. It is not the art queue's own pause, because the home scheduler
// holds text jobs too while that is on. It ends on its own so a forgotten
// hold never leaves art stopped.
export const CHAT_ART_HOLD_CONTROL_ID = 5
export const CHAT_ART_HOLD_MS = 60 * 60_000

export type ChatArtHold = {
  held: boolean
  by: string | null
  until: string | null
}

export function chatArtHoldState(
  row: {
    paused: boolean
    pausedBy: string | null
    pausedAt: Date | null
  } | null,
  now: Date,
): ChatArtHold {
  const until = row?.pausedAt
    ? row.pausedAt.getTime() + CHAT_ART_HOLD_MS
    : Number.NEGATIVE_INFINITY
  return row?.paused && until > now.getTime()
    ? {
        held: true,
        by: row.pausedBy ?? null,
        until: new Date(until).toISOString(),
      }
    : { held: false, by: null, until: null }
}
