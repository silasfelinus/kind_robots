// Slime City account progression and story sync need a signed-in, non-guest
// account (server/utils/slimeCityProgress.ts requireSlimeCityPlayer). A 403
// from those routes is that gate, not a sync failure, so the lab plays
// locally on this device instead of showing STORY SYNC ERROR (t-067).

export const SLIME_CITY_LOCAL_PLAY_NOTICE =
  'Account rewards are still in preview. Your journey saves on this device.'

export function isSlimeCityPreviewGate(
  result: { status?: number } | null | undefined,
): boolean {
  return result?.status === 403
}
