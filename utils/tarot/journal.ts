// /utils/tarot/journal.ts
//
// Kind Tarot reading journal (kind-tarot t-021; main-game standard row 5: a
// page for each finished run). An entry keeps only what is needed to rebuild
// the reading exactly: the spread, the cards drawn with their orientations,
// the reader and the seed. The text is reassembled from authored content, so
// a journal of 40 readings stays a few kilobytes inside the account save.

import { ORACLE_SPREADS } from '../oracle/spreads'
import {
  ORACLE_READER_IDS,
  type OracleCard,
  type OracleDrawnCard,
  type OracleReaderId,
  type OracleSpreadId,
} from '../oracle/types'

export const TAROT_JOURNAL_MAX = 40

export type TarotJournalEntry = {
  id: string
  keptAt: string
  title: string
  spread: OracleSpreadId
  seed: string
  reader: OracleReaderId
  deck: string | null
  profile: string | null
  /** [oracle card id, 'u' upright | 'r' reversed], in spread position order. */
  cards: Array<[string, 'u' | 'r']>
}

const SPREADS = Object.keys(ORACLE_SPREADS) as OracleSpreadId[]
const TEXT = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null

/** Normalize an untrusted journal: valid entries only, newest first, capped. */
export function sanitizeJournal(value: unknown): TarotJournalEntry[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const entries: TarotJournalEntry[] = []
  for (const raw of value as Partial<TarotJournalEntry>[]) {
    if (!raw || typeof raw !== 'object') continue
    const id = TEXT(raw.id, 64)
    const title = TEXT(raw.title, 80)
    const seed = TEXT(raw.seed, 120)
    const spread = SPREADS.includes(raw.spread as OracleSpreadId)
      ? (raw.spread as OracleSpreadId)
      : null
    const keptAt =
      typeof raw.keptAt === 'string' && !Number.isNaN(Date.parse(raw.keptAt))
        ? new Date(raw.keptAt).toISOString()
        : null
    if (!id || !title || !seed || !spread || !keptAt || seen.has(id)) continue
    const size = ORACLE_SPREADS[spread].positions.length
    const cards = Array.isArray(raw.cards)
      ? raw.cards.filter(
          (pair): pair is [string, 'u' | 'r'] =>
            Array.isArray(pair) &&
            typeof pair[0] === 'string' &&
            /^[a-z0-9-]{1,64}$/.test(pair[0]) &&
            (pair[1] === 'u' || pair[1] === 'r'),
        )
      : []
    if (cards.length !== size) continue
    seen.add(id)
    entries.push({
      id,
      keptAt,
      title,
      spread,
      seed,
      reader: ORACLE_READER_IDS.includes(raw.reader as OracleReaderId)
        ? (raw.reader as OracleReaderId)
        : 'kind',
      deck: TEXT(raw.deck, 120),
      profile: TEXT(raw.profile, 80),
      cards: cards.map(([card, o]) => [card, o]),
    })
  }
  return entries
    .sort((a, b) => b.keptAt.localeCompare(a.keptAt))
    .slice(0, TAROT_JOURNAL_MAX)
}

/** The drawn cards of a journal entry, or null if a card no longer exists. */
export function journalDraw(
  entry: TarotJournalEntry,
  cardById: (id: string) => OracleCard | undefined,
): OracleDrawnCard[] | null {
  const positions = ORACLE_SPREADS[entry.spread].positions
  const drawn: OracleDrawnCard[] = []
  for (const [index, [id, o]] of entry.cards.entries()) {
    const card = cardById(id)
    const position = positions[index]
    if (!card || !position) return null
    drawn.push({
      card,
      orientation: o === 'r' ? 'reversed' : 'upright',
      position,
    })
  }
  return drawn
}

/** The compact card list stored for a reading's drawn cards. */
export function journalCards(
  cards: readonly OracleDrawnCard[],
): Array<[string, 'u' | 'r']> {
  return cards.map((c) => [c.card.id, c.orientation === 'reversed' ? 'r' : 'u'])
}
