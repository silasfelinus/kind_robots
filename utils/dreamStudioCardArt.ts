import type { DailyDreamOutputKind } from './dailyDreamRequest'

/** Original non-mature resource-type illustrations, not member creations.
 * Source: conductor/projects/daily-dream-studio/art/OUTPUT-CARDS-ROUND-1.yaml.
 * Deliberately keep this allowlist separate from general public art delivery. */
export const DREAM_STUDIO_CARD_ART = {
  'Dream Vibe': { key: 'dream-vibe', jobId: 82890, imageId: 289188 },
  Location: { key: 'location', jobId: 82891, imageId: 289189 },
  Character: { key: 'character', jobId: 82892, imageId: 289190 },
  Reward: { key: 'reward', jobId: 82893, imageId: 289191 },
  Scenario: { key: 'scenario', jobId: 82894, imageId: 289192 },
} as const satisfies Record<
  DailyDreamOutputKind,
  { key: string; jobId: number; imageId: number }
>

export function dreamStudioCardArt(key: unknown) {
  return Object.values(DREAM_STUDIO_CARD_ART).find((card) => card.key === key)
}

export function dreamStudioCardArtUrl(kind: DailyDreamOutputKind): string {
  return '/api/daily-dream-studio/card-art/' + DREAM_STUDIO_CARD_ART[kind].key
}

export function dreamStudioCardReceiptMatches(
  card: { jobId: number; imageId: number },
  job: {
    id: number
    artImageId: number | null
    projectSlug: string | null
    status: string
  } | null,
  image: {
    id: number
    isActive: boolean | null
    isMature: boolean | null
    isPublic: boolean | null
  } | null,
): boolean {
  return (
    !!job &&
    !!image &&
    job.id === card.jobId &&
    job.status === 'DONE' &&
    job.projectSlug === 'daily-dream-studio' &&
    job.artImageId === card.imageId &&
    image.id === card.imageId &&
    image.isActive === true &&
    image.isMature === false &&
    image.isPublic === false
  )
}
