import prisma from '~/server/utils/prisma'
import { COUCH_ALIEN_ART_IDS } from '~/utils/gameOfCaptains/alienPaintings'
import { COUCH_ALIEN_ART_JOB_IDS } from '~/utils/gameOfCaptains/alienArtJobs'
import { COUCH_ALIEN_REDO_CANDIDATES } from '~/utils/gameOfCaptains/alienRedoCandidates'

/**
 * The curated alien artwork, as [runtime key, ArtImage id] pairs: DONE ArtJob
 * outputs, overridden by separately verified ArtImages and by liked, selected
 * redo candidates. Viewer access is applied by the caller.
 */
export async function resolveCouchAlienArtEntries(): Promise<
  [string, number][]
> {
  // ArtJob creation does not imply a finished image. A DONE result must
  // carry an ArtImage ID, and the image itself still needs viewer access.
  const jobEntries = Object.entries(COUCH_ALIEN_ART_JOB_IDS)
  const jobs = await prisma.artJob.findMany({
    where: {
      id: { in: jobEntries.map(([, jobId]) => jobId) },
      status: 'DONE',
    },
    select: { id: true, artImageId: true },
  })
  const completed = new Map(
    jobs
      .filter((job): job is typeof job & { artImageId: number } =>
        Number.isInteger(job.artImageId),
      )
      .map((job) => [job.id, job.artImageId]),
  )
  // Manual ArtSlot promotion is valid only for a liked, selected redo
  // candidate from the verified ledger. Rejected originals remain excluded.
  const slots = await prisma.artSlot.findMany({
    where: {
      projectSlug: 'game-of-captains',
      slotKey: {
        in: COUCH_ALIEN_REDO_CANDIDATES.map(
          (item) => 'game-of-captains/' + item.key,
        ),
      },
      selectedArtImageId: { not: null },
    },
    select: {
      slotKey: true,
      selectedArtImageId: true,
      Candidates: {
        select: { artImageId: true, verdict: true },
      },
    },
  })
  const approvedRedo = Object.fromEntries(
    slots.flatMap((slot) => {
      const item = COUCH_ALIEN_REDO_CANDIDATES.find(
        (candidate) =>
          'game-of-captains/' + candidate.key === slot.slotKey &&
          candidate.artImageId === slot.selectedArtImageId,
      )
      return item &&
        slot.Candidates.some(
          (candidate) =>
            candidate.artImageId === item.artImageId &&
            candidate.verdict === 'liked',
        )
        ? [[item.key, item.artImageId]]
        : []
    }),
  )
  const entries = Object.entries({
    ...Object.fromEntries(
      jobEntries
        .filter(([, jobId]) => completed.has(jobId))
        .map(([key, jobId]) => [key, completed.get(jobId)!]),
    ),
    // A separately verified ArtImage may supersede an old ArtJob output.
    ...COUCH_ALIEN_ART_IDS,
    ...approvedRedo,
  })
  return entries
}
