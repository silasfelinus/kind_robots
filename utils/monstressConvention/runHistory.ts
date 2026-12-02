// /utils/monstressConvention/runHistory.ts
//
// MONSTRIQUE case files: one entry per finished case (an ending reached),
// kept per edition beside the case save in the browser and in the account
// save. A case file is a permanent record of a run, like a scrapbook unlock:
// a new case never erases it, devices merge theirs, and only the edition's
// own "Erase case and keepsakes" clears it. The general edition never keeps
// or shows a mature-only detail.

import {
  CASE_ENDINGS,
  caseScore,
  endingChapter,
  linesPlayed,
  maxScore,
  type CaseChapter,
  type CaseEnding,
  type CaseState,
} from './prologue'
import { chapterTwoMaxScore, chapterTwoScore } from './chapterTwo'
import { chapterThreeMaxScore, chapterThreeScore } from './chapterThree'
import { chapterFourMaxScore, chapterFourScore } from './chapterFour'
import { chapterFiveMaxScore, chapterFiveScore } from './chapterFive'
import { chapterSixMaxScore, chapterSixScore } from './chapterSix'
import { GENERAL_MAX_SCORE, generalCaseScore } from './achievements'
import type { MonstriqueAudience } from './edition'

export const RUN_HISTORY_LIMIT = 30

type RunNote = {
  /** What the case file says when the player did it. */
  done: string
  /** The alternate route the case file points at when they did not. */
  missed: string
  earned: (state: CaseState) => boolean
  mature?: true
  /** Later chapters' notes only appear on that chapter's case files. */
  chapter?: 2 | 3 | 4 | 5 | 6
}

const has = (state: CaseState, key: string) =>
  state.evidence.includes(key) || state.flags.includes(key)

/** In the order a case file suggests them: the bucket trail first. */
export const RUN_NOTES = {
  'prop-mark': {
    done: 'The knife’s Beach Hex stamp was read',
    missed: 'Nobody read the maker’s stamp on the knife.',
    earned: (state) => has(state, 'knife-prop-mark'),
  },
  shrine: {
    done: 'The lobby shrine’s dents were counted',
    missed: 'Nobody counted the dents in the lobby shrine.',
    earned: (state) => has(state, 'shrine-photo'),
  },
  'ice-ring': {
    done: 'Iris found where the ice bucket stood',
    missed: 'Nobody noticed where Room 205’s ice bucket used to stand.',
    earned: (state) => has(state, 'ice-ring'),
  },
  bucket: {
    done: 'The missing ice bucket turned up',
    missed: 'The missing ice bucket never turned up.',
    earned: (state) => has(state, 'makeup-smear'),
  },
  'fangs-returned': {
    done: 'Violet got her rental fangs back',
    missed: 'Violet never got her forty-dollar fangs back.',
    earned: (state) => has(state, 'fangs-returned'),
  },
  'violet-paid': {
    done: 'Violet’s fee was paid in full',
    missed: 'You never settled Violet’s side of the bill.',
    earned: (state) => has(state, 'violet-paid'),
  },
  'harker-file': {
    done: 'Odette opened Harker File #1',
    missed: 'Odette never opened Harker File #1 for you.',
    earned: (state) => has(state, 'harker-file'),
  },
  'fan-cleared': {
    done: 'Gavin was cleared',
    missed: 'Gavin was never cleared.',
    earned: (state) => has(state, 'fan-exonerated'),
  },
  'tag-team': {
    done: 'Iris and Norb both asked questions',
    missed: 'Norb never asked a question himself.',
    earned: (state) =>
      state.asked.some((entry) => entry.startsWith('iris:')) &&
      state.asked.some((entry) => entry.startsWith('nico:')),
  },
  billboard: {
    done: 'Iris snapped the billboard',
    missed: 'The big billboard went unphotographed.',
    earned: (state) => has(state, 'billboard-shot'),
  },
  'cold-kiss': {
    done: 'Violet said thank you the cold way',
    missed: 'Violet never said thank you the cold way.',
    earned: (state) => has(state, 'ghost-kiss'),
    mature: true,
  },
  'reel-ran': {
    done: 'Clem ran the 1964 reel on the big screen',
    missed: 'Clem never got to run the 1964 reel on the big screen.',
    earned: (state) => has(state, 'reel-running'),
    chapter: 2,
  },
  'invoice-returned': {
    done: 'Francesca got her 1964 invoice back',
    missed: 'Francesca never got her 1964 invoice back.',
    earned: (state) => has(state, 'invoice-returned'),
    chapter: 2,
  },
  'harker-file-2': {
    done: 'Odette opened Harker File #2',
    missed: 'Odette never opened Harker File #2 back at Room 205.',
    earned: (state) => has(state, 'harker-file-2'),
    chapter: 2,
  },
  'pommel-five': {
    done: 'Violet remembered the number on the pommel',
    missed: 'Nobody asked Violet what the Starlite turned up.',
    earned: (state) => has(state, 'pommel-five'),
    chapter: 2,
  },
  'starlite-safe': {
    done: 'The Starlite safe gave up its 1999 licence',
    missed: 'The Starlite safe stayed shut.',
    earned: (state) => has(state, 'merch-license'),
    chapter: 2,
  },
  remaster: {
    done: 'The jukebox played the remaster',
    missed: 'Nobody played the remaster on the jukebox.',
    earned: (state) => has(state, 'remaster-credit'),
    chapter: 2,
  },
  'coil-kiss': {
    done: 'Francesca blew every fuse in the lab',
    missed: 'Francesca never blew the fuses.',
    earned: (state) => has(state, 'francesca-spark'),
    mature: true,
    chapter: 2,
  },
  'hosed-gold': {
    done: 'The gold records got hosed down',
    missed: 'Laguna’s gold records stayed under the gator mud.',
    earned: (state) => has(state, 'records-hosed'),
    chapter: 3,
  },
  'harker-file-3': {
    done: 'Odette opened Harker File #3',
    missed: 'Odette never opened Harker File #3 back at Room 205.',
    earned: (state) => has(state, 'harker-file-3'),
    chapter: 3,
  },
  'latex-gills': {
    done: 'The look-alike’s gills turned out to be latex',
    missed: 'Nobody read the tag inside the gill frills backstage.',
    earned: (state) => has(state, 'latex-gills'),
    chapter: 3,
  },
  'coral-told': {
    done: 'Coral learned the first Laguna is real',
    missed: 'Coral never found out the first Laguna is real.',
    earned: (state) => has(state, 'coral-told'),
    chapter: 3,
  },
  'gator-fed': {
    done: 'Boudreaux ate for Mama’s face',
    missed: 'Boudreaux the dock gator went on sulking.',
    earned: (state) => has(state, 'gator-fed'),
    chapter: 3,
  },
  'cherie-headshot': {
    done: 'Cherie got her headshot',
    missed: 'Cherie never got her headshot under the neon gator.',
    earned: (state) => has(state, 'cherie-headshot'),
    chapter: 3,
  },
  'brine-ghosts': {
    done: 'Violet heard what the bayou turned up',
    missed: 'Nobody told Violet what the bayou turned up.',
    earned: (state) => has(state, 'ghosts-heard-brine'),
    chapter: 3,
  },
  'airboat-spin': {
    done: 'Delta let Iris drive the airboat',
    missed: 'Delta never let Iris drive the airboat.',
    earned: (state) => has(state, 'delta-spin'),
    mature: true,
    chapter: 3,
  },
  'gator-kiss': {
    done: 'Cherie said thank you under the neon gator',
    missed: 'Cherie never said thank you under the neon gator.',
    earned: (state) => has(state, 'cherie-kiss'),
    mature: true,
    chapter: 3,
  },
  'billing-restored': {
    done: 'Cleo got her 1986 barcode back',
    missed: 'Cleo’s 1986 barcode stayed under the sticker.',
    earned: (state) => has(state, 'billing-restored'),
    chapter: 4,
  },
  'harker-file-4': {
    done: 'Odette opened Harker File #4',
    missed: 'Odette never opened Harker File #4 back at Room 205.',
    earned: (state) => has(state, 'harker-file-4'),
    chapter: 4,
  },
  'shade-accounts': {
    done: 'Cleo’s order book named both buyers of No. 0',
    missed: 'Nobody read who buys No. 0 in Cleo’s order book.',
    earned: (state) => has(state, 'shade-accounts'),
    chapter: 4,
  },
  'tour-insert': {
    done: 'The 1994 tour insert got photographed',
    missed: 'The torn 1994 tour insert stayed in its frame.',
    earned: (state) => has(state, 'tour-insert'),
    chapter: 4,
  },
  'countess-portrait': {
    done: 'The Countess saw her face for the first time since 1890',
    missed: 'The Countess never got her portrait.',
    earned: (state) => has(state, 'countess-portrait'),
    chapter: 4,
  },
  'vespa-portrait': {
    done: 'Somebody finally held Vespa’s eye',
    missed: 'Nobody held Vespa’s eye, all four thousand of them.',
    earned: (state) => has(state, 'vespa-portrait'),
    chapter: 4,
  },
  'blobzo-solid': {
    done: 'Blobzo had one night solid',
    missed: 'Blobzo never got her one night solid.',
    earned: (state) => has(state, 'blobzo-solid'),
    chapter: 4,
  },
  'silver-ghosts': {
    done: 'Violet heard what the hill turned up',
    missed: 'Nobody told Violet what the hill turned up.',
    earned: (state) => has(state, 'ghosts-heard-silver'),
    chapter: 4,
  },
  'tub-dip': {
    done: 'Iris took the dip in the losers’ lounge',
    missed: 'Iris never took the dip in the losers’ lounge.',
    earned: (state) => has(state, 'tub-dip'),
    mature: true,
    chapter: 4,
  },
  'countess-matinee': {
    done: 'The Countess shared her private matinee',
    missed: 'The Countess never shared her private matinee.',
    earned: (state) => has(state, 'countess-matinee'),
    mature: true,
    chapter: 4,
  },
  'harker-file-5': {
    done: 'Odette opened Harker File #5',
    missed: 'Odette never opened Harker File #5 back at Room 205.',
    earned: (state) => has(state, 'harker-file-5'),
    chapter: 5,
  },
  'masters-returned': {
    done: 'Siobhan got her voice back',
    missed: 'The Pack’s master reel stayed on the NEXT sound desk.',
    earned: (state) => has(state, 'masters-returned'),
    chapter: 5,
  },
  'pack-truce': {
    done: 'The Pack sleeve got stapled straight',
    missed: 'The torn Pack sleeve stayed crooked behind the bar.',
    earned: (state) => has(state, 'pack-truce'),
    chapter: 5,
  },
  'billing-1963': {
    done: 'Allie Gator went back on the timeline, 1963',
    missed: 'The 1963 panel stayed painted over.',
    earned: (state) => has(state, 'billing-1963'),
    chapter: 5,
  },
  'albina-portrait': {
    done: 'Albina got her first portrait since 1963',
    missed: 'Nobody took Albina’s portrait in her spotlight.',
    earned: (state) => has(state, 'albina-portrait'),
    chapter: 5,
  },
  'roadshow-film': {
    done: 'The 1963 roadshow played to the empty chair',
    missed: 'The projector in the sewers never ran.',
    earned: (state) => has(state, 'roadshow-film'),
    chapter: 5,
  },
  'shrine-replicas': {
    done: 'The motel shrine turned out to be letter openers',
    missed: 'Nobody looked under the hilts in the motel shrine.',
    earned: (state) => has(state, 'shrine-replicas'),
    chapter: 5,
  },
  'decades-ghosts': {
    done: 'Violet heard what the convention turned up',
    missed: 'Nobody told Violet what the convention turned up.',
    earned: (state) => has(state, 'ghosts-heard-decades'),
    chapter: 5,
  },
  'kennel-encore': {
    done: 'Siobhan played Iris an encore after closing',
    missed: 'Siobhan never played Iris an encore.',
    earned: (state) => has(state, 'kennel-encore'),
    mature: true,
    chapter: 5,
  },
  'panther-waltz': {
    done: 'Nyx taught Iris the waltz nobody else could follow',
    missed: 'Nyx never taught Iris her waltz.',
    earned: (state) => has(state, 'panther-waltz'),
    mature: true,
    chapter: 5,
  },
  'marta-cleared': {
    done: 'Iris proved the night manager could not have struck',
    missed:
      'Nobody looked at Marta’s gloves or Pip’s log for the second clank.',
    earned: (state) => has(state, 'marta-cleared'),
    chapter: 6,
  },
  'harker-file-6': {
    done: 'Odette opened her last Harker File',
    missed: 'Odette never opened Harker File #6.',
    earned: (state) => has(state, 'harker-file-6'),
    chapter: 6,
  },
  'corrected-credits': {
    done: 'Every erased name went back on the credits, Marta’s on drums',
    missed:
      'The corrected credits never came together: Harker File #6 and Marta’s say-so.',
    earned: (state) => has(state, 'corrected-credits'),
    chapter: 6,
  },
  'every-press': {
    done: 'All five proofs were put to the killer’s face',
    missed: 'Some of the five proofs were never put to the killer one by one.',
    earned: (state) =>
      [
        'pressed-the-door',
        'pressed-the-empty-chair',
        'pressed-grave-soil',
        'pressed-the-costume',
        'pressed-nice-wig',
      ].every((flag) => has(state, flag)),
    chapter: 6,
  },
  'standing-invite': {
    done: 'Iris found the 1964 invitation in the crypt',
    missed: 'Nobody photographed the framed note in the crypt.',
    earned: (state) => has(state, 'standing-invite'),
    chapter: 6,
  },
  'auction-lot': {
    done: 'The fifth knife’s auction lot turned up',
    missed: 'The auction catalogues behind the bead curtain stayed shut.',
    earned: (state) => has(state, 'auction-lot'),
    chapter: 6,
  },
  'crypt-portrait': {
    done: 'The Countess posed once more, in her crypt',
    missed: 'Nobody took a portrait in the crypt with a silver-free camera.',
    earned: (state) => has(state, 'crypt-portrait'),
    chapter: 6,
  },
} satisfies Record<string, RunNote>

export type RunNoteId = keyof typeof RUN_NOTES

const NOTE_IDS = Object.keys(RUN_NOTES) as RunNoteId[]
const MATURE_NOTES = new Set<string>(
  NOTE_IDS.filter((id) => (RUN_NOTES[id] as RunNote).mature),
)

function noteChapter(id: RunNoteId): CaseChapter {
  return (RUN_NOTES[id] as RunNote).chapter ?? 1
}

/** The notes a case file for this ending and edition can carry. */
function notesAllowed(
  ending: CaseEnding,
  edition: MonstriqueAudience,
): RunNoteId[] {
  const chapter = endingChapter(ending)
  return NOTE_IDS.filter(
    (id) =>
      noteChapter(id) === chapter &&
      (edition === 'mature' || !MATURE_NOTES.has(id)),
  )
}

/** The score a case file for this ending is out of, in this edition. */
export function runMaxScore(
  ending: CaseEnding,
  edition: MonstriqueAudience,
): number {
  if (endingChapter(ending) === 6) return chapterSixMaxScore(edition)
  if (endingChapter(ending) === 5) return chapterFiveMaxScore(edition)
  if (endingChapter(ending) === 4) return chapterFourMaxScore(edition)
  if (endingChapter(ending) === 3) return chapterThreeMaxScore(edition)
  if (endingChapter(ending) === 2) return chapterTwoMaxScore(edition)
  return edition === 'general' ? GENERAL_MAX_SCORE : maxScore('mature')
}

function runScore(
  state: CaseState,
  ending: CaseEnding,
  edition: MonstriqueAudience,
): number {
  if (endingChapter(ending) === 6) return chapterSixScore(state, edition)
  if (endingChapter(ending) === 5) return chapterFiveScore(state, edition)
  if (endingChapter(ending) === 4) return chapterFourScore(state, edition)
  if (endingChapter(ending) === 3) return chapterThreeScore(state, edition)
  if (endingChapter(ending) === 2) return chapterTwoScore(state, edition)
  return edition === 'general' ? generalCaseScore(state) : caseScore(state)
}

/** Where each ending leaves the case, and the route it did not take. */
export const ENDING_ROUTE_NOTES: Record<CaseEnding, string> = {
  'lead-earned':
    'Filed with the convention lead. The bucket trail back at the motel went cold.',
  'fifth-hexblade':
    'Filed in full, bucket trail and all. Chapter Two follows the knife to the beach.',
  'five-knives':
    'Filed with the reel, the invoice and the sleeve. Francesca made five knives, and only four were ever photographed.',
  'real-laguna':
    'Filed with the credit, the statement, the contract and the knife. The Laguna on stage isn’t Laguna, and Hexblade number three never left the bayou.',
  'on-camera':
    'Filed with the billing, the shade, the tape and the hot tub. The shade is for people with no shade, and yet the vampire seems cleared.',
  'little-miss-nobody':
    'Filed with the alibi, the 1963 program, all five knives and the bucket under the hatch. Every clue points at the night manager, and a careful paper stops pointing and starts proving.',
  'last-call':
    'Filed with the mist, the dubbed tape, Marta’s testimony, the costume order and Violet’s two words. The killer unmasked, the whole truth printed and two ghosts freed at dawn.',
  'miss-somebody':
    'Filed with all five proofs and Harker File #6. The killer unmasked and every erased name back on the credits, Marta on drums.',
  'miss-scapegoat':
    'Filed with all five proofs as the paper’s own correction. The killer unmasked, and the night manager every clue pointed at cleared on page one.',
  'headline-too-early':
    'Filed with all five proofs before the lawyers read it. The killer unmasked, the blog sued into dust and forty thousand new readers.',
  'ten-percent':
    'All five proofs, and Odette’s ten percent to bury them. The killer named in Room 205 and nowhere else; two ghosts freed, and one never forgave you.',
}

export interface CaseRun {
  id: string
  ending: CaseEnding
  edition: MonstriqueAudience
  finishedAt: string
  seed: number
  score: number
  maxScore: number
  /** Actions that changed the case, from check-in to the ending. */
  moves: number
  clues: number
  notes: RunNoteId[]
  /** Norb's rebuffs; always 0 in the general edition. */
  rebuffs: number
}

function notesFor(
  state: CaseState,
  ending: CaseEnding,
  edition: MonstriqueAudience,
): RunNoteId[] {
  return notesAllowed(ending, edition).filter((id) =>
    (RUN_NOTES[id] as RunNote).earned(state),
  )
}

/** The case file for a case that just reached its ending; null otherwise. */
export function runEntryFor(
  state: CaseState,
  edition: MonstriqueAudience,
  finishedAt: string,
): CaseRun | null {
  if (!state.ending) return null
  const general = edition === 'general'
  return {
    id: finishedAt + '-' + state.seed + '-' + state.ending,
    ending: state.ending,
    edition,
    finishedAt,
    seed: state.seed,
    score: runScore(state, state.ending, edition),
    maxScore: runMaxScore(state.ending, edition),
    moves: Math.max(0, linesPlayed(state) - 1),
    clues: state.evidence.length,
    notes: notesFor(state, state.ending, edition),
    rebuffs: general ? 0 : state.rebuffs,
  }
}

const byNewest = (a: CaseRun, b: CaseRun) =>
  b.finishedAt.localeCompare(a.finishedAt) || a.id.localeCompare(b.id)

/** Adds the finished case to the front of the history. */
export function recordRun(
  runs: CaseRun[],
  state: CaseState,
  edition: MonstriqueAudience,
  finishedAt: string,
): CaseRun[] {
  const entry = runEntryFor(state, edition, finishedAt)
  if (!entry) return runs
  return mergeRuns([entry], runs)
}

/** Case files are permanent: merging keeps every run from both copies. */
export function mergeRuns(a: CaseRun[], b: CaseRun[]): CaseRun[] {
  const seen = new Map<string, CaseRun>()
  for (const run of [...a, ...b]) if (!seen.has(run.id)) seen.set(run.id, run)
  return [...seen.values()].sort(byNewest).slice(0, RUN_HISTORY_LIMIT)
}

const count = (value: unknown, max: number): number | null =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max
    ? (value as number)
    : null

function parseRun(value: unknown, edition: MonstriqueAudience): CaseRun | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  if (raw.edition !== edition) return null
  // A case file for a retired ending (the old `reckless` headline) is
  // skipped like any other unreadable entry; it never blocks the rest.
  if (!CASE_ENDINGS.includes(raw.ending as CaseEnding)) return null
  if (
    typeof raw.id !== 'string' ||
    raw.id.length > 80 ||
    typeof raw.finishedAt !== 'string' ||
    raw.finishedAt.length > 40 ||
    !Number.isFinite(Date.parse(raw.finishedAt))
  )
    return null
  if (!Number.isSafeInteger(raw.seed)) return null
  const top = runMaxScore(raw.ending as CaseEnding, edition)
  const score = count(raw.score, top)
  const moves = count(raw.moves, 100000)
  const clues = count(raw.clues, 1000)
  const rebuffs = count(raw.rebuffs, 1000)
  if (
    score === null ||
    raw.maxScore !== top ||
    moves === null ||
    clues === null ||
    rebuffs === null ||
    !Array.isArray(raw.notes)
  )
    return null
  const notes = notesAllowed(raw.ending as CaseEnding, edition).filter((id) =>
    (raw.notes as unknown[]).includes(id),
  )
  return {
    id: raw.id,
    ending: raw.ending as CaseEnding,
    edition,
    finishedAt: raw.finishedAt,
    seed: raw.seed as number,
    score,
    maxScore: top,
    moves,
    clues,
    notes,
    rebuffs: edition === 'general' ? 0 : rebuffs,
  }
}

/**
 * Validates an untrusted case-file list for one edition. Entries from the
 * other edition, or unreadable ones, are dropped; mature-only details never
 * survive into the general edition.
 */
export function parseRuns(
  value: unknown,
  edition: MonstriqueAudience,
): CaseRun[] {
  if (!Array.isArray(value)) return []
  const runs: CaseRun[] = []
  for (const entry of value.slice(0, RUN_HISTORY_LIMIT * 2)) {
    const run = parseRun(entry, edition)
    if (run) runs.push(run)
  }
  return mergeRuns(runs, [])
}

/** The alternate routes a case file points at, most useful first. */
export function missedLeads(run: CaseRun, limit = 3): string[] {
  return notesAllowed(run.ending, run.edition)
    .filter((id) => !run.notes.includes(id))
    .slice(0, limit)
    .map((id) => RUN_NOTES[id].missed)
}

export function noteLabels(run: CaseRun): string[] {
  return run.notes.map((id) => RUN_NOTES[id].done)
}

export function bestRun(runs: CaseRun[]): CaseRun | null {
  return runs.reduce<CaseRun | null>(
    (best, run) => (!best || run.score > best.score ? run : best),
    null,
  )
}

/**
 * Each new case after the first gets the next seed, so the narrator's quips
 * vary from case to case and every case file records the seed to replay it.
 */
export function nextCaseSeed(runs: CaseRun[]): number {
  return runs.reduce((top, run) => Math.max(top, run.seed), 0) + 1
}
