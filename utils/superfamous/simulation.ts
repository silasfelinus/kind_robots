import {
  sfCityAdvance,
  sfCityCommand,
  sfCityCpuCommand,
  sfCityResolve,
  sfCityStartingStats,
  sfCityView,
  sfNewCityGame,
  type SfCityCommand,
  type SfCityView,
} from './cityGame'
import {
  SF_DRAFT_STATS,
  SF_DRAFT_STAT_CAP,
  type SfDraftRules,
  type SfDraftSeat,
} from './draftMatch'
import { sfEncounterCard, type SfContentEdition } from './draftContent'
import {
  SF_CPU_DIFFICULTIES,
  sfLiveOpponentCommand,
  type SfCpuDifficulty,
  type SfCpuRevision,
} from './cityCpu'
import {
  SF_ACTIVITY_BOARD,
  SF_OCCUPIED_AT,
  type SfDraftStat,
} from './locations'
import { sfStarterDeal, sfHandCandidates } from './starter'

export type SfSimulationPolicy = 'experiment' | 'mixed' | SfCpuDifficulty

export const SF_BOT_STYLES = [
  'specialist',
  'generalist',
  'engine-builder',
  'fame-rusher',
  'villain-hunter',
] as const
export type SfBotStyle = (typeof SF_BOT_STYLES)[number]

export const SF_EXPERIMENT_VARIANTS = [
  { id: 'baseline', rules: {} },
  { id: 'no-clash-die', rules: { clashDie: false } },
  { id: 'spend-uncontested-armor', rules: { refundUncontestedArmor: false } },
  { id: 'seeded-ties', rules: { tieRule: 'seeded' } },
  { id: 'no-unused-token-credit', rules: { unusedTokensToCredits: false } },
  { id: 'two-locations', rules: { maxLocations: 2 } },
  { id: 'four-locations', rules: { maxLocations: 4 } },
  { id: 'grudges', rules: { grudges: true } },
  { id: 'runner-up-credit', rules: { runnerUpCredit: true } },
  { id: 'no-runner-up-credit', rules: { runnerUpCredit: false } },
  { id: 'single-capacity', rules: { capacityMode: 'single' } },
  { id: 'double-capacity-four', rules: { capacityMode: 'double-four' } },
  { id: 'per-seat-neglect', rules: { neglectMode: 'per-seat' } },
  { id: 'fixed-two-threats', rules: { neglectMode: 'pool-two' } },
  { id: 'one-threat-per-seat', rules: { neglectMode: 'pool-per-seat' } },
  { id: 'focused-threat-pool', rules: { neglectMode: 'pool-focus' } },
  { id: 'persistent-doom', rules: { persistentDoom: true } },
  {
    id: 'focused-persistent-doom',
    rules: { neglectMode: 'pool-focus', persistentDoom: true },
  },
  { id: 'earned-growth', rules: { earnedGrowth: true } },
  { id: 'training-fame', rules: { trainingFame: true } },
  { id: 'finale-target-four', rules: { finaleTarget: 4 } },
  { id: 'finale-target-six', rules: { finaleTarget: 6 } },
  {
    id: 'finale-cap-four',
    rules: { finaleAccounting: 'cap-six', finaleTarget: 4 },
  },
  {
    id: 'finale-cap-six',
    rules: { finaleAccounting: 'cap-six', finaleTarget: 6 },
  },
  {
    id: 'finale-diminishing-four',
    rules: { finaleAccounting: 'diminishing', finaleTarget: 4 },
  },
  {
    id: 'finale-diminishing-six',
    rules: { finaleAccounting: 'diminishing', finaleTarget: 6 },
  },
  { id: 'finale-recent', rules: { finaleAccounting: 'recent' } },
  {
    id: 'finale-recent-four',
    rules: { finaleAccounting: 'recent', finaleTarget: 4 },
  },
  {
    id: 'growth-and-training-fame',
    rules: { earnedGrowth: true, trainingFame: true },
  },
] as const satisfies readonly { id: string; rules: Partial<SfDraftRules> }[]

const statTotal = (seat: SfDraftSeat) =>
  SF_DRAFT_STATS.reduce((sum, stat) => sum + seat.stats[stat], 0)

function lead(view: SfCityView, seat: number): SfDraftStat {
  return [...SF_DRAFT_STATS].sort(
    (a, b) => view.seats[seat]!.stats[b] - view.seats[seat]!.stats[a],
  )[0]!
}

// Styles consume only the same authenticated-view-shaped data as the UI.
// The simulator itself may inspect the final authoritative state for metrics.
export function sfExperimentCommand(
  view: SfCityView,
  seat: number,
  style: SfBotStyle,
): SfCityCommand | null {
  const fallback = sfCityCpuCommand(view, seat)
  const player = view.seats[seat]
  if (!player || !fallback || view.psychic.reading) return fallback
  if (view.phase === 'bid') {
    if (fallback.type !== 'seal') return fallback
    const specialty = lead(view, seat)
    const accessible = SF_ACTIVITY_BOARD.filter(
      (lane) => !view.threats[lane.id]?.destroyed || player.accessOverride,
    )
    const score = (lane: (typeof accessible)[number]) => {
      const threat = view.threats[lane.id]?.count ?? 0
      const recover = lane.id === 'last-call' && player.armor < 2 ? 6 : 0
      const tieBreak =
        ((SF_ACTIVITY_BOARD.indexOf(lane) + view.round + seat) % 7) / 10
      let value = player.stats[lane.stat] + recover
      switch (style) {
        case 'specialist':
          value += (lane.stat === specialty ? 5 : 0) + threat / 2
          break
        case 'generalist':
          value += 3 - player.stats[lane.stat] / 2 + threat
          if (lane.id === 'training') value += 2
          break
        case 'engine-builder':
          value +=
            (lane.id === 'training' && player.form < 3 ? 6 : 0) +
            (lane.id === 'research' ? 4 : 0) +
            (lane.id === 'networking' &&
            (view.cast[seat]?.roles.length ?? 0) < 3
              ? 4
              : 0)
          break
        case 'fame-rusher':
          value +=
            (lane.id === 'patrol' || lane.id === 'unknown' ? 5 : 0) + threat
          break
        case 'villain-hunter':
          value +=
            threat * 2 + (lane.id === 'villain' ? 6 + view.villain.pressure : 0)
          break
      }
      return value + tieBreak
    }
    const ranked = [...accessible].sort((a, b) => score(b) - score(a))
    const desired =
      style === 'specialist' || style === 'fame-rusher'
        ? Math.min(2, view.rules.maxLocations)
        : view.rules.maxLocations
    const chosen = ranked.slice(0, Math.min(desired, view.tokens))
    const reserve =
      style === 'engine-builder' && view.tokens > chosen.length + 1 ? 1 : 0
    const spend = view.tokens - reserve
    const armor =
      style === 'villain-hunter' || style === 'fame-rusher'
        ? Math.min(2, player.armor)
        : player.armor >= 3
          ? 1
          : 0
    const allocations = chosen.map((lane, index) => ({
      id: lane.id,
      tokens:
        style === 'generalist'
          ? Math.floor(spend / chosen.length) +
            (index < spend % chosen.length ? 1 : 0)
          : index === 0
            ? spend - chosen.length + 1
            : 1,
      armor: index === 0 ? armor : 0,
    }))
    const power = view.bidPowers.find((option) =>
      allocations.some(
        (bid) =>
          bid.id === option.lane &&
          (option.kind !== 'lean' || bid.tokens === 1) &&
          (option.kind !== 'high-stakes' || bid.tokens >= 2) &&
          (option.kind !== 'armor-boost' || bid.armor > 0) &&
          (option.kind !== 'unarmored' || bid.armor === 0) &&
          (option.kind !== 'split' || allocations.length > 1),
      ),
    )
    const powered = allocations.map((bid) =>
      power?.lane === bid.id ? { ...bid, signature: power.id } : bid,
    )
    const psychic = view.psychic.option
    if (!power && psychic && powered.length && player.credits >= psychic.cost)
      return {
        type: 'seal',
        allocations: powered,
        investment: fallback.investment,
        readTarget: (seat + 1) % view.seats.length,
      }
    if (!power && fallback.readPower)
      return { ...fallback, allocations: powered }
    return {
      type: 'seal',
      allocations: powered,
      investment: fallback.investment,
    }
  }
  if (fallback.type === 'training' && style === 'generalist') {
    const stat = [...SF_DRAFT_STATS]
      .filter(
        (id) => player.stats[id] + (view.upgrades[id] ?? 0) < SF_DRAFT_STAT_CAP,
      )
      .sort((a, b) => player.stats[a] - player.stats[b])[0]
    if (stat) return { type: 'training', stat }
  }
  // Different moral strategies are deliberate experiment inputs, not changes
  // to the live CPU. Generalists/engine builders seek neutrality.
  const ruthless =
    style === 'fame-rusher' ||
    ((style === 'generalist' || style === 'engine-builder') &&
      player.morality > 0)
  if (fallback.type === 'villain')
    return { ...fallback, choice: ruthless ? 'hijack' : 'foil' }
  if (fallback.type === 'encounter') {
    const offer = view.offers.find(
      (item) => item.rewardId === fallback.rewardId,
    )
    if (offer && offer.family !== 'gear') {
      const choice = ruthless ? 1 : 0
      const effect = sfEncounterCard(offer.family, offer.card, view.edition)
        ?.choices[choice].effect
      if (effect && player.credits + (effect.credits ?? 0) >= 0)
        return { ...fallback, option: choice }
    }
  }
  return fallback
}

function counter<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>
}

export function sfRunExperiment(
  games: number,
  seats: 2 | 3 | 4,
  rules: Partial<SfDraftRules> = {},
  startSeed = 1,
  edition: SfContentEdition = 1,
  policy: SfSimulationPolicy = 'experiment',
  revision: SfCpuRevision = 'balanced',
) {
  if (
    !Number.isSafeInteger(games) ||
    games < 1 ||
    games > 100000 ||
    !Number.isSafeInteger(startSeed) ||
    startSeed < 1 ||
    !Number.isSafeInteger(startSeed + games - 1) ||
    ![2, 3, 4].includes(seats) ||
    ![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(edition) ||
    (policy !== 'experiment' &&
      policy !== 'mixed' &&
      !SF_CPU_DIFFICULTIES.includes(policy)) ||
    !['original', 'tuned', 'competitive', 'balanced'].includes(revision)
  )
    throw new Error('Invalid experiment configuration')
  const difficultyAppearances = counter(SF_CPU_DIFFICULTIES)
  const difficultyWins = counter(SF_CPU_DIFFICULTIES)
  const appearances = counter(SF_BOT_STYLES)
  const wins = counter(SF_BOT_STYLES)
  const formTwo = counter(SF_BOT_STYLES)
  const formThree = counter(SF_BOT_STYLES)
  const alignment = { hero: 0, neutral: 0, villain: 0 }
  const leadingAttributes = counter(SF_DRAFT_STATS)
  const lanes = Object.fromEntries(
    SF_ACTIVITY_BOARD.map(({ id }) => [
      id,
      {
        visits: 0,
        claims: 0,
        contests: 0,
        clears: 0,
        neglected: 0,
        occupied: 0,
        destroyed: 0,
      },
    ]),
  ) as Record<
    (typeof SF_ACTIVITY_BOARD)[number]['id'],
    {
      visits: number
      claims: number
      contests: number
      clears: number
      neglected: number
      occupied: number
      destroyed: number
    }
  >
  let claims = 0
  let contestedClaims = 0
  let comebackWins = 0
  let villainWins = 0
  let finaleContribution = 0
  let careerContribution = 0
  let finaleThreshold = 0
  const finalPressure = Array.from({ length: 9 }, () => 0)
  let emptyRounds = 0
  let noConflictRounds = 0
  let psychicWindows = 0
  let roles = 0
  let roleTwo = 0
  let roleThree = 0
  let armorSpent = 0
  let finalArmor = 0
  let finalCredits = 0
  let gadgetsUsed = 0
  let renownTotal = 0
  let signatureBids = 0
  let activePowerUses = 0
  let trainingChoices = 0
  const cardChoices: Record<string, [number, number]> = {}
  const gearAcquired: Record<string, number> = {}
  const gearActivated: Record<string, number> = {}
  const gearRedeemed: Record<string, number> = {}
  const add = (counts: Record<string, number>, id: string) => {
    counts[id] = (counts[id] ?? 0) + 1
  }
  for (let index = 0; index < games; index += 1) {
    const seed = startSeed + index
    // Rotate the omitted style, then rotate seats independently each block
    // so style exposure and deterministic tie priority are balanced.
    const styles = Array.from(
      { length: seats },
      (_, seat) =>
        SF_BOT_STYLES[
          (index + seat + Math.floor(index / 5)) % SF_BOT_STYLES.length
        ]!,
    )
    // Rotate difficulty independently of the five-style rotation, including
    // the extra difficulty at four seats and omitted difficulty at two seats.
    const difficulties = Array.from({ length: seats }, (_, seat) =>
      policy === 'mixed'
        ? SF_CPU_DIFFICULTIES[(index + seat) % SF_CPU_DIFFICULTIES.length]!
        : policy === 'experiment'
          ? null
          : policy,
    )
    for (const difficulty of difficulties)
      if (difficulty) difficultyAppearances[difficulty] += 1
    const decide = (view: SfCityView, seat: number, style: SfBotStyle) => {
      const difficulty = difficulties[seat]
      return difficulty
        ? sfLiveOpponentCommand(view, seat, style, difficulty, revision)
        : sfExperimentCommand(view, seat, style)
    }
    for (const style of styles) appearances[style] += 1
    const players = sfStarterDeal(seed, seats).map((hand, seat) => {
      const options = sfHandCandidates(hand)
      if (styles[seat] === 'villain-hunter')
        return [...options].sort(
          (a, b) =>
            sfCityStartingStats(b).strength - sfCityStartingStats(a).strength,
        )[0]!
      return options[(seed + seat * 3) % options.length]!
    })
    const game = sfNewCityGame(seed, players, undefined, rules, edition)
    let leaders: number[] = []
    const apply = (seat: number, command: SfCityCommand) => {
      const offer =
        command.type === 'encounter' || command.type === 'gear'
          ? sfCityView(game, seat).offers.find(
              (item) => item.rewardId === command.rewardId,
            )
          : undefined
      if (!sfCityCommand(game, seat, command))
        throw new Error(
          'Invalid experiment command: seed ' +
            seed +
            ', round ' +
            game.match.round +
            ', seat ' +
            seat +
            ', ' +
            JSON.stringify(command),
        )
      if (command.type === 'gadget') {
        gadgetsUsed += 1
        add(gearActivated, command.card)
      }
      if (command.type === 'redeem') add(gearRedeemed, command.card)
      if (command.type === 'gear' && offer) add(gearAcquired, offer.card)
      if (command.type === 'encounter' && offer) {
        const counts = (cardChoices[offer.card] ??= [0, 0])
        counts[command.option] += 1
      }
      if (command.type === 'seal')
        signatureBids += command.allocations.filter(
          (bid) => bid.signature,
        ).length
      if (command.type === 'power') activePowerUses += 1
      if (command.type === 'training') trainingChoices += 1
    }
    for (let round = 1; round <= 8; round += 1) {
      const before = game.match.seats.map((seat, i) => ({
        renown: seat.renown,
        armor: seat.armor,
        credits: seat.credits,
        stats: statTotal(seat),
        gear: game.match.content.inventory[i]!.length,
        roles: Object.keys(game.match.cast.roles[i]!).length,
        points: Object.values(game.match.cast.roles[i]!).reduce(
          (sum, role) => sum + role.points,
          0,
        ),
      }))
      for (let seat = 0; seat < seats; seat += 1) {
        let sealed = false
        for (let i = 0; i < 40; i += 1) {
          const command = decide(sfCityView(game, seat), seat, styles[seat]!)
          if (!command) break
          if (
            command.type !== 'seal' &&
            (policy === 'experiment' ||
              !['power', 'gadget', 'redeem'].includes(command.type))
          )
            throw new Error('Unexpected pre-bid action: ' + seed)
          apply(seat, command)
          if (command.type === 'seal') {
            sealed = true
            break
          }
        }
        if (!sealed) throw new Error('Missing sealed bid: ' + seed)
      }
      if (!sfCityResolve(game)) throw new Error('Unresolved round: ' + seed)
      if (sfCityView(game, null).psychic.reading) {
        psychicWindows += 1
        for (let seat = 0; seat < seats; seat += 1) {
          const command = decide(sfCityView(game, seat), seat, styles[seat]!)
          if (command) apply(seat, command)
        }
        if (!sfCityResolve(game))
          throw new Error('Unresolved psychic read: ' + seed)
      }
      if (!game.match.outcomes.some((outcome) => outcome.contested))
        noConflictRounds += 1
      for (const outcome of game.match.outcomes) {
        const lane = lanes[outcome.id]
        lane.visits += game.match.showings.filter(
          (showing) => showing.id === outcome.id,
        ).length
        const ordinary = outcome.grants.filter((grant) => grant.ordinary).length
        lane.claims += ordinary
        claims += ordinary
        if (outcome.contested) {
          lane.contests += 1
          contestedClaims += ordinary
          armorSpent += game.match.showings
            .filter((showing) => showing.id === outcome.id)
            .reduce((sum, showing) => sum + showing.armor, 0)
        } else if (!game.match.rules.refundUncontestedArmor) {
          armorSpent += game.match.showings
            .filter((showing) => showing.id === outcome.id)
            .reduce((sum, showing) => sum + showing.armor, 0)
        }
        lane.clears += outcome.grants.reduce(
          (sum, grant) => sum + grant.cleared,
          0,
        )
        if (!outcome.visited) lane.neglected += 1
        if (outcome.threat.count >= SF_OCCUPIED_AT) lane.occupied += 1
        if (outcome.threat.destroyed) lane.destroyed += 1
      }
      for (let seat = 0; seat < seats; seat += 1) {
        for (let i = 0; i < 64; i += 1) {
          const command = decide(sfCityView(game, seat), seat, styles[seat]!)
          if (!command) break
          apply(seat, command)
          if (i === 63)
            throw new Error('Reward loop did not terminate: ' + seed)
        }
      }
      if (!sfCityAdvance(game)) throw new Error('Round cannot advance: ' + seed)
      for (let seat = 0; seat < seats; seat += 1) {
        const old = before[seat]!
        const next = game.match.seats[seat]!
        const cast = game.match.cast.roles[seat]!
        const points = Object.values(cast).reduce(
          (sum, role) => sum + role.points,
          0,
        )
        const ordinary = game.news
          .at(-1)
          ?.results.some((result) => result.seat === seat && result.ordinary)
        if (
          !ordinary &&
          next.renown <= old.renown &&
          next.armor <= old.armor &&
          next.credits <= old.credits &&
          statTotal(next) <= old.stats &&
          game.match.content.inventory[seat]!.length <= old.gear &&
          Object.keys(cast).length <= old.roles &&
          points <= old.points
        )
          emptyRounds += 1
      }
      if (round === 5) {
        const high = Math.max(...game.match.seats.map((seat) => seat.renown))
        leaders = game.match.seats.flatMap((seat, i) =>
          seat.renown === high ? [i] : [],
        )
      }
    }
    if (!game.finale || game.match.phase !== 'done')
      throw new Error('Missing finale: ' + seed)
    const winner = sfCityView(game, null).standings[0]!.seat
    wins[styles[winner]!] += 1
    const winnerDifficulty = difficulties[winner]
    if (winnerDifficulty) difficultyWins[winnerDifficulty] += 1
    const best = game.match.seats[winner]!
    alignment[best.alignment] += 1
    const high = Math.max(...Object.values(best.stats))
    const highest = SF_DRAFT_STATS.filter((stat) => best.stats[stat] === high)
    for (const stat of highest) leadingAttributes[stat] += 1 / highest.length
    if (!leaders.includes(winner)) comebackWins += 1
    if (game.finale.villainFirst) villainWins += 1
    finaleContribution += game.finale.total
    careerContribution += game.villain.contribution.reduce(
      (sum, n) => sum + n,
      0,
    )
    finaleThreshold += game.finale.threshold
    finalPressure[game.villain.pressure]! += 1
    for (let seat = 0; seat < seats; seat += 1) {
      const player = game.match.seats[seat]!
      if (player.form >= 2) formTwo[styles[seat]!] += 1
      if (player.form >= 3) formThree[styles[seat]!] += 1
      for (const role of Object.values(game.match.cast.roles[seat]!)) {
        roles += 1
        if (role.points >= 3) roleTwo += 1
        if (role.points >= 6) roleThree += 1
      }
      finalArmor += player.armor
      finalCredits += player.credits
      renownTotal += player.renown
    }
  }
  return {
    games,
    seats,
    startSeed,
    edition,
    policy,
    revision,
    rules,
    signatureBids,
    activePowerUses,
    trainingChoices,
    cardChoices,
    gearAcquired,
    gearActivated,
    gearRedeemed,
    appearances,
    wins,
    difficultyAppearances,
    difficultyWins,
    formTwo,
    formThree,
    alignment,
    leadingAttributes,
    lanes,
    claims,
    contestedClaims,
    comebackWins,
    villainWins,
    finaleContribution,
    careerContribution,
    finaleThreshold,
    finalPressure,
    emptyRounds,
    noConflictRounds,
    psychicWindows,
    roles,
    roleTwo,
    roleThree,
    armorSpent,
    finalArmor,
    finalCredits,
    gadgetsUsed,
    renownTotal,
  }
}

export function sfExperimentSummary(
  result: ReturnType<typeof sfRunExperiment>,
) {
  const ratio = (numerator: number, denominator: number) =>
    denominator ? numerator / denominator : null
  const playerRounds = result.games * result.seats * 8
  const playerGames = result.games * result.seats
  const style = SF_BOT_STYLES.map((id) => ({
    id,
    games: result.appearances[id],
    winShare: ratio(result.wins[id], result.games),
    participationWinRate: ratio(result.wins[id], result.appearances[id]),
    reachedFormTwo: ratio(result.formTwo[id], result.appearances[id]),
    reachedFormThree: ratio(result.formThree[id], result.appearances[id]),
  }))
  const alignment = Object.fromEntries(
    Object.entries(result.alignment).map(([id, wins]) => [
      id,
      wins / result.games,
    ]),
  )
  const attribute = Object.fromEntries(
    SF_DRAFT_STATS.map((id) => [
      id,
      result.leadingAttributes[id] / result.games,
    ]),
  )
  const showdown = ratio(result.contestedClaims, result.claims)
  const comeback = result.comebackWins / result.games
  const empty = result.emptyRounds / playerRounds
  const within = (value: number | null, low: number, high: number) =>
    value !== null && value >= low && value <= high
  // These thresholds describe the proposed four-player experiment. Small
  // samples may fail by chance; never promote a smoke run to balance evidence.
  const passMarks =
    result.seats === 4
      ? {
          styleWinShare: style.every((entry) =>
            within(entry.winShare, 0.15, 0.35),
          ),
          contestedClaims: within(showdown, 0.3, 0.6),
          comebacks: comeback >= 0.25,
          winnerAttributeShares: Object.values(attribute).every((share) =>
            within(share, 0.1, 0.25),
          ),
          winnerAlignment: Object.values(alignment).every(
            (share) => share >= 0.2,
          ),
          emptyPlayerRounds: empty < 0.1,
          formTwo: style.every((entry) => within(entry.reachedFormTwo, 0.9, 1)),
          formThree: style.every((entry) =>
            within(entry.reachedFormThree, 0.4, 0.7),
          ),
        }
      : null
  return {
    style,
    difficulty: SF_CPU_DIFFICULTIES.map((id) => ({
      id,
      appearances: result.difficultyAppearances[id],
      wins: result.difficultyWins[id],
      participationWinRate: ratio(
        result.difficultyWins[id],
        result.difficultyAppearances[id],
      ),
    })),
    alignment,
    attribute,
    showdown,
    comeback,
    empty,
    villainWinRate: result.villainWins / result.games,
    noConflictRate: result.noConflictRounds / (result.games * 8),
    averageFinalArmor: result.finalArmor / playerGames,
    averageFinalCredits: result.finalCredits / playerGames,
    averageRenown: result.renownTotal / playerGames,
    averageArmorSpent: result.armorSpent / playerGames,
    averageGadgetsUsed: result.gadgetsUsed / playerGames,
    reinforcedRoleShare: ratio(result.roleTwo, result.roles),
    maxRoleShare: ratio(result.roleThree, result.roles),
    passMarks,
    sampleMeetsTarget:
      result.seats === 4 ? result.games >= 10000 : result.games >= 1000,
    // No fabricated pass result for unsupported structural comparisons or
    // the dedicated Rizz-first versus single-attribute matchup.
    notEvaluated: [
      'six/eight-location boards',
      'complete Credits removal',
      'five personal role slots',
      'Rizz-first head-to-head',
      'threat-placement and reinforcement budget variants',
      'gear liquidation versus activation',
    ],
  }
}
