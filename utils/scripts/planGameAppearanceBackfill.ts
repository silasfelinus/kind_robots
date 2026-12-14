// /utils/scripts/planGameAppearanceBackfill.ts
//
// Dry run for a GameAppearance backfill wave. Prints the links a wave would
// create, grouped by resource, or with --sql the migration SQL it compiles
// to. Reads nothing from a database and writes nothing.
//
//   npx tsx utils/scripts/planGameAppearanceBackfill.ts --wave zuzu
//   npx tsx utils/scripts/planGameAppearanceBackfill.ts --wave zuzu --sql
//   npx tsx utils/scripts/planGameAppearanceBackfill.ts --entries zuzu-cast-entries [--sql]
//   npx tsx utils/scripts/planGameAppearanceBackfill.ts --publish zuzu-cast-entries-public --sql
//
// --entries plans a wave of new Character entries (utils/gameCharacterEntries.ts):
// the private rows it would create and the game links each one gets.
import {
  GAME_CHARACTER_ENTRY_WAVES,
  GAME_CHARACTER_PUBLISH_STEPS,
  buildGameCharacterEntriesSql,
  buildGameCharacterPublishSql,
  validateGameCharacterEntryWave,
} from '../gameCharacterEntries'
import {
  GAME_APPEARANCE_BACKFILL_WAVES,
  buildGameAppearanceBackfillSql,
  planBackfillWave,
  validateBackfillWave,
} from '../gameAppearanceBackfill'

const args = process.argv.slice(2)

const publishIndex = args.indexOf('--publish')
if (publishIndex >= 0) {
  const publishKey = args[publishIndex + 1]
  const step = GAME_CHARACTER_PUBLISH_STEPS.find(
    (item) => item.key === publishKey,
  )
  if (!step) {
    console.error(
      `Unknown publishing step "${publishKey}". Known: ${GAME_CHARACTER_PUBLISH_STEPS.map((item) => item.key).join(', ')}`,
    )
    process.exit(1)
  }
  process.stdout.write(buildGameCharacterPublishSql(step))
  process.exit(0)
}

const entriesIndex = args.indexOf('--entries')
if (entriesIndex >= 0) {
  const entriesKey = args[entriesIndex + 1]
  const entryWave = GAME_CHARACTER_ENTRY_WAVES.find(
    (item) => item.key === entriesKey,
  )
  if (!entryWave) {
    console.error(
      `Unknown entry wave "${entriesKey}". Known: ${GAME_CHARACTER_ENTRY_WAVES.map((item) => item.key).join(', ')}`,
    )
    process.exit(1)
  }
  const entryProblems = validateGameCharacterEntryWave(entryWave)
  if (entryProblems.length) {
    console.error(entryProblems.join('\n'))
    process.exit(1)
  }
  if (args.includes('--sql')) {
    process.stdout.write(buildGameCharacterEntriesSql(entryWave))
  } else {
    const links = entryWave.entries.reduce(
      (total, entry) => total + entry.links.length,
      0,
    )
    console.log(`Entry wave ${entryWave.key}: ${entryWave.title}`)
    console.log(
      `${entryWave.entries.length} private Characters (owner ${entryWave.ownerUserId}), ${links} links, status ${entryWave.status}\n`,
    )
    for (const entry of entryWave.entries) {
      console.log(`${entry.name} (${entry.slug}, ${entry.species})`)
      for (const link of entry.links) {
        console.log(
          `  - ${link.gameKey} as ${link.role} [${link.gameEntityKey}]`,
        )
      }
    }
  }
  process.exit(0)
}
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
