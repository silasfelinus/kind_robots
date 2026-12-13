import type { CastSubject, GlanceDirection } from './castCredits'

// The reviewed cast motion clips (conductor
// projects/game-of-captains/art/CAST-INTROS-ROUND-1.yaml), exported by
// conductor scripts/export_couch_cast_clips.py to /game-of-captains/clips/
// as <key>.webm (VP9) and <key>.mp4 (H.264). A key appears here only once its
// render is reviewed and shipped; until then the screens play the painted
// freeze-frame fallback. Re-run the export; do not edit by hand.

export const COUCH_CAST_CLIPS: readonly string[] = []

const ROOT = '/game-of-captains/clips'

export const castIntroClipKey = (subject: CastSubject) => `intro/${subject}`
export const castGlanceClipKey = (
  subject: CastSubject,
  direction: GlanceDirection,
) => `glance/${subject}-${direction}`

function shipped(key: string): string | null {
  return COUCH_CAST_CLIPS.includes(key) ? `${ROOT}/${key}` : null
}

/** The intro clip base for a captain or officer, or null before it ships. */
export function castIntroClip(subject: CastSubject): string | null {
  return shipped(castIntroClipKey(subject))
}

/** The glance clip base for one direction, or null before it ships. */
export function castGlanceClip(
  subject: CastSubject,
  direction: GlanceDirection,
): string | null {
  return shipped(castGlanceClipKey(subject, direction))
}

export function castClipSources(base: string) {
  return [
    { src: `${base}.webm`, type: 'video/webm' },
    { src: `${base}.mp4`, type: 'video/mp4' },
  ]
}
