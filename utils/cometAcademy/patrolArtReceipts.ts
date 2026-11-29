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

/** All 180 private Krea 2 paintings verified by Conductor media-proof run
 * 46258410341. Receipt identities match the EARLY and EXPANDED patrol ledgers.
 * Private source/game-media verification is not public publication. */
export const PATROL_OUTCOME_ART_RECEIPTS: Readonly<
  Partial<Record<string, PatrolArtReceipt>>
> = {
  'incidents/monorail/outcomes/honors': {
    artJobId: 78641,
    artImageId: 281671,
  },
  'incidents/monorail/outcomes/pass': {
    artJobId: 78642,
    artImageId: 281672,
  },
  'incidents/monorail/outcomes/partial': {
    artJobId: 78643,
    artImageId: 281673,
  },
  'incidents/monorail/outcomes/failed': {
    artJobId: 78644,
    artImageId: 281674,
  },
  'incidents/monorail/outcomes/refused': {
    artJobId: 78645,
    artImageId: 281675,
  },
  'incidents/museum/outcomes/honors': {
    artJobId: 78646,
    artImageId: 281676,
  },
  'incidents/museum/outcomes/pass': {
    artJobId: 78647,
    artImageId: 281677,
  },
  'incidents/museum/outcomes/partial': {
    artJobId: 78648,
    artImageId: 281678,
  },
  'incidents/museum/outcomes/failed': {
    artJobId: 78649,
    artImageId: 281679,
  },
  'incidents/museum/outcomes/refused': {
    artJobId: 78650,
    artImageId: 281680,
  },
  'incidents/flood/outcomes/honors': {
    artJobId: 78651,
    artImageId: 281681,
  },
  'incidents/flood/outcomes/pass': {
    artJobId: 78652,
    artImageId: 281682,
  },
  'incidents/flood/outcomes/partial': {
    artJobId: 78653,
    artImageId: 281683,
  },
  'incidents/flood/outcomes/failed': {
    artJobId: 78654,
    artImageId: 281684,
  },
  'incidents/flood/outcomes/refused': {
    artJobId: 78655,
    artImageId: 281685,
  },
  'incidents/garden/outcomes/honors': {
    artJobId: 78656,
    artImageId: 281686,
  },
  'incidents/garden/outcomes/pass': {
    artJobId: 78657,
    artImageId: 281687,
  },
  'incidents/garden/outcomes/partial': {
    artJobId: 78658,
    artImageId: 281688,
  },
  'incidents/garden/outcomes/failed': {
    artJobId: 78659,
    artImageId: 281689,
  },
  'incidents/garden/outcomes/refused': {
    artJobId: 78660,
    artImageId: 281690,
  },
  'incidents/broadcast/outcomes/honors': {
    artJobId: 78661,
    artImageId: 281691,
  },
  'incidents/broadcast/outcomes/pass': {
    artJobId: 78662,
    artImageId: 281692,
  },
  'incidents/broadcast/outcomes/partial': {
    artJobId: 78663,
    artImageId: 281693,
  },
  'incidents/broadcast/outcomes/failed': {
    artJobId: 78664,
    artImageId: 281694,
  },
  'incidents/broadcast/outcomes/refused': {
    artJobId: 78665,
    artImageId: 281695,
  },
  'incidents/skybridge/outcomes/honors': {
    artJobId: 78666,
    artImageId: 281696,
  },
  'incidents/skybridge/outcomes/pass': {
    artJobId: 78667,
    artImageId: 281697,
  },
  'incidents/skybridge/outcomes/partial': {
    artJobId: 78668,
    artImageId: 281698,
  },
  'incidents/skybridge/outcomes/failed': {
    artJobId: 78669,
    artImageId: 281699,
  },
  'incidents/skybridge/outcomes/refused': {
    artJobId: 78670,
    artImageId: 281700,
  },
  'incidents/ferris/outcomes/honors': {
    artJobId: 78671,
    artImageId: 281701,
  },
  'incidents/ferris/outcomes/pass': {
    artJobId: 78672,
    artImageId: 281702,
  },
  'incidents/ferris/outcomes/partial': {
    artJobId: 78673,
    artImageId: 281703,
  },
  'incidents/ferris/outcomes/failed': {
    artJobId: 78674,
    artImageId: 281704,
  },
  'incidents/ferris/outcomes/refused': {
    artJobId: 78675,
    artImageId: 281823,
  },
  'incidents/blackout/outcomes/honors': {
    artJobId: 78676,
    artImageId: 281824,
  },
  'incidents/blackout/outcomes/pass': {
    artJobId: 78677,
    artImageId: 281825,
  },
  'incidents/blackout/outcomes/partial': {
    artJobId: 78678,
    artImageId: 281826,
  },
  'incidents/blackout/outcomes/failed': {
    artJobId: 78679,
    artImageId: 281827,
  },
  'incidents/blackout/outcomes/refused': {
    artJobId: 78680,
    artImageId: 281828,
  },
  'incidents/quarry/outcomes/honors': {
    artJobId: 78681,
    artImageId: 281829,
  },
  'incidents/quarry/outcomes/pass': {
    artJobId: 78682,
    artImageId: 281830,
  },
  'incidents/quarry/outcomes/partial': {
    artJobId: 78683,
    artImageId: 281831,
  },
  'incidents/quarry/outcomes/failed': {
    artJobId: 78684,
    artImageId: 281832,
  },
  'incidents/quarry/outcomes/refused': {
    artJobId: 78685,
    artImageId: 281833,
  },
  'incidents/rally/outcomes/honors': {
    artJobId: 78686,
    artImageId: 281834,
  },
  'incidents/rally/outcomes/pass': {
    artJobId: 78687,
    artImageId: 281835,
  },
  'incidents/rally/outcomes/partial': {
    artJobId: 78688,
    artImageId: 281836,
  },
  'incidents/rally/outcomes/failed': {
    artJobId: 78689,
    artImageId: 281837,
  },
  'incidents/rally/outcomes/refused': {
    artJobId: 78690,
    artImageId: 281838,
  },
  'incidents/refinery/outcomes/honors': {
    artJobId: 78691,
    artImageId: 281839,
  },
  'incidents/refinery/outcomes/pass': {
    artJobId: 78692,
    artImageId: 281840,
  },
  'incidents/refinery/outcomes/partial': {
    artJobId: 78693,
    artImageId: 281841,
  },
  'incidents/refinery/outcomes/failed': {
    artJobId: 78694,
    artImageId: 281842,
  },
  'incidents/refinery/outcomes/refused': {
    artJobId: 78695,
    artImageId: 281843,
  },
  'incidents/vault/outcomes/honors': {
    artJobId: 78696,
    artImageId: 281844,
  },
  'incidents/vault/outcomes/pass': {
    artJobId: 78697,
    artImageId: 281845,
  },
  'incidents/vault/outcomes/partial': {
    artJobId: 78698,
    artImageId: 281846,
  },
  'incidents/vault/outcomes/failed': {
    artJobId: 78699,
    artImageId: 281847,
  },
  'incidents/vault/outcomes/refused': {
    artJobId: 78700,
    artImageId: 281848,
  },
  'incidents/frog-serum/outcomes/honors': {
    artJobId: 78780,
    artImageId: 281849,
  },
  'incidents/frog-serum/outcomes/pass': {
    artJobId: 78781,
    artImageId: 281850,
  },
  'incidents/frog-serum/outcomes/partial': {
    artJobId: 78782,
    artImageId: 281851,
  },
  'incidents/frog-serum/outcomes/failed': {
    artJobId: 78783,
    artImageId: 281852,
  },
  'incidents/frog-serum/outcomes/refused': {
    artJobId: 78784,
    artImageId: 281853,
  },
  'incidents/mirror-court/outcomes/honors': {
    artJobId: 78785,
    artImageId: 281854,
  },
  'incidents/mirror-court/outcomes/pass': {
    artJobId: 78786,
    artImageId: 281855,
  },
  'incidents/mirror-court/outcomes/partial': {
    artJobId: 78787,
    artImageId: 281856,
  },
  'incidents/mirror-court/outcomes/failed': {
    artJobId: 78788,
    artImageId: 281857,
  },
  'incidents/mirror-court/outcomes/refused': {
    artJobId: 78789,
    artImageId: 281858,
  },
  'incidents/stolen-hour/outcomes/honors': {
    artJobId: 78790,
    artImageId: 281859,
  },
  'incidents/stolen-hour/outcomes/pass': {
    artJobId: 78791,
    artImageId: 281860,
  },
  'incidents/stolen-hour/outcomes/partial': {
    artJobId: 78792,
    artImageId: 281861,
  },
  'incidents/stolen-hour/outcomes/failed': {
    artJobId: 78793,
    artImageId: 281862,
  },
  'incidents/stolen-hour/outcomes/refused': {
    artJobId: 78794,
    artImageId: 281863,
  },
  'incidents/ghost-ticket/outcomes/honors': {
    artJobId: 78795,
    artImageId: 281864,
  },
  'incidents/ghost-ticket/outcomes/pass': {
    artJobId: 78796,
    artImageId: 281865,
  },
  'incidents/ghost-ticket/outcomes/partial': {
    artJobId: 78797,
    artImageId: 281866,
  },
  'incidents/ghost-ticket/outcomes/failed': {
    artJobId: 78798,
    artImageId: 281867,
  },
  'incidents/ghost-ticket/outcomes/refused': {
    artJobId: 78799,
    artImageId: 281868,
  },
  'incidents/borrowed-faces/outcomes/honors': {
    artJobId: 78800,
    artImageId: 281869,
  },
  'incidents/borrowed-faces/outcomes/pass': {
    artJobId: 78801,
    artImageId: 281870,
  },
  'incidents/borrowed-faces/outcomes/partial': {
    artJobId: 78802,
    artImageId: 281871,
  },
  'incidents/borrowed-faces/outcomes/failed': {
    artJobId: 78803,
    artImageId: 281872,
  },
  'incidents/borrowed-faces/outcomes/refused': {
    artJobId: 78804,
    artImageId: 281873,
  },
  'incidents/rail-heart/outcomes/honors': {
    artJobId: 78805,
    artImageId: 281874,
  },
  'incidents/rail-heart/outcomes/pass': {
    artJobId: 78806,
    artImageId: 281875,
  },
  'incidents/rail-heart/outcomes/partial': {
    artJobId: 78807,
    artImageId: 281876,
  },
  'incidents/rail-heart/outcomes/failed': {
    artJobId: 78808,
    artImageId: 281877,
  },
  'incidents/rail-heart/outcomes/refused': {
    artJobId: 78809,
    artImageId: 281878,
  },
  'incidents/granny-shuttle/outcomes/honors': {
    artJobId: 78810,
    artImageId: 281879,
  },
  'incidents/granny-shuttle/outcomes/pass': {
    artJobId: 78811,
    artImageId: 281880,
  },
  'incidents/granny-shuttle/outcomes/partial': {
    artJobId: 78812,
    artImageId: 281881,
  },
  'incidents/granny-shuttle/outcomes/failed': {
    artJobId: 78813,
    artImageId: 281882,
  },
  'incidents/granny-shuttle/outcomes/refused': {
    artJobId: 78814,
    artImageId: 281883,
  },
  'incidents/tomorrow-tide/outcomes/honors': {
    artJobId: 78815,
    artImageId: 281884,
  },
  'incidents/tomorrow-tide/outcomes/pass': {
    artJobId: 78816,
    artImageId: 281885,
  },
  'incidents/tomorrow-tide/outcomes/partial': {
    artJobId: 78817,
    artImageId: 281886,
  },
  'incidents/tomorrow-tide/outcomes/failed': {
    artJobId: 78818,
    artImageId: 281887,
  },
  'incidents/tomorrow-tide/outcomes/refused': {
    artJobId: 78819,
    artImageId: 281888,
  },
  'incidents/pearl-pact/outcomes/honors': {
    artJobId: 78820,
    artImageId: 281889,
  },
  'incidents/pearl-pact/outcomes/pass': {
    artJobId: 78821,
    artImageId: 281890,
  },
  'incidents/pearl-pact/outcomes/partial': {
    artJobId: 78822,
    artImageId: 281891,
  },
  'incidents/pearl-pact/outcomes/failed': {
    artJobId: 78823,
    artImageId: 281892,
  },
  'incidents/pearl-pact/outcomes/refused': {
    artJobId: 78824,
    artImageId: 281893,
  },
  'incidents/halo-contract/outcomes/honors': {
    artJobId: 78825,
    artImageId: 281894,
  },
  'incidents/halo-contract/outcomes/pass': {
    artJobId: 78826,
    artImageId: 281895,
  },
  'incidents/halo-contract/outcomes/partial': {
    artJobId: 78827,
    artImageId: 281896,
  },
  'incidents/halo-contract/outcomes/failed': {
    artJobId: 78828,
    artImageId: 281897,
  },
  'incidents/halo-contract/outcomes/refused': {
    artJobId: 78829,
    artImageId: 281898,
  },
  'incidents/hospital-saint/outcomes/honors': {
    artJobId: 78830,
    artImageId: 281899,
  },
  'incidents/hospital-saint/outcomes/pass': {
    artJobId: 78831,
    artImageId: 281900,
  },
  'incidents/hospital-saint/outcomes/partial': {
    artJobId: 78832,
    artImageId: 281901,
  },
  'incidents/hospital-saint/outcomes/failed': {
    artJobId: 78833,
    artImageId: 281902,
  },
  'incidents/hospital-saint/outcomes/refused': {
    artJobId: 78834,
    artImageId: 281903,
  },
  'incidents/lightning-election/outcomes/honors': {
    artJobId: 78835,
    artImageId: 281904,
  },
  'incidents/lightning-election/outcomes/pass': {
    artJobId: 78836,
    artImageId: 281905,
  },
  'incidents/lightning-election/outcomes/partial': {
    artJobId: 78837,
    artImageId: 281906,
  },
  'incidents/lightning-election/outcomes/failed': {
    artJobId: 78838,
    artImageId: 281907,
  },
  'incidents/lightning-election/outcomes/refused': {
    artJobId: 78839,
    artImageId: 281908,
  },
  'incidents/detention-moon/outcomes/honors': {
    artJobId: 78840,
    artImageId: 281909,
  },
  'incidents/detention-moon/outcomes/pass': {
    artJobId: 78841,
    artImageId: 281910,
  },
  'incidents/detention-moon/outcomes/partial': {
    artJobId: 78842,
    artImageId: 281911,
  },
  'incidents/detention-moon/outcomes/failed': {
    artJobId: 78843,
    artImageId: 281912,
  },
  'incidents/detention-moon/outcomes/refused': {
    artJobId: 78844,
    artImageId: 281913,
  },
  'incidents/promise-stairs/outcomes/honors': {
    artJobId: 78845,
    artImageId: 281914,
  },
  'incidents/promise-stairs/outcomes/pass': {
    artJobId: 78846,
    artImageId: 281915,
  },
  'incidents/promise-stairs/outcomes/partial': {
    artJobId: 78847,
    artImageId: 281916,
  },
  'incidents/promise-stairs/outcomes/failed': {
    artJobId: 78848,
    artImageId: 281917,
  },
  'incidents/promise-stairs/outcomes/refused': {
    artJobId: 78849,
    artImageId: 281918,
  },
  'incidents/mascot-uprising/outcomes/honors': {
    artJobId: 78850,
    artImageId: 281919,
  },
  'incidents/mascot-uprising/outcomes/pass': {
    artJobId: 78851,
    artImageId: 281920,
  },
  'incidents/mascot-uprising/outcomes/partial': {
    artJobId: 78852,
    artImageId: 281921,
  },
  'incidents/mascot-uprising/outcomes/failed': {
    artJobId: 78853,
    artImageId: 281922,
  },
  'incidents/mascot-uprising/outcomes/refused': {
    artJobId: 78854,
    artImageId: 281923,
  },
  'incidents/future-graduates/outcomes/honors': {
    artJobId: 78855,
    artImageId: 281924,
  },
  'incidents/future-graduates/outcomes/pass': {
    artJobId: 78856,
    artImageId: 281925,
  },
  'incidents/future-graduates/outcomes/partial': {
    artJobId: 78857,
    artImageId: 281926,
  },
  'incidents/future-graduates/outcomes/failed': {
    artJobId: 78858,
    artImageId: 281927,
  },
  'incidents/future-graduates/outcomes/refused': {
    artJobId: 78859,
    artImageId: 281928,
  },
  'incidents/rail-orchestra/outcomes/honors': {
    artJobId: 78860,
    artImageId: 281929,
  },
  'incidents/rail-orchestra/outcomes/pass': {
    artJobId: 78861,
    artImageId: 281930,
  },
  'incidents/rail-orchestra/outcomes/partial': {
    artJobId: 78862,
    artImageId: 281931,
  },
  'incidents/rail-orchestra/outcomes/failed': {
    artJobId: 78863,
    artImageId: 281932,
  },
  'incidents/rail-orchestra/outcomes/refused': {
    artJobId: 78864,
    artImageId: 281933,
  },
  'incidents/shadow-inspector/outcomes/honors': {
    artJobId: 78865,
    artImageId: 281934,
  },
  'incidents/shadow-inspector/outcomes/pass': {
    artJobId: 78866,
    artImageId: 281935,
  },
  'incidents/shadow-inspector/outcomes/partial': {
    artJobId: 78867,
    artImageId: 281936,
  },
  'incidents/shadow-inspector/outcomes/failed': {
    artJobId: 78868,
    artImageId: 281937,
  },
  'incidents/shadow-inspector/outcomes/refused': {
    artJobId: 78869,
    artImageId: 281938,
  },
  'incidents/double-lighthouse/outcomes/honors': {
    artJobId: 78870,
    artImageId: 281939,
  },
  'incidents/double-lighthouse/outcomes/pass': {
    artJobId: 78871,
    artImageId: 281940,
  },
  'incidents/double-lighthouse/outcomes/partial': {
    artJobId: 78872,
    artImageId: 281941,
  },
  'incidents/double-lighthouse/outcomes/failed': {
    artJobId: 78873,
    artImageId: 281942,
  },
  'incidents/double-lighthouse/outcomes/refused': {
    artJobId: 78874,
    artImageId: 281943,
  },
  'incidents/colossal-ring/outcomes/honors': {
    artJobId: 78875,
    artImageId: 281944,
  },
  'incidents/colossal-ring/outcomes/pass': {
    artJobId: 78876,
    artImageId: 281981,
  },
  'incidents/colossal-ring/outcomes/partial': {
    artJobId: 78877,
    artImageId: 281982,
  },
  'incidents/colossal-ring/outcomes/failed': {
    artJobId: 78878,
    artImageId: 281983,
  },
  'incidents/colossal-ring/outcomes/refused': {
    artJobId: 78879,
    artImageId: 281984,
  },
  'incidents/cloud-zoo/outcomes/honors': {
    artJobId: 78880,
    artImageId: 281985,
  },
  'incidents/cloud-zoo/outcomes/pass': {
    artJobId: 78881,
    artImageId: 281986,
  },
  'incidents/cloud-zoo/outcomes/partial': {
    artJobId: 78882,
    artImageId: 281987,
  },
  'incidents/cloud-zoo/outcomes/failed': {
    artJobId: 78883,
    artImageId: 281988,
  },
  'incidents/cloud-zoo/outcomes/refused': {
    artJobId: 78884,
    artImageId: 281989,
  },
  'incidents/shadow-court/outcomes/honors': {
    artJobId: 78885,
    artImageId: 281990,
  },
  'incidents/shadow-court/outcomes/pass': {
    artJobId: 78886,
    artImageId: 281991,
  },
  'incidents/shadow-court/outcomes/partial': {
    artJobId: 78887,
    artImageId: 281992,
  },
  'incidents/shadow-court/outcomes/failed': {
    artJobId: 78888,
    artImageId: 281993,
  },
  'incidents/shadow-court/outcomes/refused': {
    artJobId: 78889,
    artImageId: 281994,
  },
  'incidents/ambulance-detour/outcomes/honors': {
    artJobId: 78890,
    artImageId: 281995,
  },
  'incidents/ambulance-detour/outcomes/pass': {
    artJobId: 78891,
    artImageId: 281996,
  },
  'incidents/ambulance-detour/outcomes/partial': {
    artJobId: 78892,
    artImageId: 281997,
  },
  'incidents/ambulance-detour/outcomes/failed': {
    artJobId: 78893,
    artImageId: 281998,
  },
  'incidents/ambulance-detour/outcomes/refused': {
    artJobId: 78894,
    artImageId: 281999,
  },
  'incidents/shield-auction/outcomes/honors': {
    artJobId: 78895,
    artImageId: 282000,
  },
  'incidents/shield-auction/outcomes/pass': {
    artJobId: 78896,
    artImageId: 282001,
  },
  'incidents/shield-auction/outcomes/partial': {
    artJobId: 78897,
    artImageId: 282002,
  },
  'incidents/shield-auction/outcomes/failed': {
    artJobId: 78898,
    artImageId: 282003,
  },
  'incidents/shield-auction/outcomes/refused': {
    artJobId: 78899,
    artImageId: 282004,
  },
}

export function patrolOutcomeArtReceipt(
  key: string,
  receipts = PATROL_OUTCOME_ART_RECEIPTS,
): PatrolArtReceipt | null {
  return Object.hasOwn(receipts, key) ? (receipts[key] ?? null) : null
}
