// /utils/oracle/readers.ts
//
// Selectable tarot readers (kind-tarot t-019). Silas, 2026-11-28 PT: "the user
// should be able to select from different tarot readers and personalities",
// with "three different 'tone' versions of each reading". Every tone is
// pre-authored static content: the reading engine is the same, only the
// OracleContent layer changes. A tone that has not yet written something
// (minor-arcana meanings, for now) falls back to the Kind Oracle text wrapped
// in that reader's own position frames.

import { ORACLE_CONTENT } from './content'
import { applyEditorialPass } from './tones/editorialPass'
import { CELESTINE_TONE } from './tones/celestine'
import { SPROCKET_TONE } from './tones/sprocket'
import { NOCTURNE_TONE, COSMIC_REBEL_TONE } from './tones/extraReaders'
import { applySpreadFraming } from './tones/spreadFraming'
import { TAROT_VIEW_ART } from '../tarot/interfaceArt'
import {
  ORACLE_READER_IDS,
  type OracleContent,
  type OracleReaderId,
} from './types'

export type OracleReader = {
  id: OracleReaderId
  name: string
  title: string
  tagline: string
  intro: string
  /** Generated watercolor portrait (public ArtImage, art/READERS-1.yaml). */
  portrait: { src: string; alt: string }
  content: OracleContent
}

export type OracleReaderTone = Omit<
  OracleReader,
  'id' | 'content' | 'portrait'
> & {
  content: Omit<OracleContent, 'positionText'> &
    Partial<Pick<OracleContent, 'positionText'>>
}

/**
 * Reader portraits, picked from conductor projects/tarot-studio/art/READERS-1.yaml
 * (krea2 watercolor, two seeds each; the other seed of each stays in the archive).
 */
export const ORACLE_READER_PORTRAITS: Record<
  OracleReaderId,
  OracleReader['portrait']
> = {
  kind: {
    src: '/images/generated/2026/11/artimage-281794-76089d81.webp',
    alt: 'The Kind Oracle, a gentle silver robot with lantern eyes, at a candlelit table with tea and a deck of cards',
  },
  celestine: {
    src: '/images/generated/2026/11/artimage-281796-f56445b3.webp',
    alt: 'Celestine, a joyful robot with a starry opal dome head, throwing her arms wide as tarot cards swirl through a violet night sky',
  },
  sprocket: {
    src: '/images/generated/2026/11/artimage-281798-1e5e0780.webp',
    alt: 'Sprocket, a grinning copper robot comedian in a bow tie, fanning a hand of tarot cards in a spotlight on a little stage',
  },
  nocturne: {
    src: TAROT_VIEW_ART.journal.src,
    alt: 'Midnight journal illustration, temporary Nocturne emblem',
  },
  'cosmic-rebel': {
    src: TAROT_VIEW_ART.chart.src,
    alt: 'Celestial orrery illustration, temporary Cosmic Rebel emblem',
  },
}

const fromTone = (
  id: OracleReaderId,
  tone: OracleReaderTone,
): OracleReader => ({
  ...tone,
  id,
  portrait: ORACLE_READER_PORTRAITS[id],
  content: applyEditorialPass(id, {
    ...tone.content,
    positionText: tone.content.positionText ?? {},
  }),
})

export const ORACLE_READERS: Record<OracleReaderId, OracleReader> = {
  kind: {
    id: 'kind',
    name: 'The Kind Oracle',
    title: 'the gentle guide',
    tagline: 'Warm, plain words for whatever the day brings.',
    intro:
      'I am the Kind Oracle. I read the cards plainly and kindly, and I always leave you with one small step you can take today.',
    portrait: ORACLE_READER_PORTRAITS.kind,
    content: applyEditorialPass('kind', ORACLE_CONTENT),
  },
  celestine: fromTone('celestine', CELESTINE_TONE),
  sprocket: fromTone('sprocket', SPROCKET_TONE),
  nocturne: fromTone('nocturne', NOCTURNE_TONE),
  'cosmic-rebel': fromTone('cosmic-rebel', COSMIC_REBEL_TONE),
}

for (const id of ORACLE_READER_IDS) {
  const reader = ORACLE_READERS[id]
  reader.content = applySpreadFraming(id, reader.content)
}

export const ORACLE_READER_LIST: OracleReader[] = ORACLE_READER_IDS.map(
  (id) => ORACLE_READERS[id],
)

export const readerFor = (id: string | null | undefined): OracleReader =>
  ORACLE_READERS[(id ?? 'kind') as OracleReaderId] ?? ORACLE_READERS.kind
