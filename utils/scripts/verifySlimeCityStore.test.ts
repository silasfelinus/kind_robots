// Slime City lab store (conductor slime-city t-002): the BLOODRUSH clock runs
// fixed ticks, pausing freezes it exactly, plays land between ticks, and the
// whole session replays from its command record. Drives the real Pinia store
// with Node's mock timers.
import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import { useSlimeCityStore } from '../../stores/slimeCity'
import {
  isGameShortcutTab,
  useGameHeaderPinsStore,
} from '../../stores/gameHeaderPins'
import { flagSquare, replayMatch, RUSH_TICK_MS } from '../slimeCity/prototypes'
// Slime City achievements are fired by this store (conductor slime-city t-060).
import './verifySlimeCityAchievements.test'

mock.timers.enable({ apis: ['setInterval'] })
setActivePinia(createPinia())
const lab = useSlimeCityStore()
// JOURNEY is closed to players; these checks keep its shelved code working.
lab.journeyOpen = true

const preferences = new Map<string, string>()
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    localStorage: {
      getItem: (key: string) => preferences.get(key) ?? null,
      setItem: (key: string, value: string) => {
        preferences.set(key, value)
      },
    },
  },
})
const pins = useGameHeaderPinsStore()
pins.hydrate()
assert.equal(pins.isPinned('/play/slime-city'), false)
assert.equal(pins.isPinned('/play/slime-city', true), true)
pins.setPinned('/play/slime-city', true)
pins.setPinned('/play/chessweeper', true)
assert.equal(pins.isPinned('/play/slime-city'), true)
pins.setPinned('/play/slime-city', false)
assert.equal(pins.isPinned('/play/slime-city', true), false)
assert.equal(pins.isPinned('/play/chessweeper'), true)
const reloadedPins = useGameHeaderPinsStore(createPinia())
reloadedPins.hydrate()
assert.equal(reloadedPins.isPinned('/play/slime-city', true), false)
assert.equal(reloadedPins.isPinned('/play/chessweeper'), true)
reloadedPins.setPinned('/brainstorm', true)
assert.equal(reloadedPins.isPinned('/brainstorm'), true)
assert.equal(
  isGameShortcutTab({
    route: '/button',
    channelKey: 'projects',
    navigation: true,
  }),
  true,
)
assert.equal(
  isGameShortcutTab({
    route: '/play/slime-city-pvp',
    channelKey: 'arcade',
    navigation: false,
  }),
  false,
)
assert.equal(
  isGameShortcutTab({
    route: '/play/video-generator',
    channelKey: 'projects',
    navigation: true,
  }),
  false,
)
assert.equal(
  isGameShortcutTab({
    route: '/play/checkmate-chaos',
    channelKey: 'arcade',
    navigation: true,
  }),
  true,
)
assert.equal(
  isGameShortcutTab({
    route: '/play/checkmate-chaos',
    channelKey: 'arcade',
    navigation: false,
  }),
  false,
)
assert.equal(reloadedPins.isPinned('/play/checkmate-chaos'), false)
reloadedPins.setPinned('/play/checkmate-chaos', true)
const chaosPins = useGameHeaderPinsStore(createPinia())
chaosPins.hydrate()
assert.equal(chaosPins.isPinned('/play/checkmate-chaos'), true)
chaosPins.setPinned('/play/checkmate-chaos', false)
assert.equal(chaosPins.isPinned('/play/checkmate-chaos'), false)
reloadedPins.setPinned('/admin/slime-city', true)
assert.equal(reloadedPins.isPinned('/admin/slime-city'), false)

// One deck system (t-104): there is no saved Solo/Alliance preference; a
// crew's free starter is the default deck on every device.
assert.equal(lab.clashFormat, 'solo')
assert.equal(lab.deckFormat, 'solo')
assert.equal('setDefaultClashFormat' in lab, false)
assert.equal('hydrateClashFormat' in lab, false)
assert.equal(lab.reducedMotion, false)
lab.setReducedMotion(true)
assert.equal(preferences.get('kr-slime-city-reduced-motion-v1'), 'on')
lab.reducedMotion = false
lab.hydrateReducedMotion()
assert.equal(lab.reducedMotion, true, 'Reduced motion persists per device')
preferences.set('kr-slime-city-reduced-motion-v1', 'sideways')
lab.hydrateReducedMotion()
assert.equal(lab.reducedMotion, true, 'Invalid motion values are ignored')
lab.setReducedMotion(false)
assert.equal(preferences.get('kr-slime-city-reduced-motion-v1'), 'off')
assert.equal(lab.largeText, false)
lab.setLargeText(true)
assert.equal(preferences.get('kr-slime-city-large-text-v1'), 'on')
lab.largeText = false
lab.hydrateLargeText()
assert.equal(lab.largeText, true, 'Large text persists per device')
preferences.set('kr-slime-city-large-text-v1', 'huge')
lab.hydrateLargeText()
assert.equal(lab.largeText, true, 'Invalid text-size values are ignored')
lab.setLargeText(false)
assert.equal(preferences.get('kr-slime-city-large-text-v1'), 'off')
assert.equal(lab.largeCombatNumbers, false)
lab.setLargeCombatNumbers(true)
assert.equal(preferences.get('kr-slime-city-large-combat-numbers-v1'), 'on')
lab.largeCombatNumbers = false
lab.hydrateLargeCombatNumbers()
assert.equal(lab.largeCombatNumbers, true)
lab.setLargeCombatNumbers(false)
assert.equal(preferences.get('kr-slime-city-large-combat-numbers-v1'), 'off')
assert.equal(lab.highContrast, false)
lab.setHighContrast(true)
assert.equal(preferences.get('kr-slime-city-high-contrast-v1'), 'on')
lab.highContrast = false
lab.hydrateHighContrast()
assert.equal(lab.highContrast, true, 'High contrast persists per device')
preferences.set('kr-slime-city-high-contrast-v1', 'max')
lab.hydrateHighContrast()
assert.equal(lab.highContrast, true, 'Invalid contrast values are ignored')
lab.setHighContrast(false)
assert.equal(preferences.get('kr-slime-city-high-contrast-v1'), 'off')
assert.equal(lab.clashSpeed, 'normal')
lab.setClashSpeed('quick')
assert.equal(preferences.get('kr-slime-city-clash-speed-v1'), 'quick')
lab.clashSpeed = 'normal'
lab.hydrateClashSpeed()
assert.equal(lab.clashSpeed, 'quick', 'Clash speed persists per device')
preferences.set('kr-slime-city-clash-speed-v1', 'ludicrous')
lab.hydrateClashSpeed()
assert.equal(lab.clashSpeed, 'quick', 'Invalid speed values are ignored')
lab.setClashSpeed('warp' as never)
assert.equal(lab.clashSpeed, 'quick', 'Unknown speeds are refused')
lab.setClashSpeed('relaxed')
assert.equal(preferences.get('kr-slime-city-clash-speed-v1'), 'relaxed')
lab.setClashSpeed('normal')
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    localStorage: {
      getItem: () => {
        throw new Error('storage blocked')
      },
      setItem: () => {
        throw new Error('storage blocked')
      },
    },
  },
})
assert.doesNotThrow(() => lab.hydrateReducedMotion())
assert.doesNotThrow(() => lab.setReducedMotion(true))
assert.equal(lab.reducedMotion, true)
lab.setReducedMotion(false)
assert.doesNotThrow(() => lab.hydrateLargeText())
assert.doesNotThrow(() => lab.setLargeText(true))
assert.equal(lab.largeText, true)
lab.setLargeText(false)
assert.doesNotThrow(() => lab.hydrateHighContrast())
assert.doesNotThrow(() => lab.setHighContrast(true))
assert.equal(lab.highContrast, true)
lab.setHighContrast(false)
assert.doesNotThrow(() => lab.hydrateClashSpeed())
assert.doesNotThrow(() => lab.setClashSpeed('relaxed'))
assert.equal(lab.clashSpeed, 'relaxed')
lab.setClashSpeed('normal')
assert.equal(lab.clashFormat, 'solo')
delete (globalThis as { window?: unknown }).window

const journeys = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => journeys.get(key) ?? null,
    setItem: (key: string, value: string) => {
      journeys.set(key, value)
    },
    removeItem: (key: string) => {
      journeys.delete(key)
    },
  },
})
await lab.hydrateStory()
assert.equal(lab.canResetJourney, true, 'Guests may reset their own journey')
lab.city = { ...lab.city, cleared: ['pitworks'] }
lab.endingsFound = ['kept-page']
journeys.set('kr-slime-city-story-v1', '{"kept":true}')
assert.equal(await lab.resetGuestJourney('nope'), false)
assert.equal(lab.resetMessage, 'Type RESET to confirm.')
assert.equal(journeys.has('kr-slime-city-story-v1'), true)
assert.deepEqual(lab.endingsFound, ['kept-page'])
assert.equal(await lab.resetGuestJourney(' reset '), true)
const afterReset = journeys.get('kr-slime-city-story-v1')
assert.notEqual(afterReset, '{"kept":true}', 'The old journey is gone')
if (afterReset) assert.deepEqual(JSON.parse(afterReset).city.cleared, [])
assert.deepEqual(lab.city.cleared, [], 'The reset city starts fresh')
assert.deepEqual(lab.endingsFound, [])
delete (globalThis as { localStorage?: unknown }).localStorage

// Seeds: a fresh one per restart, the same one on request
assert.ok(lab.seed >= 100000 && lab.seed < 1000000)
lab.useSeed(424242)
assert.equal(lab.match.seed, 424242)
lab.reset(true)
assert.equal(lab.match.seed, 424242, 'SAME SEED keeps the seed')

// Legacy formats are retired from the game (Silas, 2026-11-08 PT: "we don't
// need the legacy modes, period"): choosing a format now deals Solo Clash.
// The legacy clock below stays covered until its engine is deleted.
lab.chooseMode('bloodrush')
assert.equal(lab.view, 'clash')
assert.equal(lab.clashLaunch.format, 'solo')
assert.equal(lab.clashLaunch.kind, 'practice')
// An abandoned City bout never inherits a practice result.
lab.bout = 'chimera'
lab.playClashFormat('alliance')
assert.equal(lab.bout, null)
assert.equal(lab.clashLaunch.format, 'alliance')
assert.equal(lab.clashSetup().options.alliance?.player.general, lab.activeTeam)
lab.mode = 'bloodrush'
lab.reset()
lab.useSeed(9001)

// Fixed ticks while running
assert.equal(lab.match.round, 1)
lab.toggleRush()
assert.equal(lab.running, true)
mock.timers.tick(RUSH_TICK_MS * 3)
assert.equal(lab.match.round, 4, 'One tick per interval')

// Pause freezes the clock exactly
lab.toggleRush()
assert.equal(lab.running, false)
const frozen = JSON.stringify(lab.match)
mock.timers.tick(RUSH_TICK_MS * 10)
assert.equal(JSON.stringify(lab.match), frozen, 'Paused: nothing advances')

// A between-tick play while paused lands before the next tick
const open = [0, 1, 2, 3, 4, 5].find(
  (y) =>
    !lab.match.units.some((u) => u.x === 0 && u.y === y) &&
    !flagSquare(lab.match, 0, y),
)!
const card = lab.hand.find(
  (c) => c.kind === 'creature' && c.cost <= lab.match.mana,
)!
assert.ok(card, 'BLOODRUSH deals a hand with a creature in it')
lab.chooseCard(card.id)
lab.touchSquare(0, open)
assert.ok(
  lab.match.units.some((u) => u.side === 'player' && u.x === 0 && u.y === open),
)
assert.equal(lab.match.round, 4, 'Deploying does not tick the clock')

// Resume continues from the same tick, and a play while running also lands
lab.toggleRush()
mock.timers.tick(RUSH_TICK_MS)
assert.equal(lab.match.round, 5)
const spell = lab.hand.find(
  (c) => c.kind !== 'creature' && c.cost <= lab.match.mana && lab.ready(c.id),
)
if (spell) lab.chooseCard(spell.id)
mock.timers.tick(RUSH_TICK_MS * 2)
assert.equal(lab.match.round, 7)

// Opening the guide pauses a running clock
lab.openGuide()
assert.equal(lab.running, false)
const atGuide = lab.match.round
mock.timers.tick(RUSH_TICK_MS * 5)
assert.equal(lab.match.round, atGuide)
lab.closeGuide()

// The whole session, pauses included, replays from its commands
assert.deepEqual(
  replayMatch(
    {
      mode: 'bloodrush',
      teamId: lab.activeTeam,
      foeId: lab.match.foeId,
      seed: lab.match.seed,
    },
    lab.match.commands,
  ),
  JSON.parse(JSON.stringify(lab.match)),
)

// Running to the end stops the clock by itself
lab.toggleRush()
mock.timers.tick(RUSH_TICK_MS * 400)
assert.ok(lab.match.victor)
assert.equal(lab.running, false)
const ended = lab.match.round
mock.timers.tick(RUSH_TICK_MS * 5)
assert.equal(lab.match.round, ended)

// Turn formats ignore the clock and advance only on END ROUND
lab.mode = 'blackout'
lab.reset()
lab.useSeed(4817)
lab.toggleRush()
assert.equal(lab.running, false)
lab.nextRound()
assert.equal(lab.match.round, 2)
// Tapping a token opens its card; stance orders are the only board command.
const mine = lab.match.units.find((u) => u.side === 'player')
if (mine) {
  lab.touchSquare(mine.x, mine.y)
  assert.equal(lab.selectedUnit, mine.id)
  assert.equal(lab.inspectedUnit?.id, mine.id)
  lab.orderStance(mine.id, 'defend')
  assert.equal(lab.inspectedUnit?.stance, 'defend')
  lab.touchSquare(mine.x, mine.y)
  assert.equal(lab.selectedUnit, null, 'Tapping it again closes the card')
}
// Drag a card to the discard pile and take it back.
const tossed = lab.hand[0]!
lab.markHandDiscard(tossed.id)
assert.ok(lab.match.markedDiscards.player.includes(tossed.id))
lab.undoDiscard()
assert.equal(lab.match.markedDiscards.player.length, 0)
lab.dispose()
mock.timers.reset()
console.log(
  'Slime City store: fixed ticks, pause/resume, between-tick plays and replay PASS',
)
