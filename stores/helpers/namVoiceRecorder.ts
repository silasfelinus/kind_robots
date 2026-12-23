import { TAKE_LIMIT_SECONDS } from '~/utils/kindBand/nam/takes'

const SAFARI = ['audio/mp4', 'audio/webm;codecs=opus']
const OTHERS = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']

const recordingType = () =>
  (/apple/i.test(navigator.vendor) ? SAFARI : OTHERS).find((type) =>
    MediaRecorder.isTypeSupported(type),
  )

export const canRecord = () =>
  typeof navigator !== 'undefined' &&
  !!navigator.mediaDevices?.getUserMedia &&
  typeof MediaRecorder !== 'undefined'

/** Why the microphone did not open, in words for the person holding it. */
export function microphoneProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return 'The microphone is blocked for this site. Allow it in the browser, then try again.'
  if (name === 'NotFoundError') return 'No microphone was found.'
  if (name === 'NotReadableError') return 'Another app is using the microphone.'
  return 'The microphone did not start.'
}

export type RunningTake = {
  /** Ends it. Null when nothing was heard at all. */
  finish: () => Promise<Blob | null>
}

/**
 * Starts one take, as plainly as the browser can: the clean-up meant for calls
 * would flatten the performance. The microphone is let go when it ends, so a
 * phone goes back to its loudspeaker for listening.
 */
export async function startTake(onLimit: () => void): Promise<RunningTake> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      channelCount: 1,
    },
  })
  const release = () => {
    for (const track of stream.getTracks()) track.stop()
  }
  try {
    const mimeType = recordingType()
    const recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      audioBitsPerSecond: 192_000,
    })
    const parts: Blob[] = []
    recorder.ondataavailable = ({ data }) => {
      if (data.size) parts.push(data)
    }
    const ended = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve()
      recorder.onerror = () => resolve()
    })
    const started = new Promise<void>((resolve) => {
      recorder.onstart = () => resolve()
    })
    recorder.start()
    await Promise.race([started, ended])
    const limit = setTimeout(onLimit, TAKE_LIMIT_SECONDS * 1000)
    return {
      finish: async () => {
        clearTimeout(limit)
        if (recorder.state !== 'inactive') recorder.stop()
        await ended
        release()
        return parts.length
          ? new Blob(parts, { type: recorder.mimeType || mimeType })
          : null
      },
    }
  } catch (error) {
    release()
    throw error
  }
}
