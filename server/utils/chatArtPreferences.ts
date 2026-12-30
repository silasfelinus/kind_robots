import { createError } from 'h3'
import {
  CHAT_ART_PREF_KEY,
  applyChatArtPhrases,
  emptyChatArtSettings,
  orderedChatArtLoras,
  parseChatArtSettings,
  type ChatArtSettings,
} from '@/utils/chatArtPreferences'
import { detectCheckpointFamily } from '@/utils/artGeneratorPresets'
import { artLoraCompatibilityRank } from '@/utils/loraSelection'
import { userIsAdmin, userHasRole } from './authUser'
import { visibilityWhere, viewerShowsMature } from './contentAccess'
import prisma from './prisma'

export function artModelProfile(raw: string | null) {
  if (!raw) return {}
  try {
    const x: unknown = JSON.parse(raw)
    if (x && typeof x === 'object' && !Array.isArray(x))
      return x as Record<string, unknown>
  } catch {
    // An unknown legacy value must never be overwritten.
  }
  return null
}

export async function chatArtOwner(id: number) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      artModels: true,
      isActive: true,
      showMature: true,
      Role: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (!user?.isActive || (!userIsAdmin(user) && !userHasRole(user, 'FAMILY')))
    throw createError({ statusCode: 403, message: 'Art settings unavailable.' })
  return user
}

type Owner = Awaited<ReturnType<typeof chatArtOwner>>

export function chatArtSettings(user: Owner) {
  return (
    parseChatArtSettings(
      artModelProfile(user.artModels)?.[CHAT_ART_PREF_KEY],
    ) ?? emptyChatArtSettings()
  )
}

function modelFile(value: string | null) {
  const file = value?.trim().replaceAll('\\', '/') ?? ''
  return /^(?:[-\w. ()+]+\/)*[-\w. ()+]+\.(safetensors|ckpt|pt|gguf)$/i.test(
    file,
  ) && !file.split('/').some((part) => part === '..' || part === '.')
    ? file
    : null
}

export async function chatArtInventory(user: Owner, mature: boolean) {
  const visible = await visibilityWhere(
    user,
    { isPublic: true, isMature: true, grantSubject: 'RESOURCE' },
    userIsAdmin(user),
  )
  const rows = await prisma.resource.findMany({
    where: {
      AND: [visible],
      isActive: true,
      localPath: { not: null },
      User: {
        is: {
          isActive: true,
          OR: [{ Role: 'ADMIN' }, { UserRoles: { some: { role: 'ADMIN' } } }],
        },
      },
      resourceType: { in: ['CHECKPOINT', 'LORA', 'LYCORIS'] },
      ...(mature && viewerShowsMature(user) ? {} : { isMature: false }),
    },
    select: {
      id: true,
      name: true,
      customLabel: true,
      localPath: true,
      resourceType: true,
      generation: true,
      supportedServer: true,
      loraTarget: true,
    },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    take: 2000,
  })
  const label = (r: (typeof rows)[number]) =>
    (r.customLabel || r.name).split(/[\\/]/).pop()!
  const checkpoints = rows.flatMap((r) => {
    if (
      r.resourceType !== 'CHECKPOINT' ||
      !['SDXL', 'COMFY'].includes(r.supportedServer)
    )
      return []
    const family = detectCheckpointFamily(r)
    const file = modelFile(r.localPath)
    if (
      !file ||
      !/\.(safetensors|ckpt)$/i.test(file) ||
      !['sdxl', 'sdxl-distilled', 'pony', 'illustrious'].includes(family)
    )
      return []
    return [{ id: r.id, label: label(r), file, family }]
  })
  const loras = rows.flatMap((r) => {
    if (r.resourceType === 'CHECKPOINT' || !modelFile(r.localPath)) return []
    const checkpointIds: (number | null)[] = checkpoints
      .filter((c) => artLoraCompatibilityRank(r, 'comfy', c.family) > 0)
      .map((c) => c.id)
    if (
      (!r.loraTarget || r.loraTarget === 'MODEL') &&
      artLoraCompatibilityRank(r, 'krea2') > 0
    )
      checkpointIds.unshift(null)
    return checkpointIds.length
      ? [{ id: r.id, label: label(r), checkpointIds }]
      : []
  })
  return { checkpoints, loras }
}

export async function chatArtPayload(
  userId: number,
  prompt: string,
  model: string | null,
  mature: boolean,
) {
  const user = await chatArtOwner(userId)
  const settings = chatArtSettings(user)
  if (!settings.enabled && model === null)
    return {
      engine: 'krea2' as const,
      promptString: prompt,
      skippedLoras: false,
      settingsApplied: false,
    }
  const inventory = await chatArtInventory(user, mature)
  const checkpoint = selectedChatArtCheckpoint(settings, model, inventory)
  const ids = orderedChatArtLoras(settings)
  const compatible = ids.filter((id) =>
    inventory.loras.some(
      (l) => l.id === id && l.checkpointIds.includes(checkpoint?.id ?? null),
    ),
  )
  return {
    skippedLoras: compatible.length !== ids.length,
    settingsApplied: settings.enabled,
    engine: checkpoint ? ('comfy' as const) : ('krea2' as const),
    promptString: applyChatArtPhrases(prompt, settings),
    ...(checkpoint
      ? { checkpoint: checkpoint.file, checkpointResourceId: checkpoint.id }
      : {}),
    loras: compatible.map((resourceId) => ({ resourceId })),
  }
}

export class ChatArtCheckpointUnavailable extends Error {}

function selectedChatArtCheckpoint(
  settings: ChatArtSettings,
  model: string | null,
  inventory: Awaited<ReturnType<typeof chatArtInventory>>,
) {
  if (model === 'krea2') return null
  if (model !== null) {
    const target = model.toLowerCase()
    const exact = inventory.checkpoints.filter((x) =>
      [x.label.toLowerCase(), x.file.split('/').pop()!.toLowerCase()].includes(
        target,
      ),
    )
    if (exact.length !== 1)
      throw new ChatArtCheckpointUnavailable(
        'That checkpoint is unavailable or its name matches more than one model.',
      )
    return exact[0]
  }
  if (settings.checkpointId === null) return null
  const saved = inventory.checkpoints.find(
    (x) => x.id === settings.checkpointId,
  )
  if (!saved)
    throw new ChatArtCheckpointUnavailable(
      'Your default checkpoint isn’t available for this conversation.',
    )
  return saved
}
