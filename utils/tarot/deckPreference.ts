export const PREFERRED_TAROT_DECK = 'superkate'
export const PUBLIC_FALLBACK_DECK = 'kind-robots'

export function resolveTarotDeckSlug(
  decks: readonly { slug: string }[],
  savedChoice: string | null,
): string {
  const available = (slug: string | null) =>
    slug !== null && decks.some((deck) => deck.slug === slug)
  if (savedChoice && available(savedChoice)) return savedChoice
  if (available(PREFERRED_TAROT_DECK)) return PREFERRED_TAROT_DECK
  if (available(PUBLIC_FALLBACK_DECK)) return PUBLIC_FALLBACK_DECK
  return decks[0]?.slug ?? PUBLIC_FALLBACK_DECK
}
