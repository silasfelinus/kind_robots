// /server/utils/forumBotArt.ts
//
// Turns an art bot's idea into one ArtJob on the home computer: its style,
// one of its allowed checkpoints and up to two of its LoRAs that fit it. The
// job is checked, normalized and proved the same way as every other render,
// and a private forum's job is sealed (sealedJob.ts).
import { randomInt } from 'node:crypto'
import prisma from './prisma'
import { ResourceType } from '~/prisma/generated/prisma/client'
import { buildKrea2WorkflowFromRequest } from '~/server/api/comfy/krea2/utils/workflow'
import { buildDefaultComfyWorkflow } from '~/server/api/comfy/sdxl/utils/workflow'
import { resolveEnqueueLoraResource } from './artLoraResource'
import { normalizeQueuedArtJobPayload } from './artJobNormalization'
import { repairQueuedArtSampler } from './artJobSamplerRepair'
import { assertQueuedArtPromptContract } from './artJobQueueSettings'
import { enrichArtJobPayload } from './artJobProvenance'
import { serializeArtJobPayload } from './artJobPayload'
import { sealArtJobPayload } from './sealedJob'
import type { ForumRoomInfo } from './forumRooms'
import {
  FORUM_ADULT_NEGATIVE,
  forumAdultProblem,
} from '~/utils/forumAdultCheck'
import {
  FORUM_BOT_KREA2,
  storedForumBotCheckpoints,
  storedForumBotLoras,
} from '~/utils/forumBots'
import { krea2LoraCompatibilityRank } from '~/utils/loraSelection'
import { QUARANTINED_CHECKPOINTS } from '~/utils/quarantinedCheckpoints'
import { resourceFamily, type ResourceFamily } from '~/utils/resourceFamily'

/** Families that load as one named checkpoint on the home computer. */
const CHECKPOINT_FAMILIES: ReadonlySet<ResourceFamily> = new Set([
  'sd15',
  'sdxl',
  'pony',
  'illustrious',
])
/** Below his own renders (100), above the archive's bulk work. */
const FORUM_ART_PRIORITY = 60
const LORAS_PER_PICTURE = 2

const modelSelect = {
  id: true,
  name: true,
  customLabel: true,
  localPath: true,
  generation: true,
  supportedServer: true,
  resourceType: true,
  isMature: true,
  imagePath: true,
  triggerWords: true,
} as const

export type ForumArtModel = {
  id: number
  label: string
  family: ResourceFamily
  isMature: boolean
  imagePath: string | null
}

type ModelRow = Awaited<ReturnType<typeof modelRows>>[number]

async function modelRows(input: {
  userId: number
  isAdmin: boolean
  type: 'CHECKPOINT' | 'LORA'
  ids?: readonly number[]
}) {
  const rows = await prisma.resource.findMany({
    where: {
      isActive: true,
      resourceType:
        input.type === 'CHECKPOINT'
          ? ResourceType.CHECKPOINT
          : { in: [ResourceType.LORA, ResourceType.LYCORIS] },
      ...(input.ids ? { id: { in: [...input.ids] } } : {}),
      ...(input.isAdmin
        ? {}
        : { OR: [{ isPublic: true }, { userId: input.userId }] }),
    },
    orderBy: { name: 'asc' },
    select: modelSelect,
  })
  return rows.filter((row) => {
    const path = row.localPath?.trim()
    if (!path) return false
    return input.type === 'LORA'
      ? krea2LoraCompatibilityRank(row) > 0 ||
          CHECKPOINT_FAMILIES.has(resourceFamily(row))
      : CHECKPOINT_FAMILIES.has(resourceFamily(row)) &&
          !QUARANTINED_CHECKPOINTS.some(({ match }) => path.includes(match))
  })
}

/** What a maker can choose from. */
export async function forumArtModels(input: {
  userId: number
  isAdmin: boolean
  showMature: boolean
}): Promise<{ checkpoints: ForumArtModel[]; loras: ForumArtModel[] }> {
  const card = (row: ModelRow): ForumArtModel => ({
    id: row.id,
    label: row.customLabel?.trim() || row.name,
    family:
      krea2LoraCompatibilityRank(row) > 0 && row.resourceType !== 'CHECKPOINT'
        ? 'krea2'
        : resourceFamily(row),
    isMature: row.isMature,
    imagePath: row.imagePath,
  })
  const shown = (row: ModelRow) => input.showMature || !row.isMature
  const [checkpoints, loras] = await Promise.all([
    modelRows({ ...input, type: 'CHECKPOINT' }),
    modelRows({ ...input, type: 'LORA' }),
  ])
  return {
    checkpoints: [
      {
        id: FORUM_BOT_KREA2,
        label: 'Krea 2',
        family: 'krea2',
        isMature: false,
        imagePath: null,
      },
      ...checkpoints.filter(shown).map(card),
    ],
    loras: loras.filter(shown).map(card),
  }
}

function shuffled<T>(list: readonly T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1)
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

type ArtBot = {
  id: number
  userId: number
  name: string
  style: string
  inspirations: string
  loras: string | null
  checkpoints: string | null
}

/** Build and queue one picture. Throws with a plain reason when it can't be
 * made; nothing is queued then. */
export async function enqueueForumBotPicture(input: {
  bot: ArtBot
  ownerIsAdmin: boolean
  room: ForumRoomInfo
  prompt: string
}): Promise<number> {
  const { bot, room } = input
  const access = { userId: bot.userId, isAdmin: input.ownerIsAdmin }
  const allowed = storedForumBotCheckpoints(bot.checkpoints)
  const usable = (
    allowed.some((id) => id > 0)
      ? await modelRows({ ...access, type: 'CHECKPOINT', ids: allowed })
      : []
  ).filter((row) => room.isMature || !row.isMature)
  const choices: Array<ModelRow | null> = [
    ...usable,
    ...(allowed.includes(FORUM_BOT_KREA2) || !allowed.length ? [null] : []),
  ]
  if (!choices.length) {
    throw new Error('None of its checkpoints can be used in this forum.')
  }
  const checkpoint = shuffled(choices)[0]!
  const family = checkpoint ? resourceFamily(checkpoint) : 'krea2'

  const wanted = storedForumBotLoras(bot.loras)
  const loraRows = wanted.length
    ? await modelRows({
        ...access,
        type: 'LORA',
        ids: wanted.map((lora) => lora.id),
      })
    : []
  const loras = shuffled(
    loraRows.filter(
      (row) =>
        (room.isMature || !row.isMature) &&
        (checkpoint
          ? resourceFamily(row) === family
          : krea2LoraCompatibilityRank(row) > 0),
    ),
  ).slice(0, LORAS_PER_PICTURE)

  const engine = checkpoint ? 'comfy' : 'krea2'
  const scene = input.prompt.replace(/[.\s]+$/, '')
  const style = bot.style.replace(/\s+/g, ' ').trim()
  const resolved = await resolveEnqueueLoraResource({
    body: {
      promptString: style ? `${scene}. ${style}` : scene,
      loras: loras.map((row) => ({
        resourceId: row.id,
        strength: wanted.find((lora) => lora.id === row.id)?.strength ?? 0.8,
      })),
      isMature: room.isMature,
      isPublic: !room.isPrivate,
    },
    engine,
    ...access,
  })
  if (Boolean(resolved.body.isMature) !== room.isMature) {
    throw new Error('One of its LoRAs can’t be used in this forum.')
  }
  const promptString = String(
    resolved.body.basePromptString || resolved.body.promptString,
  )
  if (room.isMature) {
    const names = loras.map((row) => row.customLabel || row.name).join(', ')
    const problem =
      forumAdultProblem(promptString, `${style} ${bot.inspirations}`) ??
      forumAdultProblem(names.toLowerCase())
    if (problem) throw new Error(problem)
  }
  const graphLoras = (resolved.body.loras ?? []) as Array<{
    name: string
    strength: number
  }>
  const workflow = checkpoint
    ? buildDefaultComfyWorkflow({
        prompt: promptString,
        negativePrompt: [
          'text, watermark, signature, blurry, deformed',
          ...(room.isMature
            ? [FORUM_ADULT_NEGATIVE]
            : ['nudity, gore, sexual']),
        ].join(', '),
        checkpoint: checkpoint.localPath!.trim(),
        loras: graphLoras,
        loraRecommendedCfgs: resolved.recommendedCfgs,
      })
    : buildKrea2WorkflowFromRequest({ prompt: promptString, loras: graphLoras })
        .workflow
  const normalized = repairQueuedArtSampler(
    'COMFY',
    normalizeQueuedArtJobPayload({
      workflow,
      promptString,
      save: {
        isPublic: !room.isPrivate,
        isMature: room.isMature,
        designer: bot.name,
        artCollectionIds: [],
      },
      resources: {
        checkpointResourceId: checkpoint?.id ?? null,
        checkpointName: checkpoint?.localPath ?? null,
        loraResourceIds: resolved.resourceIds,
        loraNames: resolved.resourceNames,
      },
    }).payload,
  ).payload
  assertQueuedArtPromptContract('COMFY', normalized)
  const built = enrichArtJobPayload('COMFY', normalized, {
    projectSlug: 'rainbow-butterflies',
    requireCompletionProof: true,
  })
  const job = await prisma.artJob.create({
    data: {
      engine: 'COMFY',
      payload: room.isPrivate
        ? sealArtJobPayload(built.payload)
        : serializeArtJobPayload(built.payload),
      attemptFingerprint: built.provenance.attemptFingerprint,
      priority: FORUM_ART_PRIORITY,
      projectSlug: 'rainbow-butterflies',
      userId: bot.userId,
    },
    select: { id: true },
  })
  return job.id
}
