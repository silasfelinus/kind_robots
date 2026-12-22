import { VISEMES, type Viseme } from './serendipityViseme'

export const MOUTH_NARRATORS = ['serendipity', 'sabrina'] as const
export type MouthNarrator = (typeof MOUTH_NARRATORS)[number]
export type MouthBox = {
  left: number
  top: number
  right: number
  bottom: number
}

// Must match mask_box in Conductor projects/serendipity/art/*-MOUTH-VISEMES-2.yaml:
// each mouth shape is a masked edit of the narrator portrait, so only this box
// differs from the original and the stage shows the shape inside it. Each box
// covers only that sister's mouth and chin, so her eyes never change.
export const MOUTH_BOXES: Record<MouthNarrator, MouthBox> = {
  serendipity: { left: 0.395, top: 0.293, right: 0.595, bottom: 0.385 },
  sabrina: { left: 0.405, top: 0.262, right: 0.575, bottom: 0.35 },
}
const FEATHER_X = 0.02
const FEATHER_Y = 0.01

// Rest is the original portrait itself, so between words the face is exactly
// the reviewed key art; only the seven speaking shapes are art.
export const MOUTH_ART_POSES = VISEMES.filter((pose) => pose !== 'rest')

export function mouthSlot(narrator: MouthNarrator, pose: Viseme) {
  return narrator + '-' + pose
}

export function parseMouthSlot(
  slot: string | undefined,
): { narrator: MouthNarrator; pose: Viseme } | null {
  const match = /^(serendipity|sabrina)-([a-z]+)$/.exec(slot || '')
  if (!match) return null
  const pose = MOUTH_ART_POSES.find((item) => item === match[2])
  if (!pose) return null
  return { narrator: match[1] as MouthNarrator, pose }
}

export type MouthDrawingState =
  'drawn' | 'drawing' | 'waiting' | 'failed' | 'missing'

/** Where one mouth drawing is, from its ArtJob. */
export function mouthDrawingState(
  job: { status: string; artImageId: number | null } | undefined,
): MouthDrawingState {
  if (job?.status === 'DONE') return job.artImageId ? 'drawn' : 'failed'
  if (job?.status === 'RUNNING') return 'drawing'
  if (job?.status === 'PENDING') return 'waiting'
  return job ? 'failed' : 'missing'
}

/** One line on why shapes are not on the stage yet. */
export function mouthDrawingLine(states: readonly MouthDrawingState[]) {
  const count = (state: MouthDrawingState) =>
    states.filter((entry) => entry === state).length
  return (
    [
      ['drawn', 'drawn'],
      ['drawing', 'being drawn'],
      ['waiting', 'waiting in the Art Queue'],
      ['failed', 'failed to draw'],
      ['missing', 'never queued'],
    ] as const
  )
    .filter(([state]) => count(state))
    .map(([state, label]) => count(state) + ' ' + label)
    .join(', ')
}

function percent(value: number) {
  return Math.round(value * 10000) / 100 + '%'
}

// A feathered window over the mouth box, so only that region of a mouth frame
// shows over the original portrait and its edge blends in.
export function mouthMaskStyle(
  narrator: MouthNarrator,
): Record<string, string> {
  const { left, top, right, bottom } = MOUTH_BOXES[narrator]
  const across =
    'linear-gradient(to right, transparent ' +
    percent(left) +
    ', #000 ' +
    percent(left + FEATHER_X) +
    ', #000 ' +
    percent(right - FEATHER_X) +
    ', transparent ' +
    percent(right) +
    ')'
  const down =
    'linear-gradient(to bottom, transparent ' +
    percent(top) +
    ', #000 ' +
    percent(top + FEATHER_Y) +
    ', #000 ' +
    percent(bottom - FEATHER_Y) +
    ', transparent ' +
    percent(bottom) +
    ')'
  const image = across + ', ' + down
  return {
    maskImage: image,
    WebkitMaskImage: image,
    maskComposite: 'intersect',
    WebkitMaskComposite: 'source-in',
    maskOrigin: 'content-box',
    WebkitMaskOrigin: 'content-box',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
  }
}
