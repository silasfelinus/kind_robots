// utils/livingPortrait/prompts.ts
//
// The words each drawing and clip is made from. Her face, hair and clothes are
// never described: they come from the picture the drawing starts from, so the
// same words serve whatever look is chosen.
import type { PortraitCharacter, PortraitSlot } from './cast'
import { HUB_POSE } from './cast'

export const PORTRAIT_STILL_SIZE = { width: 832, height: 1248 } as const
export const PORTRAIT_CLIP_SIZE = { width: 576, height: 864 } as const
export const PORTRAIT_FPS = 16

const MEDIUM =
  'Hand-drawn feature film animation in the spirit of late 1990s adventure films and 1970s European science fantasy comics: confident tapered ink lines, cel shading with soft painted modelling, naturalistic proportions and weight, believable hands, a rich hand-painted background and warm rim light'

export const PORTRAIT_CLIP_NEGATIVE =
  'camera movement, zoom, pan, cut, scene change, morphing face, changing hairstyle, changed outfit, extra fingers, fused fingers, extra hands, floating object, object passing through hand, flicker, text, watermark, photograph, 3d render'

function sentence(text: string) {
  return text.replace(/[.\s]+$/, '') + '.'
}

export function stillPrompt(character: PortraitCharacter, entry: PortraitSlot) {
  if (entry.to === HUB_POSE)
    return [
      sentence(
        'Redraw this same woman with the same face, hair, build, clothes and jewellery, ' +
          entry.motion,
      ),
      sentence('She is in ' + character.room),
      sentence(MEDIUM),
    ].join(' ')
  const mood = character.actions.some(
    (action) => action.key === entry.to && action.group === 'mood',
  )
  return [
    mood
      ? sentence('Change her expression to ' + entry.motion)
      : sentence('Change her pose so that she is ' + entry.motion),
    'Keep the same woman, face, hair, clothes, jewellery, room, lighting, drawing style, viewpoint and distance.',
    mood
      ? 'Her body stays where it is.'
      : 'Her hands are drawn carefully, with five fingers each and a natural grip.',
  ].join(' ')
}

export function clipPrompt(entry: PortraitSlot) {
  return [
    sentence(entry.motion),
    'The viewpoint stays still and the room behind her stays still.',
    sentence(MEDIUM),
  ].join(' ')
}
