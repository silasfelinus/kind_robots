// The reviewed painted cutscene loops (conductor
// projects/save-the-plumber/art/GEN2-CLIPS-1.yaml, WAN jobs 43383-43386,
// ArtImages 251358-251361), exported by conductor
// scripts/export_plumber_cinematics.py to /save-the-plumber/cinematics/
// as <key>.webm (VP9), <key>.mp4 (H.264) and a <key>.webp poster, with
// cinematics.json recording the source hashes and review.

export const PLUMBER_CINEMATICS = [
  'intro-discovery',
  'intro-capture',
  'finale-reversal',
  'credits-vista',
] as const

export type PlumberCinematic = (typeof PLUMBER_CINEMATICS)[number]

const ROOT = '/save-the-plumber/cinematics'

/** The motion loop base for a cutscene plate, or null when none has shipped. */
export function plumberCinematicClip(key: string): string | null {
  return (PLUMBER_CINEMATICS as readonly string[]).includes(key)
    ? `${ROOT}/${key}`
    : null
}

/** The shipped poster still, drawn while a loop loads or under calm motion. */
export function plumberCinematicPoster(key: string): string | null {
  const clip = plumberCinematicClip(key)
  return clip ? `${clip}.webp` : null
}
