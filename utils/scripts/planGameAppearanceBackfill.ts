// /utils/scripts/planGameAppearanceBackfill.ts
//
// Dry run for a GameAppearance backfill wave. Prints the links a wave would
// create, grouped by resource, or with --sql the migration SQL it compiles
// to. Reads nothing from a database and writes nothing.
//
//   npx tsx utils/scripts/planGameAppearanceBackfill.ts --wave zuzu
//   npx tsx utils/scripts/planGameAppearanceBackfill.ts --wave zuzu --sql
import {
  GAME_APPEARANCE_BACKFILL_WAVES,
  buildGameAppearanceBackfillSql,
  planBackfillWave,
  validateBackfillWave,
} from '../gameAppearanceBackfill'

const args = process.argv.slice(2)
const waveIndex = args.indexOf('--wave')
const waveKey = waveIndex >= 0 ? args[waveIndex + 1] : 'zuzu'
const wave = GAME_APPEARANCE_BACKFILL_WAVES.find((item) => item.key === waveKey)

if (!wave) {
  console.error(
    `Unknown wave "${waveKey}". Known: ${GAME_APPEARANCE_BACKFILL_WAVES.map((item) => item.key).join(', ')}`,
  )
  process.exit(1)
}

const problems = validateBackfillWave(wave)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

if (args.includes('--sql')) {
  process.stdout.write(buildGameAppearanceBackfillSql(wave))
} else {
  const rows = planBackfillWave(wave)
  console.log(`Wave ${wave.key}: ${wave.title}`)
  console.log(
    `${wave.targets.length} resources, ${rows.length} links, status ${wave.status}\n`,
  )
  for (const target of wave.targets) {
    const games = rows.filter((row) => row.id === target.id)
    console.log(
      `${target.label} (${target.entityType} ${target.id}, ${target.slug}): ${games.length}`,
    )
    for (const row of games) {
      console.log(`  - ${row.gameTitle} as ${row.role} [${row.gameEntityKey}]`)
    }
  }
}
