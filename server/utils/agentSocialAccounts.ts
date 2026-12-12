// /server/utils/agentSocialAccounts.ts
//
// Owner-scoped storage for an AgentProfile's Bluesky and Moltbook accounts.
// The platform credential is sealed with secretCrypto and never leaves this
// module except to the service it belongs to. Routes return only the fields
// in toSocialAccountView. Nothing here logs request bodies or secrets.
import { getRouterParam, setHeader, setResponseStatus, type H3Event } from 'h3'
import { requireHumanOrRainbowApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { decryptSecret, encryptSecret } from '@/server/utils/secretCrypto'
import { blueskyOAuthConfigured } from '@/server/utils/blueskyOAuth'
import {
  SOCIAL_PLATFORMS,
  SocialNetworkError,
  toSocialAccountView,
  type FetchLike,
  type SocialPlatform,
} from '@/server/utils/agentSocialNetworks'

export const socialFetch: FetchLike = (input, init) =>
  fetch(input, init) as ReturnType<FetchLike>

const accountSelect = {
  id: true,
  platform: true,
  status: true,
  method: true,
  handle: true,
  did: true,
  claimUrl: true,
  verificationCode: true,
  connectedAt: true,
  lastCheckedAt: true,
} as const

function parseProfileId(value: string | undefined) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) {
    throw new SocialNetworkError(
      'invalid_profile',
      'Invalid agent profile id.',
      400,
    )
  }
  return id
}

export async function startSocialAccountRoute(event: H3Event) {
  setHeader(event, 'Cache-Control', 'no-store')
  const auth = await requireHumanOrRainbowApiUser(event)
  const profileId = parseProfileId(getRouterParam(event, 'id'))
  const profile = await prisma.agentProfile.findUnique({
    where: { id: profileId },
    select: { id: true, userId: true, name: true, isActive: true },
  })
  if (!profile) {
    throw new SocialNetworkError(
      'profile_not_found',
      'Agent profile not found.',
      404,
    )
  }
  if (profile.userId !== auth.user.id) {
    throw new SocialNetworkError(
      'profile_forbidden',
      'You do not own this agent profile.',
      403,
    )
  }
  return { userId: auth.user.id, profile }
}

export function storageReady() {
  const secret = useRuntimeConfig().serverSecretKey
  return typeof secret === 'string' && secret.length >= 32
}

export function requireStorageReady() {
  if (!storageReady()) {
    throw new SocialNetworkError(
      'storage_disabled',
      'Saving social accounts is not switched on for this server yet.',
      503,
    )
  }
}

export function socialCapabilities() {
  const ready = storageReady()
  return {
    storageReady: ready,
    blueskyOAuth: blueskyOAuthConfigured(),
    moltbookRegister: ready,
  }
}

export async function listSocialAccounts(profileId: number) {
  const rows = await prisma.agentSocialAccount.findMany({
    where: { agentProfileId: profileId },
    select: accountSelect,
  })
  return rows.map(toSocialAccountView)
}

export async function saveSocialAccount(input: {
  profileId: number
  userId: number
  platform: SocialPlatform
  status: string
  method: string
  secret: string
  handle?: string | null
  did?: string | null
  serviceUrl?: string | null
  claimUrl?: string | null
  verificationCode?: string | null
}) {
  const now = new Date()
  const data = {
    userId: input.userId,
    status: input.status,
    method: input.method,
    handle: input.handle ?? null,
    did: input.did ?? null,
    serviceUrl: input.serviceUrl ?? null,
    encryptedSecret: encryptSecret(input.secret),
    claimUrl: input.claimUrl ?? null,
    verificationCode: input.verificationCode ?? null,
    connectedAt: input.status === 'connected' ? now : null,
    lastCheckedAt: now,
  }
  const row = await prisma.agentSocialAccount.upsert({
    where: {
      agentProfileId_platform: {
        agentProfileId: input.profileId,
        platform: input.platform,
      },
    },
    create: {
      agentProfileId: input.profileId,
      platform: input.platform,
      ...data,
    },
    update: data,
    select: accountSelect,
  })
  return toSocialAccountView(row)
}

export async function readStoredSecret(
  profileId: number,
  platform: SocialPlatform,
) {
  const row = await prisma.agentSocialAccount.findUnique({
    where: { agentProfileId_platform: { agentProfileId: profileId, platform } },
    select: { ...accountSelect, encryptedSecret: true },
  })
  if (!row) {
    throw new SocialNetworkError(
      'account_not_found',
      'This agent has no account saved for that network yet.',
      404,
    )
  }
  return { row, secret: decryptSecret(row.encryptedSecret) }
}

export async function updateSocialStatus(
  id: number,
  status: string,
  wasConnected: boolean,
) {
  const now = new Date()
  const row = await prisma.agentSocialAccount.update({
    where: { id },
    data: {
      status,
      lastCheckedAt: now,
      ...(status === 'connected' && !wasConnected ? { connectedAt: now } : {}),
      ...(status === 'connected'
        ? { claimUrl: null, verificationCode: null }
        : {}),
    },
    select: accountSelect,
  })
  return toSocialAccountView(row)
}

export async function removeSocialAccount(
  profileId: number,
  platform: SocialPlatform,
) {
  await prisma.agentSocialAccount.deleteMany({
    where: { agentProfileId: profileId, platform },
  })
  return { platform, status: 'not_connected' }
}

export function isKnownPlatform(value: string): value is SocialPlatform {
  return (SOCIAL_PLATFORMS as string[]).includes(value)
}

export function socialAccountFailure(
  event: H3Event,
  error: unknown,
  fallback: string,
) {
  if (error instanceof SocialNetworkError) {
    setResponseStatus(event, error.statusCode)
    return { success: false, code: error.code, message: error.message }
  }
  const { message, statusCode } = errorHandler(error)
  const status = statusCode || 500
  setResponseStatus(event, status)
  return {
    success: false,
    code: status === 404 ? 'not_found' : 'request_failed',
    message: message || fallback,
  }
}
