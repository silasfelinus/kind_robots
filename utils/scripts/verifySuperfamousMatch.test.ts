import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sfCpuAct, sfCpuBid } from '../superfamous/cpu'
import { SF_ATTRIBUTES, SF_NPC_DECK } from '../superfamous/deck'
import {
  SF_PLAY_ROLES,
  sfPowerDice,
  sfPowerText,
  sfRoleEffect,
  sfRoleText,
} from '../superfamous/effects'
import { SF_EVENT_ART_IDS } from '../superfamous/art'
import {
  SF_EVENT_DECK,
  sfEventPlate,
  sfMatchCardPlate,
} from '../superfamous/events'
import {
  parseSfMatch,
  SF_EVENTS_EXTRA,
  SF_ROUNDS,
  sfBidError,
  sfCard,
  sfChoose,
  sfEmptyBid,
  sfFinaleThreshold,
  sfFormFor,
  sfNewMatch,
  sfNextRound,
  sfPickStarter,
  sfReadyToResolve,
  sfRelationshipLevel,
  sfRizzLeft,
  sfRolePoints,
  sfResolveRound,
  sfSchemeThreshold,
  sfStandings,
  sfSubmitBid,
  sfTier,
  sfTokensFor,
  type SfMatch,
  type SfSeatConfig,
} from '../superfamous/match'
import {
  sfCardPrizes,
  sfCount,
  sfMatStyle,
  sfResultFace,
  sfSeatFace,
  sfSeatPlayer,
  sfSeatTone,
} from '../superfamous/matchView'
import { SF_QUEST_DECK } from '../superfamous/quests'

const unique = (values: string[]) => new Set(values).size === values.length

assert.equal(SF_QUEST_DECK.length, 30)
assert.ok(unique(SF_QUEST_DECK.map((quest) => quest.id)))
assert.ok(unique(SF_QUEST_DECK.map((quest) => quest.art ?? '')))
for (const quest of SF_QUEST_DECK) {
  assert.ok(quest.art, `quest ${quest.id} has art`)
  assert.ok(quest.title && quest.text && quest.heroic && quest.ruthless)
  assert.notEqual(quest.heroic, quest.ruthless)
}
for (const attribute of SF_ATTRIBUTES)
  assert.equal(
    SF_QUEST_DECK.filter((quest) => quest.attribute === attribute.id).length,
    5,
    attribute.id,
  )

assert.equal(SF_EVENT_DECK.length, 38)
assert.ok(unique(SF_EVENT_DECK.map((event) => event.id)))
assert.ok(unique(SF_EVENT_DECK.map((event) => event.art ?? '')))
const questArt = SF_QUEST_DECK.map((quest) => quest.art)
for (const event of SF_EVENT_DECK) {
  assert.ok(event.art, `event ${event.id} has art`)
  assert.ok(!questArt.includes(event.art), `event ${event.id} art is its own`)
  assert.equal(event.kind === 'recruit', Boolean(event.role), event.id)
}
const eventPlates = new Set(SF_EVENT_DECK.map(sfEventPlate))
assert.equal(eventPlates.size, 13)
for (const event of SF_EVENT_DECK) {
  const plate = sfEventPlate(event)
  assert.ok(SF_EVENT_ART_IDS[plate], event.id)
  assert.equal(sfMatchCardPlate('event:' + event.id), plate)
}
assert.equal(sfMatchCardPlate('scheme'), 'event-scheme')
assert.equal(sfMatchCardPlate('finale'), 'event-finale')
assert.equal(sfMatchCardPlate('quest:roof'), null)
assert.equal(sfMatchCardPlate('event:missing'), null)
const kinds = (kind: string) =>
  SF_EVENT_DECK.filter((event) => event.kind === kind).length
assert.deepEqual(
  [kinds('training'), kinds('recruit'), kinds('media'), kinds('market')],
  [18, 9, 6, 5],
)
for (const role of SF_PLAY_ROLES)
  assert.equal(
    SF_EVENT_DECK.filter((event) => event.role === role).length,
    3,
    role,
  )
for (const attribute of SF_ATTRIBUTES)
  assert.equal(
    SF_EVENT_DECK.filter(
      (event) => event.kind === 'training' && event.attribute === attribute.id,
    ).length,
    3,
    attribute.id,
  )

for (const attribute of SF_ATTRIBUTES)
  for (const role of SF_PLAY_ROLES) {
    const base = sfRoleText(attribute.id, role, false)
    const strong = sfRoleText(attribute.id, role, true)
    assert.notEqual(base, strong, `${attribute.id} ${role}`)
    assert.equal(
      sfRoleEffect(attribute.id, role, false).kind,
      sfRoleEffect(attribute.id, role, true).kind,
    )
  }
for (const npc of SF_NPC_DECK)
  for (const role of SF_PLAY_ROLES) {
    const entry = npc.roles.find((item) => item.role.id === role)!
    assert.equal(entry.effect, sfRoleText(npc.attribute, role, false))
    assert.equal(entry.reinforced, sfRoleText(npc.attribute, role, true))
  }
assert.deepEqual(
  [sfPowerDice(1, false), sfPowerDice(1, true), sfPowerDice(2, false)],
  [1, 2, 2],
)
assert.deepEqual([sfPowerDice(3, false), sfPowerDice(3, true)], [2, 3])
assert.notEqual(sfPowerText('magic', 1), sfPowerText('magic', 2))
assert.notEqual(sfPowerText('magic', 2), sfPowerText('magic', 3))
assert.equal(sfTier(3), 'hero')
assert.equal(sfTier(-3), 'villain')
assert.equal(sfTier(2), 'antihero')
const levels = (strength: number, magic: number) => ({
  strength,
  psychic: 0,
  magic,
  intellect: 0,
  agility: 0,
  rizz: 0,
})
assert.equal(sfFormFor(levels(2, 1)), 1)
assert.equal(sfFormFor(levels(3, 1)), 2)
assert.equal(sfFormFor(levels(4, 4)), 3)
assert.equal(sfFormFor(levels(5, 0)), 3)

const cpus = (count: number): SfSeatConfig[] =>
  Array.from({ length: count }, (_, index) => ({
    kind: 'cpu',
    name: `Rival ${index + 1}`,
  }))

function check(match: SfMatch) {
  const people = [
    match.villain,
    ...match.seats.map((seat) => seat.signature),
    ...match.seats.flatMap((seat) => Object.values(seat.roles)),
  ].filter(Boolean) as string[]
  assert.ok(unique(people), 'nobody appears twice')
  for (const seat of match.seats) {
    assert.ok(seat.armor >= 0 && seat.credits >= 0 && seat.renown >= 0)
    assert.ok(seat.grudges >= 0 && seat.grudges <= 3)
    assert.ok(seat.morality >= -5 && seat.morality <= 5)
    for (const level of Object.values(seat.attributes))
      assert.ok(level >= 0 && level <= 5)
    for (const role of seat.reinforced) assert.ok(seat.roles[role])
    assert.equal(seat.form, sfFormFor(seat.attributes))
  }
  for (const id of match.board) assert.ok(sfCard(match, id).art, id)
}

function playRound(match: SfMatch) {
  match.seats.forEach((seat, index) => {
    if (seat.kind !== 'cpu') return
    const bid = sfCpuBid(match, index)
    assert.equal(sfBidError(match, index, bid), null)
    assert.equal(sfSubmitBid(match, index, bid), null)
  })
  assert.ok(sfReadyToResolve(match))
  assert.ok(sfResolveRound(match))
  sfCpuAct(match)
  assert.equal(match.pending.length, 0)
  check(match)
  assert.ok(sfNextRound(match))
}

let leaderAtFive = 0

function play(seed: number, count: number): SfMatch {
  const match = sfNewMatch(seed, cpus(count))
  assert.equal(match.phase, 'bid')
  assert.equal(match.board.length, 1 + 2 + count + SF_EVENTS_EXTRA)
  assert.equal(match.board[0], 'scheme')
  check(match)
  for (let round = 1; round <= SF_ROUNDS; round += 1) {
    assert.equal(match.round, round)
    if (round === SF_ROUNDS) assert.equal(match.board[0], 'finale')
    playRound(match)
    if (round === 5) leaderAtFive = sfStandings(match)[0]!.seat
  }
  assert.equal(match.phase, 'done')
  assert.notEqual(match.stopped, null)
  return match
}

const report: Record<number, Record<string, number>> = {}
for (const count of [2, 3, 4]) {
  const games = 150
  const tally = {
    contested: 0,
    cards: 0,
    claimed: 0,
    comeback: 0,
    hero: 0,
    villain: 0,
    ties: 0,
    ignored: 0,
    doom: 0,
    stopped: 0,
    thwarted: 0,
    schemes: 0,
    reinforced: 0,
    winner: 0,
    spread: 0,
    rising: 0,
    famous: 0,
    roles: 0,
  }
  for (let seed = 1; seed <= games; seed += 1) {
    const match = play(seed * 7919 + count, count)
    const standings = sfStandings(match)
    tally.contested += match.stats.contested
    tally.cards += match.stats.cards
    tally.claimed += match.stats.claimed
    if (standings[0]!.seat !== leaderAtFive) tally.comeback += 1
    const tier = sfTier(match.seats[standings[0]!.seat]!.morality)
    if (tier === 'hero') tally.hero += 1
    if (tier === 'villain') tally.villain += 1
    tally.ties += match.stats.ties
    tally.ignored += match.stats.ignored
    tally.doom += match.doom
    tally.stopped += match.stopped ? 1 : 0
    tally.thwarted += match.stats.thwarted
    tally.schemes += match.stats.schemes
    tally.reinforced += match.stats.reinforced
    tally.winner += standings[0]!.renown
    tally.spread += standings[0]!.renown - standings.at(-1)!.renown
    for (const seat of match.seats) {
      if (seat.form >= 2) tally.rising += 1
      if (seat.form >= 3) tally.famous += 1
      tally.roles += Object.values(seat.roles).filter(Boolean).length
    }
  }
  const seats = games * count
  report[count] = {
    contestRate: tally.contested / tally.cards,
    claimedContestRate: tally.contested / tally.claimed,
    comebackRate: tally.comeback / games,
    heroWinnerRate: tally.hero / games,
    villainWinnerRate: tally.villain / games,
    tieRate: tally.ties / tally.cards,
    ignoredQuestsPerGame: tally.ignored / games,
    doomPerGame: tally.doom / games,
    villainStoppedRate: tally.stopped / games,
    schemesThwartedRate: tally.thwarted / tally.schemes,
    reinforcesPerSeat: tally.reinforced / seats,
    rolesPerSeat: tally.roles / seats,
    winnerRenown: tally.winner / games,
    spread: tally.spread / games,
    risingStarRate: tally.rising / seats,
    superfamousRate: tally.famous / seats,
  }
}
if (process.argv.includes('--report'))
  for (const [count, stats] of Object.entries(report))
    console.log(
      count,
      Object.entries(stats)
        .map(([key, value]) => `${key} ${value.toFixed(2)}`)
        .join(' | '),
    )
for (const stats of Object.values(report)) {
  assert.ok(stats.claimedContestRate! > 0.25 && stats.claimedContestRate! < 0.7)
  assert.ok(stats.villainStoppedRate! > 0.3 && stats.villainStoppedRate! < 0.8)
  assert.ok(stats.comebackRate! > 0.15)
  assert.ok(stats.tieRate! < 0.2)
  assert.ok(stats.risingStarRate! > 0.3)
  assert.ok(stats.rolesPerSeat! > 0.5)
}

assert.equal(
  JSON.stringify(play(4242, 3)),
  JSON.stringify(play(4242, 3)),
  'a seed always plays the same match',
)
const half = sfNewMatch(99, cpus(3))
for (let round = 1; round <= 4; round += 1) playRound(half)
const resumed = parseSfMatch(JSON.stringify(half))!
assert.ok(resumed)
for (let round = 5; round <= SF_ROUNDS; round += 1) {
  playRound(half)
  playRound(resumed)
}
assert.equal(JSON.stringify(resumed), JSON.stringify(half))
assert.equal(parseSfMatch(null), null)
assert.equal(parseSfMatch('not json'), null)
assert.equal(parseSfMatch(JSON.stringify({ version: 0 })), null)
assert.equal(
  parseSfMatch(JSON.stringify({ ...half, board: ['quest:missing'] })),
  null,
)

const table = sfNewMatch(7, [
  { kind: 'human', name: 'You' },
  { kind: 'cpu', name: 'Rival' },
  { kind: 'cpu', name: 'Rival' },
])
assert.equal(table.phase, 'pick')
assert.equal(table.seats[0]!.hand.length, 6)
assert.equal(table.seats[1]!.kind, 'cpu')
assert.ok(table.seats[1]!.signature)
assert.equal(sfPickStarter(table, 0, table.seats[1]!.signature!), false)
assert.equal(table.seats[0]!.name, 'You')
assert.ok(sfPickStarter(table, 0, table.seats[0]!.hand[0]!))
assert.equal(
  table.seats[0]!.name,
  SF_NPC_DECK.find((npc) => npc.signature === table.seats[0]!.signature)!.alias,
)
assert.equal(sfSeatPlayer(table, 0), 'You')
assert.equal(sfSeatPlayer(table, 1), '')
const pair = sfNewMatch(9, [
  { kind: 'human', name: 'Player 1' },
  { kind: 'human', name: 'Player 2' },
])
assert.equal(sfSeatPlayer(pair, 1), 'Player 2')
assert.equal(sfCount(1, 'quest', 'quests'), '1 quest')
assert.equal(sfCount(0, 'quest', 'quests'), '0 quests')
assert.equal(table.phase, 'bid')
assert.equal(table.round, 1)
assert.equal(sfTokensFor(table, 0), 3)
assert.equal(sfSchemeThreshold(table), 2)
assert.equal(sfFinaleThreshold(table), 6)
const quest = table.board.find((id) => id.startsWith('quest:'))!
const big = table.board.find(
  (id) => sfCard(table, id).min === 2 && id !== quest,
)
const bid = sfEmptyBid()
bid.tokens[quest] = 4
assert.match(sfBidError(table, 0, bid)!, /more tokens/)
bid.tokens[quest] = sfCard(table, quest).min
bid.armor.scheme = 1
assert.match(sfBidError(table, 0, bid)!, /only on a card/)
bid.armor = { [quest]: 4 }
assert.match(sfBidError(table, 0, bid)!, /that much Plot Armor/)
bid.armor = { [quest]: 1 }
bid.buyArmor = 2
assert.match(sfBidError(table, 0, bid)!, /afford/)
bid.buyArmor = 0
bid.reinforce = 'sidekick'
assert.match(sfBidError(table, 0, bid)!, /cannot be used to reinforce/)
bid.reinforce = null
if (big) {
  const low = sfEmptyBid()
  low.tokens[big] = 1
  assert.match(sfBidError(table, 0, low)!, /at least 2/)
}
assert.equal(sfBidError(table, 0, bid), null)
assert.equal(sfReadyToResolve(table), false)
assert.equal(sfResolveRound(table), false)
sfCpuAct(table)
assert.equal(sfReadyToResolve(table), false)
assert.equal(sfSubmitBid(table, 0, bid), null)
assert.ok(sfResolveRound(table))
assert.equal(table.phase, 'reveal')
sfCpuAct(table)
assert.equal(table.results.length, table.board.length)
for (const result of table.results) {
  const face = sfResultFace(table, result)
  assert.ok(face.stamp, result.card)
  assert.equal(face.lines.length, result.showings.length)
  assert.equal(face.winner?.index ?? null, result.winner)
  assert.equal(face.quiet, !result.showings.length && !face.bad)
  if (!result.showings.length && face.card.kind === 'quest')
    assert.ok(face.bad, 'an ignored quest is bad news')
  if (result.need !== null) {
    assert.equal(face.score, result.total + ' of ' + result.need)
    assert.equal(face.bad, !result.success)
    assert.deepEqual(sfCardPrizes(table, face.card, face.need), [
      { icon: 'team', text: 'Together: ' + result.need },
    ])
  } else assert.ok(sfCardPrizes(table, face.card).length > 0)
  assert.equal(
    face.lines.filter((line) => line.won).length > 0,
    result.need !== null ? Boolean(result.success) : result.winner !== null,
  )
}
const seated = sfSeatFace(table, 0)!
assert.equal(seated.name, table.seats[0]!.name)
assert.equal(seated.roles.length, SF_PLAY_ROLES.length)
assert.deepEqual(seated.tone, sfSeatTone(0))
assert.notDeepEqual(sfSeatTone(1), sfSeatTone(0))
assert.equal(sfSeatFace(table, 9), null)
assert.deepEqual(sfMatStyle(5), { '--cols': '5', '--mid': '5' })
assert.deepEqual(sfMatStyle(6), { '--cols': '6', '--mid': '3' })
assert.deepEqual(sfMatStyle(7), { '--cols': '7', '--mid': '4' })
assert.ok(table.pending.every((entry) => entry.seat === 0))
if (table.pending.length) {
  assert.equal(sfNextRound(table), false)
  assert.equal(sfChoose(table, 0, 'nonsense'), false)
  while (table.pending.length) {
    const pending = table.pending[0]!
    assert.ok(
      sfChoose(
        table,
        0,
        pending.kind === 'resolution' ? 'heroic' : pending.options[0]!,
      ),
    )
  }
}
assert.ok(sfNextRound(table))
assert.equal(table.round, 2)
assert.equal(table.seats[0]!.bid, null)

const store = readFileSync('stores/superfamousMatchStore.ts', 'utf8')
assert.ok(store.includes("'kr-superfamous-match-v1'"))
for (const name of [
  'superfamous-versus',
  'superfamous-match-setup',
  'superfamous-match-pick',
  'superfamous-match-seats',
  'superfamous-match-card',
  'superfamous-match-board',
  'superfamous-match-reveal',
  'superfamous-match-news',
  'superfamous-match-end',
]) {
  const source = readFileSync(`components/superfamous/${name}.vue`, 'utf8')
  assert.ok(!source.includes('localStorage'), name)
  assert.ok(!source.includes('$fetch'), name)
  assert.ok(
    !/[\s"'](btn|badge|join-item|superfamous-box)[\s"'-]/.test(source),
    name + ' is a game table, not form controls',
  )
}
const versus = readFileSync(
  'components/superfamous/superfamous-versus.vue',
  'utf8',
)
assert.ok(versus.includes('<shell-console-theme theme="superfamous"'))
assert.ok(versus.includes('superfamous-table.css'))
assert.ok(versus.includes('class="sf-table'))
assert.ok(
  readFileSync('assets/css/tailwind.css', 'utf8').includes(
    "name: 'superfamous';",
  ),
)
const tableCss = readFileSync('assets/css/superfamous-table.css', 'utf8')
for (const piece of ['.sf-card', '.sf-chip', '.sf-shield', '.sf-medal'])
  assert.ok(tableCss.includes('\n' + piece + ' {'), piece)
assert.ok(
  tableCss
    .split('\n')
    .filter((line) => /^[.@a-z]/.test(line) && line.includes('{'))
    .every((line) => line.startsWith('.sf-') || line.startsWith('@container')),
  'every table rule is scoped under an sf- class',
)
assert.ok(
  readFileSync('pages/play/superfamous.vue', 'utf8').includes(
    '<superfamous-versus',
  ),
)

console.log('Superfamous match: OK')

// A lifetime Rizz budget is independent of action tokens; upgrades are sealed.
assert.deepEqual([0, 1, 2, 3].map(sfRelationshipLevel), [1, 2, 2, 3])
const relationships = sfNewMatch(123, cpus(2))
const social = relationships.seats[0]!
const freeNpc = relationships.npcDeck.shift()!
social.roles.sidekick = freeNpc
social.attributes.rizz = 3
const invest = sfEmptyBid()
invest.rolePoints.sidekick = 3
assert.equal(sfRizzLeft(social, invest), 0)
assert.equal(sfBidError(relationships, 0, invest), null)
invest.rolePoints.love = 1
assert.match(sfBidError(relationships, 0, invest)!, /cannot receive/)
delete invest.rolePoints.love
invest.rolePoints.sidekick = 4
assert.match(sfBidError(relationships, 0, invest)!, /cannot receive/)
invest.rolePoints.sidekick = 3
assert.equal(sfSubmitBid(relationships, 0, invest), null)
assert.equal(sfRolePoints(social, 'sidekick'), 0)
assert.equal(sfSubmitBid(relationships, 1, sfEmptyBid()), null)
assert.ok(sfResolveRound(relationships))
assert.equal(sfRolePoints(social, 'sidekick'), 3)
assert.equal(sfRizzLeft(social), 0)
assert.equal(sfRelationshipLevel(sfRolePoints(social, 'sidekick')), 3)
assert.equal(
  sfRolePoints(
    parseSfMatch(JSON.stringify(relationships))!.seats[0]!,
    'sidekick',
  ),
  3,
)
for (const attribute of SF_ATTRIBUTES)
  for (const role of SF_PLAY_ROLES)
    assert.notEqual(
      sfRoleText(attribute.id, role, 2),
      sfRoleText(attribute.id, role, 3),
    )
