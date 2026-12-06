import {
  chooseChessCpuMove,
  chooseVariantCpuTurn,
  chooseConstructedCpuTurn,
  chooseSharedCpuTurn,
} from './cpu'
import type { CpuRequest, CpuReply } from './cpuWorkerTypes'

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<CpuRequest>) => void) | null
  postMessage: (reply: CpuReply) => void
}

scope.onmessage = ({ data }) => {
  try {
    switch (data.kind) {
      case 'challenge':
        scope.postMessage({
          kind: data.kind,
          command: chooseVariantCpuTurn(
            { board: data.board, cards: [], mode: 'constructed' },
            data.difficulty,
          ),
        })
        break
      case 'chess':
        scope.postMessage({
          kind: data.kind,
          command: chooseChessCpuMove(data.view, data.difficulty),
        })
        break
      case 'constructed':
        scope.postMessage({
          kind: data.kind,
          command: chooseConstructedCpuTurn(data.view, data.difficulty),
        })
        break
      case 'shared':
        scope.postMessage({
          kind: data.kind,
          command: chooseSharedCpuTurn(data.view, data.difficulty),
        })
        break
    }
  } catch {
    scope.postMessage({
      kind: 'error',
      message: 'CPU could not select a turn.',
    })
  }
}
