// /server/api/art/queue/claim.post.ts
//
// Atomically claim the next runnable ArtJob. Called by the home relay agent
// on its poll loop (pull model — the server never dials into the home
// network). Restricted to admin/server credentials: the relay executes other
// users' jobs, so a plain user key must not be able to drain the queue.
//
// Smart queueing is enabled by default. Within the highest-priority tier, the
// relay prefers a bounded lookahead job whose model-loader affinity matches the
// last job that relay completed, trying an exact match (nothing reloads) before
// a heavy-model match (same unet, different LoRAs - avoids the 8-12GB swap that
// actually costs throughput on a 12GB card). The bypass cap prevents a busy
// model family from starving older work indefinitely. Set smartQueue=false for
// strict FIFO.
// The claim itself is an updateMany guarded on the expected status, so two
// relays can never win the same job — the loser retries another candidate.
//
// A relay is one slot: it claims, renders, reports, and only then polls again.
// So a poll from an agent that still holds a RUNNING row is proof that row was
// abandoned — the outcome report never landed (relay restart between claim and
// complete, a lost /complete POST, a crash inside process()). Before handing
// out new work, this releases every RUNNING row the polling agent still holds:
// back to PENDING with its attempt count intact, or FAILED once the budget is
// spent. Without that, the abandoned row stayed RUNNING beside the fresh claim
// until the queue happened to re-offer it after STALE_CLAIM_MINUTES, and a
// low-priority one could sit behind priority-100 work for hours (2026-09-12:
// #21788, attempt 2, RUNNING for 63 minutes next to the live #21803). A relay
// that genuinely renders several jobs at once opts out with singleSlot=false.
import {
  artJobClaimableBy,
  isMesh3dArtJobPayload,
  isVideoRestyleArtJobPayload,
} from '~/utils/artJobMedia'
import { createError, defineEventHandler, readBody } from 'h3'
import { supportedQwenSpeechRevisions } from '~/utils/qwenSpeechArtJob'
import prisma from '../../../utils/prisma'
import { artHeldForCall } from '../../../utils/chatFriendCallService'
import { chatArtDelay } from '../../../utils/chatArtDelay'
import { waitingChatDrawingJobs } from '../../../utils/chatDrawings'
import { chatArtHold } from '../../../utils/chatArtHold'
import { errorHandler } from '../../../utils/error'
import { requireMachineUser } from '../../../utils/authGuard'
import {
  decodeClaimedArtJobPayload,
  parseArtJobPayload,
  serializeArtJobPayload,
} from '../../../utils/artJobPayload'
import {
  isSealedArtJob,
  openArtJob,
  openArtJobPayload,
  resealArtJobPayload,
  sealedArtValidationError,
} from '../../../utils/sealedJob'
import {
  enrichArtJobPayload,
  readArtJobProvenance,
} from '../../../utils/artJobProvenance'
import {
  artJobQueueAffinityKey,
  artJobQueueModelKey,
  ART_JOB_MAX_ATTEMPTS,
  selectSmartQueueCandidate,
  SMART_QUEUE_MAX_BYPASS,
} from '../../../utils/artJobQueueAffinity'
import { repairFramePromptDeep } from '../../../utils/artJobNormalization'
import { reconcileQueuedArtJobCoverage } from '../../../utils/artJobQueueCoverage'
import { assertQueuedArtPromptContract } from '../../../utils/artJobQueueSettings'
import { revalidateArtRandomJobReferences } from '../../../utils/artRandomReferenceReplay'
import { revalidateArtFixedJobFacets } from '../../../utils/artFacetSelection'
import { revalidateDailyDreamCreationArt } from '../../../utils/dailyDreamCreationArt'
import {
  isDreamDerivativeArtPayload,
  dreamDerivativeRelayEligible,
} from '../../../utils/dailyDreamDerivativeClaimContract'
import { revalidateDailyDreamSheetClaim } from '../../../utils/dailyDreamSheetExecution'
import {
  recordSamplerRepair,
  repairQueuedArtSampler,
} from '../../../utils/artJobSamplerRepair'
import { recordRelayClaimAttempt } from '../../../utils/relayAgentRegistry'
import { isQueuePaused } from '../../../utils/queueControl'
import { releaseAbandonedRelayClaims } from '../../../utils/artJobRelaySlot'
import {
  isMesh3dRequest,
  MESH3D_FINGERPRINT_PREFIX,
  meshClaimCapability,
  meshLeaseOwnerMatches,
} from '~/utils/mesh3dArtJob'

const STALE_CLAIM_MINUTES = 15
const CLAIM_CANDIDATE_TRIES = 5
const CLAIM_LOOKAHEAD = 50

type ClaimRequestBody = {
  agentId?: string | null
  engines?: string[] | null
  supportsInputImages?: boolean | null
  mesh3dRevision?: unknown
  supportsMeshColour?: boolean | null
  supportsAudio?: boolean | null
  qwenSpeechRevisions?: unknown
  supportsVideoRestyle?: boolean | null
  supportsVideoRestyleGrabBag?: boolean | null
  supportsVideoRestyleFast?: boolean | null
  supportsVideoRestyleStrength?: boolean | null
  supportsCompletionProof?: boolean | null
  supportsDerivativeAttemptReceipt?: boolean | null
  agentVersion?: string | null
  checkpointInventory?: unknown
  smartQueue?: boolean | null
  singleSlot?: boolean | null
}

function validTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? value : null
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)

    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to claim queued jobs.',
      })
    }

    const body = (await readBody(event).catch(
      () => null,
    )) as ClaimRequestBody | null
    const claimedBy = body?.agentId?.trim().slice(0, 255) || 'relay'

    const engines = (body?.engines || ['A1111', 'COMFY'])
      .map((engine) => String(engine).toUpperCase())
      .filter((engine) => engine === 'A1111' || engine === 'COMFY') as (
      'A1111' | 'COMFY'
    )[]

    const supportsInputImages = body?.supportsInputImages === true
    const supportsAudio = body?.supportsAudio === true
    const qwenSpeechRevisions = supportedQwenSpeechRevisions(
      body?.qwenSpeechRevisions,
    )
    const supportsVideoRestyle = body?.supportsVideoRestyle === true
    const supportsVideoRestyleGrabBag =
      body?.supportsVideoRestyleGrabBag === true
    const supportsVideoRestyleFast = body?.supportsVideoRestyleFast === true
    const supportsVideoRestyleStrength =
      body?.supportsVideoRestyleStrength === true
    const supportsCompletionProof = body?.supportsCompletionProof === true
    const supportsDerivativeAttemptReceipt =
      body?.supportsDerivativeAttemptReceipt === true
    const smartQueue = body?.smartQueue !== false
    const singleSlot = body?.singleSlot !== false

    const canRecoverMesh =
      engines.includes('COMFY') &&
      meshClaimCapability(
        true,
        singleSlot,
        body?.agentId,
        body?.mesh3dRevision,
        supportsInputImages,
      )
    recordRelayClaimAttempt({
      agentId: claimedBy,
      supportsInputImages,
      supportsAudio,
      supportsCompletionProof,
      supportsDerivativeAttemptReceipt,
      engines,
      agentVersion: body?.agentVersion,
      checkpointInventory: body?.checkpointInventory,
      meshReady: canRecoverMesh,
      meshColourReady: canRecoverMesh && body?.supportsMeshColour === true,
    })

    if (!engines.length) {
      throw createError({ statusCode: 400, message: 'No valid engines given.' })
    }

    // A capable relay still uses the normal priority/affinity arbitration.
    // An unresolved mesh owns the slot even if its lease timestamp is stale.
    const canClaimMesh =
      canRecoverMesh && process.env.KR_MESH3D_QUEUE_ENABLED === 'true'
    const heldMesh = await prisma.artJob.findFirst({
      where: {
        status: 'RUNNING',
        attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
      },
      orderBy: { id: 'asc' },
    })
    if (heldMesh) {
      const payload = parseArtJobPayload(heldMesh.payload)
      const now = new Date()
      if (
        canRecoverMesh &&
        isMesh3dRequest(payload) &&
        meshLeaseOwnerMatches(
          heldMesh,
          claimedBy,
          heldMesh.attempts,
          now.getTime(),
        )
      ) {
        const renewed = await prisma.artJob.updateMany({
          where: {
            id: heldMesh.id,
            status: 'RUNNING',
            claimedBy,
            claimedAt: heldMesh.claimedAt,
            attempts: heldMesh.attempts,
            payload: heldMesh.payload,
          },
          data: { claimedAt: now },
        })
        if (renewed.count === 1) {
          return {
            success: true,
            message:
              'Recover the existing mesh attempt before claiming new work.',
            data: {
              job: decodeClaimedArtJobPayload({ ...heldMesh, claimedAt: now }),
              meshRecovery: true,
              released: [],
              scheduling: { mode: 'MESH_RECOVERY' },
            },
            statusCode: 200,
          }
        }
      }
      return {
        success: true,
        message: 'Mesh attempt requires reconciliation before new GPU work.',
        data: { job: null, meshRecovery: true, released: [] },
        statusCode: 200,
      }
    }

    // Runs before the paused check and the idle fast path on purpose: a relay
    // polling while paused has still abandoned whatever it holds, and a
    // released row is new PENDING work (or a fresh FAILED) that the probe
    // below must see either way.
    const released = singleSlot
      ? await releaseAbandonedRelayClaims(claimedBy, ART_JOB_MAX_ATTEMPTS)
      : []

    // Queue paused (admin toggle): hand out no work so the queue is preserved
    // but not drained. Graceful — defaults to not-paused if the control table
    // is not migrated yet, so this can never wedge the pipeline.
    if (await artHeldForCall()) {
      return {
        success: true,
        message: 'A voice call has art paused.',
        data: {
          job: null,
          released,
          paused: false,
          heldFor: 'voice-call',
          scheduling: { mode: smartQueue ? 'SMART' : 'FIFO' },
        },
        statusCode: 200,
      }
    }

    if ((await chatArtHold()).held) {
      return {
        success: true,
        message: 'Art is held for chat.',
        data: {
          job: null,
          released,
          paused: false,
          heldFor: 'chat',
          scheduling: { mode: smartQueue ? 'SMART' : 'FIFO' },
        },
        statusCode: 200,
      }
    }

    // A picture someone asked for in the chat is drawn during the wait too.
    // Everything else on the queue keeps waiting.
    const delayed = (await chatArtDelay()).waiting
    const askedInChat = delayed ? await waitingChatDrawingJobs() : []
    if (delayed && !askedInChat.length) {
      return {
        success: true,
        message: 'Art waits a few minutes after a companion texts.',
        data: {
          job: null,
          released,
          paused: false,
          heldFor: 'art-delay',
          scheduling: { mode: smartQueue ? 'SMART' : 'FIFO' },
        },
        statusCode: 200,
      }
    }

    if (await isQueuePaused()) {
      return {
        success: true,
        message: 'Queue processing is paused.',
        data: {
          job: null,
          released,
          paused: true,
          scheduling: { mode: smartQueue ? 'SMART' : 'FIFO' },
        },
        statusCode: 200,
      }
    }

    // KR Relay is the production VACE worker, not a second daemon. A relay
    // declares this capability only after probing ffmpeg, VACE weights, and
    // native ComfyUI video nodes. Dedicated pilots bypass the image-workflow
    // normalizer, which cannot validate WanVaceToVideo payloads.
    // There are normally 0-1 pilots; do not let priority -100 bury one
    // behind thousands of still images. A relay without the capability
    // always skips this block and can never claim a VACE pilot.
    if (!delayed && supportsVideoRestyle && engines.includes('COMFY')) {
      const pilots = await prisma.artJob.findMany({
        where: {
          projectSlug: 'coat-dance',
          engine: 'COMFY',
          status: 'PENDING',
          attempts: { lt: ART_JOB_MAX_ATTEMPTS },
        },
        orderBy: [{ id: 'asc' }],
        take: 20,
      })
      for (const pilot of pilots) {
        if (
          isDreamDerivativeArtPayload(pilot.payload) ||
          !isVideoRestyleArtJobPayload(pilot.payload)
        )
          continue
        // A relay that predates per-window looks would render a Grab bag in
        // one style, and one without the CausVid LoRA cannot run a Fast
        // draft. Leave either PENDING until a capable relay declares support.
        if (
          !artJobClaimableBy(pilot.payload, {
            supportsInputImages,
            supportsAudio,
            qwenSpeechRevisions,
            supportsVideoRestyle,
            supportsVideoRestyleGrabBag,
            supportsVideoRestyleFast,
            supportsVideoRestyleStrength,
          })
        )
          continue
        const won = await prisma.artJob.updateMany({
          where: {
            id: pilot.id,
            status: 'PENDING',
            claimedAt: pilot.claimedAt,
            attempts: { lt: ART_JOB_MAX_ATTEMPTS },
          },
          data: {
            status: 'RUNNING',
            claimedAt: new Date(),
            claimedBy,
            attempts: { increment: 1 },
          },
        })
        if (won.count !== 1) continue
        const claimed = await prisma.artJob.findUnique({
          where: { id: pilot.id },
        })
        return {
          success: true,
          message: 'VACE motion pilot claimed by KR Relay.',
          statusCode: 200,
          data: {
            job: claimed ? decodeClaimedArtJobPayload(claimed) : null,
            released,
            relayContract: {
              supportsCompletionProof,
              completionProofRequired: false,
            },
            scheduling: { mode: 'VACE_PILOT' },
          },
        }
      }
    }

    const staleBefore = new Date(Date.now() - STALE_CLAIM_MINUTES * 60_000)

    // The relay polls frequently while idle. Avoid stale cleanup, affinity
    // lookup, and the 50-row smart-queue query when there is clearly no work.
    // This cheap probe also sees stale RUNNING jobs so recovery still happens.
    const queueSignal = await prisma.artJob.findFirst({
      where: {
        engine: { in: engines },
        OR: [
          { status: 'PENDING', attempts: { lt: ART_JOB_MAX_ATTEMPTS } },
          { status: 'RUNNING', claimedAt: { lt: staleBefore } },
        ],
      },
      select: { id: true },
    })

    if (!queueSignal) {
      return {
        success: true,
        message: 'No runnable jobs.',
        data: {
          job: null,
          released,
          scheduling: {
            mode: smartQueue ? 'SMART' : 'FIFO',
            preferredAffinity: null,
          },
        },
        statusCode: 200,
      }
    }

    const skippedIds: number[] = []

    await prisma.artJob.updateMany({
      where: {
        status: 'RUNNING',
        claimedAt: { lt: staleBefore },
        attempts: { gte: ART_JOB_MAX_ATTEMPTS },
        OR: [
          { attemptFingerprint: null },
          {
            NOT: {
              attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX },
            },
          },
        ],
      },
      data: {
        status: 'FAILED',
        error: `Stale claim reaped: relay stopped responding after ${ART_JOB_MAX_ATTEMPTS} attempts.`,
        claimedAt: null,
        claimedBy: null,
      },
    })

    const previousJob = smartQueue
      ? await prisma.artJob.findFirst({
          where: {
            claimedBy,
            status: 'DONE',
            engine: { in: engines },
          },
          orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
          select: {
            engine: true,
            payload: true,
          },
        })
      : null

    const previousPayload = previousJob
      ? parseArtJobPayload(previousJob.payload)
      : null

    const preferredAffinity = previousJob
      ? artJobQueueAffinityKey(previousJob.engine, previousPayload)
      : null

    // The heavy half of the same key. Matching on it lets a Krea job follow a
    // Krea job that merely uses a different LoRA, which the full key counts as
    // a miss - see the second tier in selectSmartQueueCandidate.
    const preferredModelKey = previousJob
      ? artJobQueueModelKey(previousJob.engine, previousPayload)
      : null

    for (let attempt = 0; attempt < CLAIM_CANDIDATE_TRIES; attempt++) {
      const candidates = await prisma.artJob.findMany({
        where: {
          engine: { in: engines },
          attempts: { lt: ART_JOB_MAX_ATTEMPTS },
          id: {
            notIn: skippedIds,
            ...(delayed ? { in: askedInChat } : {}),
          },
          OR: [
            { status: 'PENDING' },
            {
              status: 'RUNNING',
              claimedAt: { lt: staleBefore },
              OR: [
                { attemptFingerprint: null },
                {
                  NOT: {
                    attemptFingerprint: {
                      startsWith: MESH3D_FINGERPRINT_PREFIX,
                    },
                  },
                },
              ],
            },
          ],
        },
        orderBy: [{ priority: 'desc' }, { id: 'asc' }],
        take: CLAIM_LOOKAHEAD,
      })

      if (!candidates.length) {
        return {
          success: true,
          message: 'No runnable jobs.',
          data: {
            job: null,
            released,
            scheduling: {
              mode: smartQueue ? 'SMART' : 'FIFO',
              preferredAffinity,
            },
          },
          statusCode: 200,
        }
      }

      const eligible = candidates
        .map((candidate) => ({
          ...candidate,
          originalPayload: candidate.payload,
          payload: openArtJobPayload(candidate.payload),
        }))
        .filter((candidate) => {
          if (
            !dreamDerivativeRelayEligible(candidate.payload, {
              supportsInputImages,
              supportsCompletionProof,
              supportsDerivativeAttemptReceipt,
              engines,
              checkpointInventory: body?.checkpointInventory,
            })
          )
            return false
          if (
            isMesh3dArtJobPayload(candidate.payload) &&
            (!canClaimMesh ||
              candidate.status !== 'PENDING' ||
              candidate.engine !== 'COMFY' ||
              candidate.projectSlug !== 'holodeck' ||
              !candidate.attemptFingerprint?.startsWith(
                MESH3D_FINGERPRINT_PREFIX,
              ))
          )
            return false
          return artJobClaimableBy(candidate.payload, {
            supportsInputImages,
            supportsAudio,
            qwenSpeechRevisions,
            supportsVideoRestyle,
            supportsVideoRestyleGrabBag,
            supportsVideoRestyleFast,
            supportsVideoRestyleStrength,
            mesh3dRevision: canClaimMesh ? 1 : undefined,
            supportsMeshColour: body?.supportsMeshColour === true,
          })
        })

      if (!eligible.length) {
        skippedIds.push(...candidates.map((candidate) => candidate.id))
        continue
      }

      const selection = selectSmartQueueCandidate(
        eligible,
        smartQueue ? preferredAffinity : null,
        smartQueue ? SMART_QUEUE_MAX_BYPASS : 0,
        smartQueue ? preferredModelKey : null,
      )
      const candidate = selection.candidate

      if (!candidate) continue

      if (isMesh3dArtJobPayload(candidate.payload)) {
        // Use the same selected candidate and priority tier; never apply the
        // image workflow/coverage normalizer to a typed mesh request.
        const meshClaimTime = new Date()
        const won = await prisma.artJob.updateMany({
          where: {
            id: candidate.id,
            status: 'PENDING',
            claimedAt: candidate.claimedAt,
            attempts: candidate.attempts,
            payload: candidate.originalPayload,
          },
          data: {
            status: 'RUNNING',
            claimedAt: meshClaimTime,
            claimedBy,
            attempts: { increment: 1 },
            payload: serializeArtJobPayload({
              ...candidate.payload,
              processingStartedAt: meshClaimTime.toISOString(),
            }),
          },
        })
        if (won.count === 1) {
          const job = await prisma.artJob.findUnique({
            where: { id: candidate.id },
          })
          return {
            success: true,
            message: 'Mesh ArtJob claimed through the shared queue.',
            data: {
              job: job ? decodeClaimedArtJobPayload(job) : null,
              meshRecovery: false,
              released,
              scheduling: { mode: smartQueue ? 'SMART' : 'FIFO' },
            },
            statusCode: 200,
          }
        }
        skippedIds.push(candidate.id)
        continue
      }

      if (isDreamDerivativeArtPayload(candidate.payload)) {
        // A frozen derivative graph must not go through generic sampler or
        // prompt repair. Use the same priority selection and exact CAS claim.
        const where = {
          id: candidate.id,
          status: candidate.status,
          claimedAt: candidate.claimedAt,
          attempts: candidate.attempts,
          payload: candidate.originalPayload,
        }
        try {
          await revalidateDailyDreamSheetClaim(candidate)
          // Frozen derivatives are gated exactly as frozen: generic sampler and
          // frame repair must never rewrite a receipt-bound render graph.
          const frozenDerivativePayload = candidate.payload
          assertQueuedArtPromptContract(
            candidate.engine,
            frozenDerivativePayload,
          )
        } catch (error: unknown) {
          const code = (error as { statusCode?: number } | null)?.statusCode
          if (code !== 400 && code !== 403 && code !== 404) throw error
          await prisma.artJob.updateMany({
            where,
            data: {
              status: 'FAILED',
              claimedAt: null,
              claimedBy: null,
              error:
                'Frozen Dream Studio derivative reference or receipt is unavailable.',
            },
          })
          skippedIds.push(candidate.id)
          continue
        }
        const derivativeClaimTime = new Date()
        const won = await prisma.artJob.updateMany({
          where,
          data: {
            status: 'RUNNING',
            claimedAt: derivativeClaimTime,
            claimedBy,
            attempts: { increment: 1 },
            payload: serializeArtJobPayload({
              ...candidate.payload,
              derivativeAttemptReceiptRequired: true,
              processingStartedAt: derivativeClaimTime.toISOString(),
            }),
          },
        })
        if (won.count === 1) {
          const job = await prisma.artJob.findUnique({
            where: { id: candidate.id },
          })
          return {
            success: true,
            message: 'Frozen Dream Studio view claimed.',
            data: {
              job: job ? decodeClaimedArtJobPayload(job) : null,
              released,
              relayContract: {
                supportsCompletionProof,
                completionProofRequired: true,
                derivativeAttemptReceiptRequired: true,
              },
              scheduling: { mode: smartQueue ? 'SMART' : 'FIFO' },
            },
            statusCode: 200,
          }
        }
        skippedIds.push(candidate.id)
        continue
      }

      const priorProcessingStartedAt = validTimestamp(
        candidate.payload.processingStartedAt,
      )

      // Baseline coverage is one useful image per entity, not four speculative
      // variants. Reconcile only this candidate's equivalence class so a large
      // backlog is cleaned as it drains without adding an O(queue) sweep to
      // every relay poll. Explicit retry payloads are excluded by the policy.
      const coverage = await reconcileQueuedArtJobCoverage({
        ...candidate,
        payload: serializeArtJobPayload(candidate.payload),
      })
      if (coverage.skipCandidate) {
        skippedIds.push(candidate.id)
        continue
      }

      let enrichedPayload
      let validatingReferences = false

      try {
        // A step or cfg above the engine's ceiling is the one contract
        // violation with an objectively correct repair, so repair it instead of
        // killing the row: clamp to the distilled limits first, then assert. On
        // 2026-08-09 eight pre-gate jobs had already died on nothing but
        // "krea2 ... got 20" with 27 more queued behind them, all of whose
        // prompts were otherwise clean. Enqueue still rejects these outright, so
        // producers writing new work still fail loudly; only the pre-gate
        // backlog self-heals here. See server/utils/artJobSamplerRepair.ts.
        const samplerRepair = repairQueuedArtSampler(
          candidate.engine,
          candidate.payload,
        )
        const payloadForClaim = { ...samplerRepair.payload }
        delete payloadForClaim.processingStartedAt

        // The frame rewrite is the second violation with an objectively correct
        // repair, so it gets the same treatment as the sampler clamp above. The
        // frame-noun rule (2026-09-21) rejects "an unpeopled frame" and every
        // other phrasing of the word that means no frame -- and
        // DEFAULT_UNPEOPLED_ART_DIRECTION had appended that exact clause to
        // every object and product prompt in the app, so without this the rule
        // would strand the whole queued backlog at claim time, failing forever
        // on wording a table can fix. /api/art/queue and reenqueue-failed
        // already repair it through normalizeArtJobPayload; claim never
        // normalized, which is the gap.
        const payloadForGate = repairFramePromptDeep(
          payloadForClaim,
        ) as typeof payloadForClaim

        // New enqueues pass the prompt contract at creation time. Old backlog
        // rows predate that boundary, so apply the same rules again immediately
        // before claim using the ACTUAL Comfy graph's engine/cfg/steps. This is
        // what prevents stale 20-step/cfg-7 Krea jobs from rendering just because
        // they were already sitting in PENDING when the gate shipped — the clamp
        // and the rewrite above fix what is mechanically fixable, and everything
        // a machine cannot safely rewrite (conditionals, format nouns, text
        // piles) still fails.
        validatingReferences = true
        await revalidateArtRandomJobReferences(payloadForGate, candidate.userId)
        await revalidateArtFixedJobFacets(payloadForGate, candidate.userId)
        await revalidateDailyDreamCreationArt(
          payloadForGate,
          candidate.id,
          candidate.userId,
        )
        validatingReferences = false
        assertQueuedArtPromptContract(candidate.engine, payloadForGate)

        const currentProvenance = readArtJobProvenance(payloadForGate)
        enrichedPayload = enrichArtJobPayload(
          candidate.engine as 'A1111' | 'COMFY',
          payloadForGate,
          {
            projectSlug: candidate.projectSlug,
            idempotencyKey: currentProvenance?.idempotencyKey,
            requireCompletionProof:
              currentProvenance?.requireCompletionProof === true ||
              supportsCompletionProof,
          },
        ).payload
        recordSamplerRepair(
          enrichedPayload,
          samplerRepair,
          new Date().toISOString(),
        )
      } catch (error: unknown) {
        // An unavailable database is not a revoked reference. Leave the job
        // claimable and let the existing worker retry after recovery.
        if (validatingReferences) {
          const code = (error as { statusCode?: number } | null)?.statusCode
          if (code !== 400 && code !== 403 && code !== 404) throw error
        }
        const handled = errorHandler(error)
        const invalid = await prisma.artJob.updateMany({
          where: {
            id: candidate.id,
            status: candidate.status,
            claimedAt: candidate.claimedAt,
          },
          data: {
            status: 'FAILED',
            error: isSealedArtJob(candidate.originalPayload)
              ? sealedArtValidationError(handled.message)
              : `ArtJob validation failed before claim: ${handled.message}`.slice(
                  0,
                  4000,
                ),
            claimedAt: null,
            claimedBy: null,
          },
        })

        if (invalid.count === 1) {
          skippedIds.push(candidate.id)
        }
        continue
      }

      const claimTime = new Date()
      const processingStartedAt =
        candidate.status === 'RUNNING'
          ? priorProcessingStartedAt ||
            candidate.claimedAt?.toISOString() ||
            claimTime.toISOString()
          : claimTime.toISOString()

      enrichedPayload.processingStartedAt = processingStartedAt

      const won = await prisma.artJob.updateMany({
        where: {
          id: candidate.id,
          status: candidate.status,
          claimedAt: candidate.claimedAt,
        },
        data: {
          status: 'RUNNING',
          claimedAt: claimTime,
          claimedBy,
          attempts: { increment: 1 },
          payload: resealArtJobPayload(
            candidate.originalPayload,
            enrichedPayload,
          ),
        },
      })

      if (won.count === 1) {
        const job = await prisma.artJob.findUnique({
          where: { id: candidate.id },
        })

        return {
          success: true,
          message: selection.affinityMatched
            ? `Job claimed with ${selection.matchTier === 'model' ? 'heavy-model' : 'exact'} affinity (${selection.bypassedCount} older same-priority job(s) bypassed).`
            : 'Job claimed.',
          data: {
            job: job ? openArtJob(job) : null,
            released,
            relayContract: {
              supportsCompletionProof,
              completionProofRequired:
                readArtJobProvenance(enrichedPayload)
                  ?.requireCompletionProof === true,
            },
            scheduling: {
              mode: smartQueue ? 'SMART' : 'FIFO',
              affinityMatched: selection.affinityMatched,
              matchTier: selection.matchTier,
              bypassedCount: selection.bypassedCount,
              preferredAffinity: selection.preferredAffinity,
              selectedAffinity: selection.selectedAffinity,
              preferredModelKey: selection.preferredModelKey ?? null,
              selectedModelKey: selection.selectedModelKey ?? null,
            },
          },
          statusCode: 200,
        }
      }

      skippedIds.push(candidate.id)
    }

    return {
      success: true,
      message: 'Queue contended; retry shortly.',
      data: {
        job: null,
        scheduling: {
          mode: smartQueue ? 'SMART' : 'FIFO',
          preferredAffinity,
        },
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to claim art job.',
      statusCode,
    }
  }
})
