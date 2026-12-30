import {
  isMesh3dProfile,
  MESH3D_REVISION,
  parseMesh3dSubmission,
} from './mesh3dArtJob'
import type { Mesh3dProfile } from './mesh3dArtJob'

export const CHAT_MESH_MODELS = {
  'mv-turbo': 'Hunyuan MV Turbo',
  trellis2: 'TRELLIS.2 (colour)',
} as const
export type ChatMeshProfile = keyof typeof CHAT_MESH_MODELS
export const isChatMeshProfile = (value: unknown): value is ChatMeshProfile =>
  isMesh3dProfile(value) && Object.hasOwn(CHAT_MESH_MODELS, value)

export const CHAT_MESH_RELAY_MAX_AGE_MS = 2 * 60_000
type MeshRelay = {
  lastSeenAt: Date
  meshReady?: boolean
  meshColourReady?: boolean
}

export function chatMeshAvailability(
  enabled: boolean,
  relays: readonly MeshRelay[],
  now = Date.now(),
): { profiles: ChatMeshProfile[]; state: 'closed' | 'waiting' | 'ready' } {
  if (!enabled) return { profiles: [], state: 'closed' }
  const live = relays.filter((relay) => {
    const age = now - relay.lastSeenAt.getTime()
    return age >= 0 && age <= CHAT_MESH_RELAY_MAX_AGE_MS && relay.meshReady
  })
  if (!live.length) return { profiles: [], state: 'waiting' }
  return {
    profiles: live.some((relay) => relay.meshColourReady)
      ? ['mv-turbo', 'trellis2']
      : ['mv-turbo'],
    state: 'ready',
  }
}

export function parseChatMeshDraft(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  if (
    Object.keys(row).some(
      (key) => !['requestKey', 'referenceArtImageId', 'profile'].includes(key),
    ) ||
    typeof row.requestKey !== 'string' ||
    !/^chat-mesh:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(
      row.requestKey,
    ) ||
    (row.profile !== null && !isChatMeshProfile(row.profile)) ||
    !Number.isSafeInteger(row.referenceArtImageId) ||
    Number(row.referenceArtImageId) <= 0 ||
    Number(row.referenceArtImageId) > 2_147_483_647
  )
    return null
  return {
    requestKey: row.requestKey,
    profile: row.profile as ChatMeshProfile | null,
    referenceArtImageId: Number(row.referenceArtImageId),
  }
}

export function chatMeshSubmission(
  draft: NonNullable<ReturnType<typeof parseChatMeshDraft>>,
  saved: ChatMeshProfile | null,
  allowed: readonly Mesh3dProfile[],
  seed: number,
) {
  // A known saved profile that is not ready must be corrected or explicitly
  // overridden, never silently swapped for a different model.
  const profile = draft.profile ?? saved
  if (!profile || !allowed.includes(profile)) return null
  return parseMesh3dSubmission({
    requestKey: draft.requestKey,
    payload: {
      media: 'mesh-3d',
      mesh3d: {
        schemaVersion: MESH3D_REVISION,
        profile,
        referenceArtImageId: draft.referenceArtImageId,
        seed,
      },
    },
  })
}
