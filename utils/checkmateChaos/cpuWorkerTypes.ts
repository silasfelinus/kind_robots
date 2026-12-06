import type { Game, Move } from './chess'
import type { constructedView, ConstructedCommand } from './constructedMatch'
import type { sharedView, SharedCommand } from './sharedMatch'
import type { CpuDifficulty } from './cpu'

export type CpuRequest =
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
  | { kind: 'chess'; command: Move | null }
  | { kind: 'constructed'; command: ConstructedCommand | null }
  | { kind: 'shared'; command: SharedCommand | null }
  | { kind: 'error'; message: string }
