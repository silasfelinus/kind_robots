// /utils/characterPortraits.ts
//
// Portraits of public Characters that no game's art map carries, by the slug
// of the Character. Every picture in FOUND_PORTRAITS was looked at first.
// Pictures come from Conductor's art ledgers
// (projects/kind-robots/art/CHARACTER-PORTRAITS-*.yaml and, for Prom of Doom,
// projects/every-villain-tactics/art and projects/comet-city-academy/art).

/** Finished paintings still to be looked at. They are made public, so that
 * they can be seen, and are given to nobody. */
export const PORTRAITS_TO_LOOK_AT: Readonly<Record<string, number>> = {
  'comet-city-henchman-ash-invoice': 283400,
  'comet-city-henchman-nell-no-air': 283404,
  'comet-city-henchman-foreman-thumpkin': 277789,
  'comet-city-henchman-deputy-plink': 283415,
  'comet-city-henchman-ticky-tuesday': 283419,
  'comet-city-henchman-dot-matrix': 283423,
  'comet-city-henchman-sponsor-moth': 283427,
  'comet-city-henchman-sparkplug': 284297,
  'comet-city-henchman-wingnut-9': 284301,
  'comet-city-henchman-stampy': 284304,
  'comet-city-henchman-buoy-wonder': 284308,
  'comet-city-henchman-goldie-split': 284312,
  'comet-city-henchman-professor-croakbottom': 284316,
  'comet-city-henchman-clause-nine': 284293,
  'comet-city-henchman-replay-ray': 284320,
  'comet-city-henchman-mother-ember': 283538,
  'comet-city-henchman-dewey-storm': 283542,
  'comet-city-henchman-miss-hemlock-stitch': 283546,
  'comet-city-henchman-silver-sip': 283550,
  'comet-city-henchman-sister-ding': 283554,
  'comet-city-henchman-eleven': 283558,
  'comet-city-henchman-auntie-hem': 283562,
  'comet-city-henchman-velvet-glove': 283566,
  'comet-city-madame-afterparty': 277798,
  'comet-city-the-asterisk': 277801,
  'comet-city-coach-event-horizon': 277804,
  'comet-city-choir-of-one': 277807,
  'comet-city-pledgebreaker': 277810,
  'comet-city-miss-reflection': 277813,
  'comet-city-standing-ovation': 277816,
  'comet-city-lady-hemline': 277819,
}

export const FOUND_PORTRAITS: Readonly<Record<string, number>> = {}

/** Characters that get no portrait of any kind: Mara's designs wait for a
 * review (utils/ecotone/reviewHold.ts). */
export const CHARACTER_PORTRAITS_HELD: ReadonlySet<string> = new Set([
  'ecotone-mara',
])

/** Public characters made before this day are drawn from written prompts in
 * Conductor and looked at one by one, so nothing draws them by itself. */
export const PORTRAITS_BY_HAND_BEFORE = new Date('2026-12-29T07:00:00Z')
