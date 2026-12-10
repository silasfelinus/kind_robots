/**
 * v6 balance harness. Simulation-only crew variants; the application rules
 * and saved matches are not changed. Use identical seeds and swapped seats
 * across each pairing. Ties divide one win between all winners.
 */
import {
  DEEPHEART_V6_COMPETITIVE_RULES as rules,
  deckRenown,
  type DelveCommand,
  type DelveState,
} from '../deepheart/deckbuilding/competitiveDelve'
import {
  v6Card,
  v6Deck,
  v6Delver,
  V6_PLAYABLE_FAMILIES,
} from '../deepheart/deckbuilding/v6Crew'
import {
  V6_STAPLES,
  V6_DECK_CAP,
  type CrewClass,
} from '../deepheart/deckbuilding/v6Catalog'
import { DELVE_TROPHIES } from '../deepheart/deckbuilding/delveCatalog'
import { deckSize } from '../deepheart/deckbuilding/deckEngine'

export const FORMATS = ['A', 'B', 'C', 'D'] as const
export type CrewFormat = (typeof FORMATS)[number]
export const STYLES = [
  'cpu',
  'biggest',
  'gear',
  'engine',
  'thin',
  'buyer',
  'random',
] as const
export type Playstyle = (typeof STYLES)[number]

const slots: Record<CrewFormat, Partial<Record<CrewClass, number>>> = {
  A: { muscle: 3, magic: 3, support: 3, wildcard: 3 },
  B: { muscle: 4, magic: 3, support: 3, wildcard: 2 },
  C: { muscle: 5, support: 5 },
  D: { muscle: 4, magic: 4, support: 4 },
}
const average = (n: number, d: number) => (d ? n / d : 0)
const cardValue = (id: string, resource: string) =>
  V6_PLAYABLE_FAMILIES.find((card) => card.id === id)
    ?.tiers[0].effects.filter((effect) => effect.resource === resource)
    .reduce((sum, effect) => sum + effect.amount, 0) ?? 0
const cost = (id: string) =>
  V6_PLAYABLE_FAMILIES.find((card) => card.id === id)?.cost ?? 0
const renown = (id: string) => v6Card(id)?.renown ?? 0
const idOf = (action: DelveCommand) => ('id' in action ? action.id : '')
const is = (action: DelveCommand, type: string) => action.type === type

/** Explicit research variants use the same private drafted offers and one
 * personal signature per retained delver. C is a v6 two-delver control,
 * not a replay of the older v5 economy; the old harness remains available. */
function installFormat(state: DelveState, format: CrewFormat, seed: number) {
  if (format === 'A') return
  state.players.forEach((player, index) => {
    const crew = (player.crew ?? []).filter(
      (id) => !!slots[format][v6Delver(id).crewClass],
    )
    const cards = crew.flatMap((id) => {
      const delver = v6Delver(id)
      return [
        ...Array.from(
          { length: slots[format][delver.crewClass]! - 1 },
          () => V6_STAPLES[delver.crewClass].id,
        ),
        delver.signature.id,
      ]
    })
    player.crew = crew
    player.hero = crew[0] ?? null
    player.deck = v6Deck.create(player.id, seed ^ ((index + 1) * 104729), cards)
  })
}
function choose(
  state: DelveState,
  actor: string,
  legal: DelveCommand[],
  style: Playstyle,
  random: () => number,
) {
  const view = rules.playerView(state, actor)
  if (state.draft || style === 'cpu') return rules.cpuChoice(view, legal)
  if (style === 'random') return legal[Math.floor(random() * legal.length)]!
  const own = view.own!
  const house = rules.cpuChoice(view, legal)
  const value = (action: DelveCommand): number => {
    const id = idOf(action)
    const card = own.collection.find((entry) => entry.id === id)
    const family = card?.family ?? id
    if (is(action, 'magic')) return 100 + renown(id)
    if (is(action, 'decline-magic')) return -0.5
    if (is(action, 'steal-gold')) return 40
    if (is(action, 'claim-monster'))
      return style === 'gear' ||
        style === 'buyer' ||
        state.round === 9 ||
        legal.some((move) => move.type === 'fight' && idOf(move) === id)
        ? -10
        : 0.5 +
            (view.monsters.find((enemy) => enemy.id === id)?.renown ?? 0) / 10
    if (is(action, 'play')) {
      // Prefer extra actions/draw before other plays, never disclose hands.
      return (
        50 + cardValue(family, 'actions') * 5 + cardValue(family, 'draw') * 3
      )
    }
    if (
      is(action, 'burn') ||
      is(action, 'trash') ||
      is(action, 'spell-trash')
    ) {
      if (
        !card ||
        renown(family) ||
        DELVE_TROPHIES.some((trophy) => trophy.id === family)
      )
        return -10
      const power = ['attack', 'guard', 'gold', 'draw'].reduce(
        (sum, resource) => sum + cardValue(family, resource),
        0,
      )
      if (is(action, 'burn'))
        return own.collection.length === V6_DECK_CAP && style !== 'gear'
          ? 70
          : -10
      // A noncombat specialist keeps its economy and retires unused weapons.
      if (style === 'gear') {
        if (v6Card(family)?.kind === 'coin') return -10
        return own.collection.length === V6_DECK_CAP &&
          v6Card(family)?.kind === 'weapon'
          ? 65 - power
          : -10
      }
      return (style === 'thin' || own.collection.length === V6_DECK_CAP) &&
        power <= 3
        ? 65 - power
        : -10
    }
    if (is(action, 'fight')) {
      if (style === 'buyer' || style === 'gear') return -10
      const target = view.monsters.find((monster) => monster.id === id)!
      if (id === 'king' && state.round < 9 && style !== 'biggest') {
        const mine = view.players.find((entry) => entry.id === actor)!.score
        const rival = Math.max(
          ...view.players
            .filter((entry) => entry.id !== actor)
            .map((entry) => entry.score),
        )
        if (mine + (target.renown ?? 0) < rival) return -10
      }
      return 30 + (style === 'biggest' ? target.hp : (target.renown ?? 0) * 4)
    }
    if (is(action, 'room')) {
      const room = view.rooms.find((entry) => entry.id === id)!
      const fee =
        'goldPerMissingGuard' in room
          ? Math.max(0, room.guard - own.guard) * room.goldPerMissingGuard
          : 0
      // Economic players should not routinely spend their shopping budget on rooms.
      return style === 'gear' || style === 'buyer' ? 25 - fee * 6 : 25 - fee * 2
    }
    if (is(action, 'evolve'))
      return style === 'thin' ? 24 + (card?.tier ?? 0) : 4
    if (is(action, 'buy')) {
      if (style === 'gear') {
        const coins = own.collection.filter(
          (entry) => v6Card(entry.family)?.kind === 'coin',
        ).length
        // Invest in income before pursuing the noncombat scoring route.
        if (v6Card(id)?.kind === 'coin' && state.round <= 4 && coins < 5)
          return (coins < 3 ? 40 : 15) + cardValue(id, 'gold')
        return renown(id) ? 20 + renown(id) * 4 : -10
      }
      if (style === 'thin') return cost(id) >= 5 ? 10 + cost(id) : -10
      if (style === 'engine' && state.round <= 4)
        return (
          8 +
          cardValue(id, 'draw') * 3 +
          cardValue(id, 'actions') * 3 +
          cardValue(id, 'gold') * 2 +
          cardValue(id, 'buys') * 3
        )
      return 10 + cost(id) + cardValue(id, 'attack') / 100
    }
    if (is(action, 'end')) return 0
    return action === house ? 0.1 : -1
  }
  return [...legal].sort((a, b) => value(b) - value(a))[0]!
}

export function simulateV6(
  format: CrewFormat,
  styles: readonly Playstyle[],
  seed: number,
) {
  let rng = seed | 0
  const random = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) | 0
    return (rng >>> 0) / 4294967296
  }
  let state = rules.create({
    id: 'sim-' + seed,
    game: rules.game,
    rulesVersion: rules.rulesVersion,
    contentVersion: rules.contentVersion,
    seed,
    seats: styles.map((_, index) => ({ id: 'p' + index, kind: 'cpu' })),
  })
  let moves = 0
  while (state.draft) {
    const actor = rules.activeSeats(state)[0]!
    const legal = [...rules.legalActions(state, actor)]
    state = rules.apply(
      state,
      actor,
      rules.cpuChoice(rules.playerView(state, actor), legal),
    )
    moves++
  }
  installFormat(state, format, seed)
  const starterSizes = state.players.map((player) => deckSize(player.deck!))
  const starterCrewSizes = state.players.map((player) => player.crew!.length)
  const firstBuy: (number | null)[] = styles.map(() => null)
  let deadAttack = 0
  let deadGold = 0
  for (const player of state.players) {
    const hand = player.deck!.zones.hand
    if (!hand.some((card) => cardValue(card.family, 'attack'))) deadAttack++
    if (!hand.some((card) => cardValue(card.family, 'gold'))) deadGold++
  }
  let turns = 0
  let deadFights = 0
  let meaningfulTurns = 0
  let fightOptions = 0
  let strategicOptions = 0
  // Nonexclusive evidence across every intermediate state of the turn,
  // then one exhaustive reason for each turn that never offered combat.
  let sawFront = false
  let sawAffordableBlockedByCap = false
  let sawRewardChoice = false
  const deadReasons = { deckCap: 0, resources: 0, noFront: 0, rewardChoice: 0 }
  const actionCounts: Partial<Record<DelveCommand['type'], number>> = {}
  let leader: string | null = null
  let leadChanges = 0
  while (!rules.terminalResult(state)) {
    if (++moves > 4000)
      throw new Error('Simulation failed to terminate: ' + format + '/' + seed)
    const actor = rules.activeSeats(state)[0]!
    const index = Number(actor.slice(1))
    const legal = [...rules.legalActions(state, actor)]
    if (!legal.length) throw new Error('No legal move.')
    const player = state.players[index]!
    const cards = player.deck!
    sawFront ||= state.monsters.length > 0 || state.rooms.length > 0
    sawRewardChoice ||= !!player.magicOffer?.length
    sawAffordableBlockedByCap ||=
      deckSize(cards) >= V6_DECK_CAP &&
      state.monsters.some(
        (target) =>
          cards.attack +
            (state.tacticsTuning
              ? Math.floor(cards.guard / (state.resourceTuning ? 1 : 2))
              : 0) >=
          target.hp +
            (state.monsterClaims?.[target.id] &&
            state.monsterClaims[target.id] !== actor
              ? 2
              : 0),
      )
    // Maximum offered choices across this turn, not an inflated count of
    // every intermediate action. Exclude routine play/end/draft commands.
    fightOptions = Math.max(
      fightOptions,
      legal.filter((move) => is(move, 'fight') || is(move, 'room')).length,
    )
    strategicOptions = Math.max(
      strategicOptions,
      legal.filter((move) =>
        [
          'fight',
          'room',
          'buy',
          'evolve',
          'burn',
          'trash',
          'spell-trash',
          'magic',
        ].includes(move.type),
      ).length,
    )
    const command = choose(state, actor, legal, styles[index]!, random)
    if (is(command, 'buy') && firstBuy[index] === null)
      firstBuy[index] = state.round
    actionCounts[command.type] = (actionCounts[command.type] ?? 0) + 1
    state = rules.apply(state, actor, command)
    if (is(command, 'end')) {
      turns++
      if (fightOptions === 0) {
        deadFights++
        if (sawAffordableBlockedByCap) deadReasons.deckCap++
        else if (!sawFront) deadReasons.noFront++
        else if (sawRewardChoice) deadReasons.rewardChoice++
        else deadReasons.resources++
      }
      sawFront = false
      sawAffordableBlockedByCap = false
      sawRewardChoice = false
      if (strategicOptions >= 2) meaningfulTurns++
      fightOptions = 0
      strategicOptions = 0
      const standings = state.players
        .map((player) => ({ id: player.id, renown: deckRenown(player.deck) }))
        .sort((a, b) => b.renown - a.renown)
      const next =
        standings[0]!.renown > standings[1]!.renown ? standings[0]!.id : null
      if (next && leader && leader !== next) leadChanges++
      if (next) leader = next
    }
  }
  const result = rules.terminalResult(state)!
  return {
    starterSizes,
    starterCrewSizes,
    firstBuy,
    deadAttack,
    deadGold,
    turns,
    deadFights,
    deadReasons,
    actionCounts,
    meaningfulTurns,
    leadChanges,
    moves,
    king: state.finalBossDefeated,
    round: state.round,
    finalDepth: state.depth,
    marginRatio: average(
      result.scores[0]!.score - result.scores[1]!.score,
      result.scores[0]!.score,
    ),
    winners: result.winners,
    scores: result.scores,
  }
}

export function runV6Playtest(format: CrewFormat, perPair: number) {
  if (!Number.isSafeInteger(perPair) || perPair < 2 || perPair % 2)
    throw new Error('Use a positive even match count per pairing.')
  const totals = Object.fromEntries(
    STYLES.map((style) => [style, { wins: 0, matches: 0, renown: 0 }]),
  ) as Record<Playstyle, { wins: number; matches: number; renown: number }>
  const deadReasons = { deckCap: 0, resources: 0, noFront: 0, rewardChoice: 0 }
  const actionCounts: Partial<Record<DelveCommand['type'], number>> = {}
  const pairings: {
    styles: Playstyle[]
    matches: number
    wins: number[]
    kingRate: number
    deadFightRate: number
    meanMarginRatio: number
    turns: number
    deadFights: number
    leadChanges: number
    meaningfulTurns: number
  }[] = []
  let matches = 0,
    leadChanges = 0,
    king = 0,
    turns = 0,
    deadFights = 0,
    meaningful = 0,
    deadAttack = 0,
    deadGold = 0,
    firstBuy = 0,
    bought = 0,
    margins = 0,
    reachedDepthTwo = 0,
    reachedDepthThree = 0
  for (let a = 0; a < STYLES.length; a++) {
    for (let b = a + 1; b < STYLES.length; b++) {
      const pairStyles = [STYLES[a]!, STYLES[b]!]
      const pairWins = [0, 0]
      let pairKing = 0,
        pairTurns = 0,
        pairDead = 0,
        pairMargins = 0,
        pairLeadChanges = 0,
        pairMeaningful = 0
      for (let n = 0; n < perPair; n++) {
        const names =
          n % 2 ? [STYLES[b]!, STYLES[a]!] : [STYLES[a]!, STYLES[b]!]
        const result = simulateV6(format, names, 1000 + Math.floor(n / 2) * 31)
        matches++
        king += Number(result.king)
        reachedDepthTwo += Number(result.finalDepth >= 2)
        reachedDepthThree += Number(result.finalDepth >= 3)
        leadChanges += result.leadChanges
        turns += result.turns
        deadFights += result.deadFights
        for (const key of Object.keys(
          deadReasons,
        ) as (keyof typeof deadReasons)[])
          deadReasons[key] += result.deadReasons[key]
        for (const key of Object.keys(
          result.actionCounts,
        ) as DelveCommand['type'][])
          actionCounts[key] =
            (actionCounts[key] ?? 0) + (result.actionCounts[key] ?? 0)
        pairKing += Number(result.king)
        pairTurns += result.turns
        pairDead += result.deadFights
        pairMargins += result.marginRatio
        pairLeadChanges += result.leadChanges
        pairMeaningful += result.meaningfulTurns
        meaningful += result.meaningfulTurns
        deadAttack += result.deadAttack
        deadGold += result.deadGold
        margins += result.marginRatio
        for (const value of result.firstBuy)
          if (value !== null) {
            bought++
            firstBuy += value
          }
        names.forEach((name, index) => {
          const row = totals[name]
          row.matches++
          const id = 'p' + index
          if (result.winners.includes(id)) {
            const share = 1 / result.winners.length
            row.wins += share
            pairWins[pairStyles.indexOf(name)]! += share
          }
          row.renown += result.scores.find((score) => score.id === id)!.score
        })
      }
      pairings.push({
        styles: pairStyles,
        matches: perPair,
        wins: pairWins,
        kingRate: average(pairKing, perPair),
        deadFightRate: average(pairDead, pairTurns),
        meanMarginRatio: average(pairMargins, perPair),
        turns: pairTurns,
        deadFights: pairDead,
        leadChanges: pairLeadChanges,
        meaningfulTurns: pairMeaningful,
      })
    }
  }
  const styles = STYLES.map((style) => ({
    style,
    winRate: average(totals[style].wins, totals[style].matches),
    meanRenown: average(totals[style].renown, totals[style].matches),
  })).sort((a, b) => b.winRate - a.winRate)
  const metrics = {
    maximumWinRate: styles[0]!.winRate,
    biggestNotBest:
      styles.find((row) => row.style === 'biggest')!.winRate <
      styles[0]!.winRate,
    gearWinRate: styles.find((row) => row.style === 'gear')!.winRate,
    leadChanges: average(leadChanges, matches),
    meanMarginRatio: average(margins, matches),
    deadFightRate: average(deadFights, turns),
    meaningfulTurnRate: average(meaningful, turns),
    kingRate: average(king, matches),
    reachedDepthTwoRate: average(reachedDepthTwo, matches),
    reachedDepthThreeRate: average(reachedDepthThree, matches),
    openingNoAttack: average(deadAttack, matches * 2),
    openingNoGold: average(deadGold, matches * 2),
    firstBuyRound: bought ? average(firstBuy, bought) : null,
    neverBought: 1 - average(bought, matches * 2),
  }
  // Supplemental analysis only: preserve the original seven-style
  // acceptance population and every original target.
  const competitivePairs = pairings.filter((pair) =>
    pair.styles.every((style) => style !== 'buyer' && style !== 'random'),
  )
  const competitiveMatches = competitivePairs.reduce(
    (sum, pair) => sum + pair.matches,
    0,
  )
  const competitiveTurns = competitivePairs.reduce(
    (sum, pair) => sum + pair.turns,
    0,
  )
  const competitiveStyles = STYLES.filter(
    (style) => style !== 'buyer' && style !== 'random',
  )
    .map((style) => {
      const relevant = competitivePairs.filter((pair) =>
        pair.styles.includes(style),
      )
      const games = relevant.reduce((sum, pair) => sum + pair.matches, 0)
      const wins = relevant.reduce(
        (sum, pair) => sum + pair.wins[pair.styles.indexOf(style)]!,
        0,
      )
      return { style, matches: games, wins, winRate: average(wins, games) }
    })
    .sort((a, b) => b.winRate - a.winRate)
  const competitive = {
    excludedControls: ['buyer', 'random'],
    matches: competitiveMatches,
    turns: competitiveTurns,
    styles: competitiveStyles,
    maximumWinRate: competitiveStyles[0]!.winRate,
    gearWinRate: competitiveStyles.find((row) => row.style === 'gear')!.winRate,
    kingRate: average(
      competitivePairs.reduce(
        (sum, pair) => sum + pair.kingRate * pair.matches,
        0,
      ),
      competitiveMatches,
    ),
    meanMarginRatio: average(
      competitivePairs.reduce(
        (sum, pair) => sum + pair.meanMarginRatio * pair.matches,
        0,
      ),
      competitiveMatches,
    ),
    deadFightRate: average(
      competitivePairs.reduce((sum, pair) => sum + pair.deadFights, 0),
      competitiveTurns,
    ),
    leadChanges: average(
      competitivePairs.reduce((sum, pair) => sum + pair.leadChanges, 0),
      competitiveMatches,
    ),
    meaningfulTurnRate: average(
      competitivePairs.reduce((sum, pair) => sum + pair.meaningfulTurns, 0),
      competitiveTurns,
    ),
  }
  return {
    format,
    matches,
    styles,
    metrics,
    targets: {
      maximumWinRate: metrics.maximumWinRate <= 0.6,
      biggestNotBest: metrics.biggestNotBest,
      gearWinRate: metrics.gearWinRate >= 0.3,
      leadChanges: metrics.leadChanges >= 1.5,
      meanMarginRatio: metrics.meanMarginRatio < 0.25,
      deadFightRate: metrics.deadFightRate < 0.15,
      meaningfulTurnRate: metrics.meaningfulTurnRate >= 0.7,
      kingRate: metrics.kingRate >= 0.5 && metrics.kingRate <= 0.7,
    },
    diagnostics: {
      turns,
      deadFights,
      deadReasons,
      actionCounts,
      pairings,
      competitive,
    },
  }
}
