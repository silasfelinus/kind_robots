/** Deterministic isolated acceptance fixture; never used by the application. */
import type { MatchConfig } from '../multiplayer/match'
import { DEEPHEART_V6_COMPETITIVE_RULES as rules } from '../deepheart/deckbuilding/competitiveDelve'
import { v6Deck } from '../deepheart/deckbuilding/v6Crew'
import { V6_DUNGEON } from '../deepheart/deckbuilding/v6Catalog'

export function dungeonRewardFixture(config: MatchConfig) {
  let state = rules.create(config)
  while (state.draft) {
    const actor = rules.activeSeats(state)[0]!
    const legal = rules.legalActions(state, actor)
    state = rules.apply(
      state,
      actor,
      rules.cpuChoice(rules.playerView(state, actor), legal),
    )
  }
  const actor = rules.activeSeats(state)[0]!
  const player = state.players.find((entry) => entry.id === actor)!
  const boss = V6_DUNGEON[0]!.monsters.find((entry) => entry.boss)!
  state.dungeonLayers![0] = [[boss.id], [], []]
  state.monsters = [{ id: boss.id, hp: boss.strength }]
  state.rooms = []
  player.deck = v6Deck.create(actor, config.seed, [
    'v6-blade',
    'v6-purse',
    'v6-rune-scribe',
    'wound',
    'v6-old-buckler',
  ])
  player.deck = v6Deck.grant(player.deck, [
    { resource: 'attack', amount: boss.strength },
  ])
  return state
}
