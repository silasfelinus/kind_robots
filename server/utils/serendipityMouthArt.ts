import type { Viseme } from '@/utils/serendipityViseme'
import type { MouthNarrator } from '@/utils/serendipityMouthArt'

type MouthPack = {
  // Set true only after Silas reviews the delivered shapes for mouth
  // placement and identity. Until then only admins see them, on request.
  reviewed: boolean
  // ArtJob ids recorded in Conductor projects/serendipity/art/*-MOUTH-VISEMES-1.yaml.
  jobs: Partial<Record<Viseme, number>>
}

export const SERENDIPITY_MOUTH_ART: Record<MouthNarrator, MouthPack> = {
  serendipity: {
    reviewed: false,
    jobs: {
      rest: 84472,
      closed: 84473,
      teeth: 84474,
      tongue: 84475,
      wide: 84476,
      open: 84477,
      round: 84478,
      narrow: 84479,
    },
  },
  sabrina: {
    reviewed: false,
    jobs: {
      rest: 84464,
      closed: 84465,
      teeth: 84466,
      tongue: 84467,
      wide: 84468,
      open: 84469,
      round: 84470,
      narrow: 84471,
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
