import { env, pipeline, RawImage } from '@huggingface/transformers'
import { stereoPair } from '../utils/stereoVideo'

const model = 'onnx-community/depth-anything-v2-small-ONNX'
const revision = 'c3b67641fd837b2368757101311e5d21e511441e'
env.allowLocalModels = false
env.backends.onnx.wasm!.numThreads = 1

let pending: ReturnType<typeof load> | undefined
function load() {
  return pipeline('depth-estimation', model, {
    revision,
    device: 'wasm',
    dtype: 'q4',
  })
}

let previous: Uint8ClampedArray | null = null
let previousLuma: Uint8Array | null = null

self.onmessage = async ({
  data,
}: MessageEvent<{
  rgba: Uint8ClampedArray
  width: number
  height: number
  strength: number
  first: boolean
}>) => {
  try {
    const { rgba, width, height, strength, first } = data
    if (!pending) {
      self.postMessage({ state: 'model' })
      pending = load()
    }
    const estimate = await pending
    const prediction = await estimate(new RawImage(rgba, width, height, 4))
    const depth = (Array.isArray(prediction) ? prediction[0] : prediction)
      ?.depth
    if (!depth) throw new Error('No estimated depth frame.')
    const raw = new Uint8ClampedArray(depth.data)
    if (raw.length !== width * height)
      throw new Error('Unexpected depth map dimensions.')
    const luma = new Uint8Array(Math.ceil(raw.length / 64))
    let cut = 0
    for (let i = 0; i < luma.length; i++) {
      const p = i * 256
      luma[i] = (rgba[p]! * 54 + rgba[p + 1]! * 183 + rgba[p + 2]! * 19) >> 8
      cut += Math.abs(luma[i]! - (previousLuma?.[i] ?? 0))
    }
    if (!first && previous?.length === raw.length && cut / luma.length < 18) {
      for (let i = 0; i < raw.length; i++) {
        if (Math.abs(raw[i]! - previous[i]!) < 30)
          raw[i] = (3 * raw[i]! + previous[i]!) / 4
      }
    }
    previous = raw
    previousLuma = luma
    const stereo = stereoPair(rgba, raw, width, height, strength)
    self.postMessage({ stereo }, { transfer: [stereo.buffer] })
  } catch {
    pending = undefined
    previous = null
    previousLuma = null
    self.postMessage({
      error:
        'Could not estimate depth. Check your connection for the first model download, then try again.',
    })
  }
}
