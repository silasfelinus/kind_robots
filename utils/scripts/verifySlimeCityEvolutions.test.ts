// Slime City crafted evolutions: the Catgirls pilot (conductor
// projects/slime-city/CLASH-EVOLUTION-PLAN.md, approved 2026-11-08 PT).
// Every pilot card is checked through the real engine: its level stages do
// what the card says, and each level three changes what the card DOES.
import assert from 'node:assert/strict'
import {
  CARDS,
  cardById,
  type Side,
  type TeamId,
} from '../slimeCity/prototypes'
import { MYTHIC_CARDS, PACK_WAVE_IDS } from '../slimeCity/mythicCards'
import { CLASH_TWISTS } from '../slimeCity/clashTwists'
import {
  CLASH_EVOLUTIONS,
  clashCardFlavor,
  clashEvolutionChoice,
  clashEvolutionStage,
  clashStageTitle,
} from '../slimeCity/clashEvolutions'
import {
  applyClashCommand,
  activateClash,
  canClashActivate,
  canClashPlay,
  chooseClashCpu,
  clashBalance,
  clashGrantPower,
  clashDeck,
  clashCardText,
  clashPower,
  createClash,
  endClashTurn,
  nextClashStrike,
  passClash,
  playClash,
  replayClash,
  strikeClash,
  type ClashState,
  type ClashUnit,
  CLASH_NEVER_UPGRADES,
  clashLevel,
} from '../slimeCity/clash'
import { slimeCardArtId, slimeArtId } from '../slimeCity/artManifest'
import { FUSION_PART_CARDS } from '../slimeCity/fusionCards'

// Crew reviews cover each crew's core 40; the t-080 mythic wave has its
// own suite (verifySlimeCityMythics).
const coreCards = CARDS.filter((card) => !PACK_WAVE_IDS.has(card.id))

/** A card crafted wholly in evolutions/*.ts, not one of the first seventy's
 * twist fighters with a layered stage (slime-city/t-081). */
const crafted = (id: string) => !!CLASH_EVOLUTIONS[id] && !CLASH_TWISTS[id]
const PILOT = [
  'splice-runner',
  's1-roof-phantom',
  's1-alley-vet',
  's2-catgirls-parapet-ghost-kitten',
  's3-catgirls-escaped-tiger',
  's3-catgirls-glasswalker',
  'mutual-aid',
  's1-nine-lives',
  's3-catgirls-garrote',
  's3-catgirls-pounce-rig',
  's2-catgirls-backstreet-organ-donor',
]
for (const id of PILOT) assert.ok(CLASH_EVOLUTIONS[id], id + ' is crafted')
for (const id of PILOT) assert.equal(cardById(id).team, 'catgirls', id)
// Silas, 2026-11-08 PT: "300 cards, all need custom better evolutions."
// Every card in the catalog evolves: a hand-built twist or a crafted stage.
for (const card of CARDS)
  assert.ok(
    CLASH_TWISTS[card.id] || CLASH_EVOLUTIONS[card.id],
    card.id + ' has a crafted evolution',
  )
assert.equal(CARDS.length, 300 + MYTHIC_CARDS.length + FUSION_PART_CARDS.length)

// Meat Exchange evolution faces are occult, not generic corporate paperwork.
// The mechanical abilities are still exercised by the full evolution suite below.
// The design pass re-homed some Exchange stages (designPass.ts), so the check
// reads every Exchange card's registered evolution.
const exchangeStages = Object.entries(CLASH_EVOLUTIONS)
  .filter(([id]) => cardById(id).team === 'exchange')
  .flatMap(([, e]) => [
    e[2].title,
    e[3].title,
    ...(e.choice ? [e.choice.stage.title] : []),
  ])
assert.equal(
  exchangeStages.length,
  77,
  'all Exchange stages have authored titles',
)
assert.equal(new Set(exchangeStages).size, exchangeStages.length)
for (const title of [
  'The Choir of Unpaid Bones',
  "The Drowned Chapel's Mercy",
  'The Great Devouring',
  'The Ossuary Opens',
  'The Bone Cart',
])
  assert.ok(
    exchangeStages.includes(title),
    title + ' must keep its occult identity',
  )
// Every crafted card, every faction: real stages that fit the card face.
for (const id of Object.keys(CLASH_EVOLUTIONS)) {
  const card = cardById(id)
  // slime-city/t-081: the first seventy's fighters layer an authored stage
  // on top of their hand-built twist; spells, traps and gear never do.
  assert.ok(
    !CLASH_TWISTS[id] || card.kind === 'creature',
    id + ' is not a hand-built twist too',
  )
  // A trap springs on the rival's turn, and "power now" ends with the round,
  // so a sprung trap may only grant lasting power.
  for (const st of [
    CLASH_EVOLUTIONS[id]![2],
    CLASH_EVOLUTIONS[id]![3],
    ...(CLASH_EVOLUTIONS[id]!.choice
      ? [CLASH_EVOLUTIONS[id]!.choice!.stage]
      : []),
  ])
    for (const ab of st.abilities)
      if (ab.when === 'spring')
        assert.ok(
          !JSON.stringify(ab.do).match(/"do":"power"(?![^}]*"lasting":true)/),
          id + ' ' + st.title + ': no fleeting power on a sprung trap',
        )
  // The pick is kept on fighters and resolved at once for spells; a placed
  // trap or installed gear would forget it, so choices stay off them.
  if (CLASH_EVOLUTIONS[id]!.choice)
    assert.ok(
      card.kind === 'creature' || card.kind === 'spell',
      id + ' choose-one only on fighters and spells',
    )
  const two = clashEvolutionStage(id, 2)!
  const three = clashEvolutionStage(id, 3)!
  // A never-upgrading card (Silas, 2026-12-02 PT) shows one stage at every
  // level; every other card's L3 is a real new stage.
  if (CLASH_NEVER_UPGRADES.has(id)) assert.deepEqual(two, three, id)
  else {
    assert.ok(two.title && three.title && two.title !== three.title, id)
    assert.notDeepEqual(two, three, id + ' L3 is not the L2 again')
  }
  for (const level of [1, 2, 3]) {
    const text = clashCardText(card, level)
    assert.ok(text.length <= 160, id + ' L' + level + ' fits the card face')
  }
  for (const pick of [0, 1] as const)
    assert.ok(clashCardText(card, 3, pick).length <= 160, id + ' option fits')
  assert.equal(clashStageTitle(id, 1), card.name)
}

// Active abilities are authored independently per evolution, not inherited
// from text the player might never have seen at an earlier level.
for (const [id, level] of [
  ['s1-alley-vet', 1],
  ['s1-alley-vet', 2],
  ['s1-alley-vet', 3],
  ['s1-roof-phantom', 2],
  ['s1-roof-phantom', 3],
  ['s3-catgirls-bicycle-clinic', 2],
  ['s3-catgirls-bicycle-clinic', 3],
  ['s3-bloodfairies-mosh-firefly', 2],
  ['s2-ironjaw-foundry-lion', 2],
  ['s2-ironjaw-foundry-lion', 3],
  ['s1-blast-radius', 2],
  ['s1-static-listener', 2],
  ['audit-fiend', 2],
] as const) {
  assert.ok(
    clashEvolutionStage(id, level)?.abilities.some((a) => a.when === 'tap'),
    id + ' L' + level + ' has a real tap trigger',
  )
  assert.match(
    clashCardText(
      cardById(id),
      level,
      clashEvolutionChoice(id, level) ? 0 : undefined,
    ),
    /Tap \(skip strike\): /,
    id + ' L' + level + ' shows its complete active ability',
  )
}

assert.match(
  clashCardText(cardById('s2-ironjaw-foundry-lion'), 3, 1),
  /Tap \(skip strike\): /,
  'the alternate crane-jaw evolution retains its own full tap rule',
)

// --- The pilot is a full Solo Clash side: twenty Catgirls, every one with
// its own level-two and level-three story (six twists + fourteen crafted since
// the design pass rewrote Mau and the Queen as crafted characters, with
// the crafted Second Pounce Rig left to the deck builder). Silas, 2026-11-11
// PT, "yes on gear to fighters": the Ninth Life Collar folds into the Alley
// Veterinarian, a fighter born with its Regen.
{
  const deck = clashDeck('catgirls')
  assert.equal(deck.length, 20)
  assert.equal(new Set(deck).size, 20)
  for (const id of deck) {
    assert.equal(cardById(id).team, 'catgirls', id)
    assert.ok(CLASH_TWISTS[id] || CLASH_EVOLUTIONS[id], id + ' evolves')
  }
  assert.equal(deck.filter((id) => CLASH_TWISTS[id]).length, 6)
  assert.equal(deck.filter((id) => crafted(id)).length, 14)
  assert.ok(!deck.includes('s3-catgirls-pounce-rig'))
  assert.ok(!deck.includes('ninthlife'))
  const fighters = deck.filter((id) => cardById(id).kind === 'creature')
  assert.equal(
    fighters.length,
    14,
    'fighters-first pilot fields fourteen bodies including Patent Shredder',
  )
}

// --- Choose one at level three (approved 2026-11-08 PT).
const CHOICE = ['splice-runner', 's3-catgirls-escaped-tiger', 'mutual-aid']
assert.deepEqual(
  PILOT.filter((id) => clashEvolutionChoice(id, 3)),
  CHOICE,
  'three pilot cards offer a choice',
)
for (const id of CHOICE) {
  const [a, b] = clashEvolutionChoice(id, 3)!
  assert.notEqual(a.title, b.title)
  assert.equal(clashEvolutionChoice(id, 2), undefined, 'only at level three')
  assert.match(clashCardText(cardById(id), 3), /Choose:/)
}

// --- helpers
function fighter(
  side: Side,
  lane: number,
  uid: number,
  extra: Partial<ClashUnit> = {},
): ClashUnit {
  return {
    uid,
    side,
    lane,
    cardId: side === 'player' ? 'lynx' : 'scrapper',
    hp: 6,
    maxHp: 8,
    attack: 3,
    armor: 0,
    keywords: [],
    surge: 0,
    rooted: false,
    ambushUsed: false,
    attacked: false,
    fresh: false,
    gear: [],
    level: 1,
    ...extra,
  }
}
function board(units: ClashUnit[]): ClashState {
  const s = createClash('catgirls', 'riot', 11)
  s.units = units
  s.nextUid = 100
  s.round = 3
  s.plays.player = 0
  return s
}
function cast(s: ClashState, id: string, lane: number, level = 3): ClashState {
  s.hands.player = [id, ...s.hands.player]
  s.levels.player[id] = level
  const next = playClash(s, 'player', id, lane)
  assert.notEqual(
    next,
    s,
    id + ' L' + level + ' is playable in alley ' + (lane + 1),
  )
  return next
}
const at = (s: ClashState, uid: number) => s.units.find((u) => u.uid === uid)
const mine = (s: ClashState, id: string) =>
  s.units.find((u) => u.side === 'player' && u.cardId === id && !u.token)

// Bloodfairies editorial: review every one of the 40 faction identities,
// including the original hand-built twists. Spells cannot trigger combat
// hooks; their upgraded on-cast text must describe real actions.
{
  const cards = coreCards.filter((card) => card.team === 'bloodfairies')
  assert.equal(cards.length, 40, 'all 40 Bloodfairies cards are covered')
  // The design pass rewrote the Queen's twist as a crafted character.
  assert.equal(cards.filter((card) => CLASH_TWISTS[card.id]).length, 9)
  assert.equal(cards.filter((card) => crafted(card.id)).length, 31)
  for (const card of cards) {
    const evo = crafted(card.id) ? CLASH_EVOLUTIONS[card.id] : undefined
    for (const level of [1, 2, 3] as const)
      assert.ok(
        clashCardText(card, level).length <= 160,
        card.id + ' L' + level + ' must fit the card face',
      )
    if (!evo) continue
    assert.ok(evo.levelOneText, card.id + ' needs authored L1 text')
    assert.equal(
      clashCardFlavor(card.id),
      evo.levelOneText,
      card.id + ' L1 text must be displayed',
    )
    for (const stage of [evo[1], evo[2], evo[3], evo.choice?.stage]) {
      if (!stage) continue
      for (const ability of stage.abilities) {
        if (card.kind === 'spell')
          assert.equal(ability.when, 'enter', card.id + ' only casts')
        if (card.kind === 'trap')
          assert.equal(ability.when, 'spring', card.id + ' only springs')
      }
    }
  }
}

function bloodBoard(units: ClashUnit[]): ClashState {
  const s = createClash('bloodfairies', 'riot', 17)
  s.units = units
  s.nextUid = 100
  s.round = 3
  s.plays.player = 0
  return s
}
// Afterparty L2 provides LEECH to a still-wounded teammate.
{
  const s = cast(
    bloodBoard([
      fighter('player', 1, 1, { hp: 2, cardId: 'sprite' }),
      fighter('player', 2, 2, { hp: 3, cardId: 'razor' }),
    ]),
    's2-bloodfairies-afterparty-first-aid',
    2,
    2,
  )
  assert.ok(at(s, 1)!.keywords.includes('leech'))
  assert.ok(at(s, 1)!.hp > 2, 'the patient gets real healing')
}
// Mic Squeal L2: rally a two-wing pit, not just an invisible stat bump.
{
  const s = cast(
    bloodBoard([
      fighter('player', 1, 1, { cardId: 'sprite' }),
      fighter('player', 3, 2, { cardId: 'pogo' }),
      fighter('enemy', 2, 9),
    ]),
    's3-bloodfairies-feedback-burst',
    2,
    2,
  )
  assert.ok(at(s, 1)!.keywords.includes('swarm'))
  assert.ok(at(s, 2)!.keywords.includes('swarm'))
  assert.ok(at(s, 1)!.surge >= 1, 'the pit gets an immediate surge')
}
// Festival Triage L2 drains the attacker across from its healed patient.
{
  const s = cast(
    bloodBoard([
      fighter('player', 2, 1, { hp: 2, cardId: 'sprite' }),
      fighter('enemy', 2, 9, { hp: 8, maxHp: 8 }),
    ]),
    's3-bloodfairies-festival-triage',
    2,
    2,
  )
  assert.equal(at(s, 9)!.hp, 6, 'field transfusion hits the rival')
  assert.ok(at(s, 1)!.hp > 2, 'the patient recovers')
}

// Bassquake's final form offers a real alternative to striking: skip its
// attack to stun the defender across. That activation is not an arrival.
{
  const landed = cast(
    bloodBoard([fighter('enemy', 2, 9)]),
    's2-bloodfairies-bassquake-colossus',
    2,
    3,
  )
  const ready = structuredClone(landed)
  ready.phase = 'play'
  ready.plays.player = 0
  const boss = ready.units.find(
    (unit) =>
      unit.side === 'player' &&
      unit.cardId === 's2-bloodfairies-bassquake-colossus',
  )!
  boss.fresh = false
  assert.ok(canClashActivate(ready, 'player', boss.uid))
  assert.ok(!at(ready, 9)!.rooted, 'the stun does not fire on arrival')
  const tapped = activateClash(ready, 'player', boss.uid)
  assert.ok(at(tapped, 9)!.rooted, 'tapping silences the opposing blocker')
  assert.ok(
    tapped.units.find((unit) => unit.uid === boss.uid)!.attacked,
    'tapping forfeits the strike',
  )
}
// A hidden lot raises a tenant when the trap is sprung, not on its owner
// turn when set (t-079: the Bouncer Banana Peel that did this is a fighter).
{
  const id = 'merc-ghoul-et-lot'
  const armed = cast(
    bloodBoard([
      fighter('player', 0, 1, { cardId: 'sprite' }),
      fighter('player', 4, 2, { cardId: 'pogo' }),
    ]),
    id,
    2,
    2,
  )
  assert.equal(
    armed.units.filter((unit) => unit.side === 'player' && unit.token).length,
    0,
    'arming a trap does not summon a tenant',
  )
  const intrusion = structuredClone(armed)
  intrusion.active = 'enemy'
  intrusion.phase = 'play'
  intrusion.plays.enemy = 0
  intrusion.hands.enemy = ['rat']
  const triggered = playClash(intrusion, 'enemy', 'rat', 2)
  assert.notEqual(triggered, intrusion, 'the rival enters the trapped alley')
  assert.ok(
    triggered.units.some((unit) => unit.side === 'player' && unit.token),
    'the lot raises a ghoul on spring',
  )
}

// Madame Chimera (design pass, 2026-12-02 PT) upgrades the escapees around
// her: at L3 her arrival levels up every other ally and patches them up.
{
  const helped = cast(
    board([fighter('player', 1, 1, { hp: 2, level: 1 })]),
    'chimera',
    2,
    3,
  )
  assert.equal(at(helped, 1)!.level, 2, 'The Pride Evolves levels up an ally')
  assert.ok(at(helped, 1)!.hp > 2, 'and patches the ally up')
  const isolated = cast(board([]), 'chimera', 2, 3)
  assert.equal(
    isolated.units.filter((unit) => unit.side === 'player').length,
    1,
    'a lone Chimera does not create free creatures',
  )
}

// --- Catgirls full-faction review: 8 legacy arcs + 32 data-authored arcs.
// Only units can tap or trigger combat abilities. A spell with an on-hit
// ability prints plausible rules but can NEVER perform it; catch that here.
{
  const cards = coreCards.filter((card) => card.team === 'catgirls')
  assert.equal(cards.length, 40, 'the complete Gene Riot inventory')
  // The design pass rewrote Mau and the Chimera as crafted characters.
  assert.equal(cards.filter((card) => CLASH_TWISTS[card.id]).length, 8)
  assert.equal(cards.filter((card) => crafted(card.id)).length, 32)
  for (const card of cards) {
    assert.ok(CLASH_TWISTS[card.id] || CLASH_EVOLUTIONS[card.id], card.id)
    for (const level of [1, 2, 3])
      assert.ok(
        clashCardText(card, level).length <= 160,
        card.id + ' level ' + level + ' rules fit',
      )
    const evo = crafted(card.id) ? CLASH_EVOLUTIONS[card.id] : undefined
    if (!evo) continue
    assert.ok(evo.levelOneText, card.id + ' has an authored L1 role')
    assert.equal(
      clashCardFlavor(card.id),
      evo.levelOneText,
      card.id + ' L1 role is actually shown to the player',
    )
    for (const st of [evo[1], evo[2], evo[3], evo.choice?.stage]) {
      if (!st) continue
      for (const ability of st.abilities) {
        if (card.kind === 'spell')
          assert.equal(
            ability.when,
            'enter',
            card.id + ' ' + st.title + ': spells only cast once',
          )
        if (card.kind === 'trap')
          assert.equal(
            ability.when,
            'spring',
            card.id + ' ' + st.title + ': traps only spring',
          )
      }
    }
  }
}

// These fixtures use the actual Clash command engine, not just signatures.
// Emergency Molt is a SPELL: its previous on-hit healing never fired.
{
  const s0 = board([fighter('player', 2, 1, { hp: 2, rooted: true })])
  const s = cast(s0, 's2-catgirls-emergency-molt', 2, 2)
  assert.equal(at(s, 1)!.rooted, false, 'molt unstuns its patient on cast')
  assert.ok(at(s, 1)!.armor >= 1, 'molt installs protective skin')
}
// Secondhand Life uses a real death ledger rather than a generic stat grant.
{
  const s0 = board([fighter('player', 2, 1, { hp: 2 })])
  s0.fallen = { player: ['s1-alley-vet'], enemy: [] }
  const s = cast(s0, 's1-clone-salvage', 2, 2)
  assert.equal(
    s.units.filter(
      (unit) =>
        unit.side === 'player' && unit.token && unit.cardId === 's1-alley-vet',
    ).length,
    1,
    'Spare Parts Bin revives the real fallen veterinarian',
  )
  assert.deepEqual(s.fallen!.player, [], 'revival consumes the graveyard')
  const wiped = board([])
  wiped.fallen = { player: ['s1-alley-vet'], enemy: [] }
  const recovered = cast(wiped, 's1-clone-salvage', 2, 2)
  assert.ok(
    recovered.units.some(
      (unit) => unit.token && unit.cardId === 's1-alley-vet',
    ),
    'Secondhand Life works when no friendly fighter survived',
  )
  const withoutLoss = cast(
    board([fighter('player', 2, 1, { hp: 2 })]),
    's1-clone-salvage',
    2,
    2,
  )
  assert.equal(
    withoutLoss.units.filter((unit) => unit.token).length,
    0,
    'the echo is conditional rather than free tempo',
  )
}
// Needle-Thread is a spell, so its L3 arrival must mobilize actual fighters.
{
  const s = cast(
    board([fighter('player', 0, 1), fighter('player', 4, 2)]),
    's2-catgirls-needle-thread-ambush',
    0,
    3,
  )
  assert.ok(at(s, 1)!.keywords.includes('ambush'))
  assert.ok(at(s, 2)!.keywords.includes('ambush'))
  assert.ok(at(s, 1)!.surge >= 1, 'every fighter charges for this round')
}
// Spare Nine Lives' L3 spell should save nearby allies on cast. Its earlier
// tap action was impossible: there is no spell unit to activate next turn.
{
  const s = cast(
    board([
      fighter('player', 0, 1, { hp: 2 }),
      fighter('player', 2, 2, { hp: 2 }),
      fighter('player', 3, 3, { hp: 2 }),
    ]),
    's3-catgirls-spare-lives',
    2,
    3,
  )
  assert.ok(at(s, 3)!.lastChance, 'neighbor receives an actual rescue')
  assert.ok(!at(s, 1)!.lastChance, 'distant fighter remains vulnerable')
  assert.ok(at(s, 1)!.hp > 2, 'the entire wounded crew gets triage')
}

// Splice Runner L3, Midnight Ambulance: role shift into a non-fighting
// rescuer that brings back the last fallen fighter.
{
  const s0 = board([])
  s0.fallen = { player: ['s1-alley-vet'], enemy: [] }
  const s = cast(s0, 'splice-runner', 2)
  const echo = s.units.find((u) => u.token && u.cardId === 's1-alley-vet')
  assert.ok(echo, 'the fallen vet returns')
  assert.equal(echo!.attack, 2)
  assert.equal(echo!.hp, 3)
  assert.equal(clashPower(s, mine(s, 'splice-runner')!), 0, 'never strikes')
  assert.deepEqual(s.fallen!.player, [], 'each fallen fighter returns once')
  assert.match(s.lastEvolution!.detail, /Midnight Ambulance/)
  const empty = cast(board([]), 'splice-runner', 2)
  assert.equal(
    empty.units.filter((u) => u.token).length,
    0,
    'no fallen, no echo',
  )
  const two = cast(
    board([fighter('player', 0, 1, { hp: 2 })]),
    'splice-runner',
    2,
    2,
  )
  assert.equal(at(two, 1)!.hp, 4, 'Contraband Courier heals the most hurt 2')
}
// Rooftop Phantom: choose to tap rather than attack; no free automatic bonus.
{
  const s0 = board([])
  const before = s0.boss.enemy
  const landed = cast(s0, 's1-roof-phantom', 1, 2)
  const uid = mine(landed, 's1-roof-phantom')!.uid
  assert.equal(landed.boss.enemy, before, 'a tap does not fire on arrival')
  assert.ok(
    !canClashActivate(landed, 'player', uid),
    'fresh fighters cannot tap',
  )
  const ready = structuredClone(landed)
  mine(ready, 's1-roof-phantom')!.fresh = false
  const tapped = activateClash(ready, 'player', uid)
  assert.equal(tapped.boss.enemy, before - 2, 'Chimney Leap fires on tap')
  assert.ok(at(tapped, uid)!.attacked, 'tapping spends the strike')
  assert.equal(ready.boss.enemy, before, 'tap input remains immutable')
  assert.equal(activateClash(tapped, 'player', uid), tapped, 'cannot tap twice')
  const blocked = cast(board([fighter('enemy', 1, 9)]), 's1-roof-phantom', 1, 2)
  const blockedReady = structuredClone(blocked)
  mine(blockedReady, 's1-roof-phantom')!.fresh = false
  assert.equal(
    activateClash(
      blockedReady,
      'player',
      mine(blockedReady, 's1-roof-phantom')!.uid,
    ).boss.enemy,
    before - 2,
    // Review note (Silas, 2026-12-01 PT): "Remove the 'no foe across'
    // limitation."
    'Chimney Leap fires with a foe across too',
  )
  // L3 chooses when to move. It does not sidestep without a tap command.
  let k = cast(board([fighter('enemy', 1, 9)]), 's1-roof-phantom', 1)
  const movedUid = mine(k, 's1-roof-phantom')!.uid
  for (const side of ['player', 'enemy'] as const) {
    k = passClash(k, side)
    while (nextClashStrike(k, side) >= 0) k = strikeClash(k, side)
    k = endClashTurn(k, side)
  }
  assert.equal(at(k, movedUid)!.lane, 1, 'tap movement is a real choice')
  k = activateClash(k, 'player', movedUid)
  const moved = at(k, movedUid)!
  assert.notEqual(
    moved.lane,
    1,
    'tapped fighter moves out of the engaged alley',
  )
  assert.equal(Math.abs(moved.lane - 1), 1, 'exactly one alley away')
}
// Alley Veterinarian L1-L3: complete stage text, chosen healing, and Regen.
{
  const s = cast(
    board([
      fighter('player', 0, 1, { hp: 3 }),
      fighter('player', 4, 2, { hp: 8 }),
    ]),
    's1-alley-vet',
    2,
  )
  assert.ok(at(s, 1)!.keywords.includes('regen'))
  assert.ok(!at(s, 2)!.keywords.includes('regen'))
  for (const level of [1, 2, 3] as const) {
    const text = clashCardText(cardById('s1-alley-vet'), level)
    assert.match(
      text,
      /Tap \(skip strike\): heal /,
      'tap rules stand on their own',
    )
    assert.ok(text.length <= 160, 'fully worded stage fits the card face')
  }
  const unit = mine(s, 's1-alley-vet')!
  const ready = structuredClone(s)
  mine(ready, 's1-alley-vet')!.fresh = false
  const next = activateClash(ready, 'player', unit.uid)
  assert.ok(
    next.units.find((u) => u.uid === 1)!.hp >=
      s.units.find((u) => u.uid === 1)!.hp,
  )
  assert.ok(next.units.find((u) => u.uid === unit.uid)!.attacked)
}
// Parapet Ghost-Kitten L3: a smaller, angrier body with a big arrival.
// Since card review #1418 (slime-city/t-092) every level gains power from
// its wounds, so L3 trades life for a little more base attack.
{
  const id = 's2-catgirls-parapet-ghost-kitten'
  const l2 = clashBalance(cardById(id), 2)
  const l3 = clashBalance(cardById(id), 3)
  assert.ok(l3.hp < l2.hp, 'smaller body at L3')
  const s = cast(
    board([
      fighter('enemy', 1, 7),
      fighter('enemy', 2, 8),
      fighter('enemy', 4, 9),
    ]),
    id,
    2,
  )
  assert.ok(at(s, 7)!.rooted && at(s, 8)!.rooted, 'the 3 facing foes freeze')
  assert.ok(!at(s, 9)!.rooted, 'alley 5 is out of reach')
}
// Gene-Spliced Tiger: weaker L1, and at L3 it hunts the strongest foe.
{
  const id = 's3-catgirls-escaped-tiger'
  assert.ok(
    clashBalance(cardById(id), 1).attack < clashBalance(cardById(id), 3).attack,
  )
  const s = cast(
    board([
      fighter('enemy', 0, 7, { attack: 2, hp: 9, maxHp: 9 }),
      fighter('enemy', 4, 8, { attack: 5, hp: 9, maxHp: 9 }),
    ]),
    id,
    2,
  )
  const tiger = mine(s, id)!
  assert.ok(at(s, 8)!.hp < 9, 'it hunts the strongest')
  assert.equal(at(s, 7)!.hp, 9, 'not the weaker one')
  assert.ok(tiger.hp < tiger.maxHp, 'and takes a hit back')
}
// Gutterglass Scout L3 (design pass, 2026-12-02 PT): she leads the breakout,
// teaching every ally PROWL on arrival; a lone scout summons nobody.
{
  const lonely = cast(board([]), 's3-catgirls-glasswalker', 2)
  assert.equal(lonely.units.filter((unit) => unit.side === 'player').length, 1)
  const crowd = cast(
    board([fighter('player', 0, 1), fighter('player', 4, 2)]),
    's3-catgirls-glasswalker',
    2,
  )
  for (const uid of [1, 2])
    assert.ok(at(crowd, uid)!.keywords.includes('prowl'), 'the crowd prowls')
}
// Mutual Aid L3: the healthy get stronger for good, the hurt are healed.
{
  const s = cast(
    board([
      fighter('player', 1, 1, { hp: 8 }),
      fighter('player', 3, 2, { hp: 1, maxHp: 12 }),
    ]),
    'mutual-aid',
    3,
  )
  assert.equal(at(s, 1)!.attack, 4, 'unhurt ally +1 power for good')
  assert.equal(
    at(s, 2)!.attack,
    3,
    'a target still hurt after the heal does not grow',
  )
}
// Nine Lives L3: the whole crew survives one lethal hit at 1 life.
{
  const s = cast(
    board([
      fighter('player', 1, 1),
      fighter('player', 4, 2),
      fighter('enemy', 4, 9, { attack: 20 }),
    ]),
    's1-nine-lives',
    1,
  )
  assert.equal(at(s, 2)!.lastChance, 's1-nine-lives')
  // Its own strike into a 20-power blocker would be lethal; the spare life
  // holds at 1 and is spent.
  let e = passClash(s, 'player')
  while (nextClashStrike(e, 'player') >= 0) e = strikeClash(e, 'player')
  assert.equal(at(e, 2)?.hp, 1, 'the spare life holds')
  assert.ok(!at(e, 2)!.lastChance, 'and is spent')
  assert.match(e.lastEvolution!.detail, /No refunds/)
}
// Catwalk Garrote is a fighter since t-079: at L3 she drops onto the
// strongest foe the moment she lands.
{
  const s = cast(
    board([fighter('enemy', 4, 9, { hp: 30, maxHp: 30, attack: 1 })]),
    's3-catgirls-garrote',
    2,
  )
  assert.ok(at(s, 9)!.hp < 30, "Hangman's Line hunts the strongest foe")
}
// Juniper Two-Leap (was Second Pounce Rig; design pass, 2026-12-02 PT): at
// L3 the loner leaps at the rival boss at the start of every turn.
{
  const finishTurn = (k: ClashState, side: 'player' | 'enemy') => {
    k = passClash(k, side)
    while (nextClashStrike(k, side) >= 0) k = strikeClash(k, side)
    return endClashTurn(k, side)
  }
  let s = finishTurn(cast(board([]), 's3-catgirls-pounce-rig', 2), 'player')
  const before = s.boss.enemy
  s = finishTurn(s, 'enemy')
  assert.ok(s.boss.enemy < before, 'the second leap lands on the boss')
}

// Black Market Run (Splice Runner's other level three): draws two, and the
// pick is recorded in the transcript and on the fighter.
{
  const s0 = board([])
  s0.hands.player = []
  s0.decks.player = ['lynx', 'mau', 'calico']
  s0.hands.player = ['splice-runner']
  s0.levels.player['splice-runner'] = 3
  const s = playClash(s0, 'player', 'splice-runner', 2, 1)
  assert.equal(s.hands.player.length, 2, 'Black Market Run draws 2')
  assert.equal(mine(s, 'splice-runner')!.evoChoice, 1)
  assert.ok(clashPower(s, mine(s, 'splice-runner')!) > 0, 'it still fights')
  assert.deepEqual(s.commands.at(-1), {
    t: 'play',
    side: 'player',
    card: 'splice-runner',
    lane: 2,
    choice: 1,
  })
  const plain = cast(board([]), 'splice-runner', 2)
  assert.equal(mine(plain, 'splice-runner')!.evoChoice, undefined)
  assert.ok(!('choice' in plain.commands.at(-1)!), 'option 0 is the default')
  // A choice below level three is not a choice: nothing is recorded.
  const low = board([])
  low.hands.player = ['splice-runner']
  low.levels.player['splice-runner'] = 2
  const l2 = playClash(low, 'player', 'splice-runner', 2, 1)
  assert.ok(!('choice' in l2.commands.at(-1)!))
}
// Hookmother Gristle (Silas, 2026-12-07 PT: "some weird effect on image 2",
// LV3 "underwhelming"): she no longer levels herself up on arrival; she keeps
// each level she drags down as +1 power and +2 life, and LV3 takes from the
// whole lane.
{
  const id = 's2-exchange-invisible-lien'
  const exchangeBoard = (units: ClashUnit[]): ClashState => {
    const s = createClash('exchange', 'riot', 11)
    s.units = units
    s.nextUid = 100
    s.round = 3
    s.plays.player = 0
    return s
  }
  const base2 = mine(cast(exchangeBoard([]), id, 2, 2), id)!
  const l2 = cast(
    exchangeBoard([fighter('enemy', 2, 1, { level: 2 })]),
    id,
    2,
    2,
  )
  assert.equal(at(l2, 1)!.level, 1, 'the foe across drops a level')
  assert.equal(mine(l2, id)!.level, 2, 'she stays level two')
  assert.equal(mine(l2, id)!.attack, base2.attack + 1)
  assert.equal(mine(l2, id)!.maxHp, base2.maxHp + 2)
  const nothing = cast(exchangeBoard([fighter('enemy', 2, 1)]), id, 2, 2)
  assert.equal(
    mine(nothing, id)!.maxHp,
    base2.maxHp,
    'a level-one foe has no level to take',
  )
  const base3 = mine(cast(exchangeBoard([]), id, 2, 3), id)!
  const l3 = cast(
    exchangeBoard([
      fighter('enemy', 1, 1, { level: 2 }),
      fighter('enemy', 2, 2, { level: 3 }),
      fighter('enemy', 3, 3),
    ]),
    id,
    2,
    3,
  )
  assert.deepEqual(
    [1, 2, 3].map((uid) => at(l3, uid)!.level),
    [1, 2, 1],
  )
  assert.equal(mine(l3, id)!.attack, base3.attack + 2, 'two levels taken')
  assert.equal(mine(l3, id)!.maxHp, base3.maxHp + 4)
}
// Back to the Wild: +3 life, and +2 power with no ally beside it.
{
  const id = 's3-catgirls-escaped-tiger'
  const s0 = board([])
  s0.hands.player = [id]
  s0.levels.player[id] = 3
  const s = playClash(s0, 'player', id, 2, 1)
  const tiger = mine(s, id)!
  assert.equal(tiger.maxHp, clashBalance(cardById(id), 3).hp + 3)
  const alone = clashPower(s, tiger)
  s.units.push(fighter('player', 1, 50))
  assert.equal(clashPower(s, tiger), alone - 2, 'company ends the lone bonus')
}
// Emergency Ward: heal every ally 2 instead of the pharmacy's sharpening.
{
  const s0 = board([
    fighter('player', 1, 1, { hp: 2 }),
    fighter('player', 3, 2, { hp: 3 }),
  ])
  s0.hands.player = ['mutual-aid']
  s0.levels.player['mutual-aid'] = 3
  const s = playClash(s0, 'player', 'mutual-aid', 1, 1)
  assert.equal(at(s, 2)!.hp, 5, 'the ward reaches the whole crew')
  assert.equal(at(s, 2)!.attack, 3, 'no sharpening on this path')
}
// The CPU picks by the board: the ambulance only when someone has fallen.
{
  const cpuPick = (fallen: string[]) => {
    const s = board([])
    s.teams.enemy = 'catgirls'
    s.active = 'enemy'
    s.phase = 'play'
    s.plays.enemy = 0
    s.hands.enemy = ['splice-runner']
    s.levels.enemy['splice-runner'] = 3
    s.fallen = { player: [], enemy: fallen }
    const cmd = chooseClashCpu(s, 'enemy')
    assert.equal(cmd.t, 'play')
    return cmd.t === 'play' ? cmd.choice : undefined
  }
  assert.equal(cpuPick([]), 1, 'nobody to rescue: Black Market Run')
  assert.equal(cpuPick(['mau']), undefined, 'someone fell: Midnight Ambulance')
}

// Backstreet Organ Donor L3: her last donation goes to the most hurt ally.
{
  const id = 's2-catgirls-backstreet-organ-donor'
  let k = board([
    fighter('player', 1, 1, { hp: 2 }),
    fighter('player', 3, 2, { hp: 7 }),
    fighter('player', 2, 3, { cardId: id, level: 3, hp: 1 }),
    fighter('enemy', 2, 9, { attack: 20, hp: 30, maxHp: 30 }),
  ])
  k = passClash(k, 'player')
  while (nextClashStrike(k, 'player') >= 0) k = strikeClash(k, 'player')
  assert.equal(at(k, 3), undefined, 'she falls striking the brute')
  // Card review #1417 (slime-city/t-090): a full heal and +2 power.
  assert.equal(at(k, 1)!.hp, at(k, 1)!.maxHp, 'the most hurt ally is healed')
  assert.equal(at(k, 1)!.attack, 5, 'and +2 power for good')
  assert.equal(at(k, 2)!.hp, 7, 'not the healthier one')
  assert.equal(at(k, 2)!.attack, 3)
}

// Draws earned off-turn wait for the next turn instead of being discarded.
{
  // The Lab Escape Atlas lost its last-breath draw to card review #1421
  // (slime-city/t-092); the Embalmer's Blessing L3 still draws 2 on falling.
  let s = board([
    fighter('player', 2, 1, {
      hp: 1,
      cardId: 's2-exchange-executive-health-coverage',
      level: 3,
    }),
  ])
  s.units.push(fighter('enemy', 2, 9, { attack: 20, hp: 30, maxHp: 30 }))
  s.hands.player = []
  s = passClash(s, 'player')
  while (nextClashStrike(s, 'player') >= 0) s = strikeClash(s, 'player')
  assert.equal(at(s, 1), undefined, 'the embalmer falls')
  assert.equal(s.pendingDraw?.player, 2, 'The Beneficiary Below owes 2 cards')
  s = endClashTurn(s, 'player')
  for (let i = 0; s.active === 'enemy' && i < 50; i++)
    s = applyClashCommand(s, chooseClashCpu(s, 'enemy'))
  assert.equal(s.active, 'player')
  assert.equal(s.hands.player.length, 7, 'drawn on the next turn: 5 + 2')
  assert.equal(s.pendingDraw?.player, 0)
}

// L3 must not quietly drop the L2 job its own design note promises to keep.
// Midnight Janitor still takes his breather, Secondhand Halo still mends,
// and Long Drain Sting still reaches the weakest foe. Real Clash board state.
{
  const janitorStrike = (level: number): ClashState => {
    const source = board([
      fighter('enemy', 2, 9, { hp: 1, maxHp: 8, attack: 0 }),
      fighter('enemy', 4, 10, { hp: 10, maxHp: 10, rooted: true }),
    ])
    let game = cast(source, 'merc-midnight-janitor', 2, level)
    const janitor = mine(game, 'merc-midnight-janitor')!
    janitor.fresh = false
    janitor.hp = 1
    game = passClash(game, 'player')
    while (nextClashStrike(game, 'player') >= 0)
      game = strikeClash(game, 'player')
    return game
  }
  const second = janitorStrike(2)
  const final = janitorStrike(3)
  assert.equal(at(second, 9), undefined, 'the janitor mops up the foe across')
  assert.equal(at(final, 9), undefined, 'Closing Time still needs a knockout')
  const mopped = mine(second, 'merc-midnight-janitor')!.hp
  assert.ok(mopped > 1, 'L2 Mops Up heals the janitor after a knockout')
  assert.equal(
    mine(final, 'merc-midnight-janitor')!.hp,
    mopped,
    'Closing Time keeps the L2 breather on the same knockout',
  )
  assert.ok(
    at(final, 10)!.hp < at(second, 10)!.hp,
    'and then mops the weakest foe on the way out',
  )
}
{
  const source = board([
    fighter('player', 2, 1, { hp: 3, maxHp: 8 }),
    fighter('enemy', 2, 9),
  ])
  source.fallen = { player: [], enemy: [] }
  const second = cast(structuredClone(source), 'merc-secondhand-halo', 2, 2)
  const final = cast(structuredClone(source), 'merc-secondhand-halo', 2, 3)
  assert.ok(at(second, 1)!.hp > 3, 'L2 Still Warm mends the target')
  assert.equal(
    at(final, 1)!.hp,
    at(second, 1)!.hp,
    'with no fallen ally, Previous Owner still mends instead of going weaker',
  )
}
{
  const source = board([
    fighter('enemy', 0, 9, { hp: 3, maxHp: 8, attack: 1 }),
    fighter('enemy', 2, 10, { hp: 12, maxHp: 12, attack: 3 }),
    fighter('enemy', 4, 11, { hp: 16, maxHp: 16, attack: 9 }),
  ])
  source.teams.player = 'undertow'
  const second = cast(
    structuredClone(source),
    's3-undertow-long-drain-sting',
    2,
    2,
  )
  const final = cast(
    structuredClone(source),
    's3-undertow-long-drain-sting',
    2,
    3,
  )
  assert.ok(
    at(second, 9)!.hp < at(source, 9)!.hp,
    'L2 Long Reach stings the weakest foe',
  )
  assert.equal(
    at(final, 9)!.hp,
    at(second, 9)!.hp,
    'Paralytic Line keeps the L2 reach to the weakest',
  )
  assert.ok(!at(second, 11)!.rooted, 'L2 leaves the biggest fish loose')
  assert.ok(at(final, 11)!.rooted, 'L3 also catches the biggest fish')
}

// Mercenaries should not forget their L2 job when L3 earns a new verb.
// Each fixture uses real Clash board state, not only authored stage strings.
{
  const source = board([
    fighter('player', 0, 1),
    fighter('player', 4, 2),
    fighter('enemy', 2, 9, { hp: 16, maxHp: 16 }),
  ])
  const second = cast(structuredClone(source), 'merc-crowd-lightning', 2, 2)
  const final = cast(structuredClone(source), 'merc-crowd-lightning', 2, 3)
  assert.ok(
    at(second, 9)!.hp < at(source, 9)!.hp,
    'L2 petition already strengthens the base zap',
  )
  assert.equal(
    at(final, 9)!.hp,
    at(source, 9)!.hp -
      clashBalance(cardById('merc-crowd-lightning'), 3).power -
      2,
    'Lightning Rod keeps the extra two-point zap on top of L3 base damage',
  )
  assert.equal(
    final.boss.enemy,
    second.boss.enemy - 3,
    'the same crowded petition now reaches the enemy boss',
  )
  assert.deepEqual(
    cast(structuredClone(source), 'merc-crowd-lightning', 2, 3),
    final,
    'Lightning Rod is deterministic on replayed board state',
  )
}
{
  const source = board([
    fighter('player', 1, 1),
    fighter('player', 2, 2),
    fighter('player', 3, 3),
    fighter('enemy', 2, 9, { hp: 16, maxHp: 16 }),
  ])
  const second = cast(
    structuredClone(source),
    'merc-streetlight-confession',
    2,
    2,
  )
  const final = cast(
    structuredClone(source),
    'merc-streetlight-confession',
    2,
    3,
  )
  for (const uid of [1, 3])
    assert.ok(
      at(final, uid)!.surge >= 1 &&
        at(final, uid)!.surge === at(second, uid)!.surge,
      'Streetlight L3 keeps the actual neighboring-fighter rally',
    )
  assert.equal(
    at(final, 9)!.hp,
    at(second, 9)!.hp - 2,
    'the confession now also wounds the opposing defender',
  )
}
{
  const source = board([
    fighter('player', 1, 1, { fresh: true }),
    fighter('player', 3, 2, { fresh: true }),
    fighter('enemy', 1, 10, { hp: 16, maxHp: 16 }),
    fighter('enemy', 2, 9, { hp: 16, maxHp: 16 }),
    fighter('enemy', 3, 11, { hp: 16, maxHp: 16 }),
  ])
  const witchStrike = (level: number): ClashState => {
    let game = cast(structuredClone(source), 'merc-traffic-witch', 2, level)
    mine(game, 'merc-traffic-witch')!.fresh = false
    game = passClash(game, 'player')
    while (nextClashStrike(game, 'player') >= 0)
      game = strikeClash(game, 'player')
    return game
  }
  const second = witchStrike(2)
  const final = witchStrike(3)
  for (const uid of [1, 2])
    assert.ok(
      at(final, uid)!.surge >= 1 &&
        at(final, uid)!.surge === at(second, uid)!.surge,
      'Gridlock keeps the actual adjacent-ally power on a successful hit',
    )
  assert.equal(at(final, 10)!.rooted, true, 'traffic stops the left foe')
  assert.equal(at(final, 11)!.rooted, true, 'traffic stops the right foe')
}

// --- Mercenary board builders should have tactical, counterable L3 payoffs.
// Empty alleys are a resource: the flashmob floods them with fragile 1/1s,
// while the scaffold raises defensive 0-power wings. A full board denies both.
{
  const empty = cast(
    board([fighter('player', 2, 1)]),
    'merc-flashmob-diversion',
    2,
  )
  const dancers = empty.units.filter((u) => u.side === 'player' && u.token)
  assert.ok(dancers.length >= 2, 'flashmob fills more than one open alley')
  assert.ok(dancers.every((u) => u.hp === 1 && u.attack === 1))

  const crowded = board([
    fighter('player', 0, 1),
    fighter('player', 1, 2),
    fighter('player', 3, 3),
    fighter('player', 4, 4),
  ])
  crowded.hands.player = ['merc-flashmob-diversion']
  crowded.levels.player['merc-flashmob-diversion'] = 3
  assert.equal(
    canClashPlay(crowded, 'player', 'merc-flashmob-diversion', 2),
    false,
    'full allied board denies deployment before the flashmob can summon',
  )

  // Living Scaffolding never upgrades (Silas, 2026-12-02 PT): even asked
  // to play at level 3 it lands at level 1, props its neighbors +2 life,
  // and stays level 1 afterwards.
  const scaffold = cast(
    board([fighter('player', 2, 1)]),
    'merc-living-scaffold',
    3,
  )
  const wall = scaffold.units.find((u) => u.cardId === 'merc-living-scaffold')
  assert.equal(wall?.level, 1, 'scaffold never upgrades')
  assert.equal(
    scaffold.units.filter((u) => u.side === 'player' && u.token).length,
    0,
    'no wings: the building is never finished',
  )
  assert.equal(
    clashLevel(scaffold, 'player', 'merc-living-scaffold'),
    1,
    'playing it does not raise its level',
  )
}

// --- Every crafted card runs through the real engine at every level and
// option, on crowded and empty boards, through a full exchange of strikes.
for (const id of Object.keys(CLASH_EVOLUTIONS)) {
  const card = cardById(id)
  const picks: (0 | 1)[] = clashEvolutionChoice(id, 3) ? [0, 1] : [0]
  for (const level of [1, 2, 3])
    for (const pick of picks)
      for (const crowded of [true, false]) {
        const s0 = board(
          crowded
            ? [
                fighter('player', 0, 1, { hp: 3 }),
                fighter('player', 1, 2),
                fighter('player', 3, 3, { hp: 2 }),
                fighter('enemy', 0, 7, { hp: 2 }),
                fighter('enemy', 1, 8, { attack: 6 }),
                fighter('enemy', 2, 9),
                fighter('enemy', 4, 10, { hp: 1 }),
              ]
            : [],
        )
        s0.teams.player = card.team === 'mercenary' ? 'catgirls' : card.team
        s0.fallen = { player: ['lynx'], enemy: ['scrapper'] }
        s0.hands.player = [id]
        s0.levels.player[id] = level
        let lane = -1
        for (const l of [2, 1, 3, 0, 4])
          if (lane < 0 && canClashPlay(s0, 'player', id, l)) lane = l
        if (lane < 0) continue
        let g = playClash(s0, 'player', id, lane, pick)
        assert.notEqual(g, s0, id + ' L' + level + ' plays')
        g = passClash(g, 'player')
        for (let i = 0; !g.victor && i < 400 && g.round < 6; i++)
          g = applyClashCommand(g, chooseClashCpu(g, g.active))
        for (const u of g.units)
          assert.ok(
            Number.isFinite(u.hp) && Number.isFinite(u.attack),
            id + ' keeps numbers finite',
          )
      }
}

// --- Ironjaw: thirty authored L1 jobs, eight retained L3 interactions.
// Real Clash plays catch stages that look good in copy but never execute.
{
  const cards = coreCards.filter((card) => card.team === 'ironjaw')
  assert.equal(cards.length, 40)
  // The design pass rewrote Scrapper and Juggernaut as crafted characters.
  assert.equal(cards.filter((card) => CLASH_TWISTS[card.id]).length, 8)
  assert.equal(cards.filter((card) => crafted(card.id)).length, 32)
  for (const card of cards) {
    const evo = crafted(card.id) ? CLASH_EVOLUTIONS[card.id] : undefined
    if (!evo) continue
    assert.ok(evo.levelOneText, card.id + ' needs a real L1 job')
    assert.equal(clashCardFlavor(card.id), evo.levelOneText)
    for (const level of [1, 2, 3])
      assert.ok(
        clashCardText(card, level).length <= 160,
        card.id + ' L' + level + ' must fit the card face',
      )
  }
}
const ironBoard = (units: ClashUnit[] = []): ClashState => {
  const s = createClash('ironjaw', 'bloodfairies', 41724)
  s.units = units
  s.nextUid = 100
  s.round = 3
  s.phase = 'play'
  s.plays.player = 0
  return s
}
const ironPlay = (s: ClashState, id: string, lane = 2): ClashState => {
  s.hands.player = [id]
  s.levels.player[id] = 3
  assert.ok(canClashPlay(s, 'player', id, lane), id + ' can be played')
  return playClash(s, 'player', id, lane)
}
const ironWorker = (lane: number, uid: number) =>
  fighter('player', lane, uid, { cardId: 'union-millwright' })

// Hammer Register keeps its L2 anti-stun option when L3 arms the whole line.
{
  const s = ironBoard([
    ironWorker(1, 71),
    fighter('player', 2, 72, {
      cardId: 's1-scrap-welder',
      rooted: true,
    }),
    ironWorker(3, 73),
  ])
  const after = ironPlay(s, 's3-ironjaw-hammer-register')
  assert.equal(at(after, 72)!.rooted, false, 'L3 frees the target worker')
  assert.ok(at(after, 71)!.attack > at(s, 71)!.attack)
  assert.ok(at(after, 73)!.attack > at(s, 73)!.attack)
  assert.deepEqual(
    ironPlay(structuredClone(s), 's3-ironjaw-hammer-register'),
    after,
  )
}

// Rivet Shower is no longer a no-op on L3 when no one has fallen.
{
  const s = ironBoard([ironWorker(1, 74), ironWorker(2, 75)])
  s.fallen = { player: [], enemy: [] }
  const after = ironPlay(s, 's2-ironjaw-spare-rivet-shower')
  assert.equal(at(after, 74)!.guard, 1)
}

// The Cook still feeds the next-door crew at L3 and makes the picket tougher.
{
  const s = ironBoard([ironWorker(1, 76), ironWorker(3, 77)])
  const after = ironPlay(s, 's3-ironjaw-union-cook')
  for (const uid of [76, 77]) {
    assert.ok(at(after, uid)!.keywords.includes('regen'))
    assert.equal(at(after, uid)!.maxHp, at(s, uid)!.maxHp + 2)
  }
}

// Night Welder keeps its own L2 incision while arming L3 neighbors.
{
  const s = ironBoard([ironWorker(1, 78), ironWorker(3, 79)])
  const after = ironPlay(s, 's3-ironjaw-night-welder')
  for (const uid of [78, 79])
    assert.ok(at(after, uid)!.keywords.includes('pierce'))
  const welder = after.units.find(
    (unit) =>
      unit.side === 'player' && unit.cardId === 's3-ironjaw-night-welder',
  )!
  assert.ok(welder.keywords.includes('pierce'))
}

// Chockie Pimm (was Forklift Chock; design pass, 2026-12-02 PT): at L3 she
// throws herself in front of the whole dock, giving every ally a last chance.
{
  const s = ironBoard([ironWorker(1, 80), ironWorker(4, 81)])
  const armed = ironPlay(s, 's3-ironjaw-forklift-chock')
  for (const uid of [80, 81])
    assert.equal(
      at(armed, uid)!.lastChance,
      's3-ironjaw-forklift-chock',
      'Whole Dock Covered rescues ally ' + uid,
    )
}

// Union Bolt Clamp still shelters the home line and locks out the rival
// next door, now on arrival as a fighter (t-079).
{
  const s = ironBoard([
    ironWorker(1, 81),
    fighter('enemy', 3, 82, { cardId: 'pogo' }),
  ])
  const armed = ironPlay(s, 's1-bolt-clamp')
  assert.equal(at(armed, 81)!.guard, 1)
  assert.equal(at(armed, 82)!.rooted, true)
}

// --- Undertow: thirty authored L1 jobs, four L3s that keep their L2 job.
{
  const cards = coreCards.filter((card) => card.team === 'undertow')
  assert.equal(cards.length, 40)
  assert.equal(cards.filter((card) => CLASH_TWISTS[card.id]).length, 10)
  assert.equal(cards.filter((card) => crafted(card.id)).length, 30)
  const roles = new Set<string>()
  for (const card of cards) {
    const evo = crafted(card.id) ? CLASH_EVOLUTIONS[card.id] : undefined
    if (!evo) continue
    assert.ok(evo.levelOneText, card.id + ' needs a real L1 job')
    assert.equal(clashCardFlavor(card.id), evo.levelOneText)
    roles.add(evo.levelOneText!)
    for (const level of [1, 2, 3])
      assert.ok(
        clashCardText(card, level).length <= 160,
        card.id + ' L' + level + ' must fit the card face',
      )
  }
  assert.equal(roles.size, 30, 'shared native text gets distinct L1 roles')
}
// --- Riot: thirty authored L1 jobs. Eleven fighters, gear and spells share
// the bare VOLATILE line, so each needs its own strategic role.
{
  const cards = coreCards.filter((card) => card.team === 'riot')
  assert.equal(cards.length, 40)
  assert.equal(cards.filter((card) => CLASH_TWISTS[card.id]).length, 10)
  assert.equal(cards.filter((card) => crafted(card.id)).length, 30)
  const roles = new Set<string>()
  for (const card of cards) {
    const evo = crafted(card.id) ? CLASH_EVOLUTIONS[card.id] : undefined
    if (!evo) continue
    assert.ok(evo.levelOneText, card.id + ' needs a real L1 job')
    assert.equal(clashCardFlavor(card.id), evo.levelOneText)
    roles.add(evo.levelOneText!)
    for (const level of [1, 2, 3])
      assert.ok(
        clashCardText(card, level).length <= 160,
        card.id + ' L' + level + ' must fit the card face',
      )
  }
  assert.equal(roles.size, 30, 'shared native text gets distinct L1 roles')
}
// --- Exchange: thirty authored L1 jobs. Seven cards share the bare COLLECT
// line, five spells "Deal N and stun" and five traps the next-foe template, so
// each needs its own strategic role.
{
  const cards = coreCards.filter((card) => card.team === 'exchange')
  assert.equal(cards.length, 40)
  assert.equal(cards.filter((card) => CLASH_TWISTS[card.id]).length, 10)
  assert.equal(cards.filter((card) => crafted(card.id)).length, 30)
  const roles = new Set<string>()
  for (const card of cards) {
    const evo = crafted(card.id) ? CLASH_EVOLUTIONS[card.id] : undefined
    if (!evo) continue
    assert.ok(evo.levelOneText, card.id + ' needs a real L1 job')
    assert.equal(clashCardFlavor(card.id), evo.levelOneText)
    roles.add(evo.levelOneText!)
    for (const level of [1, 2, 3])
      assert.ok(
        clashCardText(card, level).length <= 160,
        card.id + ' L' + level + ' must fit the card face',
      )
  }
  assert.equal(roles.size, 30, 'shared native text gets distinct L1 roles')
}
// --- Mercenaries: fifty-two authored L1 jobs (Smog Moth and Bribe Rat traded
// their hand-built twists for authored deck jobs, 2026-12-02 PT). Hired help shares keyword lines
// (three "+1 power for good", fifteen "Next foe" traps, repeated swarm,
// ambush and armor lines), so each card names the job a crew hires it for.
{
  const cards = coreCards.filter((card) => card.team === 'mercenary')
  const roles = new Set<string>()
  let authored = 0
  for (const card of cards) {
    const evo = crafted(card.id) ? CLASH_EVOLUTIONS[card.id] : undefined
    if (!evo || CLASH_TWISTS[card.id]) continue
    authored++
    assert.ok(evo.levelOneText, card.id + ' needs a real L1 job')
    assert.equal(clashCardFlavor(card.id), evo.levelOneText)
    roles.add(evo.levelOneText!)
    for (const level of [1, 2, 3])
      assert.ok(
        clashCardText(card, level).length <= 160,
        card.id + ' L' + level + ' must fit the card face',
      )
  }
  assert.equal(authored, 52)
  assert.equal(roles.size, 52, 'shared native text gets distinct L1 roles')
}
const tideBoard = (units: ClashUnit[] = []): ClashState => {
  const s = createClash('undertow', 'bloodfairies', 51724)
  s.units = units
  s.nextUid = 100
  s.round = 3
  s.phase = 'play'
  s.plays.player = 0
  return s
}
const tidePlay = (s: ClashState, id: string, lane = 2): ClashState => {
  s.hands.player = [id]
  s.levels.player[id] = 3
  assert.ok(canClashPlay(s, 'player', id, lane), id + ' can be played')
  return playClash(s, 'player', id, lane)
}
const tideFoe = (lane: number, uid: number, extra: Partial<ClashUnit> = {}) =>
  fighter('enemy', lane, uid, { cardId: 'sprite', fresh: false, ...extra })

// Needle Rain Agent: the L2 cloudburst still lands before the L3 lockdown.
{
  const s = tideBoard([tideFoe(1, 61), tideFoe(2, 62), tideFoe(3, 63)])
  const after = tidePlay(s, 's3-undertow-needle-rain-agent')
  for (const uid of [61, 62, 63])
    assert.equal(at(after, uid)!.hp, at(s, uid)!.hp - 1, 'cloudburst chip')
  assert.deepEqual(
    tidePlay(structuredClone(s), 's3-undertow-needle-rain-agent'),
    after,
  )
}

// Basement Watchdog: off the leash at L3, its last bark still holds the door.
// The duel goes badly against a brute across, and the dying bark roots it.
{
  const s = tideBoard([tideFoe(2, 64, { hp: 30, maxHp: 30, attack: 16 })])
  const after = tidePlay(s, 's3-undertow-basement-watchdog', 2)
  assert.equal(mine(after, 's3-undertow-basement-watchdog'), undefined)
  assert.equal(at(after, 64)!.rooted, true, 'L3 keeps the Alarm Bark')
  assert.deepEqual(
    tidePlay(structuredClone(s), 's3-undertow-basement-watchdog', 2),
    after,
  )
}

// Pip Ogle (was Periscope Lens; design pass, 2026-12-02 PT): at L3 her tap
// snipes the strongest rival anywhere on the board and stuns it.
{
  const s = tideBoard([
    tideFoe(0, 65, { attack: 1, hp: 9, maxHp: 9 }),
    tideFoe(4, 66, { attack: 6, hp: 9, maxHp: 9 }),
  ])
  const landed = tidePlay(s, 's3-undertow-periscope-lens', 2)
  const ready = structuredClone(landed)
  ready.plays.player = 0
  const pip = mine(ready, 's3-undertow-periscope-lens')!
  pip.fresh = false
  const fired = activateClash(ready, 'player', pip.uid)
  assert.ok(at(fired, 66)!.hp < 9, 'Firing Solution hits the strongest')
  assert.ok(at(fired, 66)!.rooted, 'and pins it down')
  assert.equal(at(fired, 65)!.hp, 9, 'the weaker rival is spared')
}

// Captain Ishmaela Barb (was Tunnel Harpoon; design pass, 2026-12-02 PT):
// at L3 she reels the biggest rival under, back on top of its owner's deck,
// and draws a card.
{
  const s = tideBoard([
    tideFoe(1, 68, { hp: 9, maxHp: 9, attack: 1 }),
    tideFoe(2, 69, { hp: 30, maxHp: 30, attack: 6, cardId: 'rat' }),
  ])
  const after = tidePlay(s, 's3-undertow-tunnel-harpoon', 2)
  assert.equal(at(after, 69), undefined, 'Reel It Under bounces the biggest')
  assert.equal(after.decks.enemy[0], 'rat', 'it goes back on top of the deck')
  assert.ok(at(after, 68), 'the smaller rival stays')
  // tidePlay leaves her alone in hand, so the card drawn is all that's left.
  assert.equal(after.hands.player.length, 1, 'and she draws a card')
}

// --- Evolution art: a level shows its painting once wired, else falls back.
assert.equal(
  slimeCardArtId('splice-runner', 1),
  slimeArtId('cards', 'splice-runner'),
)
assert.equal(
  slimeCardArtId('splice-runner', 3),
  slimeArtId('evolutions', 'splice-runner@3') ??
    slimeArtId('cards', 'splice-runner'),
)

assert.equal(
  slimeCardArtId('splice-runner', 3, 1),
  slimeArtId('evolutions', 'splice-runner@3b') ??
    slimeArtId('cards', 'splice-runner'),
  'each choose-one option has its own painting',
)

// --- Determinism with the pilot deck, choices included, from either seat.
for (const seed of [5, 9, 13, 21, 34, 55]) {
  for (const [a, b] of [
    ['catgirls', 'ironjaw'],
    ['riot', 'catgirls'],
  ] as const) {
    let g = createClash(a, b, seed)
    for (let i = 0; !g.victor && i < 2000; i++)
      g = applyClashCommand(g, chooseClashCpu(g, g.active))
    assert.ok(g.victor)
    const again = replayClash(a, b, seed, g.commands)
    assert.deepEqual(again.boss, g.boss)
    assert.deepEqual(again.units, g.units)
  }
}
// A recorded choice replays to the same state.
{
  const s0 = board([])
  s0.hands.player = ['mutual-aid']
  s0.levels.player['mutual-aid'] = 3
  s0.units.push(fighter('player', 1, 1, { hp: 2 }))
  const cmd = {
    t: 'play',
    side: 'player',
    card: 'mutual-aid',
    lane: 1,
    choice: 1,
  } as const
  assert.deepEqual(
    applyClashCommand(s0, cmd),
    playClash(s0, 'player', 'mutual-aid', 1, 1),
  )
}

console.log(
  'Slime City crafted evolutions: ' +
    Object.keys(CLASH_EVOLUTIONS).length +
    ' crafted cards through the real engine; 20-card Catgirls pilot deck, choose-one level threes, art fallback and replay OK',
)

// Silas, 2026-11-10 PT: "we need less random things, and less different
// random things." No evolution picks a random target, and seeded gambles
// are ANARKISS's daredevil signature alone.
for (const [id, evolution] of Object.entries(CLASH_EVOLUTIONS)) {
  const tree = JSON.stringify(evolution)
  assert.ok(!tree.includes('"randomFoe"'), id + ' picks a random target')
  if (tree.includes('"do":"chance"'))
    assert.equal(cardById(id).team, 'riot', id + ' gambles outside ANARKISS')
}

// slime-city/t-041 dead two-slot pass (2026-11-18 PT): the six two-slot
// specials that constructed QA never saw played each gained an authored
// level-one stage, carried into L2/L3 so levelling never loses it. Real-board
// fixture: cast each at level 1 and check its signature actually lands.
{
  const deadPass: [string, (before: ClashState, after: ClashState) => void][] =
    [
      [
        's3-ironjaw-reallocation',
        (b, a) =>
          assert.equal(at(a, 2)!.attack, at(b, 2)!.attack + 1, 'ally raised'),
      ],
      [
        's3-ironjaw-furnace-overdrive',
        (b, a) => {
          assert.equal(at(a, 1)!.attack, at(b, 1)!.attack + 2)
          assert.equal(at(a, 1)!.maxHp, at(b, 1)!.maxHp + 3)
        },
      ],
      [
        's3-riot-wrong-side-of-blast',
        (b, a) => assert.ok(a.boss.enemy <= b.boss.enemy - 2, 'boss shrapnel'),
      ],
      [
        's2-exchange-compound-interest-notice',
        (b, a) =>
          assert.equal(
            a.hands.player.length,
            b.hands.player.length,
            'the notice replaces itself in hand',
          ),
      ],
      [
        's3-exchange-acquisition-clause',
        (b, a) =>
          assert.equal(
            at(a, 1)!.attack,
            at(b, 1)!.attack + 2 + clashGrantPower(1, b.balanceVersion ?? 1),
          ),
      ],
      [
        's3-catgirls-stolen-saw',
        (b, a) => {
          assert.equal(
            at(a, 1)!.attack,
            at(b, 1)!.attack + 1 + clashGrantPower(1, b.balanceVersion ?? 1),
          )
          assert.ok(at(a, 9)!.hp < at(b, 9)!.hp, 'first cut lands across')
        },
      ],
    ]
  // Exercise both replay profiles: the authored stage remains additive.
  for (const version of [1, 2] as const) {
    for (const [id, check] of deadPass) {
      const card = cardById(id)
      const one = clashEvolutionStage(id, 1)
      assert.ok(
        one?.abilities.some((ab) => ab.when === 'enter'),
        id + ' L1',
      )
      const s = createClash(card.team as TeamId, 'catgirls', 11, {
        balanceVersion: version,
      })
      s.units = [
        fighter('player', 1, 1, { cardId: s.hands.player[0]! }),
        fighter('player', 2, 2, { cardId: s.hands.player[0]! }),
        fighter('enemy', 1, 9, { cardId: 'lynx', hp: 8, maxHp: 8 }),
      ]
      s.nextUid = 100
      s.round = 3
      s.plays.player = 0
      s.hands.player = [id, ...s.hands.player.slice(0, 4)]
      s.levels.player[id] = 1
      const before = structuredClone(s)
      const after = playClash(s, 'player', id, 1)
      assert.notEqual(after, s, id + ' L1 is playable')
      check(before, after)
    }
  }
}

// Silas, 2026-11-24 PT: flavor lines are separate from the rules and show
// only where a reading view asks for them.
for (const card of CARDS) {
  const flavor = clashCardFlavor(card.id)
  if (!flavor) continue
  for (const level of [1, 2, 3])
    assert.ok(
      !clashCardText(card, level).includes(flavor),
      card.id + ' L' + level + ' rules never carry the flavor line',
    )
}
