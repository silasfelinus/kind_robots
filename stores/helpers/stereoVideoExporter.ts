import {
  stereoKind,
  stereoLimits,
  stereoSize,
  stereoVideoBitrate,
  stereoVideoShape,
  validStereoDuration,
} from '../../utils/stereoVideo'

type Progress = (stage: string, progress: number) => void
type Frame = (
  image: ImageData,
  first: boolean,
) => Promise<Uint8ClampedArray<ArrayBuffer>>

export function createStereoRenderer(signal: AbortSignal, progress: Progress) {
  const worker = new Worker(
    new URL('../../workers/stereoDepth.worker.ts', import.meta.url),
    { type: 'module' },
  )
  let failed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let rejectFrame: ((error: unknown) => void) | undefined
  const stop = () => {
    clearTimeout(timer)
    worker.terminate()
    rejectFrame?.(signal.reason ?? new Error('Conversion cancelled.'))
  }
  signal.addEventListener('abort', stop, { once: true })

  const frame: Frame = (image, first) =>
    new Promise((resolve, reject) => {
      signal.throwIfAborted()
      if (failed)
        throw new Error(
          'The depth worker stopped. Retry the batch to start it again.',
        )
      rejectFrame = reject
      timer = setTimeout(() => {
        failed = true
        worker.terminate()
        clearTimeout(timer)
        rejectFrame = undefined
        reject(
          new Error(
            'Depth estimation timed out. Try a shorter clip or a faster device.',
          ),
        )
      }, 120_000)
      worker.onmessage = ({ data }) => {
        if (data.state === 'model') {
          progress('Loading depth model', 0)
          return
        }
        clearTimeout(timer)
        rejectFrame = undefined
        if (data.stereo instanceof Uint8ClampedArray) resolve(data.stereo)
        else
          reject(new Error(data.error || 'The depth model returned no frame.'))
      }
      worker.onerror = () => {
        failed = true
        clearTimeout(timer)
        rejectFrame = undefined
        reject(new Error('The depth model could not start in this browser.'))
      }
      worker.postMessage(
        {
          rgba: image.data,
          width: image.width,
          height: image.height,
          strength,
          first,
        },
        [image.data.buffer],
      )
    })
  let strength = 0.014

  return {
    setStrength: (next: number) => {
      strength = next
    },
    frame,
    close() {
      signal.removeEventListener('abort', stop)
      stop()
    },
  }
}

function canvas(width: number, height: number) {
  const node = new OffscreenCanvas(width, height)
  const context = node.getContext('2d', {
    alpha: false,
    willReadFrequently: true,
  })
  if (!context) throw new Error('This browser cannot draw the stereo preview.')
  return { node, context }
}

export async function exportStereo(
  file: File,
  frame: Frame,
  signal: AbortSignal,
  progress: Progress,
) {
  signal.throwIfAborted()
  const kind = stereoKind(file.name)
  if (!kind || !file.size || file.size > stereoLimits.bytes)
    throw new Error('Choose a supported file no bigger than 100 MB.')
  progress('Reading source', 0)
  if (kind === 'image') {
    const bitmap = await createImageBitmap(file)
    try {
      const { width, height } = stereoSize(bitmap.width, bitmap.height)
      const source = canvas(width, height)
      source.context.drawImage(bitmap, 0, 0, width, height)
      const rgba = await frame(
        source.context.getImageData(0, 0, width, height),
        true,
      )
      signal.throwIfAborted()
      const output = canvas(width * 2, height)
      output.context.putImageData(new ImageData(rgba, width * 2, height), 0, 0)
      return await output.node.convertToBlob({ type: 'image/png' })
    } finally {
      bitmap.close()
    }
  }

  if (
    typeof VideoEncoder === 'undefined' ||
    typeof VideoDecoder === 'undefined'
  )
    throw new Error('Video export needs a current desktop Chrome or Edge.')

  const {
    ALL_FORMATS,
    BlobSource,
    Conversion,
    Input,
    Mp4OutputFormat,
    Output,
    StreamTarget,
    canEncodeVideo,
  } = await import('mediabunny')
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(file),
  })
  try {
    const duration = await input.computeDuration()
    if (!validStereoDuration(duration))
      throw new Error('Choose a clip up to 10 minutes long.')
    const track = await input.getPrimaryVideoTrack()
    if (!track) throw new Error('No video track could be opened.')
    const audio = await input.getPrimaryAudioTrack()
    const videoId = track.id
    const { width, height, eyeWidth } = stereoVideoShape(
      await track.getDisplayWidth(),
      await track.getDisplayHeight(),
    )
    const source = canvas(width, height)
    const stereo = canvas(eyeWidth * 2, height)
    const bitrate = stereoVideoBitrate(duration, eyeWidth * 2, height)
    const chunks: Uint8Array<ArrayBuffer>[] = []
    let bytes = 0
    const target = new StreamTarget(
      new WritableStream({
        write({ data, position }) {
          signal.throwIfAborted()
          if (position !== bytes)
            throw new Error('The stereo export could not be written in order.')
          if (bytes + data.byteLength > stereoLimits.outputBytes)
            throw new Error(
              'The stereo export is too large. Try a shorter clip.',
            )
          chunks.push(data)
          bytes += data.byteLength
        },
      }),
      { chunked: true, chunkSize: 1024 * 1024 },
    )
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'fragmented' }),
      target,
    })
    if (
      !(await canEncodeVideo('avc', {
        width: eyeWidth * 2,
        height,
        bitrate,
      }))
    )
      throw new Error('This browser cannot encode an H.264 MP4 at this size.')
    let first = true
    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      video: {
        width,
        height,
        fit: 'contain',
        frameRate: stereoLimits.fps,
        codec: 'avc',
        bitrate,
        processedWidth: eyeWidth * 2,
        processedHeight: height,
        process: async (sample) => {
          signal.throwIfAborted()
          source.context.fillStyle = 'black'
          source.context.fillRect(0, 0, width, height)
          sample.draw(source.context, 0, 0, width, height)
          const rgba = await frame(
            source.context.getImageData(0, 0, width, height),
            first,
          )
          first = false
          signal.throwIfAborted()
          const pair = new ImageData(rgba, width * 2, height)
          const margin = (eyeWidth - width) >> 1
          stereo.context.putImageData(pair, margin, 0, 0, 0, width, height)
          stereo.context.putImageData(
            pair,
            eyeWidth + margin - width,
            0,
            width,
            0,
            width,
            height,
          )
          return stereo.node
        },
      },
    })
    if (
      !conversion.isValid ||
      conversion.discardedTracks.some(
        ({ track }) => track.id === videoId || track.id === audio?.id,
      )
    )
      throw new Error(
        'Cannot preserve the primary picture and soundtrack for this file in this browser.',
      )
    const cancel = () => {
      void conversion.cancel().catch(() => {})
    }
    conversion.onProgress = (value) => progress('Rendering stereo video', value)
    signal.throwIfAborted()
    signal.addEventListener('abort', cancel, { once: true })
    try {
      await conversion.execute()
    } finally {
      signal.removeEventListener('abort', cancel)
    }
    signal.throwIfAborted()
    if (!bytes || first) throw new Error('No stereo video was exported.')
    return new Blob(chunks, { type: 'video/mp4' })
  } finally {
    input.dispose()
  }
}
