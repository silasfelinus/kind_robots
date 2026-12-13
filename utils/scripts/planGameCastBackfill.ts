// /utils/scripts/planGameCastBackfill.ts
//
// Dry run for a cast backfill wave (utils/gameCastBackfill). Prints what the
// wave holds, by role, and each character's match rules, or with --sql the
// migration SQL it compiles to. Reads nothing from a database and writes
// nothing: which rows are reused and which are created is decided by the SQL
// on deploy, against the live table.
//
//   npx tsx utils/scripts/planGameCastBackfill.ts                 # every wave
//   npx tsx utils/scripts/planGameCastBackfill.ts --wave space-couch --list
//   npx tsx utils/scripts/planGameCastBackfill.ts --wave space-couch --sql
import {
  buildCastWaveSql,
  summarizeCastWave,
  validateCastWave,
} from '../gameCastBackfill'
import { CAST_WAVES } from '../gameCastBackfill/waves'

const args = process.argv.slice(2)
const waveIndex = args.indexOf('--wave')
const waveKey = waveIndex >= 0 ? args[waveIndex + 1] : undefined
const waves = waveKey
  ? CAST_WAVES.filter((item) => item.key === waveKey)
  : CAST_WAVES

if (!waves.length) {
  console.error(
    `Unknown wave "${waveKey}". Known: ${CAST_WAVES.map((item) => item.key).join(', ')}`,
  )
  process.exit(1)
}

let failed = false
for (const wave of waves) {
  const problems = validateCastWave(wave)
  if (problems.length) {
    console.error(problems.join('\n'))
    failed = true
  }
}
if (failed) process.exit(1)

if (args.includes('--sql')) {
  if (waves.length !== 1) {
    console.error('--sql needs --wave')
    process.exit(1)
  }
  process.stdout.write(buildCastWaveSql(waves[0]!))
} else {
  for (const wave of waves) {
    const summary = summarizeCastWave(wave)
    console.log(`Wave ${summary.wave}: ${wave.title}`)
    console.log(
      `  ${summary.total} characters for ${summary.game}: ${Object.entries(
        summary.byRole,
      )
        .map(([role, count]) => `${count} ${role}`)
        .join(', ')}`,
    )
    console.log(
      `  ${summary.pinned} pinned to a known row (${summary.linkOnly} canon, link only), ${summary.withReuseSlugs} with a known slug, ${summary.secret} hidden, ${summary.withArt} with game art, ${summary.linkedElsewhere} also linked in another game`,
    )
    if (args.includes('--list')) {
      for (const character of wave.characters) {
        const rules = [
          character.pin && `id ${character.pin.id}+${character.pin.slug}`,
          ...(character.reuseSlugs ?? []).map((slug) => `slug ${slug}`),
          `slug ${character.slug}`,
          character.matchByName && 'unique name',
        ]
          .filter(Boolean)
          .join(' > ')
        console.log(
          `  - ${character.name} [${character.role}/${character.key}] ${rules}`,
        )
      }
    }
    console.log('')
  }
}
