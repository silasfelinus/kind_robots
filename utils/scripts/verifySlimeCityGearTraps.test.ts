// Slime City gear and trap redesign (Silas, 2026-12-01 PT; Conductor
// slime-city/t-079): "gear still feel less powerful than a full slot
// blocked ... So we need funner gear and a better gear/character ratio."
// Surplus gear and traps became fighters; each piece that stayed asks a
// question (rig, relay, tap, placement), and traps do different things.
import assert from 'node:assert/strict'
import {
  activateClash,
  applyClashCommand,
  canClashActivate,
  canClashPlay,
  chooseClashCpu,
  clashBalance,
  clashCardText,
  clashDeck,
  clashPower,
  clashTapStage,
  createClash,
  playClash,
  strikeClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import {
  CLASH_GEAR_RULES,
  CLASH_TRAP_RULES,
  clashGearRule,
} from '../slimeCity/clashGear'
import { CLASH_EVOLUTIONS } from '../slimeCity/clashEvolutions'
import {
  CARDS,
  cardById,
  type Side,
  type TeamId,
} from '../slimeCity/prototypes'
import { MYTHIC_WAVE_IDS, PACK_WAVE_IDS } from '../slimeCity/mythicCards'

const CREWS: TeamId[] = [
  'catgirls',
  'bloodfairies',
  'ironjaw',
  'riot',
  'undertow',
  'exchange',
]

// --- Ratio: at least 60% fighters per crew, at most 4 gear and 4 traps.
// The t-080 mythic wave sits on top of each crew's core 40 and is held to
// the same fighters-first rule as a whole, with no gear or traps.
for (const crew of CREWS) {
  const crewCards = CARDS.filter((card) => card.team === crew)
  const cards = crewCards.filter((card) => !PACK_WAVE_IDS.has(card.id))
  const count = (kind: string) =>
    crewCards.filter((c) => c.kind === kind).length
  assert.equal(cards.length, 40, crew + ' still holds 40 core cards')
  assert.ok(
    cards.filter((c) => c.kind === 'creature').length / cards.length >= 0.6,
    crew + ' fields at least 60% fighters (' + count('creature') + ')',
  )
  assert.ok(count('equipment') <= 4, crew + ' keeps at most 4 gear')
  assert.ok(count('trap') <= 4, crew + ' keeps at most 4 traps')
}
const wave = CARDS.filter((card) => MYTHIC_WAVE_IDS.has(card.id))
assert.ok(
  wave.filter((c) => c.kind === 'creature').length / wave.length >= 0.6,
  'the mythic wave is fighters first',
)
assert.ok(wave.every((c) => c.kind !== 'equipment' && c.kind !== 'trap'))
const mercs = CARDS.filter((card) => card.team === 'mercenary')
assert.ok(mercs.filter((c) => c.kind === 'equipment').length <= 4)
assert.ok(mercs.filter((c) => c.kind === 'trap').length <= 4)

// --- Every remaining piece of gear asks a question beyond a stat stick.
for (const card of CARDS.filter((c) => c.kind === 'equipment')) {
  const rule = clashGearRule(card.id)
  const evo = CLASH_EVOLUTIONS[card.id]
  const lead = evo?.[1]
  const decision =
    !!rule?.rig ||
    !!rule?.relay ||
    !!rule?.grants?.length ||
    !!rule?.stages ||
    !!lead?.abilities.some((a) => a.when === 'tap') ||
    !!lead?.static
  assert.ok(decision, card.id + ' has a rig, relay, tap or placement rule')
}
// ...and every remaining trap does something different to its victim.
for (const card of CARDS.filter((c) => c.kind === 'trap')) {
  const rule = CLASH_TRAP_RULES[card.id]
  const lead = CLASH_EVOLUTIONS[card.id]?.[1]
  assert.ok(
    !!rule?.trigger ||
      !!rule?.devour ||
      !!rule?.effects ||
      !!lead?.abilities.some((a) => a.when === 'spring'),
    card.id + ' has a trap effect or trigger of its own',
  )
}
for (const id of [
  ...Object.keys(CLASH_GEAR_RULES),
  ...Object.keys(CLASH_TRAP_RULES),
])
  assert.ok(
    ['equipment', 'trap'].includes(cardById(id).kind),
    id + ' rule belongs to a gear or trap card',
  )
// Card faces still fit at every level.
for (const card of CARDS)
  for (const level of [1, 2, 3])
    assert.ok(
      clashCardText(card, level).length <= 160,
      card.id + ' L' + level + ' face fits 160 characters',
    )
// Converted cards keep the frozen CLASH starter rosters intact.
for (const crew of CREWS) assert.equal(clashDeck(crew).length, 20)

// --------------------------------------------------------------- fixtures
function ready(player: TeamId, enemy: TeamId, active: Side = 'player') {
  const s = createClash(player, enemy, 7)
  s.units = []
  s.traps = []
  s.round = 3
  s.active = active
  s.phase = 'play'
  s.plays = { player: 0, enemy: 0 }
  return s
}
function give(s: ClashState, side: Side, id: string, level = 1): void {
  s.hands[side].push(id)
  s.levels[side][id] = level
}
// Safety-Pin Sniper never strikes, so she is no bench fighter.
const benchIds = CARDS.filter(
  (c) =>
    c.kind === 'creature' &&
    !c.keywords?.length &&
    c.team !== 'mercenary' &&
    c.id !== 'pinprick',
).map((c) => c.id)
function fighter(
  s: ClashState,
  side: Side,
  lane: number,
  extra: Partial<ClashUnit> = {},
): ClashUnit {
  const cardId = extra.cardId ?? benchIds[lane]!
  const b = clashBalance(cardById(cardId), extra.level ?? 1)
  const unit: ClashUnit = {
    uid: s.nextUid++,
    cardId,
    side,
    lane,
    hp: b.hp,
    maxHp: b.hp,
    attack: b.attack,
    armor: b.armor,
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
  s.units.push(unit)
  return unit
}
const at = (s: ClashState, side: Side, lane: number) =>
  s.units.find((u) => u.side === side && u.lane === lane)
function strikeLane(s: ClashState, side: Side, lane: number): ClashState {
  const t = structuredClone(s)
  t.active = side
  t.phase = 'attack'
  t.cursor = lane
  return strikeClash(t, side)
}

// --- RIG: Tour Van Radio parks in an empty alley as a small SWARM fighter.
{
  const s = ready('bloodfairies', 'catgirls')
  give(s, 'player', 's3-bloodfairies-van-radio')
  assert.ok(canClashPlay(s, 'player', 's3-bloodfairies-van-radio', 2))
  const after = playClash(s, 'player', 's3-bloodfairies-van-radio', 2)
  const van = at(after, 'player', 2)!
  assert.ok(van, 'the van stands in the alley')
  assert.equal(van.rig, true)
  assert.equal(van.cardId, 's3-bloodfairies-van-radio')
  assert.ok(van.keywords.includes('swarm'), 'it wears its own radio')
  assert.ok(van.hp >= 4)
  assert.ok(
    !after.discards.player.includes('s3-bloodfairies-van-radio'),
    'a standing rig is not in the discard pile',
  )
  // On an ally it is ordinary gear: no second body.
  const t = ready('bloodfairies', 'catgirls')
  const singer = fighter(t, 'player', 1)
  give(t, 'player', 's3-bloodfairies-van-radio')
  const worn = playClash(t, 'player', 's3-bloodfairies-van-radio', 1)
  assert.equal(worn.units.length, 1)
  assert.ok(worn.units[0]!.keywords.includes('swarm'))
  assert.equal(worn.units[0]!.uid, singer.uid)
  // A rig that falls goes to the discard pile once.
  const rival = structuredClone(after)
  fighter(rival, 'enemy', 2, { attack: 30, hp: 30, maxHp: 30 })
  const smashed = strikeLane(rival, 'enemy', 2)
  assert.ok(!at(smashed, 'player', 2))
  assert.equal(
    smashed.discards.player.filter((id) => id === 's3-bloodfairies-van-radio')
      .length,
    1,
  )
}
// Rooftop Map rig: a small AMBUSH scout holding its own map.
{
  const s = ready('catgirls', 'ironjaw')
  give(s, 'player', 'merc-rooftop-map')
  const scout = at(playClash(s, 'player', 'merc-rooftop-map', 0), 'player', 0)!
  assert.equal(scout.rig, true)
  assert.ok(scout.keywords.includes('ambush'), 'the scout reads its own map')
}
// Spare Pistons pay off on a shoulder-to-shoulder lizard line.
{
  const s = ready('ironjaw', 'catgirls')
  const lizard = fighter(s, 'player', 2)
  give(s, 'player', 'spare-pistons')
  const fitted = playClash(s, 'player', 'spare-pistons', 2)
  const alone = clashPower(
    fitted,
    fitted.units.find((u) => u.uid === lizard.uid)!,
  )
  fighter(fitted, 'player', 3)
  assert.equal(
    clashPower(
      fitted,
      fitted.units.find((u) => u.uid === lizard.uid)!,
    ),
    alone + 1,
  )
}

// --- RELAY: Foundry Plating jumps to the ally beside a fallen wearer.
{
  const s = ready('ironjaw', 'catgirls')
  const wearer = fighter(s, 'player', 2, { hp: 1, maxHp: 1 })
  const heir = fighter(s, 'player', 3)
  give(s, 'player', 'plating')
  const plated = playClash(s, 'player', 'plating', 2)
  assert.ok(at(plated, 'player', 2)!.gear.includes('plating'))
  const before = at(plated, 'player', 3)!.armor
  fighter(plated, 'enemy', 2, { attack: 20 })
  const after = strikeLane(plated, 'enemy', 2)
  assert.ok(!after.units.some((u) => u.uid === wearer.uid), 'wearer falls')
  const next = after.units.find((u) => u.uid === heir.uid)!
  assert.ok(next.gear.includes('plating'), 'the plate jumps next door')
  assert.ok(next.armor > before, 'and bolts on its armor')
}
// Sparkler Corset relays VOLATILE down the line: a chain reaction.
{
  const s = ready('riot', 'catgirls')
  fighter(s, 'player', 1, { hp: 1, maxHp: 1 })
  const heir = fighter(s, 'player', 0)
  give(s, 'player', 'fusevest')
  const vested = playClash(s, 'player', 'fusevest', 1)
  fighter(vested, 'enemy', 1, { attack: 20 })
  const after = strikeLane(vested, 'enemy', 1)
  assert.ok(
    after.units.find((u) => u.uid === heir.uid)!.keywords.includes('volatile'),
  )
}
// No neighbor, no relay.
{
  const s = ready('ironjaw', 'catgirls')
  fighter(s, 'player', 0, { hp: 1, maxHp: 1 })
  fighter(s, 'player', 4)
  give(s, 'player', 'plating')
  const plated = playClash(s, 'player', 'plating', 0)
  fighter(plated, 'enemy', 0, { attack: 20 })
  const after = strikeLane(plated, 'enemy', 0)
  assert.ok(!at(after, 'player', 4)!.gear.includes('plating'))
}

// --- TAP gear: give up the strike for the gear's move.
{
  // Wrecking Fist: swing the chain at the strongest foe anywhere instead.
  const s = ready('ironjaw', 'catgirls')
  const brute = fighter(s, 'player', 1, { hp: 30, maxHp: 30 })
  const across = fighter(s, 'enemy', 1, { hp: 9, maxHp: 9, attack: 1 })
  const star = fighter(s, 'enemy', 4, {
    hp: 20,
    maxHp: 20,
    attack: 6,
    armor: 0,
  })
  give(s, 'player', 'wreckingfist')
  const fisted = playClash(s, 'player', 'wreckingfist', 1)
  assert.ok(clashTapStage(at(fisted, 'player', 1)!), 'the fist offers a tap')
  assert.ok(canClashActivate(fisted, 'player', brute.uid))
  const power = clashPower(fisted, at(fisted, 'player', 1)!)
  const swung = activateClash(fisted, 'player', brute.uid)
  assert.equal(swung.units.find((u) => u.uid === star.uid)!.hp, 20 - power)
  assert.equal(swung.units.find((u) => u.uid === across.uid)!.hp, 9)
  assert.ok(swung.units.find((u) => u.uid === brute.uid)!.attacked)
}
{
  // Cannonball Booster: the wearer's power hits the rival boss, at a cost.
  const s = ready('riot', 'catgirls')
  const flyer = fighter(s, 'player', 3)
  fighter(s, 'enemy', 3)
  give(s, 'player', 'fuse')
  const loaded = playClash(s, 'player', 'fuse', 3)
  const power = clashPower(loaded, at(loaded, 'player', 3)!)
  const boss = loaded.boss.enemy
  const fired = activateClash(loaded, 'player', flyer.uid)
  assert.equal(fired.boss.enemy, boss - power)
  assert.ok(
    fired.units.find((u) => u.uid === flyer.uid)!.hp <
      at(loaded, 'player', 3)!.hp,
    'the cannonball lands hard',
  )
}
{
  // Blood Karaoke Microphone: sing a worn-down rival across to your side.
  const s = ready('bloodfairies', 'catgirls')
  const singer = fighter(s, 'player', 2)
  const mark = fighter(s, 'enemy', 2, { hp: 2 })
  give(s, 'player', 's1-blood-mic')
  const miked = playClash(s, 'player', 's1-blood-mic', 2)
  const sung = activateClash(miked, 'player', singer.uid)
  const crossed = sung.units.find((u) => u.uid === mark.uid)!
  assert.equal(crossed.side, 'player', 'the rival is charmed')
  assert.equal(crossed.enamored, true)
  // The CPU sees the charm: it taps rather than trading blows.
  const cpu = structuredClone(miked)
  cpu.teams = { player: 'catgirls', enemy: 'bloodfairies' }
  for (const u of cpu.units) u.side = u.side === 'player' ? 'enemy' : 'player'
  cpu.active = 'enemy'
  cpu.hands.enemy = []
  assert.deepEqual(chooseClashCpu(cpu, 'enemy'), {
    t: 'activate',
    side: 'enemy',
    uid: singer.uid,
  })
}
{
  // Blackened Palm Oath: seal a deal instead of swinging.
  const s = ready('exchange', 'catgirls')
  const broker = fighter(s, 'player', 0)
  give(s, 'player', 'handshake')
  const oath = playClash(s, 'player', 'handshake', 0)
  s.boss.player = 30
  oath.boss.player = 30
  const hand = oath.hands.player.length
  const sealed = activateClash(oath, 'player', broker.uid)
  assert.equal(sealed.boss.player, 31)
  assert.ok(sealed.hands.player.length + sealed.decks.player.length >= hand)
}

// --- Placement payoffs: alone (Spyglass Visor) and flanked (Saint's Hide).
{
  const s = ready('undertow', 'catgirls')
  const scout = fighter(s, 'player', 0)
  give(s, 'player', 'visor')
  const lone = playClash(s, 'player', 'visor', 0)
  const alone = clashPower(lone, at(lone, 'player', 0)!)
  fighter(lone, 'player', 1)
  assert.equal(
    clashPower(
      lone,
      lone.units.find((u) => u.uid === scout.uid)!,
    ),
    alone - 3,
    'the visor pays off only with no ally beside it',
  )
}
{
  const s = ready('exchange', 'catgirls')
  fighter(s, 'player', 1)
  const saint = fighter(s, 'player', 2)
  give(s, 'player', 'contract')
  const hide = playClash(s, 'player', 'contract', 2)
  const one = clashPower(
    hide,
    hide.units.find((u) => u.uid === saint.uid)!,
  )
  fighter(hide, 'player', 3)
  assert.equal(
    clashPower(
      hide,
      hide.units.find((u) => u.uid === saint.uid)!,
    ),
    one + 2,
    'the hide pays off between two allies',
  )
}
// Lab Escape Atlas maps an escape route: the wearer gains PROWL.
{
  const s = ready('catgirls', 'bloodfairies')
  fighter(s, 'player', 2)
  give(s, 'player', 's2-catgirls-lab-escape-atlas')
  const mapped = playClash(s, 'player', 's2-catgirls-lab-escape-atlas', 2)
  assert.ok(at(mapped, 'player', 2)!.keywords.includes('prowl'))
}

// ------------------------------------------------------------------ traps
function arm(
  player: TeamId,
  enemy: TeamId,
  trap: string,
  lane: number,
  level = 1,
): ClashState {
  const s = ready(player, enemy)
  give(s, 'player', trap, level)
  const armed = playClash(s, 'player', trap, lane)
  armed.active = 'enemy'
  armed.phase = 'play'
  armed.plays = { player: 0, enemy: 0 }
  return armed
}
function arrive(
  s: ClashState,
  id: string,
  lane: number,
  level = 1,
): ClashState {
  const t = structuredClone(s)
  give(t, 'enemy', id, level)
  return playClash(t, 'enemy', id, lane)
}
const catFighter = CARDS.find(
  (c) => c.team === 'catgirls' && c.kind === 'creature' && c.cost <= 2,
)!.id
const sturdy = CARDS.find((c) => {
  if (c.team === 'mercenary' || c.team === 'bloodfairies') return false
  if (c.kind !== 'creature' || c.keywords?.length) return false
  const b = clashBalance(c, 1)
  return b.armor === 0 && b.hp >= 6 && b.hp <= 8 && !CLASH_EVOLUTIONS[c.id]?.[1]
})!
const sturdyCat = sturdy.id
{
  // Scent Mine herds its victim into an adjacent alley.
  const s = arm('catgirls', sturdy.team as TeamId, 'scentmine', 2)
  const herded = arrive(s, sturdyCat, 2)
  const victim = herded.units.find((u) => u.cardId === sturdyCat)
  assert.ok(victim && victim.lane !== 2, 'the victim is pushed aside')
}
{
  // Bloodwire charms a victim it leaves at low life.
  const s = arm('bloodfairies', sturdy.team as TeamId, 'bloodwire', 1)
  const low = arrive(s, sturdyCat, 1)
  const victim = low.units.find((u) => u.cardId === sturdyCat)
  assert.ok(victim, 'the victim survives the floss')
  assert.equal(victim!.side, 'player', 'and is charmed across')
}
{
  // Shock Plate drops its victim a level.
  const s = arm('ironjaw', sturdy.team as TeamId, 'shocktrap', 3)
  const shocked = arrive(s, sturdyCat, 3, 3)
  const victim = shocked.units.find((u) => u.cardId === sturdyCat)
  assert.equal(victim?.level, 2, 'the shock fries a level')
}
{
  // Trapdoor Surprise swallows the top of the rival deck.
  const s = arm('riot', 'catgirls', 'badluck', 0)
  const deck = s.decks.enemy.length
  const sprung = arrive(s, catFighter, 0)
  assert.equal(sprung.decks.enemy.length, deck - 1)
  assert.equal(sprung.trashed?.enemy.length, 1)
}
{
  // Hungry Sigil steals a level: the victim drops one, a hand card rises.
  const s = arm('exchange', sturdy.team as TeamId, 'debttrap', 4)
  give(s, 'player', 'repo', 1)
  const stolen = arrive(s, sturdyCat, 4, 3)
  const victim = stolen.units.find((u) => u.cardId === sturdyCat)
  assert.equal(victim?.level, 2)
  assert.ok(
    Object.values(stolen.levels.player).some((lv) => lv >= 2),
    'a card in hand levels up',
  )
}
{
  // Leech Grate devours what it kills: no last breath, no discard.
  const s = arm('undertow', 'catgirls', 'grate', 2, 3)
  const eaten = arrive(s, catFighter, 2)
  assert.ok(!eaten.units.some((u) => u.cardId === catFighter))
  assert.ok(eaten.trashed?.enemy.includes(catFighter))
  assert.ok(!eaten.discards.enemy.includes(catFighter))
}
{
  // Tripwire GUARDS: it springs on a foe that strikes your fighter here.
  const s = ready('undertow', 'catgirls')
  fighter(s, 'player', 1, { hp: 20, maxHp: 20 })
  give(s, 'player', 'tripwire')
  const armed = playClash(s, 'player', 'tripwire', 1)
  const striker = fighter(armed, 'enemy', 1, { hp: 20, maxHp: 20 })
  const after = strikeLane(armed, 'enemy', 1)
  assert.equal(after.strike?.trap, 'tripwire', 'the guard trap springs')
  assert.equal(after.units.find((u) => u.uid === striker.uid)!.rooted, true)
  assert.ok(!after.traps.some((t) => t.side === 'player' && t.lane === 1))
}
{
  // Red-Tape Sensor is a PERIMETER: a rival arriving next door springs it.
  const s = arm('undertow', 'catgirls', 's3-undertow-red-tape-sensor', 2)
  const next = arrive(s, catFighter, 3)
  assert.ok(
    !next.traps.some((t) => t.side === 'player' && t.lane === 2),
    'the sensor sprang on the neighbor',
  )
}
{
  // The CPU lays a guard trap behind its own blocker facing a rival.
  const s = ready('catgirls', 'undertow', 'enemy')
  fighter(s, 'enemy', 2, { hp: 20, maxHp: 20 })
  fighter(s, 'player', 2, { hp: 4, maxHp: 4, attack: 3 })
  s.hands.enemy = ['tripwire']
  const pick = chooseClashCpu(s, 'enemy')
  assert.deepEqual(pick, {
    t: 'play',
    side: 'enemy',
    card: 'tripwire',
    lane: 2,
  })
}
{
  // The CPU parks a rig in an empty alley rather than holding it.
  const s = ready('catgirls', 'bloodfairies', 'enemy')
  fighter(s, 'player', 1, { attack: 2 })
  s.hands.enemy = ['s3-bloodfairies-van-radio']
  const pick = chooseClashCpu(s, 'enemy')
  assert.equal(pick.t, 'play')
  const after = applyClashCommand(s, pick)
  assert.ok(after.units.some((u) => u.side === 'enemy' && u.rig))
}

console.log(
  'Slime City t-079 gear and traps: ratio, rigs, relay, taps, placement, trap effects and triggers, CPU PASS',
)
