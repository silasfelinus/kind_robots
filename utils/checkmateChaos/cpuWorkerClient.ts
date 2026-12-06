import type { CpuRequest, CpuReply } from './cpuWorkerTypes'

export function requestCpuTurn(request: CpuRequest) {
  const worker = new Worker(new URL('./cpu.worker.ts', import.meta.url), {
    type: 'module',
  })
  let finish: (reply: CpuReply) => void = () => {}
  let timer: ReturnType<typeof setTimeout>
  const promise = new Promise<CpuReply>((resolve) => {
    finish = (reply) => {
      clearTimeout(timer)
      worker.terminate()
      resolve(reply)
    }
    timer = setTimeout(
      () => finish({ kind: 'error', message: 'CPU search timed out. Retry.' }),
      30000,
    )
    worker.onmessage = (event: MessageEvent<CpuReply>) => finish(event.data)
    worker.onerror = () =>
      finish({ kind: 'error', message: 'CPU worker unavailable. Retry.' })
    try {
      worker.postMessage(request)
    } catch {
      finish({ kind: 'error', message: 'CPU request could not be sent.' })
    }
  })
  return {
    promise,
    cancel: () => finish({ kind: 'error', message: 'CPU search cancelled.' }),
  }
}
