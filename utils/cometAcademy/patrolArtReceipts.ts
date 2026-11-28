import { missionResult } from './missionOffers'
import type { AcademyRun, DispatchReport } from './rules'

/** Existing private Krea 2 incident plates, from Conductor RUNTIME-REFILL-ROUND-1.yaml.
 * Source media is DONE and VERIFIED; this is not public publication. */
export type PatrolArtReceipt = {
  artJobId: number
  artImageId: number
}

export const PATROL_ART_RECEIPTS: Readonly<Record<string, PatrolArtReceipt>> = {
  'frog-serum': { artJobId: 50808, artImageId: 258215 },
  'mirror-court': { artJobId: 50809, artImageId: 258216 },
  'stolen-hour': { artJobId: 50810, artImageId: 258217 },
  'ghost-ticket': { artJobId: 50811, artImageId: 258218 },
  'borrowed-faces': { artJobId: 50812, artImageId: 258219 },
  'rail-heart': { artJobId: 50813, artImageId: 258220 },
  'granny-shuttle': { artJobId: 50814, artImageId: 258221 },
  'tomorrow-tide': { artJobId: 50815, artImageId: 258222 },
  'pearl-pact': { artJobId: 50816, artImageId: 258223 },
  'halo-contract': { artJobId: 50817, artImageId: 258224 },
  'hospital-saint': { artJobId: 50818, artImageId: 258225 },
  'lightning-election': { artJobId: 50819, artImageId: 258226 },
  'detention-moon': { artJobId: 51771, artImageId: 258327 },
  'promise-stairs': { artJobId: 51772, artImageId: 258328 },
  'mascot-uprising': { artJobId: 51773, artImageId: 258329 },
  'future-graduates': { artJobId: 51774, artImageId: 258330 },
  'rail-orchestra': { artJobId: 51775, artImageId: 258331 },
  'shadow-inspector': { artJobId: 51776, artImageId: 258332 },
  'double-lighthouse': { artJobId: 51777, artImageId: 258333 },
  'colossal-ring': { artJobId: 51778, artImageId: 258334 },
  'cloud-zoo': { artJobId: 51779, artImageId: 258335 },
  'shadow-court': { artJobId: 51780, artImageId: 258336 },
  'ambulance-detour': { artJobId: 51781, artImageId: 258337 },
  'shield-auction': { artJobId: 51782, artImageId: 258338 },
  ferris: { artJobId: 50820, artImageId: 258227 },
  blackout: { artJobId: 50821, artImageId: 258228 },
  quarry: { artJobId: 50822, artImageId: 258229 },
  rally: { artJobId: 50823, artImageId: 258230 },
  refinery: { artJobId: 50824, artImageId: 258231 },
  vault: { artJobId: 50825, artImageId: 258232 },
}

export function patrolArtReceipt(id: string): PatrolArtReceipt | null {
  return Object.hasOwn(PATROL_ART_RECEIPTS, id)
    ? PATROL_ART_RECEIPTS[id]!
    : null
}

const ORIGINAL_CASES = new Set([
  'monorail',
  'museum',
  'flood',
  'garden',
  'broadcast',
  'skybridge',
])

/** Only the real consequence prose has matching outcome paintings. */
export function patrolOutcomeArtKey(
  run: Pick<AcademyRun, 'flowVersion' | 'day'>,
  report: Pick<DispatchReport, 'caseId' | 'grade' | 'names'>,
): string | null {
  const result = missionResult(report)
  if (
    (run.flowVersion !== 3 && (run.flowVersion !== 2 || run.day <= 2)) ||
    (result === 'refused' && run.day <= 2) ||
    (!ORIGINAL_CASES.has(report.caseId) &&
      !Object.hasOwn(PATROL_ART_RECEIPTS, report.caseId))
  )
    return null
  return `incidents/${report.caseId}/outcomes/${result}`
}

/** Populate only from DONE, VERIFIED private render receipts. Requests are not images. */
export const PATROL_OUTCOME_ART_RECEIPTS: Readonly<
  Partial<Record<string, PatrolArtReceipt>>
> = {}

export function patrolOutcomeArtReceipt(
  key: string,
  receipts = PATROL_OUTCOME_ART_RECEIPTS,
): PatrolArtReceipt | null {
  return Object.hasOwn(receipts, key) ? (receipts[key] ?? null) : null
}
