// Each new Clash match has one general power per side. Historical Alliance
// transcripts retain both powers through their issued rules version.
// Overcharge remains available at half boss life or five filled alleys.
import type { TeamId } from './prototypes'

/** What a faction power needs pointed at it. */
export type PowerTarget = 'own' | 'enemy' | 'none'
export interface FactionPower {
  team: TeamId
  name: string
  blurb: string
  /** Rules text: exactly what the code in clash.ts does. */
  text: string
  target: PowerTarget
  symbol: string
  /** The effect's number: [normal, overcharged]. */
  amount: readonly [number, number]
  /** What changes when it fires overcharged. */
  overcharge: string
}

/**
 * One faction power per crew, usable once per match during your own card-play
 * phase. It does not spend a card play.
 */
export const FACTION_POWERS: Record<TeamId, FactionPower> = {
  catgirls: {
    team: 'catgirls',
    name: 'NINE LIVES',
    blurb: 'Escaped lab cats with claws and second chances.',
    // +2/+3 until slime-city/t-058 (2026-11-11 PT): Catgirls were the low crew
    // in the constructed field (0.433-0.463 on seed families 0-3).
    text: 'Before the first strike, heal and unstun every fighter on your board, grant +3 power this round, and let new recruits strike. Play your fighters first.',
    target: 'none',
    symbol: '🐾',
    amount: [3, 4],
    overcharge: '+4 power instead of +3.',
  },
  bloodfairies: {
    team: 'bloodfairies',
    name: 'MOSH PIT',
    blurb: 'Punk bloodfairies who turn chaos into music.',
    text: 'Every fighter you have gains +3 power until the round ends.',
    target: 'none',
    symbol: '🦇',
    amount: [3, 5],
    overcharge: '+5 power instead of +3.',
  },
  ironjaw: {
    team: 'ironjaw',
    name: 'UNION WALL',
    blurb: 'Chrome-jawed lizards who stand together.',
    text: 'Every fighter you have gains +2 armor until your next turn.',
    target: 'none',
    symbol: '🛡',
    amount: [2, 4],
    overcharge: '+4 armor instead of +2.',
  },
  riot: {
    team: 'riot',
    name: 'FUSE BOX',
    blurb: 'Glam anarchists with an explosive finale.',
    text: 'Deal 3 damage to every rival fighter.',
    target: 'none',
    symbol: '💥',
    amount: [3, 4],
    overcharge: '4 damage instead of 3.',
  },
  undertow: {
    team: 'undertow',
    name: 'SEWER SNIPE',
    blurb: 'Silent hunters beneath the streets.',
    text: 'Deal 5 damage to a rival fighter, ignoring armor, and stun it.',
    target: 'enemy',
    symbol: '🎯',
    amount: [5, 8],
    overcharge: '8 damage instead of 5.',
  },
  exchange: {
    team: 'exchange',
    name: 'CALL IN THE DEBT',
    blurb: 'Occult brokers who never forget a debt.',
    // 5/8 until slime-city/t-057 (2026-11-11 PT): Exchange scored 0.59-0.61
    // across the constructed field in five seed families. 4/7 holds it at
    // 0.55-0.57 on four held-out families, starters 47.5% -> 45.8%.
    text: 'The rival boss loses 4 life and your boss gains 4 (up to its maximum).',
    target: 'none',
    symbol: '💰',
    amount: [4, 7],
    overcharge: 'Drains 7 instead of 4.',
  },
}

export function factionPower(team: TeamId): FactionPower {
  return FACTION_POWERS[team]
}

/**
 * Silas, 2026-12-07 PT: "Meat market players should have a checkbox to
 * remember and auto triggering their faction power when eligible for
 * overdrive." Only a power worth the same whenever it fires offers it: the
 * Exchange drain. Nine Lives, Mosh Pit, Union Wall and Fuse Box want the
 * right board, and Sewer Snipe needs a target.
 */
export const AUTO_POWER_TEAMS: ReadonlySet<TeamId> = new Set<TeamId>([
  'exchange',
])

/** When a power fires bigger. */
export const OVERCHARGE_RULE =
  'OVERCHARGED while your boss is at half life or less, or a fighter holds every one of your five alleys.'
