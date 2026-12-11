import assert from 'node:assert/strict'
import { parseLoop } from '../arcade/sound'
import {
  CHAOS_CUES,
  CHAOS_MUSIC,
  CHAOS_MOVE,
  chaosTurnCue,
  newCardPlayed,
} from '../checkmateChaos/sound'
import {
  resetAccountData,
  resetDeviceProgress,
} from '../checkmateChaos/accountProgress'
import {
  runDeviceKey,
  SOLO_RUN_SAVE_KEY,
} from '../checkmateChaos/rogueliteSave'
import { scrapbookDeviceKey } from '../checkmateChaos/scrapbook'
import { storyDeviceKey } from '../checkmateChaos/storySave'
import {
  initialPosition,
  toFen,
  createGame,
  legalMoves,
  playMove,
  parseFen,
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
  chaosAudioMix,
  CHAOS_TEXT_SCALE,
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

const legacy = parseChaosSettings({
  version: 1,
  board: 'jackpot',
  music: false,
})
assert.equal(legacy.board, 'jackpot')
assert.equal(legacy.music, false)
assert.equal(legacy.musicVolume, 80)
assert.equal(legacy.effectsVolume, 80)
assert.equal(legacy.textSize, 'normal')
const tuned = parseChaosSettings({
  version: 1,
  musicVolume: 140,
  effectsVolume: 33.4,
  textSize: 'larger',
})
assert.equal(tuned.musicVolume, 100)
assert.equal(tuned.effectsVolume, 33)
assert.equal(tuned.textSize, 'larger')
assert.equal(CHAOS_TEXT_SCALE[tuned.textSize] > 1, true)
const odd = parseChaosSettings({
  version: 1,
  musicVolume: -5,
  effectsVolume: 'loud',
  textSize: 'huge',
})
assert.equal(odd.musicVolume, 0)
assert.equal(odd.effectsVolume, 80)
assert.equal(odd.textSize, 'normal')
assert.deepEqual(chaosAudioMix(tuned), { music: 1, effects: 0.33 })
assert.deepEqual(chaosAudioMix(legacy), { music: 0, effects: 0.8 })
assert.deepEqual(chaosAudioMix({ ...tuned, effects: false }), {
  music: 1,
  effects: 0,
})

const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const start = parseFen(startFen)
const quiet = parseFen(
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
)
assert.equal(chaosTurnCue({ before: start, after: quiet }), 'move')
const beforeTake = parseFen(
  'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
)
const afterTake = parseFen(
  'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2',
)
assert.equal(chaosTurnCue({ before: beforeTake, after: afterTake }), 'capture')
assert.equal(
  chaosTurnCue({ before: beforeTake, after: afterTake, card: true }),
  'card',
)
const checked = parseFen('4k3/8/8/8/8/8/8/4RK2 b - - 0 1')
assert.equal(chaosTurnCue({ before: checked, after: checked }), 'check')
const mate = { kind: 'checkmate', winner: 1 }
assert.equal(
  chaosTurnCue({ before: start, after: quiet, result: mate, human: 1 }),
  'victory',
)
assert.equal(
  chaosTurnCue({ before: start, after: quiet, result: mate, human: -1 }),
  'defeat',
)
assert.equal(
  chaosTurnCue({ before: start, after: quiet, result: mate, human: null }),
  'victory',
)
assert.equal(
  chaosTurnCue({
    before: start,
    after: quiet,
    result: { kind: 'draw' },
    human: 1,
  }),
  'draw',
)
assert.equal(
  newCardPlayed([{ ply: 1 }], [{ ply: 1 }, { ply: 2, cardId: 'x' }]),
  true,
)
assert.equal(
  newCardPlayed([{ ply: 2, cardId: 'x' }], [{ ply: 2, cardId: 'x' }]),
  false,
)
assert.equal(newCardPlayed(undefined, [{ ply: 3 }]), false)
for (const notes of Object.values(CHAOS_CUES))
  assert.ok(
    notes.length > 0 &&
      notes.every(
        (note) => note.dur > 0 && note.dur <= 0.5 && (note.vol ?? 0) <= 0.08,
      ),
  )

const memory = new Map<string, string>()
const storage = {
  get length() {
    return memory.size
  },
  key: (index: number) => [...memory.keys()][index] ?? null,
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
}
const keep = [
  'kr-checkmate-collection-mark',
  'kr-checkmate-progress-mark-v1:21',
]
for (const key of [
  localMatchKey(21, 'chess'),
  localMatchKey(21, 'cards'),
  settingsDeviceKey(21),
  storyDeviceKey(21),
  scrapbookDeviceKey(21),
  runDeviceKey(21),
  localMatchKey(22, 'chess'),
  ...keep,
])
  memory.set(key, 'x')
resetDeviceProgress(storage, 21)
assert.deepEqual(
  [...memory.keys()].sort(),
  [localMatchKey(22, 'chess'), ...keep].sort(),
)
memory.set(settingsDeviceKey(null), 'x')
resetDeviceProgress(storage, null)
assert.equal(memory.has(settingsDeviceKey(null)), false)
assert.deepEqual(
  resetAccountData({
    kind: 'kr-game-save',
    version: 1,
    game: 'checkmate-chaos',
    savedAt: '',
    data: {
      'kr-checkmate-settings-v1': '{}',
      'kr-checkmate-story-v1': '{}',
      'kr-checkmate-local-chess-v1': '{}',
      'kr-checkmate-local-cards-v1': '{}',
      'kr-checkmate-scrapbook-v1': '{}',
      [SOLO_RUN_SAVE_KEY]: '{}',
      'kr-quests:checkmate-chaos': 'kept',
    },
  }),
  { 'kr-quests:checkmate-chaos': 'kept' },
)
console.log(
  'Settings volumes, text size, turn cues and progress reset scope passed.',
)
