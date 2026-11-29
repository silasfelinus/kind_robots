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
import { CELESTINE_TONE } from './tones/celestine'
import { SPROCKET_TONE } from './tones/sprocket'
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
  content: OracleContent
}

export type OracleReaderTone = Omit<OracleReader, 'id' | 'content'> & {
  content: Omit<OracleContent, 'positionText'> &
    Partial<Pick<OracleContent, 'positionText'>>
}

const fromTone = (
  id: OracleReaderId,
  tone: OracleReaderTone,
): OracleReader => ({
  ...tone,
  id,
  content: {
    ...tone.content,
    positionText: tone.content.positionText ?? {},
  },
})

export const ORACLE_READERS: Record<OracleReaderId, OracleReader> = {
  kind: {
    id: 'kind',
    name: 'The Kind Oracle',
    title: 'the gentle guide',
    tagline: 'Warm, plain words for whatever the day brings.',
    intro:
      'I am the Kind Oracle. I read the cards plainly and kindly, and I always leave you with one small step you can take today.',
    content: ORACLE_CONTENT,
  },
  celestine: fromTone('celestine', CELESTINE_TONE),
  sprocket: fromTone('sprocket', SPROCKET_TONE),
}

export const ORACLE_READER_LIST: OracleReader[] = ORACLE_READER_IDS.map(
  (id) => ORACLE_READERS[id],
)

export const readerFor = (id: string | null | undefined): OracleReader =>
  ORACLE_READERS[(id ?? 'kind') as OracleReaderId] ?? ORACLE_READERS.kind
