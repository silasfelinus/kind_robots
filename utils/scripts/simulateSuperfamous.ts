// Run from the repository root: npx tsx utils/scripts/simulateSuperfamous.ts
// Optional arguments: games-per-four-seat-variant, variant ID or all.
// Third argument: content edition (1 = original, 2 = expanded, 3 = awards, 4 = romance, 5 = boss schemes, 6 = henchmen, 7 = moral encounters, 8 = Doom events, 9 = recent finale).
// Fourth argument: policy (experiment, easy, normal, hard, mixed); fifth: start seed; sixth: original/tuned/competitive/balanced.
// Two/three-seat runs use a tenth of the four-seat sample (at least one).
import {
  SF_EXPERIMENT_VARIANTS,
  sfRunExperiment,
  sfExperimentSummary,
} from '../superfamous/simulation'

const games = Number(process.argv[2] ?? 10000)
const requested = process.argv[3] ?? 'all'
const edition = Number(process.argv[4] ?? 8)
const policy = process.argv[5] ?? 'experiment'
if (
  policy !== 'experiment' &&
  policy !== 'easy' &&
  policy !== 'normal' &&
  policy !== 'hard' &&
  policy !== 'mixed'
)
  throw new Error('Unknown CPU policy: ' + policy)
const startSeed = Number(process.argv[6] ?? 1)
const revision = process.argv[7] ?? 'balanced'
if (
  revision !== 'original' &&
  revision !== 'tuned' &&
  revision !== 'competitive' &&
  revision !== 'balanced'
)
  throw new Error('Unknown CPU revision: ' + revision)
if (
  edition !== 1 &&
  edition !== 2 &&
  edition !== 3 &&
  edition !== 4 &&
  edition !== 5 &&
  edition !== 6 &&
  edition !== 7 &&
  edition !== 8 &&
  edition !== 9
)
  throw new Error('Unknown edition: ' + edition)
const variants = SF_EXPERIMENT_VARIANTS.filter(
  (variant) => requested === 'all' || variant.id === requested,
)
if (!variants.length) throw new Error('Unknown variant: ' + requested)
for (const variant of variants) {
  for (const seats of [2, 3, 4] as const) {
    const count = seats === 4 ? games : Math.max(1, Math.floor(games / 10))
    const result = sfRunExperiment(
      count,
      seats,
      variant.rules,
      startSeed,
      edition,
      policy,
      revision,
    )
    console.log(
      JSON.stringify({
        variant: variant.id,
        raw: result,
        summary: sfExperimentSummary(result),
      }),
    )
  }
}
