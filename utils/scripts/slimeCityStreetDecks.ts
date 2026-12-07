// Slime City street decks: CPU-vs-CPU sweep of each street deck's seeded deals
// against the six crew starters. Diagnostic; it picks STREET_DEALS.
// Run: npx tsx utils/scripts/slimeCityStreetDecks.ts [seeds] [deals] [crew]
//      [seed offset] [picked]  (held-out check: 20 0 '' 1000 picked)
import {
  applyClashCommand,
  chooseClashCpu,
  clashDeck,
  createClash,
} from '../slimeCity/clash'
import {
  CPU_ARCHETYPES,
  STREET_DEALS,
  cpuDeckShape,
  streetDeck,
} from '../slimeCity/cpuOpponents'
import { TEAMS, type TeamId } from '../slimeCity/prototypes'

const seeds = Number(process.argv[2] ?? 6)
const deals = Number(process.argv[3] ?? 5)
const only = (process.argv[4] || undefined) as TeamId | undefined
/** Seed offset, for a held-out check of the picked deals. */
const offset = Number(process.argv[5] ?? 0)
/** Sweep only the deals STREET_DEALS picked. */
const picked = process.argv[6] === 'picked'

/** Points for `cards` (as `team`) against every other crew's starter. */
function rate(team: TeamId, cards: string[]): number {
  let points = 0
  let games = 0
  for (const foe of TEAMS) {
    if (foe.id === team) continue
    for (let seed = 1; seed <= seeds; seed++)
      for (const seat of [0, 1]) {
        const mine = { team, cards }
        const theirs = { team: foe.id, cards: clashDeck(foe.id) }
        const [a, b] = seat ? [theirs, mine] : [mine, theirs]
        let s = createClash(a.team, b.team, (seed + offset) * 7 + seat, {
          decks: { player: a.cards, enemy: b.cards },
        })
        for (let i = 0; !s.victor && i < 600; i++)
          s = applyClashCommand(s, chooseClashCpu(s, s.active))
        games++
        const mineSide = seat ? 'enemy' : 'player'
        if (s.victor === mineSide) points++
        else if (s.victor !== 'player' && s.victor !== 'enemy') points += 0.5
      }
  }
  return points / games
}

for (const team of TEAMS.filter((t) => !only || t.id === only))
  for (const archetype of CPU_ARCHETYPES) {
    const salts = picked
      ? [STREET_DEALS[team.id + ':' + archetype.id] ?? 0]
      : Array.from({ length: deals }, (_, salt) => salt)
    const tried = salts.map((salt) => {
      const cards = streetDeck(team.id, archetype, salt)
      return { salt, rate: rate(team.id, cards), shape: cpuDeckShape(cards) }
    })
    const best = tried.reduce((a, b) =>
      Math.abs(b.rate - 0.5) < Math.abs(a.rate - 0.5) ? b : a,
    )
    console.log(
      JSON.stringify({
        key: team.id + ':' + archetype.id,
        best: best.salt,
        rate: Math.round(best.rate * 1000) / 10,
        tried: tried.map((t) => Math.round(t.rate * 100)),
      }),
    )
  }
