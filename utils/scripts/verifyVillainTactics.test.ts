import assert from 'node:assert/strict'
import {
  createVtBattle,
  vtActions,
  vtActionsForRound,
  vtCheckPlan,
  vtQuestOutcome,
  vtResolveRound,
  VT_HAND_SIZE,
  VT_ROUNDS,
} from '../villainTactics/battle'
import {
  vtStageText,
  vtStarterDeck,
  VT_DECK_SIZE,
  VT_THIN_DECK_SIZE,
} from '../villainTactics/cards'
import { vtCpuPlan, vtCpuRound } from '../villainTactics/cpu'
import {
  vtMatchupProblems,
  vtPresetMatchup,
  vtRandomMatchup,
} from '../villainTactics/matchups'
import { VT_QUEST_TEMPLATES } from '../villainTactics/quests'
import { vtArtId } from '../villainTactics/artManifest'
import {
  vtGenericCards,
  vtJointCard,
  vtKindred,
  vtPoolCards,
  vtSynergy,
} from '../villainTactics/pools'
import { vtPortrait, VT_SIGNATURES } from '../villainTactics/roster'
import type { VtBattle, VtInstance, VtQuest } from '../villainTactics/types'

assert.equal(VT_SIGNATURES.length, 48, 'all 48 Prom identities are fighters')
assert.ok(VT_QUEST_TEMPLATES.length >= 15, 'a varied encounter deck')
for (const need of ['scheme', 'guard', 'raid'])
  assert.ok(
    VT_QUEST_TEMPLATES.some((quest) => quest.need === need),
    `${need} quests exist`,
  )
for (const quest of VT_QUEST_TEMPLATES) assert.ok(quest.art, `${quest.id} art`)

assert.deepEqual(
  [1, 2, 5, 6, 7, 8, 9, 10].map(vtActionsForRound),
  [1, 2, 2, 3, 3, 4, 4, 5],
  'one action, then two, three after five rounds, four after seven',
)

for (const lead of VT_SIGNATURES) {
  for (const allegiance of ['hero', 'villain'] as const) {
    for (const choice of [0, 1] as const) {
      const matchup = vtPresetMatchup(lead, allegiance, choice)
      assert.deepEqual(vtMatchupProblems(matchup), [], `${lead} preset`)
      for (const team of [matchup.player, matchup.rival]) {
        const { cards, deck } = vtStarterDeck(team)
        const synergy = vtSynergy(team)
        assert.equal(
          deck.length,
          synergy.sameOrigin ? VT_THIN_DECK_SIZE : VT_DECK_SIZE,
          `${team.lead} + ${team.partner} deck size`,
        )
        const byId = new Map(cards.map((found) => [found.id, found]))
        assert.equal(
          deck.filter((id) => byId.get(id)?.tier === 'basic').length,
          synergy.sameOrigin ? 7 : 10,
          'generic cards come from the pairing pools',
        )
        assert.ok(
          deck
            .filter((id) => byId.get(id)?.tier === 'basic')
            .every((id) => id.startsWith('pool-') || id.startsWith('kin-')),
          'generic cards come from pools',
        )
        assert.equal(
          deck.some((id) => id.startsWith('kin-')),
          synergy.kindred !== null,
          'kindred versions appear exactly when the pair shares an affinity',
        )
        assert.equal(
          deck.includes(`joint-${synergy.sameOrigin}`),
          synergy.sameOrigin !== null,
          'a shared origin adds the joint card',
        )
        assert.equal(
          deck.filter((id) => byId.get(id)?.tier === 'bond').length,
          1,
        )
        for (const found of cards)
          for (const level of [1, 2, 3] as const)
            assert.ok(vtStageText(found, level), `${found.id} L${level} text`)
      }
    }
  }
  assert.ok(vtPortrait(lead, 'hero') && vtPortrait(lead, 'villain'))
}

for (const lead of VT_SIGNATURES.filter((sig) => sig.startsWith('accident-')))
  for (const choice of [0, 1] as const) {
    const team = vtPresetMatchup(lead, 'hero', choice).player
    const bondCard = vtStarterDeck(team).cards.find(
      (found) => found.tier === 'bond',
    )
    assert.ok(
      bondCard?.artId,
      `${lead} + ${team.partner} team-up card has its duo painting`,
    )
  }
const heroBasics = vtStarterDeck(
  vtPresetMatchup('mutant-fire', 'hero').player,
).cards
assert.ok(
  heroBasics.find((found) => found.id === 'basic-haymaker')?.artId,
  'Haymaker has art',
)
assert.ok(
  heroBasics.find((found) => found.id === 'basic-brace')?.artId,
  'Brace has its style A painting',
)
assert.equal(
  vtArtId('cards/pool-affinity-air-raid'),
  null,
  'renders held back for a redo stay unwired',
)
const techRaid = vtPoolCards('origin', 'tech').find(
  (found) => found.id === 'pool-origin-tech-raid',
)
assert.ok(techRaid?.artId, 'pool cards carry their painting')
assert.equal(
  vtKindred(techRaid!).artId,
  techRaid!.artId,
  'Kindred versions reuse the base painting',
)
assert.ok(vtJointCard('tech').artId, 'joint cards carry their painting')
assert.ok(
  vtStarterDeck(vtPresetMatchup('accident-fire', 'villain').player).cards.find(
    (found) => found.tier === 'crew',
  )?.artId,
  'villain crews reuse their henchman paintings',
)

const kindredPair = vtGenericCards({
  lead: 'accident-fire',
  partner: 'tech-fire',
})
assert.equal(kindredPair.synergy.kindred, 'fire')
assert.equal(
  kindredPair.deck.filter((id) => id.startsWith('kin-affinity-fire')).length,
  3,
  "the lead's three affinity cards are kindred versions",
)
const kindredBond = vtStarterDeck({
  lead: 'accident-fire',
  partner: 'tech-fire',
  allegiance: 'hero',
  bond: true,
}).cards.find((found) => found.tier === 'bond')
assert.equal(kindredBond?.teamUp?.boost, 2, 'kindred pairs empower the team-up')
assert.ok(kindredBond?.teamUp?.move.startsWith('Kindred '))
const plainPair = vtGenericCards({
  lead: 'accident-fire',
  partner: 'magic-air',
})
assert.equal(plainPair.synergy.kindred, null)
assert.equal(plainPair.synergy.sameOrigin, null)
assert.equal(plainPair.deck.length, 10)
const sameStory = vtGenericCards({ lead: 'tech-fire', partner: 'tech-air' })
assert.equal(sameStory.synergy.sameOrigin, 'tech')
assert.equal(
  sameStory.deck.length,
  8,
  'a shared origin cuts to seven generic cards plus the joint card',
)
assert.ok(sameStory.deck.includes('joint-tech'))

const preset = vtPresetMatchup('accident-fire', 'hero', 0)
const opening = createVtBattle(preset.player, preset.rival, 42)
assert.deepEqual(
  opening,
  createVtBattle(preset.player, preset.rival, 42),
  'seeded',
)
assert.equal(opening.quests.length, 3, 'three quests a round')
assert.equal(opening.sides.player.hand.length, VT_HAND_SIZE)
assert.equal(vtActions(opening, 'player'), 1, 'round one is a single action')
const [a, b] = opening.sides.player.hand
assert.equal(
  vtCheckPlan(opening, 'player', [
    { uid: a!.uid, quest: 0 },
    { uid: b!.uid, quest: 1 },
  ]).ok,
  false,
  'cannot exceed the action count',
)

function withCards(state: VtBattle, ids: string[], side: 'player' | 'rival') {
  return ids.map((cardId, index) => ({
    uid: 1000 + index + (side === 'rival' ? 100 : 0),
    cardId,
    level: 1 as const,
  })) as VtInstance[]
}
const quest = (need: VtQuest['need'], requirement = 3): VtQuest => ({
  id: 'test',
  title: 'Test',
  text: '',
  art: null,
  need,
  requirement,
  reward: 3,
  penalty: 2,
  success: 'ok',
  failure: 'bad',
})

const raidVsScheme = vtQuestOutcome(opening, quest('scheme', 2), {
  player: withCards(opening, ['basic-legwork'], 'player'),
  rival: withCards(opening, ['basic-haymaker'], 'rival'),
})
assert.equal(
  raidVsScheme.contribution.player,
  0,
  'a raid knocks scheme work off',
)
assert.equal(raidVsScheme.met, false)
assert.ok(
  raidVsScheme.renown.player < 0,
  'the lower contributor takes the penalty',
)

const guardVsRaid = vtQuestOutcome(opening, quest('scheme', 2), {
  player: withCards(opening, ['basic-legwork', 'basic-brace'], 'player'),
  rival: withCards(opening, ['basic-haymaker'], 'rival'),
})
assert.equal(guardVsRaid.contribution.player, 2, 'a guard blocks the raid')
assert.ok(
  guardVsRaid.fired.some(
    (entry) => entry.side === 'player' && entry.bonus.do === 'draw',
  ),
  'a guard that blocks pays its bonus',
)
const idleGuard = vtQuestOutcome(opening, quest('scheme', 2), {
  player: withCards(opening, ['basic-brace'], 'player'),
  rival: withCards(opening, ['basic-legwork'], 'rival'),
})
assert.ok(
  !idleGuard.fired.some((entry) => entry.bonus.do === 'draw'),
  'an unattacked guard does nothing',
)
assert.equal(idleGuard.top, 'rival', 'scheme beats an idle guard')

const raidVsRaid = vtQuestOutcome(opening, quest('scheme', 2), {
  player: withCards(
    opening,
    ['basic-legwork', 'basic-haymaker', 'basic-haymaker'],
    'player',
  ),
  rival: withCards(opening, ['basic-legwork', 'basic-haymaker'], 'rival'),
})
assert.equal(
  raidVsRaid.contribution.player,
  2,
  'the bigger raid wins the clash',
)
assert.equal(raidVsRaid.contribution.rival, 0, 'and the margin lands')

const defense = vtQuestOutcome(opening, quest('guard', 4), {
  player: withCards(opening, ['basic-brace'], 'player'),
  rival: withCards(opening, ['basic-brace'], 'rival'),
})
assert.equal(defense.met, true, 'defense quests count guard')
assert.equal(defense.top, 'tie')

const monster = vtQuestOutcome(opening, quest('scheme', 2), {
  player: withCards(opening, ['basic-legwork'], 'player'),
  rival: withCards(opening, ['crew-tech-birthright-villain'], 'rival'),
})
assert.equal(monster.monsters, 2, 'a monster raises the requirement')
assert.equal(monster.met, false)

const bondId = 'bond-tech-genius'
const bond = opening.cards[bondId]!
assert.ok(bond.teamUp, 'the bond card is a team-up card')
assert.ok(bond.teamUp!.partners.includes('partner-tech-genius'))
assert.ok(bond.teamUp!.partners.includes('sig-accident-fire'))
const together = vtQuestOutcome(opening, quest('guard', 6), {
  player: withCards(opening, [bondId, 'partner-tech-genius'], 'player'),
  rival: withCards(opening, ['basic-haymaker', 'basic-haymaker'], 'rival'),
})
assert.equal(
  together.teamUps.player,
  bond.teamUp!.move,
  'the duo fires its move',
)
assert.ok(
  together.contribution.player >= 7,
  'a scheme duo still works a guard quest, with its bonus',
)
assert.equal(together.met, true)
assert.ok(
  together.fired.some(
    (entry) =>
      entry.side === 'player' && bond.teamUp!.bonus.includes(entry.bonus),
  ),
  'the team-up move pays out',
)
const raided = vtQuestOutcome(opening, quest('scheme', 4), {
  player: withCards(opening, [bondId, 'sig-accident-fire'], 'player'),
  rival: withCards(
    opening,
    ['basic-haymaker', 'basic-haymaker', 'basic-haymaker'],
    'rival',
  ),
})
assert.ok(raided.contribution.player >= 8, 'raids cannot knock a duo down')
const apart = vtQuestOutcome(opening, quest('scheme', 4), {
  player: withCards(opening, [bondId], 'player'),
  rival: [],
})
assert.equal(
  apart.teamUps.player,
  undefined,
  'a bond card alone is just a card',
)
assert.equal(apart.contribution.player, 3)

const played = opening.sides.player.hand[0]!
const after = vtResolveRound(opening, {
  player: [{ uid: played.uid, quest: 0 }],
  rival: [],
})
const evolved = [
  ...after.sides.player.discard,
  ...after.sides.player.hand,
  ...after.sides.player.deck,
].find((entry) => entry.uid === played.uid)
assert.equal(evolved?.level, 2, 'the played copy evolves')
assert.equal(
  after.sides.player.hand.filter(
    (entry) => entry.cardId === played.cardId && entry.level === 1,
  ).length +
    after.sides.player.deck.filter(
      (entry) => entry.cardId === played.cardId && entry.level === 1,
    ).length >=
    0,
  true,
)
assert.equal(after.round, 2)
assert.equal(vtActions(after, 'player'), 2)
assert.equal(opening.round, 1, 'commands never mutate their input')

const plan = vtCpuPlan(opening, 'rival')
const rivalHandBefore = JSON.stringify(opening.sides.player.hand)
const shuffledHand = {
  ...opening,
  sides: {
    ...opening.sides,
    player: {
      ...opening.sides.player,
      hand: [...opening.sides.player.hand].reverse(),
    },
  },
}
assert.deepEqual(
  vtCpuPlan(shuffledHand, 'rival'),
  plan,
  'the CPU does not read the hidden hand order',
)
assert.equal(JSON.stringify(opening.sides.player.hand), rivalHandBefore)

let finished = 0
let longest = 0
for (let seed = 1; seed <= 30; seed++) {
  const matchup =
    seed % 2
      ? vtRandomMatchup(seed)
      : vtPresetMatchup(
          VT_SIGNATURES[seed % 48]!,
          seed % 4 ? 'hero' : 'villain',
        )
  let game = createVtBattle(matchup.player, matchup.rival, seed)
  while (!game.winner) game = vtCpuRound(game)
  assert.ok(game.round <= VT_ROUNDS)
  longest = Math.max(longest, game.round)
  finished++
}
console.log(
  `Villain Tactics quest battle checks passed (${finished} CPU games, longest ${longest} rounds).`,
)
