import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CARDS, cardOf, cardText } from '../utils/bogWitch/cards'
import { chooseMove, CPU_WITCHES } from '../utils/bogWitch/cpu'
import {
  applyMove,
  BOG,
  createMatch,
  legalMoves,
  openTable,
  playMove,
  witchAt,
} from '../utils/bogWitch/engine'
import { accountOfNight, tell } from '../utils/bogWitch/narrate'
import { emptyPouch, payment, pouchSize } from '../utils/bogWitch/pouch'
import { dice } from '../utils/bogWitch/random'
import type { BogCard, MatchState, Move } from '../utils/bogWitch/types'
import { leftInBog, viewFor } from '../utils/bogWitch/view'

function begin(seed = 1, witches = 3): MatchState {
  const names = ['Ash', 'Bryony', 'Cress', 'Dulse'].slice(0, witches)
  const { state } = createMatch({ seed, names })
  state.lantern = 0
  state.turn = 0
  return state
}

/** Puts these cards on top, first one drawn first. */
function stack(state: MatchState, cards: BogCard[]) {
  for (const card of [...cards].reverse()) {
    const index = state.bog.indexOf(card)
    assert.ok(index >= 0)
    state.bog.splice(index, 1)
    state.bog.push(card)
  }
}

/** Everybody but seat 0 has gone home already. */
function alone(state: MatchState) {
  for (const witch of state.witches)
    if (witch.seat !== 0) witch.status = 'burst'
}

const moveTypes = (state: MatchState, seat: number) =>
  legalMoves(openTable(state), seat).map((move) => move.type)

test('there are thirty-six different cards with words that are filled in', () => {
  assert.equal(CARDS.length, 36)
  assert.equal(new Set(CARDS.map((card) => card.id)).size, 36)
  for (const card of CARDS) {
    assert.doesNotMatch(cardText(card), /[{}]|undefined/)
    assert.ok(card.flavor.length > 0 && card.picture.length > 0)
  }
  assert.ok(
    CARDS.filter((card) => card.category === 'familiar' && card.theme).length >=
      3,
  )
})

test('the same seed and moves give the same match, and moves leave the old state alone', () => {
  const first = createMatch({ seed: 42, names: ['A', 'B'] })
  const second = createMatch({ seed: 42, names: ['A', 'B'] })
  assert.deepEqual(first, second)
  const before = JSON.stringify(first.state)
  const next = applyMove(first.state, first.state.turn, { type: 'draw' })
  assert.equal(JSON.stringify(first.state), before)
  assert.deepEqual(
    next,
    applyMove(second.state, second.state.turn, { type: 'draw' }),
  )
})

test('the third curse loses the whole harvest', () => {
  const state = begin()
  alone(state)
  stack(state, ['toad', 'curse', 'curse', 'bone', 'curse'])
  for (let draw = 0; draw < 4; draw += 1) playMove(state, 0, { type: 'draw' })
  assert.equal(pouchSize(witchAt(state, 0).pouch), 2)
  const events = playMove(state, 0, { type: 'draw' })
  assert.ok(events.some((event) => event.type === 'burst' && event.lost === 2))
  assert.equal(state.night, 2)
})

test('nobody can stop before drawing, or act out of turn', () => {
  const state = begin()
  assert.deepEqual(moveTypes(state, 0), ['draw'])
  assert.deepEqual(moveTypes(state, 1), [])
  assert.throws(() => playMove(state, 1, { type: 'draw' }))
  assert.throws(() => playMove(state, 0, { type: 'keep' }))
})

test('the witch who stopped first chooses first', () => {
  const state = begin()
  state.market = ['perfectly-good-swamp-water', 'extremely-questionable-tea']
  for (const witch of state.witches) {
    witch.pouch = { ...emptyPouch(), mushroom: 1, toad: 1, bone: 1 }
    witch.drawn = ['mushroom']
  }
  playMove(state, 0, { type: 'draw' })
  playMove(state, 1, { type: 'keep' })
  playMove(state, 2, { type: 'keep' })
  playMove(state, 0, { type: 'keep' })
  assert.equal(state.phase, 'draft')
  assert.deepEqual(state.draftOrder, [1, 2, 0])
  assert.equal(state.turn, 1)
})

test('wisps stand in for anything, and only when they have to', () => {
  const pouch = { ...emptyPouch(), mushroom: 1, wisp: 1 }
  assert.deepEqual(payment(pouch, { needs: { mushroom: 2 } }), pouch)
  assert.equal(payment(pouch, { needs: { mushroom: 3 } }), null)
  assert.deepEqual(payment(pouch, { any: 1 }), {
    ...emptyPouch(),
    mushroom: 1,
  })
  assert.equal(payment(pouch, { different: 3 }), null)
  assert.equal(
    payment({ ...emptyPouch(), toad: 2 }, cardOf('the-inconvenient-boot').cost),
    null,
  )
  assert.ok(
    payment(
      { ...emptyPouch(), toad: 2 },
      cardOf('the-inconvenient-boot').cost,
      {
        toadsAreWild: true,
        less: 0,
      },
    ),
  )
})

test('familiars at the table do what their cards say', () => {
  const state = begin()
  alone(state)
  witchAt(state, 0).familiars = [
    'his-royal-toadness',
    'the-hat-that-knows-too-much',
    'the-dramatic-opossum',
  ]
  stack(state, ['toad', 'toad', 'curse', 'curse', 'curse'])
  playMove(state, 0, { type: 'draw' })
  assert.equal(witchAt(state, 0).pouch.toad, 2)
  playMove(state, 0, { type: 'peek' })
  assert.equal(viewFor(state, 0).peek?.card, 'toad')
  assert.equal(viewFor(state, 1).peek, null)
  playMove(state, 0, { type: 'draw' })
  assert.equal(witchAt(state, 0).pouch.toad, 3)
  assert.ok(!moveTypes(state, 0).includes('peek'))
  playMove(state, 0, { type: 'draw' })
  playMove(state, 0, { type: 'draw' })
  const events = playMove(state, 0, { type: 'draw' })
  assert.ok(events.some((event) => event.type === 'burst' && event.saved === 2))
})

function hexFrom(card: string): MatchState {
  const state = begin()
  state.phase = 'bewitch'
  state.bewitchOrder = []
  witchAt(state, 0).hexes = [card]
  witchAt(state, 2).renown = 9
  playMove(state, 0, { type: 'hex', card, target: 2 })
  assert.equal(state.night, 2)
  state.turn = 2
  return state
}

test('hexes land the next night', () => {
  const boot = hexFrom('the-inconvenient-boot')
  const size = pouchSize(witchAt(boot, 2).pouch)
  stack(boot, ['bone'])
  playMove(boot, 2, { type: 'draw' })
  assert.equal(pouchSize(witchAt(boot, 2).pouch), size)

  assert.equal(witchAt(hexFrom('eyes-in-the-duckweed'), 2).curses, 1)

  const more = hexFrom('go-on-one-more')
  stack(more, ['bone', 'toad'])
  playMove(more, 2, { type: 'draw' })
  more.turn = 2
  playMove(more, 2, { type: 'keep' })
  assert.equal(witchAt(more, 2).drawn.length, 2)
  assert.equal(witchAt(more, 2).status, 'kept')

  const gift = hexFrom('somebody-elses-problem')
  gift.turn = 0
  witchAt(gift, 2).curses = 2
  stack(gift, ['curse'])
  playMove(gift, 0, { type: 'draw' })
  assert.equal(witchAt(gift, 0).curses, 0)
  assert.equal(witchAt(gift, 2).curses, 2)
})

test('one hex each a night, and a witch can only suffer one', () => {
  const state = begin()
  state.phase = 'bewitch'
  state.bewitchOrder = [1]
  witchAt(state, 0).hexes = ['sticky-fingers', 'butterfingers']
  witchAt(state, 1).hexes = ['go-on-one-more']
  playMove(state, 0, { type: 'hex', card: 'butterfingers', target: 2 })
  assert.equal(state.turn, 1)
  assert.deepEqual(legalMoves(openTable(state), 1), [
    { type: 'hex', card: 'go-on-one-more', target: 0 },
    { type: 'rest' },
  ])
})

test('a view holds nothing a witch should not know', () => {
  const view = viewFor(begin(), 1) as unknown as Record<string, unknown>
  for (const secret of ['bog', 'grimoire', 'seed', 'random'])
    assert.equal(secret in view, false)
})

test('CPU witches finish hundreds of matches by the rules, with every card accounted for', () => {
  const total = Object.values(BOG).reduce((sum, count) => sum + count, 0)
  for (let seed = 1; seed <= 150; seed += 1) {
    const witches = 2 + (seed % 3)
    const { state } = createMatch({
      seed,
      names: Array.from({ length: witches }, (_, seat) => `W${seat}`),
    })
    const roll = dice(seed)
    const begun: number[] = []
    while (state.phase !== 'over') {
      assert.ok(state.moves < 3000)
      const seat = state.turn
      const witch = CPU_WITCHES[(seat + seed) % CPU_WITCHES.length]!
      const move: Move = chooseMove(viewFor(state, seat), {
        witch,
        skill: seed % 2 ? 'damp' : 'murky',
        roll,
      })
      playMove(state, seat, move)
      const drawn = state.witches.reduce(
        (sum, each) => sum + each.drawn.length,
        0,
      )
      assert.equal(state.bog.length + state.discard.length + drawn, total)
      const left = leftInBog(state)
      assert.equal(
        Object.values(left).reduce((sum, count) => sum + count, 0),
        state.bog.length,
      )
      for (const each of state.witches) {
        assert.ok(each.familiars.length <= 3)
        assert.ok(each.renown >= 0)
        assert.ok(Object.values(each.pouch).every((count) => count >= 0))
      }
      if (!begun.includes(state.night)) begun.push(state.night)
    }
    assert.deepEqual(begun, [1, 2, 3, 4, 5, 6])
    assert.ok(state.winners.length > 0)
  }
})

test('a match saved half way carries on the same', () => {
  const { state } = createMatch({ seed: 9, names: ['A', 'B', 'C'] })
  const brain = { witch: CPU_WITCHES[4]!, skill: 'drowned' as const }
  const step = (match: MatchState) =>
    playMove(
      match,
      match.turn,
      chooseMove(viewFor(match, match.turn), { ...brain, roll: dice(0) }),
    )
  for (let move = 0; move < 60; move += 1) step(state)
  const copy = JSON.parse(JSON.stringify(state)) as MatchState
  while (state.phase !== 'over') step(state)
  while (copy.phase !== 'over') step(copy)
  assert.deepEqual(copy, state)
})

test('what happened reads as sentences, and the night adds up', () => {
  const { state, events } = createMatch({ seed: 5, names: ['You', 'Granny'] })
  const teller = { names: ['You', 'Granny'], you: 0 }
  while (state.phase !== 'over')
    events.push(
      ...playMove(
        state,
        state.turn,
        chooseMove(viewFor(state, state.turn), {
          witch: CPU_WITCHES[0]!,
          skill: 'murky',
          roll: dice(state.moves),
        }),
      ),
    )
  for (const event of events) {
    const line = tell(event, teller)
    if (line) assert.doesNotMatch(line.text, /undefined|You \w+s | {2}/)
  }
  const accounts = accountOfNight(events, [0, 0])
  assert.deepEqual(
    accounts.map((account) => account.gained),
    state.witches.map((witch) => witch.renown),
  )
})
