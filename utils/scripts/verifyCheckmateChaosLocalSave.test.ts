import assert from 'node:assert/strict'
import { parseLoop } from '../arcade/sound'
import { CHAOS_MUSIC, CHAOS_MOVE } from '../checkmateChaos/sound'
import {
  initialPosition,
  toFen,
  createGame,
  legalMoves,
  playMove,
} from '../checkmateChaos/chess'
import { CATALOG_VERSION, STARTER_DECKS } from '../checkmateChaos/cards'
import {
  createConstructedMatch,
  constructedTurns,
  applyConstructedTurn,
} from '../checkmateChaos/constructedMatch'
import {
  createSharedMatch,
  sharedTurns,
  applySharedTurn,
  SHARED_POOL_VERSION,
} from '../checkmateChaos/sharedMatch'
import {
  decodeLocal,
  guestJournalAllowed,
  encodeLocal,
  localMatchKey,
  type LocalCheckpoint,
} from '../checkmateChaos/localMatchSave'

import {
  parseChaosSettings,
  DEFAULT_CHAOS_SETTINGS,
  settingsDeviceKey,
  boardStyle,
  pieceLabel,
} from '../checkmateChaos/settings'

for (const mode of ['classic', '960'] as const) {
  const position = initialPosition(mode, 123)
  const move = legalMoves(position)[0]!
  const saved: LocalCheckpoint = {
    journal: {
      version: 1,
      mode,
      replay: {
        version: 1,
        initialFen: toFen(position),
        commands: [{ kind: 'move', move }],
      },
    },
    handoff: true,
    rotate: true,
  }
  assert.deepEqual(
    decodeLocal(encodeLocal(saved)).game,
    playMove(createGame(position), move),
  )
  assert.equal(decodeLocal(encodeLocal(saved)).handoff, true)
}
const config = {
  version: 1 as const,
  catalogVersion: CATALOG_VERSION as typeof CATALOG_VERSION,
  initialFen: toFen(initialPosition('classic')),
  seed: 123,
  scenario: null,
}
const constructed = {
  ...config,
  decks: { 1: STARTER_DECKS[0]!.cards, [-1]: STARTER_DECKS[1]!.cards },
}
const root = createConstructedMatch(constructed)
const command = [...constructedTurns(root)][0]!
const saved: LocalCheckpoint = {
  journal: {
    version: 1,
    mode: 'constructed',
    config: constructed,
    commands: [command],
  },
  handoff: true,
  rotate: false,
}
assert.deepEqual(
  decodeLocal(encodeLocal(saved)).game,
  applyConstructedTurn(root, command),
)
const sharedConfig = {
  ...config,
  poolVersion: SHARED_POOL_VERSION as typeof SHARED_POOL_VERSION,
}
const shared = createSharedMatch(sharedConfig)
const turn = [...sharedTurns(shared)][0]!
assert.deepEqual(
  decodeLocal(
    encodeLocal({
      journal: {
        version: 1,
        mode: 'shared',
        config: sharedConfig,
        commands: [turn],
      },
      handoff: false,
      rotate: true,
    }),
  ).game,
  applySharedTurn(shared, turn),
)
const after = applyConstructedTurn(root, command)
const resigned = after.board.position.t as 1 | -1
const terminal = decodeLocal(
  encodeLocal({ ...saved, handoff: false, resigned }),
).game
assert.deepEqual(terminal.result, { kind: 'resignation', winner: -resigned })
assert.throws(() =>
  decodeLocal(encodeLocal({ ...saved, handoff: true, resigned })),
)
assert.throws(() =>
  decodeLocal(
    encodeLocal({ ...saved, handoff: false, resigned: -resigned as 1 | -1 }),
  ),
)
assert.ok(guestJournalAllowed(saved.journal))
assert.equal(
  guestJournalAllowed({
    version: 1,
    mode: 'constructed',
    config: {
      ...constructed,
      decks: {
        1: [...constructed.decks[1]].reverse(),
        [-1]: constructed.decks[-1],
      },
    },
    commands: [],
  }),
  false,
)
assert.notEqual(localMatchKey(21, 'cards'), localMatchKey(22, 'cards'))
assert.equal(localMatchKey(10, 'cards'), localMatchKey(null, 'cards'))
assert.throws(() =>
  decodeLocal(
    JSON.stringify({ ...saved, journal: { ...saved.journal, version: 99 } }),
  ),
)
assert.throws(() =>
  decodeLocal(
    JSON.stringify({
      ...saved,
      journal: { ...saved.journal, commands: [{ move: { from: -1, to: -1 } }] },
    }),
  ),
)
console.log(
  'Local match journal: four mode replay, handoff, privacy scopes and invalid command rejection passed.',
)
assert.deepEqual(
  parseChaosSettings({ version: 99, board: 'contrast' }),
  DEFAULT_CHAOS_SETTINGS,
)
assert.deepEqual(
  parseChaosSettings({ version: 1, board: '__proto__' }),
  DEFAULT_CHAOS_SETTINGS,
)
const settings = parseChaosSettings({
  version: 1,
  board: 'contrast',
  pieces: 'letters',
  coordinates: false,
  largePieces: true,
})
assert.equal(boardStyle(settings)['--chaos-light'], '#ffffff')
assert.equal(pieceLabel('k', { k: '♚' }, settings), 'k')
assert.notEqual(settingsDeviceKey(21), settingsDeviceKey(22))
assert.equal(settingsDeviceKey(10), settingsDeviceKey(null))

assert.equal(settings.music, true)
assert.equal(settings.effects, true)
assert.equal(parseChaosSettings({ version: 1, music: false }).music, false)
assert.equal(parseChaosSettings({ version: 1, effects: false }).effects, false)

for (const loop of Object.values(CHAOS_MUSIC)) {
  const parsed = parseLoop(loop)
  assert.equal(parsed.length, 16)
  assert.ok(parsed.notes.length > 0)
}
assert.ok(CHAOS_MOVE.every((note) => note.dur > 0 && note.dur < 0.2))
