// Measured Save the Plumber route times, for the Gen-2 "record measured
// first-clear time" acceptance line. Each stage is played by the predictive
// autopilot from a cold start, one fixed 60 Hz tick at a time (TICK_MS), until
// it reaches the goal. That is an expert-route floor, not a human first clear:
// the autopilot skips optional rooms, secrets and Wildwater, rides piers as
// fixed decks and never hesitates. Compare it with the beat sheet target
// rather than reading it as the first-clear time itself.
//
//   npx tsx utils/scripts/reportSavePlumberClearTimes.ts          # all stages
//   npx tsx utils/scripts/reportSavePlumberClearTimes.ts 2-1 2-2  # some
//   npx tsx utils/scripts/reportSavePlumberClearTimes.ts --json
import { TICK_MS } from '../arcade/loop'
import { CAMPAIGN, TILE } from '../arcade/games/savePlumberLevels'
import { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'

export interface ClearTime {
  code: string
  name: string
  cols: number
  ticks: number
  seconds: number
  deaths: number
  cleared: boolean
}

const LIMIT_TICKS = 60 * 600

export function measureClearTime(index: number): ClearTime {
  const def = CAMPAIGN[index]!
  const game = createSavePlumberPreview(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { stage: index, autopilot: true },
  )
  const input = emptyInput()
  let ticks = 0
  let deaths = 0
  let furthestX = game.hero.x
  const deathPositions = new Map<string, number>()
  while (!game.cleared.length && ticks < LIMIT_TICKS) {
    const before = game.mode
    const { x, y } = game.hero
    game.update(input)
    furthestX = Math.max(furthestX, game.hero.x)
    if (game.mode === 'dying' && before !== 'dying') {
      deaths++
      const position = `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`
      deathPositions.set(position, (deathPositions.get(position) ?? 0) + 1)
    }
    ticks++
  }
  if (!game.cleared.includes(def.code) || deaths > 0) {
    console.error(
      `${def.code} replay: furthest column ${Math.floor(furthestX / TILE)}, ` +
        `final column ${Math.floor(game.hero.x / TILE)}, mode ${game.mode}; ` +
        `death tiles: ${JSON.stringify(Object.fromEntries(deathPositions))}`,
    )
  }
  return {
    code: def.code,
    name: def.name,
    cols: def.rows[0]!.length,
    ticks,
    seconds: Math.round((ticks * TICK_MS) / 100) / 10,
    deaths,
    cleared: game.cleared.includes(def.code),
  }
}

const isMain = process.argv[1]?.endsWith('reportSavePlumberClearTimes.ts')
if (isMain) {
  const args = process.argv.slice(2)
  const json = args.includes('--json')
  const codes = args.filter((arg) => !arg.startsWith('--'))
  const indexes = CAMPAIGN.map((_, index) => index).filter(
    (index) => !codes.length || codes.includes(CAMPAIGN[index]!.code),
  )
  if (codes.length && indexes.length !== codes.length) {
    console.error(`Unknown stage code in: ${codes.join(', ')}`)
    process.exit(2)
  }
  const rows = indexes.map(measureClearTime)
  if (json) console.log(JSON.stringify(rows, null, 2))
  else
    for (const row of rows)
      console.log(
        `${row.code.padEnd(5)} ${row.name.padEnd(26)} ${String(row.seconds).padStart(6)}s  ` +
          `${row.cols} cols  deaths ${row.deaths}${row.cleared ? '' : '  NOT CLEARED'}`,
      )
  if (rows.some((row) => !row.cleared)) process.exit(1)
}
