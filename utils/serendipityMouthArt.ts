import { VISEMES, type Viseme } from './serendipityViseme'

// Must match mask_box in Conductor projects/serendipity/art/*-MOUTH-VISEMES-1.yaml:
// each mouth shape is a masked edit of the narrator portrait, so only this box
// differs from the original and the stage shows the shape inside it.
export const MOUTH_BOX = { left: 0.32, top: 0.13, right: 0.68, bottom: 0.35 }
const FEATHER_X = 0.04
const FEATHER_Y = 0.03

export const MOUTH_NARRATORS = ['serendipity', 'sabrina'] as const
export type MouthNarrator = (typeof MOUTH_NARRATORS)[number]

export function mouthSlot(narrator: MouthNarrator, pose: Viseme) {
  return narrator + '-' + pose
}

export function parseMouthSlot(
  slot: string | undefined,
): { narrator: MouthNarrator; pose: Viseme } | null {
  const match = /^(serendipity|sabrina)-([a-z]+)$/.exec(slot || '')
  if (!match) return null
  const pose = VISEMES.find((item) => item === match[2])
  if (!pose) return null
  return { narrator: match[1] as MouthNarrator, pose }
}

function percent(value: number) {
  return Math.round(value * 10000) / 100 + '%'
}

// A feathered window over the mouth box, so only that region of a mouth frame
// shows over the original portrait and its edge blends in.
export function mouthMaskStyle(): Record<string, string> {
  const { left, top, right, bottom } = MOUTH_BOX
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
