// /server/utils/mandarinDeliveredArt.ts
//
// mandarin-tutor/t-032: which v2 card illustrations actually exist on the media host.
//
// The art manifest names a deterministic /images/mandarin-tutor/cards/v2/<token>.webp
// path for every illustrated card, whether or not it has been rendered and delivered.
// The tutor used to HEAD-probe that path for every card it showed, and on production
// every probe 404'd (the 2026-12-06 visual audit caught the HSK1 的 card), logging a
// failed request per card. Nothing in the app can list the external media origin, so
// delivery is recorded here instead: add a card token to this set in the same change
// that delivers its reviewed v2 render. Until a token is listed the tutor shows the
// Hanzi fallback without requesting the image.
//
// Verified 2026-12-06: no v2 card file is served on kindrobots.org, so the set is empty.
export const MANDARIN_DELIVERED_V2_CARD_TOKENS: ReadonlySet<string> =
  new Set<string>([])

export function isMandarinV2CardDelivered(
  token: string,
  delivered: ReadonlySet<string> = MANDARIN_DELIVERED_V2_CARD_TOKENS,
): boolean {
  return delivered.has(token.trim().toLowerCase())
}
