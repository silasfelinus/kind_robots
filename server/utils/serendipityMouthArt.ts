import type { Viseme } from '@/utils/serendipityViseme'
import type { MouthNarrator } from '@/utils/serendipityMouthArt'

type MouthPack = {
  // True once Silas has approved the shapes for everyone (2026-12-22 PT).
  // While false, only admins see them, on request.
  reviewed: boolean
  // ArtJob ids picked after agent review of every take (Conductor
  // projects/serendipity/art/*-MOUTH-VISEMES-2..5.yaml review notes).
  // Rest has no job: the stage shows the original portrait.
  jobs: Partial<Record<Viseme, number>>
}

export const SERENDIPITY_MOUTH_ART: Record<MouthNarrator, MouthPack> = {
  serendipity: {
    reviewed: true,
    jobs: {
      closed: 84848,
      teeth: 84851,
      tongue: 84865,
      wide: 84792,
      open: 84855,
      round: 84857,
      narrow: 84873,
    },
  },
  sabrina: {
    reviewed: true,
    jobs: {
      closed: 84770,
      // No tongue take passed review (every one left marks on the lip),
      // so tongue shares the teeth frame, as many lip-sync sets do.
      teeth: 84838,
      tongue: 84838,
      wide: 84777,
      open: 84842,
      round: 84844,
      narrow: 84846,
    },
  },
}

export function mouthArtJob(
  narrator: MouthNarrator,
  pose: Viseme,
  candidate: boolean,
): number | null {
  const pack = SERENDIPITY_MOUTH_ART[narrator]
  if (!pack.reviewed && !candidate) return null
  return pack.jobs[pose] ?? null
}
