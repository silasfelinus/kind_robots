import type { CastSubject, GlanceDirection } from './castCredits'

// The reviewed cast motion clips (conductor
// projects/game-of-captains/art/CAST-INTROS-ROUND-2-CLIPS.yaml for the close-up
// intros; CAST-INTROS-ROUND-1.yaml for the glances), exported by
// conductor scripts/export_couch_cast_clips.py to /game-of-captains/clips/
// as <key>.webm (VP9) and <key>.mp4 (H.264). A key appears here only once its
// render is reviewed and shipped; until then the screens play the painted
// freeze-frame fallback. Re-run the export; do not edit by hand.

export const COUCH_CAST_CLIPS: readonly string[] = [
  'glance/captain-fluke-left',
  'glance/captain-fluke-right',
  'glance/captain-quill-left',
  'glance/captain-quill-right',
  'glance/captain-rex-left',
  'glance/captain-rex-right',
  'glance/captain-ro-left',
  'glance/captain-ro-right',
  'glance/captain-solace-left',
  'glance/captain-solace-right',
  'glance/captain-vale-left',
  'glance/captain-vale-right',
  'glance/crew-brin-down',
  'glance/crew-brin-left',
  'glance/crew-brin-right',
  'glance/crew-brin-up',
  'glance/crew-fen-down',
  'glance/crew-fen-left',
  'glance/crew-fen-right',
  'glance/crew-fen-up',
  'glance/crew-jex-down',
  'glance/crew-jex-left',
  'glance/crew-jex-right',
  'glance/crew-jex-up',
  'glance/crew-kivo-down',
  'glance/crew-kivo-left',
  'glance/crew-kivo-right',
  'glance/crew-kivo-up',
  'glance/crew-mox-down',
  'glance/crew-mox-left',
  'glance/crew-mox-right',
  'glance/crew-mox-up',
  'glance/crew-omi-down',
  'glance/crew-omi-left',
  'glance/crew-omi-right',
  'glance/crew-omi-up',
  'glance/crew-pell-down',
  'glance/crew-pell-left',
  'glance/crew-pell-right',
  'glance/crew-pell-up',
  'glance/crew-rue-down',
  'glance/crew-rue-left',
  'glance/crew-rue-right',
  'glance/crew-rue-up',
  'glance/crew-sora-down',
  'glance/crew-sora-left',
  'glance/crew-sora-right',
  'glance/crew-sora-up',
  'glance/crew-taal-down',
  'glance/crew-taal-left',
  'glance/crew-taal-right',
  'glance/crew-taal-up',
  'glance/crew-tess-down',
  'glance/crew-tess-left',
  'glance/crew-tess-right',
  'glance/crew-tess-up',
  'glance/crew-vela-down',
  'glance/crew-vela-left',
  'glance/crew-vela-right',
  'glance/crew-vela-up',
  'intro/captain-fluke',
  'intro/captain-quill',
  'intro/captain-rex',
  'intro/captain-ro',
  'intro/captain-solace',
  'intro/captain-vale',
  'intro/crew-brin',
  'intro/crew-fen',
  'intro/crew-jex',
  'intro/crew-kivo',
  'intro/crew-mox',
  'intro/crew-omi',
  'intro/crew-pell',
  'intro/crew-rue',
  'intro/crew-sora',
  'intro/crew-taal',
  'intro/crew-tess',
  'intro/crew-vela',
]

// The reviewed close-up freeze stills (conductor
// projects/game-of-captains/art/CAST-INTROS-ROUND-2.yaml): chest-up, mid-gag,
// eyes on the viewer. Silas 2026-12-15 PT: the credits freeze on a close-up
// with a hook, not the full-body selection painting. Each subject listed here
// ships as /game-of-captains/clips/still/<subject>.webp; its intro clip starts
// and ends on the same still, so the freeze matches the fallback.
export const COUCH_CAST_INTRO_STILLS: readonly CastSubject[] = [
  'captain-fluke',
  'captain-solace',
  'captain-rex',
  'captain-quill',
  'captain-ro',
  'captain-vale',
  'crew-rue',
  'crew-mox',
  'crew-sora',
  'crew-vela',
  'crew-tess',
  'crew-jex',
  'crew-kivo',
  'crew-brin',
  'crew-omi',
  'crew-fen',
  'crew-taal',
  'crew-pell',
]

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

/** The close-up freeze still for a captain or officer, or null before it ships. */
export function castIntroStill(subject: CastSubject): string | null {
  return COUCH_CAST_INTRO_STILLS.includes(subject)
    ? `${ROOT}/still/${subject}.webp`
    : null
}

export function castClipSources(base: string) {
  return [
    { src: `${base}.webm`, type: 'video/webm' },
    { src: `${base}.mp4`, type: 'video/mp4' },
  ]
}
