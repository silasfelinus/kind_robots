// /utils/filmJoin.ts
//
// How "We Gave AI 5 Seconds" joins a film: the opening card, then exactly
// five seconds of film (one shot, or two in films from before 2027-01-02), one music track, and a corner label saying AI made
// it. Pure: this only works out ffmpeg's arguments (server/utils/filmJoin.ts
// runs them). A shot whose clip never arrived is shown as its still with a slow
// push-in, so one failed render does not lose the film.

export const FILM_SECONDS = 5
export const FILM_CARD_SECONDS = 3
export const FILM_FPS = 32
export const FILM_TOTAL_SECONDS = FILM_CARD_SECONDS + FILM_SECONDS

/** How long each shot is on screen. The first only sets the surprise up, so it
 * is over as soon as everybody knows what they are looking at. */
export function filmShotSeconds(shots: number): number[] {
  const later = FILM_SECONDS / (shots - 0.2)
  return Array.from({ length: shots }, (_, index) =>
    shots === 1 ? FILM_SECONDS : index ? later : later * 0.8,
  )
}

export type FilmShape = 'upright' | 'wide'

export const FILM_SIZES: Record<FilmShape, { width: number; height: number }> =
  {
    upright: { width: 1080, height: 1920 },
    wide: { width: 1920, height: 1080 },
  }

export type FilmShotFile = { path: string; kind: 'clip' | 'still' }

export type FilmJoinInput = {
  shape: FilmShape
  cardPath: string
  labelPath: string
  shots: readonly FilmShotFile[]
  /** Null joins the film with a silent track, which players expect to exist. */
  musicPath: string | null
  outputPath: string
  /** The largest file the caller can store. */
  maxBytes: number
  /** 1 for the first try; lower it when a file still came out too big. */
  scale?: number
}

const AUDIO_KBPS = 160
const MAX_VIDEO_KBPS = 9000

export function filmVideoKbps(maxBytes: number, scale = 1): number {
  const total = (maxBytes * 8 * 0.9 * scale) / FILM_TOTAL_SECONDS / 1000
  return Math.max(300, Math.min(MAX_VIDEO_KBPS, Math.floor(total - AUDIO_KBPS)))
}

function seconds(value: number): string {
  return String(Math.round(value * 1000) / 1000)
}

/** One shot, filling the frame for exactly its share of the film. */
function shotFilter(
  shot: FilmShotFile,
  input: number,
  index: number,
  shape: FilmShape,
  length: number,
): string[] {
  const { width, height } = FILM_SIZES[shape]
  const hold = `setsar=1,tpad=stop_mode=clone:stop_duration=${seconds(length)},trim=duration=${seconds(length)},setpts=PTS-STARTPTS`
  const start = `[${input}:v]fps=${FILM_FPS},setpts=PTS-STARTPTS,format=yuv420p`
  const cover = (w: number, h: number) =>
    `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}`
  const push = (w: number, h: number) =>
    shot.kind === 'still'
      ? `,scale=w='trunc(${w}*(1+0.12*t/${seconds(length)})/2)*2':h='trunc(${h}*(1+0.12*t/${seconds(length)})/2)*2':eval=frame,crop=${w}:${h}`
      : ''
  if (shape === 'upright') {
    return [
      `${start},${cover(width, height)}${push(width, height)},${hold}[s${index}]`,
    ]
  }
  // The shots are upright, so the wide cut stands them on a blurred copy.
  const inner = Math.round((height * 9) / 16 / 2) * 2
  return [
    `${start},split[b${index}][f${index}]`,
    `[b${index}]scale=480:270:force_original_aspect_ratio=increase,crop=480:270,gblur=sigma=14,eq=brightness=-0.12,scale=${width}:${height}[bb${index}]`,
    `[f${index}]${cover(inner, height)}${push(inner, height)}[ff${index}]`,
    `[bb${index}][ff${index}]overlay=(W-w)/2:0:shortest=1,${hold}[s${index}]`,
  ]
}

export function filmJoinArgs(input: FilmJoinInput): string[] {
  if (!input.shots.length) throw new Error('A film needs at least one shot.')
  const { width, height } = FILM_SIZES[input.shape]
  const lengths = filmShotSeconds(input.shots.length)
  const args = ['-y', '-v', 'error', '-nostdin', '-i', input.cardPath]
  for (const [index, shot] of input.shots.entries()) {
    if (shot.kind === 'still') {
      args.push('-loop', '1', '-framerate', String(FILM_FPS))
      args.push('-t', seconds(lengths[index]! + 0.5))
    }
    args.push('-i', shot.path)
  }
  const label = input.shots.length + 1
  args.push('-i', input.labelPath)
  if (input.musicPath) args.push('-i', input.musicPath)
  else args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo')

  const joined = input.shots.map((_, index) => `[s${index}]`).join('')
  const filters = [
    `[0:v]fps=${FILM_FPS},scale=${width}:${height},format=yuv420p,setsar=1,trim=duration=${FILM_CARD_SECONDS},setpts=PTS-STARTPTS[card]`,
    ...input.shots.flatMap((shot, index) =>
      shotFilter(shot, index + 1, index, input.shape, lengths[index]!),
    ),
    `[card]${joined}concat=n=${input.shots.length + 1}:v=1:a=0[film]`,
    `[film][${label}:v]overlay=${Math.round(width * 0.04)}:${Math.round(height * 0.035)}:enable='gte(t,${FILM_CARD_SECONDS})',format=yuv420p[v]`,
    input.musicPath
      ? `[${label + 1}:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=duration=${FILM_TOTAL_SECONDS},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,afade=t=in:d=0.15,afade=t=out:st=${FILM_TOTAL_SECONDS - 1.2}:d=1.2[a]`
      : `[${label + 1}:a]atrim=duration=${FILM_TOTAL_SECONDS}[a]`,
  ]
  const kbps = filmVideoKbps(input.maxBytes, input.scale)
  return [
    ...args,
    '-filter_complex',
    filters.join(';'),
    ...['-map', '[v]', '-map', '[a]', '-t', String(FILM_TOTAL_SECONDS)],
    ...['-c:v', 'libx264', '-preset', 'fast', '-crf', '20'],
    ...['-maxrate', `${kbps}k`, '-bufsize', `${kbps * 2}k`],
    ...['-pix_fmt', 'yuv420p', '-r', String(FILM_FPS)],
    ...['-c:a', 'aac', '-b:a', `${AUDIO_KBPS}k`],
    ...['-movflags', '+faststart', '-threads', '4'],
    ...['-metadata', 'comment=Made by AI for rainbowbutterflies.org'],
    input.outputPath,
  ]
}

/** One frame from inside the first shot, for the forum and the film shelf. */
export function filmPosterArgs(filmPath: string, posterPath: string): string[] {
  return [
    ...['-y', '-v', 'error', '-nostdin'],
    ...['-ss', String(FILM_CARD_SECONDS + 1), '-i', filmPath],
    ...['-frames:v', '1', '-vf', 'scale=720:-2', '-quality', '82'],
    posterPath,
  ]
}
