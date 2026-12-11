// Exact ArtJobs from Conductor EXPEDITION-MODULES-ROUND-1,
// EXPEDITION-EXPANSION-ROUND-1 and EXPEDITION-PLANETS-ROUND-1. This is a private review inventory, not
// a gameplay delivery map. Never treat a finished render as approval.
export const EXPEDITION_CANDIDATE_JOBS: Readonly<Record<string, number>> = {
  'multiplayer/modules/pocket-theater': 81601,
  'multiplayer/modules/war-room': 81602,
  'multiplayer/modules/infirmary': 81603,
  'multiplayer/modules/shield-booster': 81604,
  'multiplayer/modules/probability-cupholder': 81605,
  'multiplayer/modules/diplomatic-ottoman': 81606,
  'multiplayer/modules/emergency-blanket': 81607,
  'multiplayer/modules/toolbox': 81608,
  'multiplayer/modules/star-chart': 81609,
  'multiplayer/modules/broadcast-aerial': 81610,
  'multiplayer/captains/sable': 81806,
  'multiplayer/captains/pip': 81807,
  'multiplayer/crew/echo': 81808,
  'multiplayer/crew/mirth': 81809,
  'multiplayer/crew/lumen': 81810,
  'multiplayer/crew/brave': 81811,
  'multiplayer/modules/spectral-kettle': 81812,
  'multiplayer/modules/translation-doily': 81813,
  'multiplayer/modules/gravity-casters': 81814,
  'multiplayer/modules/panic-pillow': 81815,
  'multiplayer/planets/the-moon-that-requested-custody': 82182,
  'multiplayer/planets/a-refugee-named-wednesday': 82183,
  'multiplayer/planets/the-union-of-unpaid-suns': 82184,
  'multiplayer/planets/the-garden-that-refused-oxygen': 82185,
  'multiplayer/planets/the-diplomatic-temperature-incident': 82186,
  'multiplayer/planets/a-planet-requests-an-exit-interview': 82187,
  'multiplayer/planets/the-twelve-hour-apology': 82188,
  'multiplayer/planets/the-missing-note-committee': 82189,
  'multiplayer/planets/the-interstellar-costume-inspector': 82190,
  'multiplayer/planets/the-gravity-refund-office': 82256,
}

export type ExpeditionCandidate = {
  jobId: number
  status: string
  artImageId: number | null
  src: string | null
}

export function expeditionCandidateInventory(
  jobs: readonly {
    id: number
    projectSlug: string | null
    status: string
    artImageId: number | null
  }[],
  imageSource: (id: number) => string | null,
): Record<string, ExpeditionCandidate> {
  const byId = new Map(
    jobs
      .filter((job) => job.projectSlug === 'game-of-captains')
      .map((job) => [job.id, job]),
  )
  return Object.fromEntries(
    Object.entries(EXPEDITION_CANDIDATE_JOBS).map(([key, jobId]) => {
      const job = byId.get(jobId)
      const imageId =
        job?.status === 'DONE' &&
        Number.isSafeInteger(job.artImageId) &&
        job.artImageId! > 0
          ? job.artImageId
          : null
      const src = imageId ? imageSource(imageId) : null
      return [
        key,
        {
          jobId,
          status: job?.status ?? 'UNAVAILABLE',
          artImageId: src ? imageId : null,
          src,
        },
      ]
    }),
  )
}
