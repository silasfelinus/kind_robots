// /server/api/art/queue/[id]/complete.post.ts
//
// The relay reports a claimed job's outcome after uploading the rendered bytes
// through /api/art/save-generated. Normal jobs keep that uploaded ArtImage.
// OVERWRITE retries use it as a temporary staging row: completion copies the
// fresh render into the canonical row and deletes the temporary upload in one
// transaction.
//
// An overwrite REPLACES IN PLACE and retains nothing (2026-09-17). It used to
// snapshot the previous render into an archive ArtImage and repoint every
// other job that referenced it, which was broken twice over -- see the note at
// the overwrite transaction below -- and produced a dead duplicate queue card
// for every retry.
import {
  isAudioArtJobPayload,
  isMesh3dArtJobPayload,
} from '~/utils/artJobMedia'
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import type { ArtImage, Prisma } from '~/prisma/generated/prisma/client'
import prisma from '../../../../utils/prisma'
import { notifyDailyDreamDelivery } from '../../../../utils/dailyDreamDelivery'
import { settleHybridizerArtJob } from '../../../../utils/hybridizerRequests'
import { errorHandler } from '../../../../utils/error'
import { requireMachineUser } from '../../../../utils/authGuard'
import {
  decodeArtJobPayload,
  extractWorkflowSeed,
  parseArtJobPayload,
  serializeArtJobPayload,
  type ArtJobPayloadRecord,
} from '../../../../utils/artJobPayload'
import {
  assertArtImageMatchesCompletion,
  attachCompletionTrace,
  normalizeArtPrompt,
  readArtJobProvenance,
  validateArtJobCompletionProof,
  type ArtJobCompletionProof,
} from '../../../../utils/artJobProvenance'
import { resolvePersistedArtImageSeed } from '../../../../utils/artImageSeed'
import {
  syncCompletedArtImageFacets,
  type FacetCompletionTransaction,
} from '../../../../utils/artFacetCompletion'
import {
  artImageResourceConnectData,
  resolveArtImageResourceLinks,
} from '../../utils/resourceProvenance'
import {
  applyEntityArtCompletion,
  readEntityArtMetadata,
} from '../../../../utils/entityArt'
import { attachCompletedArtImageToCollections } from '../../../../utils/generatedArtCollections'
import { offloadArtImageBytes } from '../../../../utils/artImageOffload'
import {
  attachCompletedForumArt,
  type ForumArtCompletion,
} from '../../../../utils/forumGeneration'

import {
  isDreamDerivativeArtPayload,
  derivativeCompletionAttemptMatches,
} from '../../../../utils/dailyDreamDerivativeClaimContract'
import { asRecord } from '~/utils/artJobFields'
import {
  deliveredSealedPayload,
  isSealedArtJob,
  openArtJobPayload,
} from '../../../../utils/sealedJob'
import {
  forgetPrivateUpload,
  keepPrivateForumPicture,
} from '../../../../utils/forumRoomPictures'
import {
  FORUM_FILM_TAG,
  keepPrivateFilmFile,
} from '../../../../utils/forumRoomFilms'
import { tendForumBotPortraits } from '../../../../utils/forumBotPresets'
import { finishForumBotPictures } from '../../../../utils/forumBotRunner'

const MAX_ATTEMPTS = 3

type CompleteRequestBody = {
  success?: boolean
  attempt?: number
  artImageId?: number | null
  error?: string | null
  provenance?: ArtJobCompletionProof | null
  // A failure no retry can fix (the render is too large to store): FAIL now
  // instead of requeueing it for another full render.
  final?: boolean | null
}

type RetryMode = 'NEW_OUTPUT' | 'OVERWRITE'

type RetryMetadata = {
  mode: RetryMode
  sourceJobId: number | null
  rootJobId: number | null
  targetArtImageId: number | null
}

function readRetry(payload: unknown): RetryMetadata | null {
  const retry = asRecord(parseArtJobPayload(payload).retry)
  const mode = String(retry.mode || '').toUpperCase()
  if (mode !== 'NEW_OUTPUT' && mode !== 'OVERWRITE') return null

  const sourceJobId = Number(retry.sourceJobId)
  const rootJobId = Number(retry.rootJobId)
  const targetArtImageId = Number(retry.targetArtImageId)

  return {
    mode,
    sourceJobId:
      Number.isInteger(sourceJobId) && sourceJobId > 0 ? sourceJobId : null,
    rootJobId: Number.isInteger(rootJobId) && rootJobId > 0 ? rootJobId : null,
    targetArtImageId:
      Number.isInteger(targetArtImageId) && targetArtImageId > 0
        ? targetArtImageId
        : null,
  }
}

function readSavePolicy(payload: unknown): {
  isPublic?: boolean
  isMature?: boolean
  designer?: string
} {
  const save = asRecord(parseArtJobPayload(payload).save)
  return {
    ...(typeof save.isPublic === 'boolean' ? { isPublic: save.isPublic } : {}),
    ...(typeof save.isMature === 'boolean' ? { isMature: save.isMature } : {}),
    ...(typeof save.designer === 'string' && save.designer.trim()
      ? { designer: save.designer.trim() }
      : {}),
  }
}

function readRequestedCollectionIds(payload: unknown): number[] {
  const save = asRecord(parseArtJobPayload(payload).save)
  if (!Array.isArray(save.artCollectionIds)) return []

  return [...new Set(save.artCollectionIds)]
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0)
}

function assertUploadedPrompt(payload: unknown, image: ArtImage): void {
  const provenance = readArtJobProvenance(payload)
  if (!provenance) return

  const uploadedPrompt = normalizeArtPrompt(
    image.promptString || image.artPrompt || '',
  )

  if (uploadedPrompt && uploadedPrompt !== provenance.normalizedPrompt) {
    throw createError({
      statusCode: 409,
      message:
        'Uploaded ArtImage prompt metadata does not match the ArtJob prompt. Completion rejected.',
    })
  }
}

function replacementData(
  staged: ArtImage,
  userId: number,
  savePolicy: ReturnType<typeof readSavePolicy>,
  workflowSeed: number | null,
): Prisma.ArtImageUncheckedUpdateInput {
  return {
    imageData: staged.imageData,
    fileName: staged.fileName,
    fileType: staged.fileType,
    cfg: staged.cfg,
    cfgHalf: staged.cfgHalf,
    checkpoint: staged.checkpoint,
    checkpointResourceId: staged.checkpointResourceId,
    designer: savePolicy.designer ?? staged.designer,
    genres: staged.genres,
    negativePrompt: staged.negativePrompt,
    promptString: staged.promptString,
    sampler: staged.sampler,
    seed: resolvePersistedArtImageSeed(staged.seed, workflowSeed),
    serverId: staged.serverId,
    serverName: staged.serverName,
    serverUrl: staged.serverUrl,
    steps: staged.steps,
    artPrompt: staged.artPrompt,
    userId,
    ...(typeof savePolicy.isPublic === 'boolean'
      ? { isPublic: savePolicy.isPublic }
      : {}),
    ...(typeof savePolicy.isMature === 'boolean'
      ? { isMature: savePolicy.isMature }
      : {}),
  }
}

function completedPayload(
  payload: unknown,
  archivedArtImageId: number | null,
): ArtJobPayloadRecord {
  const next = structuredClone(parseArtJobPayload(payload))
  const retry = asRecord(next.retry)
  next.retry = {
    ...retry,
    archivedArtImageId,
    completedAt: new Date().toISOString(),
  }
  return next
}

/*
 * ARTIMAGE ROWS CARRY THE WHOLE IMAGE, SO THESE TRANSACTIONS NEED LONGER THAN 5s.
 *
 * `ArtImage.imageData` is a base64 LongText column holding the render itself.
 * Both completion transactions read it, hash it (assertArtImageMatchesCompletion),
 * and the overwrite path also COPIES it into an archive row -- several megabytes
 * moving inside one interactive transaction, plus the facet/collection/entity
 * link writes.
 *
 * Prisma's default interactive-transaction timeout is 5 seconds, and neither
 * call passed options, so a loaded relay hit "A query cannot be executed on an
 * expired transaction" and the job FAILED after three attempts. Three jobs died
 * that way on 2026-09-17 (28437, 28085, 27003) across three unrelated lanes --
 * z-image, flux and illustrious -- which is what identified it as one bug
 * rather than three.
 *
 * It surfaced now because the overwrite path had been rare: re-rendering 1,685
 * probes to strip the prompt scaffold put the archive copy on nearly every
 * completion at once.
 */
const COMPLETION_TRANSACTION_OPTIONS = {
  /* Queue for a free connection rather than failing fast under relay load. */
  maxWait: 15_000,
  /* Generous, because the cost scales with image size rather than row count. */
  timeout: 60_000,
} as const

export default defineEventHandler(async (event) => {
  let sealedUpload: {
    id: number
    isPublic: boolean
    promptString: string
  } | null = null
  let sealedClaimedAt: Date | null = null
  try {
    const auth = await requireMachineUser(event)

    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to complete queued jobs.',
      })
    }

    const id = Number(getRouterParam(event, 'id'))

    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid job id.' })
    }

    const body = (await readBody(event)) as CompleteRequestBody | null

    if (typeof body?.success !== 'boolean') {
      throw createError({
        statusCode: 400,
        message: 'Missing required boolean field "success".',
      })
    }

    const job = await prisma.artJob.findUnique({ where: { id } })

    if (!job) {
      throw createError({ statusCode: 404, message: `Job ${id} not found.` })
    }

    if (job.status !== 'RUNNING') {
      throw createError({
        statusCode: 409,
        message: `Job ${id} is ${job.status}, not RUNNING — nothing to complete.`,
      })
    }

    // A private forum's job is opened here and nowhere else in this route: its
    // picture goes to that forum, and the row and the upload keep nothing.
    const sealed = isSealedArtJob(job.payload)
    if (sealed)
      job.payload = serializeArtJobPayload(openArtJobPayload(job.payload))

    const derivative = isDreamDerivativeArtPayload(job.payload)
    const attemptFence = {
      id: job.id,
      status: job.status,
      attempts: job.attempts,
      claimedAt: job.claimedAt,
      claimedBy: job.claimedBy,
      payload: job.payload,
    }
    const staleCompletion = () =>
      createError({
        statusCode: 409,
        message: 'Dream Studio render attempt changed; completion refused.',
      })
    if (derivative && !derivativeCompletionAttemptMatches(job, body.attempt))
      throw staleCompletion()

    const parsedJobPayload = parseArtJobPayload(job.payload)
    const declaredEntityArt = asRecord(parsedJobPayload.entityArt)
    const expectsEntityArtCompletion = Object.keys(declaredEntityArt).length > 0
    if (
      expectsEntityArtCompletion &&
      !readEntityArtMetadata(parsedJobPayload)
    ) {
      throw createError({
        statusCode: 409,
        message:
          'ArtJob declares entity artwork, but its entityArt metadata is invalid. Completion refused before marking the job DONE.',
      })
    }

    let updated
    let archivedArtImageId: number | null = null
    let replacedArtImageId: number | null = null
    let completionTrace: Record<string, unknown> | null = null
    let completedFacetIds: number[] = []
    let completedCollectionIds: number[] = []
    let completedEntityArt: Record<string, unknown> | null = null
    let completedForumArt: ForumArtCompletion | null = null
    const isAudioJob = isAudioArtJobPayload(job.payload)

    if (isMesh3dArtJobPayload(job.payload)) {
      throw createError({
        statusCode: 422,
        message: 'Mesh jobs require a dedicated reconciled outcome receipt.',
      })
    }

    if (body.success) {
      const uploadedArtImageId = Number(body.artImageId)

      if (!Number.isInteger(uploadedArtImageId) || uploadedArtImageId <= 0) {
        throw createError({
          statusCode: 400,
          message:
            'A successful completion requires "artImageId" (upload via /api/art/save-generated first).',
        })
      }

      if (sealed) {
        sealedUpload = {
          id: uploadedArtImageId,
          isPublic: false,
          promptString: String(parsedJobPayload.promptString || '').trim(),
        }
        sealedClaimedAt = job.claimedAt
      }

      const validatedCompletionTrace: Record<string, unknown> =
        job.engine === 'COMFY'
          ? validateArtJobCompletionProof(job.payload, body.provenance)
          : {
              status: 'NOT_REQUIRED',
              verified: true,
              verifiedAt: new Date().toISOString(),
            }

      completionTrace = validatedCompletionTrace
      const tracedPayload = attachCompletionTrace(
        job.payload,
        validatedCompletionTrace,
      )
      const retry = readRetry(job.payload)
      const savePolicy = readSavePolicy(job.payload)
      const requestedCollectionIds = readRequestedCollectionIds(job.payload)
      const entityArtMetadata = readEntityArtMetadata(tracedPayload)
      const workflowSeed = extractWorkflowSeed(job.payload)

      if (derivative && retry) throw staleCompletion()
      if (retry?.mode === 'OVERWRITE') {
        const targetArtImageId = retry.targetArtImageId

        if (!targetArtImageId) {
          throw createError({
            statusCode: 409,
            message: 'Overwrite retry is missing targetArtImageId.',
          })
        }

        if (targetArtImageId === uploadedArtImageId) {
          throw createError({
            statusCode: 409,
            message: 'Overwrite upload must use a temporary ArtImage row.',
          })
        }

        const result = await prisma.$transaction(async (tx) => {
          const [target, staged] = await Promise.all([
            tx.artImage.findUnique({ where: { id: targetArtImageId } }),
            tx.artImage.findUnique({ where: { id: uploadedArtImageId } }),
          ])

          if (!target) {
            throw createError({
              statusCode: 409,
              message: `Overwrite target ArtImage ${targetArtImageId} no longer exists.`,
            })
          }

          if (!staged) {
            throw createError({
              statusCode: 409,
              message: `Uploaded ArtImage ${uploadedArtImageId} no longer exists.`,
            })
          }

          assertUploadedPrompt(job.payload, staged)
          assertArtImageMatchesCompletion(
            validatedCompletionTrace,
            staged.imageData,
          )

          /*
           * NO ARCHIVE ROW. Silas, 2026-09-17, choosing this over making the
           * archive real.
           *
           * An overwrite used to snapshot the previous render into a new
           * ArtImage and repoint every other job that referenced it. Both
           * halves were broken:
           *
           *   - snapshotData copies `imageData` and nulls `path`/`imagePath`,
           *     but renders live on disk and leave `imageData` NULL, so every
           *     archive row was empty by construction. Six of six sampled
           *     archives served 404 "Image bytes are unavailable".
           *   - the file path is deterministic per entity
           *     (`<slug>-preview-1.webp`), so the replacement had already
           *     overwritten the previous bytes in place. There was never a file
           *     for an archive to point at, whatever it recorded.
           *
           * The visible cost was a duplicate queue card per overwrite: the
           * older job repointed to a row that renders nothing. Re-rendering
           * 1,685 probes produced them at scale, which is how it was noticed.
           *
           * So other jobs keep pointing at the live ArtImage, which now holds
           * the current render. A probe is a disposable preview; keeping every
           * superseded one costs disk for images that were replaced precisely
           * because they were wrong. Real version history would mean copying
           * the file to a revision name BEFORE the replacement lands, which is
           * the option not taken here.
           */

          const resourceLinks = await resolveArtImageResourceLinks(
            job.payload,
            tx,
          )

          await tx.artImage.update({
            where: { id: targetArtImageId },
            data: {
              ...replacementData(staged, job.userId, savePolicy, workflowSeed),
              ...artImageResourceConnectData(resourceLinks),
            },
          })
          const facetTx = tx as unknown as FacetCompletionTransaction
          const facetIds = await syncCompletedArtImageFacets(
            facetTx,
            tracedPayload,
            targetArtImageId,
          )

          const entityArt = await applyEntityArtCompletion(
            tx,
            tracedPayload,
            targetArtImageId,
            // No archive row exists any more; see the note above.
            null,
          )
          if (expectsEntityArtCompletion && !entityArt) {
            throw createError({
              statusCode: 409,
              message:
                'Entity artwork attachment was not applied. Completion rolled back instead of marking the job DONE.',
            })
          }

          const forumArt = await attachCompletedForumArt(
            tx,
            tracedPayload,
            targetArtImageId,
            job.userId,
          )

          const collectionIds = isAudioJob
            ? []
            : await attachCompletedArtImageToCollections(tx, {
                artImageId: targetArtImageId,
                userId: job.userId,
                requestedCollectionIds,
                entityArt: entityArtMetadata,
              })

          const completed = await tx.artJob.update({
            where: { id },
            data: {
              status: 'DONE',
              artImageId: targetArtImageId,
              error: null,
              payload: serializeArtJobPayload(
                completedPayload(tracedPayload, null),
              ),
            },
          })

          await tx.artImage.delete({ where: { id: uploadedArtImageId } })

          return {
            completed,
            archivedId: null,
            facetIds,
            collectionIds,
            entityArt,
            forumArt,
          }
        }, COMPLETION_TRANSACTION_OPTIONS)

        updated = result.completed
        archivedArtImageId = result.archivedId
        replacedArtImageId = targetArtImageId
        completedFacetIds = result.facetIds
        completedCollectionIds = result.collectionIds
        completedEntityArt = result.entityArt
        completedForumArt = result.forumArt
      } else {
        const normalResult = await prisma.$transaction(async (tx) => {
          const uploaded = await tx.artImage.findUnique({
            where: { id: uploadedArtImageId },
          })

          if (!uploaded) {
            throw createError({
              statusCode: 409,
              message: `Uploaded ArtImage ${uploadedArtImageId} no longer exists.`,
            })
          }

          assertUploadedPrompt(job.payload, uploaded)
          assertArtImageMatchesCompletion(
            validatedCompletionTrace,
            uploaded.imageData,
          )

          if (sealed) {
            const filmId = Number(parsedJobPayload[FORUM_FILM_TAG])
            if (Number.isInteger(filmId) && filmId > 0) {
              await keepPrivateFilmFile(
                tx,
                { artJobId: job.id, filmId },
                uploaded,
              )
            } else {
              await keepPrivateForumPicture(tx, job, uploaded)
            }
            await forgetPrivateUpload(
              tx,
              { id: uploadedArtImageId },
              job.claimedAt,
            )
            return {
              completed: await tx.artJob.update({
                where: { id },
                data: {
                  status: 'DONE' as const,
                  artImageId: null,
                  error: null,
                  payload: deliveredSealedPayload(),
                },
              }),
              facetIds: [],
              collectionIds: [],
              entityArt: null,
              forumArt: null,
            }
          }

          const persistedSeed = resolvePersistedArtImageSeed(
            uploaded.seed,
            workflowSeed,
          )

          const resourceLinks = await resolveArtImageResourceLinks(
            job.payload,
            tx,
          )

          await tx.artImage.update({
            where: { id: uploadedArtImageId },
            data: {
              userId: job.userId,
              ...savePolicy,
              ...(persistedSeed !== uploaded.seed
                ? { seed: persistedSeed }
                : {}),
              ...artImageResourceConnectData(resourceLinks),
            },
          })
          const facetIds = await syncCompletedArtImageFacets(
            tx as unknown as FacetCompletionTransaction,
            tracedPayload,
            uploadedArtImageId,
          )

          const entityArt = await applyEntityArtCompletion(
            tx,
            tracedPayload,
            uploadedArtImageId,
          )
          if (expectsEntityArtCompletion && !entityArt) {
            throw createError({
              statusCode: 409,
              message:
                'Entity artwork attachment was not applied. Completion rolled back instead of marking the job DONE.',
            })
          }

          const forumArt = await attachCompletedForumArt(
            tx,
            tracedPayload,
            uploadedArtImageId,
            job.userId,
          )

          const collectionIds = isAudioJob
            ? []
            : await attachCompletedArtImageToCollections(tx, {
                artImageId: uploadedArtImageId,
                userId: job.userId,
                requestedCollectionIds,
                entityArt: entityArtMetadata,
              })

          const data = {
            status: 'DONE' as const,
            artImageId: uploadedArtImageId,
            error: null,
            payload: serializeArtJobPayload(tracedPayload),
          }
          // Roll back image/collection changes if the claim changed while
          // completion was running. Legacy jobs keep their existing path.
          const completed = derivative
            ? await (async () => {
                const won = await tx.artJob.updateMany({
                  where: attemptFence,
                  data,
                })
                if (won.count !== 1) throw staleCompletion()
                return tx.artJob.findUniqueOrThrow({ where: { id } })
              })()
            : await tx.artJob.update({ where: { id }, data })

          return { completed, facetIds, collectionIds, entityArt, forumArt }
        }, COMPLETION_TRANSACTION_OPTIONS)

        updated = normalResult.completed
        completedFacetIds = normalResult.facetIds
        completedCollectionIds = normalResult.collectionIds
        completedEntityArt = normalResult.entityArt
        completedForumArt = normalResult.forumArt
      }
    } else {
      const message = sealed
        ? 'A private forum picture did not render.'
        : String(body.error || 'Generation failed.').slice(0, 4000)
      const exhausted = body.final === true || job.attempts >= MAX_ATTEMPTS

      const data = {
        status: exhausted ? ('FAILED' as const) : ('PENDING' as const),
        error: message,
        claimedAt: null,
        claimedBy: null,
      }
      updated = derivative
        ? await prisma.$transaction(async (tx) => {
            const won = await tx.artJob.updateMany({
              where: attemptFence,
              data,
            })
            if (won.count !== 1) throw staleCompletion()
            return tx.artJob.findUniqueOrThrow({ where: { id } })
          })
        : await prisma.artJob.update({ where: { id }, data })
    }

    /*
     * Take the bytes back out of the database now that the job is DONE.
     *
     * This runs AFTER the transaction on purpose, and in particular after
     * assertArtImageMatchesCompletion, which hashes ArtImage.imageData against
     * the Comfy completion proof. Offloading earlier would null the very column
     * that assertion reads and reject every proof-carrying job.
     *
     * A no-op unless IMAGES_PATH is set, and it never throws — see
     * artImageOffload.ts. Failure leaves the row exactly as it is today.
     *
     * Audio is included (Silas, 2026-12-12: audio and anything else produced
     * as Content lives on the share beside the images, moved automatically).
     * Songs land under audio/ with a hashed name, so a private song is no
     * easier to find on the share than a private image.
     */
    const offloadTargets = [updated.artImageId, archivedArtImageId].filter(
      (value): value is number => Number.isInteger(value) && Number(value) > 0,
    )

    const offloaded: string[] = []
    for (const targetId of offloadTargets) {
      // A derivative's output is re-hashed against its completion proof when
      // the member attaches it, so it must reach the share byte-for-byte.
      const result = await offloadArtImageBytes(targetId, {
        verbatim: derivative && targetId === updated.artImageId,
      })
      if (result.offloaded && result.imagePath) {
        offloaded.push(result.imagePath)
        console.log(
          `🗜️ ArtImage ${targetId} offloaded to ${result.imagePath} (${Math.round(Number(result.bytesFreed || 0) / 1024)}KB freed)`,
        )
      }
    }

    await notifyDailyDreamDelivery(updated)
    await settleHybridizerArtJob(updated)
    await finishForumBotPictures(updated.id)
    await tendForumBotPortraits(updated.id)

    return {
      success: true,
      message: replacedArtImageId
        ? `Job ${id} replaced ArtImage ${replacedArtImageId} in place; the prior render is not retained.`
        : `Job ${id} → ${updated.status}.`,
      data: {
        job: decodeArtJobPayload(updated),
        replacedArtImageId,
        archivedArtImageId,
        completionTrace: sealed ? null : completionTrace,
        completedFacetIds,
        completedCollectionIds,
        completedEntityArt,
        completedForumArt,
        offloadedImagePaths: offloaded,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    // A refused upload for a private forum must not stay behind in ArtImage.
    if (sealedUpload) {
      await forgetPrivateUpload(prisma, sealedUpload, sealedClaimedAt).catch(
        () => undefined,
      )
    }
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to complete art job.',
      statusCode,
    }
  }
})
