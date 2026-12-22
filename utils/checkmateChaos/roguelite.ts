import { CATALOG_VERSION, STARTER_DECKS, CARDS, cardById } from './cards'
import { CAMPAIGNS, type Encounter } from './campaigns'
import { createPile } from './cardZones'
import { CHAOS_TIMINGS } from './chaosClock'
import {
  applyConstructedTurn,
  constructedView,
  createSoloRunBattle,
  isLegalRunDeck,
  type ConstructedMatch,
  type ConstructedCommand,
} from './constructedMatch'
import type { CpuDifficulty } from './cpu'

export const RUN_VERSION = 4
export type RunVersion = 1 | 2 | 3 | typeof RUN_VERSION

export function isRunVersion(value: unknown): value is RunVersion {
  return [1, 2, 3, RUN_VERSION].includes(value as number)
}

export const RUN_STARTER = [
  'pawn-parade',
  'horse-trade',
  'bishop-bargain',
  'reinforcement',
  'side-step',
  'rook-guard',
  'knight-guard',
  'clear-the-air',
] as const

type Route = 'safe' | 'bold'
type Stage = 'battle' | 'reward' | 'route' | 'victory' | 'defeat'
type RunCommand =
  | { kind: 'turn'; turn: ConstructedCommand }
  | { kind: 'add'; cardId: string }
  | { kind: 'remove'; index: number }
  | { kind: 'upgrade'; index: number; cardId: string }
  | { kind: 'skip-reward' }
  | { kind: 'route'; route: Route }
  | { kind: 'abandon' }

export type SoloRunCommand = RunCommand
export type SoloRunConfig = {
  version: RunVersion
  catalogVersion: typeof CATALOG_VERSION
  seed: number
  worldId: string
}
export type SoloRun = {
  config: SoloRunConfig
  stage: Stage
  round: number
  route: Route | null
  deck: readonly string[]
  match: ConstructedMatch | null
  commands: readonly RunCommand[]
}

function world(config: SoloRunConfig) {
  const chosen = CAMPAIGNS.find((entry) => entry.id === config.worldId)
  if (
    !chosen ||
    !isRunVersion(config.version) ||
    config.catalogVersion !== CATALOG_VERSION ||
    !Number.isSafeInteger(config.seed)
  )
    throw new Error('Invalid run configuration')
  return chosen
}

// Three encounters: a common training endgame, one of two authored battles,
// then the world's boss. Use the authored battle scenarios only on those rounds.
const trainingFen = '7k/8/5KQ1/8/8/8/8/8 w - - 0 1'

// Card-aware solo battles have a different material economy than the
// cardless story. Author their positions separately, retaining each scenario,
// title, reward pool and turn limit. V1 is kept for existing saved journals.
const soloPositions: Readonly<Record<string, string>> = {
  'royal-shelter': '7k/pp6/5K2/3Q4/8/8/PP6/R7 w - - 0 1',
  'glitter-dare': 'r6k/pp6/5K2/3Q4/8/8/PP6/R5R1 w - - 0 1',
  'sugar-crown': 'r6k/p7/5K2/3Q4/8/8/P7/R5R1 w - - 0 1',
  'ember-vigil': '7k/p1p5/5K2/4Q3/8/8/P1P5/R5R1 w - - 0 1',
  'iron-oath': 'r6k/p1p5/5K2/4Q3/8/8/P1P5/R2B2R1 w - - 0 1',
  'iron-judgment': 'r1b4k/p1p5/5K2/4Q3/8/8/P1P5/R2B2R1 w - - 0 1',
  'house-insurance': '7k/1pp5/5K2/4Q3/8/8/1PP5/1R4R1 w - - 0 1',
  'high-roller': 'r6k/1p6/5K2/3Q4/8/8/1P6/R5R1 w - - 0 1',
  'final-spin': 'nr5k/1pp5/5K2/4Q3/8/8/1PP5/1R4R1 w - - 0 1',
}

function soloEncounter(run: SoloRun, encounter: Encounter): Encounter {
  if (run.config.version === 1) return encounter
  const fen = soloPositions[encounter.id]
  if (!fen) throw new Error('Missing solo battle position')
  return {
    ...encounter,
    fen,
    opening:
      'Break the opposing defenses with your evolving deck. ' +
      (encounter.scenario === 'alternate-destination'
        ? 'Alternate destination colors.'
        : encounter.scenario === 'pawn-after-move'
          ? 'Leave room for after-move pawn placement.'
          : 'Use your material advantage without letting the king escape.'),
  }
}
export function runEncounter(run: SoloRun): Encounter {
  const chosen = world(run.config)
  if (run.round === 0)
    return {
      ...chosen.chapters[0],
      id: chosen.id + '-run-training',
      title: 'Opening Trial',
      fen: trainingFen,
      objective: { kind: 'checkmate' },
      scenario: undefined,
      difficulty: 1,
      maxPlies: 40,
      opening: 'Begin with a small deck and a favorable endgame.',
    }
  if (run.round === 1 && run.route)
    return soloEncounter(run, chosen.chapters[run.route === 'safe' ? 2 : 3])
  if (run.round === 2 && run.route)
    return soloEncounter(run, chosen.chapters[4])
  throw new Error('Invalid run route')
}

export function runDifficulty(run: SoloRun): CpuDifficulty {
  return run.round === 0
    ? 'easy'
    : run.round === 1 && run.route === 'safe'
      ? 'normal'
      : 'hard'
}

function roundSeed(run: SoloRun) {
  return (
    (run.config.seed ^
      Math.imul(run.round + 1, 0x9e3779b1) ^
      (run.route === 'bold' ? 0x243f6a88 : 0)) >>>
    0
  )
}

function beginBattle(run: SoloRun): SoloRun {
  const encounter = runEncounter(run)
  const legacyEnemy = STARTER_DECKS[run.round % STARTER_DECKS.length]!.cards
  const defense = [
    'pawn-guard',
    'rook-guard',
    'bishop-guard',
    'knight-guard',
    'side-step',
    'backstep',
  ]
  // Avoid the recycling reinforcement swarm that overwhelmed every V1 route.
  // The CPU still plays real legal cards, with escalating options/difficulty.
  const enemy =
    run.config.version === 1 || run.round === 0
      ? legacyEnemy.slice(0, run.round === 0 ? 6 : run.round === 1 ? 12 : 15)
      : run.round === 2
        ? [
            ...defense,
            'pawn-parade',
            'clear-the-air',
            'court-dance',
            'horse-trade',
          ]
        : run.route === 'bold'
          ? [...defense, 'pawn-parade', 'clear-the-air']
          : defense
  const match = createSoloRunBattle({
    initialFen: encounter.fen,
    scenario: encounter.scenario ?? null,
    seed: roundSeed(run),
    ...(run.config.version === 3 ? { chaos: CHAOS_TIMINGS.turns } : {}),
    ...(run.config.version >= 4 ? { chaos: CHAOS_TIMINGS.stacking } : {}),
    decks: {
      1: run.deck,
      [-1]: enemy,
    },
  })
  if (match.result) throw new Error('Run encounter starts terminal')
  return { ...run, stage: 'battle', match }
}

export function startSoloRun(config: SoloRunConfig): SoloRun {
  world(config)
  return beginBattle({
    config: { ...config },
    stage: 'battle',
    round: 0,
    route: null,
    deck: [...RUN_STARTER],
    match: null,
    commands: [],
  })
}

export function runRewardOptions(run: SoloRun) {
  if (run.stage !== 'reward') return []
  const encounter = runEncounter(run)
  const preferred = encounter.rewardChoices.filter((id) => cardById(id))
  const remaining = CARDS.map((card) => card.id).filter(
    (id) => !preferred.includes(id),
  )
  const pool = [
    ...preferred,
    ...createPile(remaining, roundSeed(run), 'reward').deck.map(
      (card) => card.cardId,
    ),
  ]
  return [...new Set(pool)]
    .filter(
      (id) =>
        isLegalRunDeck([...run.deck, id]) ||
        run.deck.some(
          (_, index) =>
            isLegalRunDeck(
              run.deck.map((old, i) => (i === index ? id : old)),
            ) && oldCardCheaper(run.deck[index]!, id),
        ),
    )
    .slice(0, 3)
}

function oldCardCheaper(old: string, next: string) {
  return cardById(next)!.points > cardById(old)!.points
}

export function runView(run: SoloRun) {
  return {
    stage: run.stage,
    round: run.round,
    route: run.route,
    deck: [...run.deck],
    encounter: runEncounter(run),
    difficulty: runDifficulty(run),
    battle: run.match ? constructedView(run.match, 1) : null,
    rewardOptions: runRewardOptions(run),
    ending:
      run.stage === 'victory'
        ? world(run.config).endings.victory
        : run.stage === 'defeat'
          ? world(run.config).endings.defeat
          : null,
  }
}

export function applySoloRunCommand(
  run: SoloRun,
  command: RunCommand,
): SoloRun {
  if (run.stage === 'victory' || run.stage === 'defeat')
    throw new Error('Run ended')
  let next: SoloRun
  if (command.kind === 'abandon') {
    next = { ...run, stage: 'defeat' }
  } else if (run.stage === 'battle' && command.kind === 'turn' && run.match) {
    const match = applyConstructedTurn(run.match, command.turn)
    const won = match.result?.kind === 'checkmate' && match.result.winner === 1
    next = { ...run, match }
    if (won) next.stage = run.round === 2 ? 'victory' : 'reward'
    else if (match.result || match.board.ply >= runEncounter(run).maxPlies)
      next.stage = 'defeat'
  } else if (run.stage === 'reward') {
    const deck = [...run.deck]
    const offers = runRewardOptions(run)
    if (command.kind === 'add' && offers.includes(command.cardId))
      deck.push(command.cardId)
    else if (
      command.kind === 'remove' &&
      Number.isInteger(command.index) &&
      command.index >= 0 &&
      command.index < deck.length
    )
      deck.splice(command.index, 1)
    else if (
      command.kind === 'upgrade' &&
      Number.isInteger(command.index) &&
      command.index >= 0 &&
      command.index < deck.length &&
      offers.includes(command.cardId) &&
      oldCardCheaper(deck[command.index]!, command.cardId)
    )
      deck[command.index] = command.cardId
    else if (command.kind !== 'skip-reward')
      throw new Error('Invalid run reward')
    if (!isLegalRunDeck(deck)) throw new Error('Run deck limits exceeded')
    next = { ...run, deck, stage: 'route' }
    if (run.round === 1) next = beginBattle({ ...next, round: 2 })
  } else if (
    run.stage === 'route' &&
    run.round === 0 &&
    command.kind === 'route' &&
    (command.route === 'safe' || command.route === 'bold')
  ) {
    next = beginBattle({ ...run, route: command.route, round: 1 })
  } else throw new Error('Invalid run action')
  return { ...next, commands: [...run.commands, structuredClone(command)] }
}

export function replaySoloRun(
  config: SoloRunConfig,
  commands: readonly RunCommand[],
): SoloRun {
  return commands.reduce(applySoloRunCommand, startSoloRun(config))
}

// Retry starts the identical seed and starting inventory, never grants a
// permanent collection reward or resumes a failed fight with extra cards.
export function retrySoloRun(run: SoloRun): SoloRun {
  if (run.stage !== 'defeat' && run.stage !== 'victory')
    throw new Error('Run still active')
  return startSoloRun(run.config)
}
