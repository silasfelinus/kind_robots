import assert from 'node:assert/strict'
import { createVtBattle, vtPower } from '../villainTactics/battle'
import { vtCpuRound } from '../villainTactics/cpu'
import {
  vtApplyChoice,
  vtChooseNode,
  vtChooseOption,
  vtOptionAffordable,
  vtRecordRun,
  vtFreshRunMeta,
  vtResolveRunBattle,
  vtRunBattle,
  vtRunFloor,
  vtStartRun,
  vtTakeReward,
  VT_ACTS,
  VT_FLOORS_PER_ACT,
  VT_RUN_MIN_DECK,
  type VtRun,
} from '../villainTactics/graduation'
import { VT_GADGETS, VT_MYSTERIES } from '../villainTactics/graduationContent'
import { vtPartnerCandidates, VT_SIGNATURES } from '../villainTactics/roster'

assert.ok(VT_MYSTERIES.length >= 12, 'at least twelve campus mysteries')
for (const mystery of VT_MYSTERIES) {
  assert.ok(mystery.art, `${mystery.id} uses shipped art`)
  assert.ok(mystery.options.length >= 2 && mystery.options.length <= 3)
}
for (const id of ['shrink-ray', 'auto-evolver', 'power-cell'])
  assert.ok(
    VT_GADGETS.some((gadget) => gadget.id === id),
    `owner gadget ${id} exists`,
  )

function start(seed: number, gadget: string | null = null) {
  const lead = VT_SIGNATURES[seed % VT_SIGNATURES.length]!
  return vtStartRun({
    lead,
    partner: vtPartnerCandidates(lead)[seed % 2]!,
    allegiance: seed % 3 ? 'hero' : 'villain',
    seed,
    gadget: gadget as never,
  })
}

const first = start(11)
assert.equal(first.phase, 'map')
assert.equal(first.deck.length, 20)
assert.ok(!first.deck.some((id) => id.startsWith('bond-')), 'bond is earned')
assert.deepEqual(vtRunFloor(first), vtRunFloor(start(11)), 'floors are seeded')
assert.ok(
  vtRunFloor(first).some((node) => node.kind === 'bout'),
  'act opens with a fight on offer',
)

const shrunk = start(5, 'shrink-ray')
assert.equal(shrunk.phase, 'choose', 'Shrink Ray asks which cards to remove')
const afterShrink = vtApplyChoice(shrunk, [0, 1, 2])
assert.equal(afterShrink.deck.length, 17, 'Shrink Ray shrinks the deck')
assert.equal(
  afterShrink.floor,
  0,
  'a start-of-run choice does not skip a floor',
)
assert.equal(afterShrink.phase, 'map')
assert.throws(
  () =>
    vtApplyChoice(
      { ...shrunk, deck: shrunk.deck.slice(0, VT_RUN_MIN_DECK) },
      [0],
    ),
  /below/,
  'removal respects the minimum deck',
)

const powered = start(7, 'power-cell')
const fightRun = (() => {
  let run = powered
  const index = vtRunFloor(run).findIndex((node) => node.kind === 'bout')
  run = vtChooseNode(run, index)
  return run
})()
const setup = vtRunBattle(fightRun)
const fight = createVtBattle(setup.player, setup.rival, setup.seed, {
  ...setup.options,
  deckOverride: {
    ...setup.options.deckOverride,
    player: Array(20).fill('basic-haymaker'),
  },
})
assert.equal(
  vtPower(fight, 'player', fight.sides.player.hand[0]!),
  3,
  'Power Cell powers up raids in real combat',
)
assert.ok(
  fight.sides.player.renown > fight.sides.rival.renown - 3,
  'ordinary bouts give the player a renown edge',
)
const pocket = createVtBattle(setup.player, setup.rival, setup.seed, {
  ...setup.options,
  mods: { player: { handSize: 1 } },
})
assert.equal(
  pocket.sides.player.hand.length,
  6,
  'a bigger hand size holds more cards',
)

function autoplay(seed: number): VtRun {
  let run = start(seed)
  for (let step = 0; step < 300; step++) {
    if (run.phase === 'graduated' || run.phase === 'failed') return run
    if (run.phase === 'map') {
      const nodes = vtRunFloor(run)
      const prefer = [
        'infirmary',
        'lab',
        'date',
        'mystery',
        'bout',
        'store',
        'club',
        'detention',
        'monster',
        'boss',
      ]
      const lowLife = run.life < run.maxLife * 0.5
      const order = lowLife
        ? prefer
        : [
            'bout',
            'monster',
            'lab',
            'date',
            'mystery',
            'club',
            'store',
            'detention',
            'infirmary',
            'boss',
          ]
      const index = nodes.findIndex(
        (node) =>
          node.kind ===
          order.find((kind) => nodes.some((n) => n.kind === kind)),
      )
      run = vtChooseNode(run, Math.max(0, index))
    } else if (run.phase === 'battle') {
      const setup = vtRunBattle(run)
      let battle = createVtBattle(
        setup.player,
        setup.rival,
        setup.seed,
        setup.options,
      )
      while (!battle.winner) battle = vtCpuRound(battle)
      run = vtResolveRunBattle(run, battle)
    } else if (run.phase === 'event') {
      const option = run.options.find((entry) =>
        vtOptionAffordable(run, entry),
      )!
      run = vtChooseOption(run, option.id)
    } else if (run.phase === 'reward') {
      run = vtTakeReward(run, run.reward!.cards[0] ?? null)
    } else if (run.phase === 'choose') {
      const picks =
        run.choice!.mode === 'remove'
          ? run.deck
              .map((id, index) => ({ id, index }))
              .filter(
                ({ id }) =>
                  id === 'campus-paperwork' || id === 'basic-study-hall',
              )
              .slice(
                0,
                Math.min(run.choice!.count, run.deck.length - VT_RUN_MIN_DECK),
              )
              .map(({ index }) => index)
          : [run.deck.findIndex((id) => (run.levels[id] ?? 1) < 3)].slice(
              0,
              run.choice!.count,
            )
      run = vtApplyChoice(
        run,
        picks.filter((index) => index >= 0),
      )
    }
  }
  throw new Error(`seed ${seed} did not finish`)
}

let graduated = 0
let reachedProm = 0
let bonds = 0
let meta = vtFreshRunMeta()
const RUNS = 40
for (let seed = 1; seed <= RUNS; seed++) {
  const run = autoplay(seed)
  assert.ok(run.deck.length >= VT_RUN_MIN_DECK, `seed ${seed} deck floor`)
  assert.ok(run.act < VT_ACTS.length && run.floor <= VT_FLOORS_PER_ACT)
  if (run.phase === 'graduated') graduated++
  if (run.act >= 2) reachedProm++
  if (run.bond.earned) {
    bonds++
    assert.ok(
      run.deck.some((id) => id.startsWith('bond-')),
      'earned bond card is in the deck',
    )
  }
  meta = vtRecordRun(meta, run)
}
assert.equal(meta.runs, RUNS)
assert.equal(
  meta.gadgets.length,
  Math.min(VT_GADGETS.length, graduated),
  'each graduation unlocks one permanent gadget',
)
assert.ok(graduated >= 1, 'a CPU-driven run can graduate')
console.log(
  `Villain Tactics graduation checks passed (${RUNS} CPU runs: ${graduated} graduated, ${reachedProm} reached Prom Night, ${bonds} earned a bond).`,
)
