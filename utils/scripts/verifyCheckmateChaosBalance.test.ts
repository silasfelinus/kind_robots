import assert from 'node:assert/strict'
import {
  CARDS,
  CATALOG_VERSION,
  DECK_FORMATS,
  STARTER_DECKS,
  cardById,
  deckCost,
  isLegalDeck,
  type CardDefinition,
} from '../checkmateChaos/cards'
import { initialPosition, toFen } from '../checkmateChaos/chess'
import {
  applyConstructedTurn,
  constructedView,
  createConstructedMatch,
  replayConstructed,
  type ConstructedCommand,
  type ConstructedConfig,
} from '../checkmateChaos/constructedMatch'
import {
  chooseConstructedCpuTurn,
  chooseVariantCpuTurn,
} from '../checkmateChaos/cpu'
import type { Color } from '../checkmateChaos/effectSlots'
import {
  applySharedTurn,
  createSharedMatch,
  replayShared,
  sharedView,
  SHARED_POOL,
  SHARED_POOL_VERSION,
  type SharedCommand,
  type SharedConfig,
} from '../checkmateChaos/sharedMatch'

// Bounded, deterministic balance probes, not claims of optimal play.
// Mirror the seats to distinguish opening-side bias from deck/strategy bias.
const PLIES = 24
const fen = toFen(initialPosition('classic'))
const order = (a: CardDefinition, b: CardDefinition) =>
  a.points - b.points || a.id.localeCompare(b.id)
const cheap = [...CARDS].sort(order)
const limits = DECK_FORMATS.standard

function archetype(prefer: (card: CardDefinition) => boolean) {
  const preferred = cheap.filter(prefer)
  const others = cheap.filter((card) => !prefer(card))
  const selected: CardDefinition[] = []
  for (const card of [...preferred, ...others]) {
    if (selected.length === limits.size) break
    const remaining = limits.size - selected.length - 1
    const used = new Set([...selected.map((item) => item.id), card.id])
    const filler = cheap
      .filter((item) => !used.has(item.id))
      .slice(0, remaining)
    const minimum =
      selected.reduce((sum, item) => sum + item.points, 0) +
      card.points +
      filler.reduce((sum, item) => sum + item.points, 0)
    if (minimum <= limits.points && filler.length === remaining)
      selected.push(card)
  }
  const ids = selected.map((card) => card.id)
  assert.ok(
    isLegalDeck(ids),
    'archetype must obey real constructed constraints',
  )
  assert.ok(
    selected.filter(prefer).length >= 8,
    'archetype must have a distinct majority',
  )
  return ids
}

const decks = [
  ...STARTER_DECKS.map((deck) => ({ name: deck.id, cards: deck.cards })),
  {
    name: 'instant-toolbox',
    cards: archetype((card) => card.timing === 'instant'),
  },
  {
    name: 'persistent-rules',
    cards: archetype((card) => card.timing !== 'instant'),
  },
]
assert.equal(
  new Set(decks.map((deck) => [...deck.cards].sort().join(','))).size,
  decks.length,
)
for (const deck of decks) assert.ok(isLegalDeck(deck.cards))

// Test invalid requests that individually satisfy the other deck constraints.
const expensive = [...CARDS]
  .sort((a, b) => -order(a, b))
  .slice(0, limits.size)
  .map((card) => card.id)
assert.equal(new Set(expensive).size, limits.size)
assert.ok(deckCost(expensive)! > limits.points)
assert.equal(isLegalDeck(expensive), false)
const overCopies = [
  ...cheap.slice(0, limits.size - 2).map((card) => card.id),
  cheap[0]!.id,
  cheap[0]!.id,
]
assert.equal(overCopies.length, limits.size)
assert.ok(deckCost(overCopies)! <= limits.points)
assert.equal(isLegalDeck(overCopies), false)
const badId = [...decks[0]!.cards.slice(0, -1), 'not-a-real-card']
assert.equal(isLegalDeck(badId), false)
const compact = cheap.slice(0, DECK_FORMATS.compact.size).map((card) => card.id)
assert.ok(isLegalDeck(compact, 'compact'))
const duplicateCompact = [...compact.slice(0, -1), compact[0]!]
assert.ok(deckCost(duplicateCompact)! <= DECK_FORMATS.compact.points)
assert.equal(isLegalDeck(duplicateCompact, 'compact'), false)

type Stats = {
  turns: number
  cardPlays: number
  pointsPlayed: number
  skipped: number
  discarded: number
}
const stats = (): Stats => ({
  turns: 0,
  cardPlays: 0,
  pointsPlayed: 0,
  skipped: 0,
  discarded: 0,
})
function tally(bucket: Stats, command: ConstructedCommand) {
  bucket.turns++
  if (command.card) {
    bucket.cardPlays++
    bucket.pointsPlayed += cardById(command.card.cardId)!.points
  } else bucket.skipped++
  bucket.discarded += command.discardIds?.length ?? 0
}
function material(board: readonly string[]) {
  const value: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 }
  return board.reduce(
    (sum, piece) =>
      sum +
      (value[piece.toLowerCase()] ?? 0) *
        (piece === piece.toUpperCase() ? 1 : -1),
    0,
  )
}
const results: Record<string, unknown>[] = []
function probeConstructed(
  a: (typeof decks)[number],
  b: (typeof decks)[number],
  seed: number,
) {
  const config: ConstructedConfig = {
    version: 1,
    catalogVersion: CATALOG_VERSION,
    initialFen: fen,
    seed,
    scenario: null,
    decks: { 1: a.cards, [-1]: b.cards },
  }
  let match = createConstructedMatch(config)
  const log: ConstructedCommand[] = []
  const counts = { 1: stats(), [-1]: stats() }
  while (!match.result && log.length < PLIES) {
    const actor = match.board.position.t as Color
    const view = constructedView(match, actor)
    const command = chooseConstructedCpuTurn(view, 'easy')
    assert.ok(command)
    tally(counts[actor], command)
    match = applyConstructedTurn(match, command)
    log.push(command)
    const instances = [
      ...match.zones[1].hand,
      ...match.zones[1].deck,
      ...match.zones[1].discard,
      ...match.zones[-1].hand,
      ...match.zones[-1].deck,
      ...match.zones[-1].discard,
      ...match.board.slots,
    ].map((card) => card.instanceId)
    assert.equal(instances.length, limits.size * 2)
    assert.equal(new Set(instances).size, instances.length)
    assert.equal(match.board.ply, log.length)
  }
  assert.deepEqual(replayConstructed(config, log), match)
  results.push({
    format: 'constructed',
    seed,
    white: a.name,
    black: b.name,
    whiteCost: deckCost(a.cards),
    blackCost: deckCost(b.cards),
    plies: log.length,
    result: match.result ?? 'bounded',
    whiteMaterialLead: material(match.board.position.b),
    whiteStats: counts[1],
    blackStats: counts[-1],
  })
}
for (let index = 0; index < decks.length; index++) {
  const a = decks[index]!
  const b = decks[(index + 1) % decks.length]!
  probeConstructed(a, b, 731 + index)
  probeConstructed(b, a, 731 + index)
}

function probeShared(cardSide: Color, seed: number) {
  const config: SharedConfig = {
    version: 1,
    catalogVersion: CATALOG_VERSION,
    poolVersion: SHARED_POOL_VERSION,
    initialFen: fen,
    seed,
    scenario: null,
  }
  let match = createSharedMatch(config)
  const log: SharedCommand[] = []
  const counts = { 1: stats(), [-1]: stats() }
  while (!match.result && log.length < PLIES) {
    const actor = match.board.position.t as Color
    const view = sharedView(match)
    // Same CPU, but only one side is allowed to use the public row.
    // A cardless side falls back to the complete public row if no ordinary
    // move exists, so it never concedes merely because of the test policy.
    const observation = {
      board: view.board,
      cards: view.row.flatMap((card) => (card ? [card] : [])),
      mode: 'shared' as const,
      finished: false,
    }
    const chosen =
      (actor === cardSide
        ? null
        : chooseVariantCpuTurn({ ...observation, cards: [] }, 'easy')) ??
      chooseVariantCpuTurn(observation, 'easy')
    assert.ok(chosen)
    const command = { ...chosen, expectedPly: view.revision }
    tally(counts[actor], command)
    const previous = match
    match = applySharedTurn(match, command)
    log.push(command)
    for (let i = 0; i < 3; i++) {
      if (
        !command.card ||
        previous.row[i]?.instanceId !== command.card.instanceId
      )
        assert.deepEqual(match.row[i], previous.row[i])
    }
    const instances = [
      ...match.row.flatMap((card) => (card ? [card] : [])),
      ...match.pile.deck,
      ...match.pile.discard,
      ...match.board.slots,
    ].map((card) => card.instanceId)
    assert.equal(instances.length, SHARED_POOL.length)
    assert.equal(new Set(instances).size, instances.length)
  }
  assert.deepEqual(replayShared(config, log), match)
  results.push({
    format: 'shared',
    seed,
    cardSide,
    plies: log.length,
    result: match.result ?? 'bounded',
    whiteMaterialLead: material(match.board.position.b),
    whiteStats: counts[1],
    blackStats: counts[-1],
  })
}
for (const seed of [317, 829]) {
  probeShared(1, seed)
  probeShared(-1, seed)
}
assert.equal(results.length, 12)
for (const row of results) console.log('BALANCE ' + JSON.stringify(row))
console.log(
  '12 mirrored balance probes; no card cost changes inferred from short samples.',
)
