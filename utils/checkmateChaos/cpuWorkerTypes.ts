import type { Game, Move } from './chess'
import type { constructedView, ConstructedCommand } from './constructedMatch'
import type { sharedView, SharedCommand } from './sharedMatch'
import type { CpuDifficulty } from './cpu'
import type { VariantState, VariantTurn } from './variantTurns'

export type CpuRequest =
  | { kind: 'challenge'; board: VariantState; difficulty: CpuDifficulty }
  | {
      kind: 'chess'
      view: Pick<Game, 'position' | 'result'>
      difficulty: CpuDifficulty
    }
  | {
      kind: 'constructed'
      view: ReturnType<typeof constructedView>
      difficulty: CpuDifficulty
    }
  | {
      kind: 'shared'
      view: ReturnType<typeof sharedView>
      difficulty: CpuDifficulty
    }

export type CpuReply =
  | { kind: 'challenge'; command: VariantTurn | null }
  | { kind: 'chess'; command: Move | null }
  | { kind: 'constructed'; command: ConstructedCommand | null }
  | { kind: 'shared'; command: SharedCommand | null }
  | { kind: 'error'; message: string }
