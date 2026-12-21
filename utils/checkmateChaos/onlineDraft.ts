import type { MatchRules } from '../multiplayer/match'
import { CATALOG_VERSION, type DeckFormat } from './cards'
import { CHAOS_SCHEDULE } from './chaosClock'
import { initialPosition, toFen } from './chess'
import {
  applyConstructedTurn,
  constructedTurns,
  constructedView,
  createConstructedMatch,
  type ConstructedCommand,
  type ConstructedMatch,
  type ConstructedOutcome,
} from './constructedMatch'
import { chooseConstructedCpuTurn } from './cpu'
import {
  chooseDraftCpuCard,
  createDraft,
  draftedMatchConfig,
  draftView,
  pickDraftCard,
  type DraftState,
} from './draft'
import type { Color } from './effectSlots'

export type OnlineDraftCommand =
  | { kind: 'pick'; instanceId: string; expectedCount: number }
  | { kind: 'turn'; turn: ConstructedCommand & { expectedPly?: number } }

type OnlineDraftState =
  | { phase: 'draft'; draft: DraftState; matchSeed: number }
  | { phase: 'battle'; match: ConstructedMatch }

export type OnlineDraftView =
  | { phase: 'draft'; draft: ReturnType<typeof draftView> }
  | { phase: 'battle'; match: ReturnType<typeof constructedView> }

function color(seat: string): Color {
  if (seat === 'seat-0') return 1
  if (seat === 'seat-1') return -1
  throw new Error('Invalid chess seat')
}

function seat(side: Color): string {
  return side === 1 ? 'seat-0' : 'seat-1'
}

// Compare complete canonical actions, including card instance and targets.
export function commandKey(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const kind = (value as Record<string, unknown>).kind
  if (kind !== 'pick' && kind !== 'turn' && kind !== 'claim-draw') return null
  try {
    return JSON.stringify(value, (_key, item: unknown) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? Object.fromEntries(
            Object.entries(item).sort(([a], [b]) => a.localeCompare(b)),
          )
        : item,
    )
  } catch {
    return null
  }
}

function rulesFor(
  format: DeckFormat | 'constructed',
): MatchRules<
  OnlineDraftState,
  OnlineDraftCommand,
  OnlineDraftView,
  ConstructedOutcome
> {
  return {
    game:
      format === 'constructed'
        ? 'checkmate-chaos-constructed'
        : format === 'standard'
          ? 'checkmate-chaos-draft'
          : 'checkmate-chaos-compact-draft',
    rulesVersion: format === 'constructed' ? 'constructed-1' : 'draft-1',
    contentVersion: String(CATALOG_VERSION),
    create(config) {
      if (
        config.seats.length !== 2 ||
        config.seats[0]?.id !== 'seat-0' ||
        config.seats[1]?.id !== 'seat-1' ||
        config.seats.some(
          (entry) => entry.kind === 'human' && entry.userId === 10,
        )
      )
        throw new Error('Two authenticated chess seats required')
      if (format === 'constructed') {
        if (!config.checkmateDecks) throw new Error('Decks required')
        return {
          phase: 'battle',
          match: createConstructedMatch({
            version: 1,
            catalogVersion: CATALOG_VERSION,
            initialFen: toFen(initialPosition('classic')),
            seed: config.seed,
            scenario: null,
            decks: config.checkmateDecks,
            chaos: CHAOS_SCHEDULE,
          }),
        }
      }
      return {
        phase: 'draft',
        draft: createDraft(config.seed ^ 0x243f6a88, format),
        matchSeed: config.seed ^ 0x85a308d3,
      }
    },
    activeSeats(state) {
      if (state.phase === 'draft')
        return ([1, -1] as const)
          .filter((side) => !draftView(state.draft, side).ready)
          .map(seat)
      return state.match.result
        ? []
        : [seat(state.match.board.position.t as Color)]
    },
    legalActions(state, seatId) {
      const side = color(seatId)
      if (state.phase === 'draft') {
        const view = draftView(state.draft, side)
        return view.options
          .filter((option) => option.enabled)
          .map((option) => ({
            kind: 'pick',
            instanceId: option.instanceId,
            expectedCount: view.picks.length,
          }))
      }
      if (state.match.result || state.match.board.position.t !== side) return []
      return [...constructedTurns(state.match)].map((turn) => ({
        kind: 'turn',
        turn,
      }))
    },
    commandKey,
    apply(state, seatId, command) {
      const side = color(seatId)
      if (state.phase === 'draft' && command.kind === 'pick') {
        const draft = pickDraftCard(
          state.draft,
          side,
          command.instanceId,
          command.expectedCount,
        )
        if (draftView(draft, 1).ready && draftView(draft, -1).ready)
          return {
            phase: 'battle',
            match: createConstructedMatch(
              draftedMatchConfig(
                draft,
                toFen(initialPosition('classic')),
                state.matchSeed,
              ),
            ),
          }
        return { ...state, draft }
      }
      if (state.phase === 'battle' && command.kind === 'turn') {
        if (state.match.board.position.t !== side) throw new Error('Wrong seat')
        return {
          phase: 'battle',
          match: applyConstructedTurn(state.match, command.turn),
        }
      }
      throw new Error('Wrong match phase')
    },
    playerView(state, seatId) {
      const side = color(seatId)
      return state.phase === 'draft'
        ? { phase: 'draft', draft: draftView(state.draft, side) }
        : { phase: 'battle', match: constructedView(state.match, side) }
    },
    terminalResult(state) {
      return state.phase === 'battle' ? state.match.result : null
    },
    cpuChoice(view, legal) {
      const choice =
        view.phase === 'draft'
          ? legal.find(
              (action) =>
                action.kind === 'pick' &&
                action.instanceId === chooseDraftCpuCard(view.draft),
            )
          : (() => {
              const turn = chooseConstructedCpuTurn(view.match, 'normal')
              const key = commandKey({ kind: 'turn', turn })
              return legal.find((action) => commandKey(action) === key)
            })()
      const action = choice ?? legal[0]
      if (!action) throw new Error('No legal action')
      return action
    },
    // Keep draft selections secret even in reconnect recap.
  }
}

export const ONLINE_DRAFT_RULES = rulesFor('standard')
export const ONLINE_COMPACT_DRAFT_RULES = rulesFor('compact')

export function isCheckmateDraftGame(game: unknown): boolean {
  return (
    game === ONLINE_DRAFT_RULES.game || game === ONLINE_COMPACT_DRAFT_RULES.game
  )
}

export const ONLINE_CONSTRUCTED_RULES = rulesFor('constructed')

export function isCheckmateOnlineGame(game: unknown): boolean {
  return (
    isCheckmateDraftGame(game) ||
    game === ONLINE_CONSTRUCTED_RULES.game ||
    game === 'checkmate-chaos-classic' ||
    game === 'checkmate-chaos-960' ||
    game === 'checkmate-chaos-shared'
  )
}
