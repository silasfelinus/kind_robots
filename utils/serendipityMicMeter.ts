export type MicLevel = {
  db: number
  percent: number
  signal: boolean
}

export function measureMicLevel(samples: Float32Array): MicLevel {
  let sum = 0
  for (const sample of samples) sum += sample * sample
  const rms = Math.sqrt(sum / Math.max(1, samples.length))
  const db = Math.max(-60, Math.min(0, 20 * Math.log10(rms || 0.001)))
  return {
    db: Math.round(db),
    percent: Math.round(((db + 60) / 60) * 100),
    signal: db >= -45,
  }
}

export type MicInput = {
  track: MediaStreamTrack
  stop: () => void
}

export async function openMicInput(
  current: () => boolean,
  onLevel: (level: MicLevel | null) => void,
  onLost: () => void,
): Promise<MicInput | null> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: false,
  })
  const stopTracks = () => stream.getTracks().forEach((track) => track.stop())
  const track = stream.getAudioTracks()[0]
  if (!current() || !track || track.readyState !== 'live') {
    stopTracks()
    return null
  }
  let context: AudioContext | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  const lost = () => {
    if (current()) onLost()
  }
  track.addEventListener('ended', lost)
  try {
    context = new AudioContext()
    const source = context.createMediaStreamSource(stream)
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    const audioContext = context
    void audioContext.resume().catch(() => {})
    timer = setInterval(() => {
      if (!current()) return
      if (
        audioContext.state !== 'running' ||
        track.readyState !== 'live' ||
        track.muted
      ) {
        onLevel(null)
        return
      }
      analyser.getFloatTimeDomainData(samples)
      onLevel(measureMicLevel(samples))
    }, 100)
  } catch {
    onLevel(null)
  }
  return {
    track,
    stop: () => {
      if (timer !== null) clearInterval(timer)
      track.removeEventListener('ended', lost)
      stopTracks()
      if (context && context.state !== 'closed')
        void context.close().catch(() => {})
    },
  }
}
