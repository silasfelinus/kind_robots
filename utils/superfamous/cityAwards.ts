import type { SfCityGame } from './cityGame'
import type { SfActivityId } from './locations'
import { sfShuffleContent } from './draftContent'

const wins = (game: SfCityGame, seat: number, lane?: SfActivityId) =>
  game.news
    .flatMap((edition) => edition.results)
    .filter(
      (result) =>
        result.seat === seat &&
        result.ordinary &&
        (!lane || result.lane === lane),
    )

interface SfAwardDefinition {
  id: string
  title: string
  text: string
  renown: number
  metric: (game: SfCityGame, seat: number) => number
}

// Positive, uniquely leading metrics only. Ties and empty categories award
// nothing; unused Credits are deliberately not a scoring resource.
export const SF_CITY_AWARDS = [
  {
    id: 'front-page',
    title: 'Front Page',
    text: 'Most ordinary activity rewards earned',
    renown: 3,
    metric: (game, seat) => wins(game, seat).length,
  },
  {
    id: 'civic-defender',
    title: 'Civic Defender',
    text: 'Most threat tokens cleared',
    renown: 3,
    metric: (game, seat) =>
      game.news
        .flatMap((edition) => edition.results)
        .filter((result) => result.seat === seat)
        .reduce((total, result) => total + result.cleared, 0),
  },
  {
    id: 'paragon',
    title: 'Paragon',
    text: 'Highest positive morality',
    renown: 2,
    metric: (game, seat) => game.match.seats[seat]!.morality,
  },
  {
    id: 'notorious',
    title: 'Notorious',
    text: 'Lowest negative morality',
    renown: 2,
    metric: (game, seat) => -game.match.seats[seat]!.morality,
  },
  {
    id: 'antihero',
    title: 'Shades of Gray',
    text: 'Closest to neutral within one point, with an activity reward',
    renown: 3,
    metric: (game, seat) =>
      wins(game, seat).length
        ? 2 - Math.abs(game.match.seats[seat]!.morality)
        : 0,
  },
  {
    id: 'night-watch',
    title: 'Night Watch',
    text: 'Most Night Patrol rewards',
    renown: 2,
    metric: (game, seat) => wins(game, seat, 'patrol').length,
  },
  {
    id: 'breakthrough',
    title: 'Patent Pending',
    text: 'Most Research & Development rewards',
    renown: 2,
    metric: (game, seat) => wins(game, seat, 'research').length,
  },
  {
    id: 'arcane',
    title: 'Beyond the Veil',
    text: 'Most Explore the Unknown rewards',
    renown: 2,
    metric: (game, seat) => wins(game, seat, 'unknown').length,
  },
  {
    id: 'networker',
    title: 'Everybody Knows Your Name',
    text: 'Most Social Networking rewards',
    renown: 2,
    metric: (game, seat) => wins(game, seat, 'networking').length,
  },
  {
    id: 'montage',
    title: 'Training Montage MVP',
    text: 'Most Training Montage rewards',
    renown: 2,
    metric: (game, seat) => wins(game, seat, 'training').length,
  },
  {
    id: 'versatility',
    title: 'Triple Threat',
    text: 'Rewards earned at the most distinct locations',
    renown: 3,
    metric: (game, seat) =>
      new Set(wins(game, seat).map((result) => result.lane)).size,
  },
  {
    id: 'entourage',
    title: 'Best Supporting Cast',
    text: 'Most invested relationship points',
    renown: 2,
    metric: (game, seat) =>
      Object.values(game.match.cast.roles[seat] ?? {}).reduce(
        (total, role) => total + role.points,
        0,
      ),
  },
] as const satisfies readonly SfAwardDefinition[]

export type SfCityAwardId = (typeof SF_CITY_AWARDS)[number]['id']

export interface SfCityAwardResult {
  id: SfCityAwardId
  seat: number | null
  value: number
  renown: number
}

export function sfDrawCityAwards(seed: number): SfCityAwardId[] {
  // Independent seeded stream: revealing objectives never consumes a draw
  // from the encounter, NPC, villain or showdown RNG.
  let rng = (seed ^ 0x61776172) >>> 0
  return sfShuffleContent(
    SF_CITY_AWARDS.map((award) => award.id),
    () => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
      return rng / 4294967296
    },
  ).slice(0, 3) as SfCityAwardId[]
}

function definition(id: SfCityAwardId) {
  return SF_CITY_AWARDS.find((award) => award.id === id)!
}

export function sfScoreCityAwards(game: SfCityGame): SfCityAwardResult[] {
  if (game.match.phase !== 'done') return []
  return game.awards.map((id) => {
    const award = definition(id)
    const values = game.match.seats.map((_, seat) => award.metric(game, seat))
    const value = Math.max(0, ...values)
    const leaders = values.flatMap((score, seat) =>
      score === value && value > 0 ? [seat] : [],
    )
    const seat = leaders.length === 1 ? leaders[0]! : null
    return { id, seat, value, renown: seat === null ? 0 : award.renown }
  })
}

export function sfCityAwardView(game: SfCityGame) {
  return game.awards.map((id) => {
    const { title, text, renown } = definition(id)
    const result = game.awardResults.find((entry) => entry.id === id)
    return { id, title, text, renown, result: result ? { ...result } : null }
  })
}
