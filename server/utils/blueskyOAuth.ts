// /server/utils/blueskyOAuth.ts
//
// The live Connect with Bluesky client. The signing key comes only from the
// BLUESKY_OAUTH_PRIVATE_KEY runtime secret, and every stored value (sign-in
// state, OAuth session, pending confirmation) is sealed with secretCrypto.
// Nothing here logs tokens, keys or request bodies.
import crypto from 'node:crypto'
import {
  JoseKey,
  NodeOAuthClient,
  requestLocalLock,
  type NodeSavedSession,
  type NodeSavedState,
} from '@atproto/oauth-client-node'
import prisma from '@/server/utils/prisma'
import { decryptSecret, encryptSecret } from '@/server/utils/secretCrypto'
import { SocialNetworkError } from '@/server/utils/agentSocialNetworks'
import {
  BLUESKY_OAUTH_BASE_URL_ENV,
  BLUESKY_OAUTH_KEY_ENV,
  BLUESKY_OAUTH_PENDING_TTL_MS,
  BLUESKY_OAUTH_STATE_TTL_MS,
  buildBlueskyClientMetadata,
  looksLikeSigningKey,
  normalizeSigningKeyInput,
  readOAuthBaseUrl,
} from '@/server/utils/blueskyOAuthConfig'

type StoreKind = 'state' | 'session' | 'pending'

export type PendingBlueskyConnection = {
  profileId: number
  userId: number
  did: string
}

function storeKey(kind: StoreKind, key: string) {
  return `${kind}:${key}`
}

async function readStored<T>(
  kind: StoreKind,
  key: string,
): Promise<T | undefined> {
  const row = await prisma.atprotoOAuthStore.findUnique({
    where: { key: storeKey(kind, key) },
    select: { encryptedValue: true, expiresAt: true },
  })
  if (!row) return undefined
  if (row.expiresAt && row.expiresAt.getTime() <= Date.now()) {
    await deleteStored(kind, key)
    return undefined
  }
  try {
    return JSON.parse(decryptSecret(row.encryptedValue)) as T
  } catch {
    return undefined
  }
}

async function writeStored(
  kind: StoreKind,
  key: string,
  value: unknown,
  ttlMs?: number,
) {
  const encryptedValue = encryptSecret(JSON.stringify(value))
  const expiresAt = ttlMs ? new Date(Date.now() + ttlMs) : null
  const id = storeKey(kind, key)
  await prisma.atprotoOAuthStore.upsert({
    where: { key: id },
    create: { key: id, kind, encryptedValue, expiresAt },
    update: { encryptedValue, expiresAt },
  })
  if (ttlMs) {
    await prisma.atprotoOAuthStore.deleteMany({
      where: { kind, expiresAt: { lt: new Date() } },
    })
  }
}

async function deleteStored(kind: StoreKind, key: string) {
  await prisma.atprotoOAuthStore.deleteMany({
    where: { key: storeKey(kind, key) },
  })
}

export function blueskyOAuthBaseUrl() {
  return readOAuthBaseUrl(process.env[BLUESKY_OAUTH_BASE_URL_ENV])
}

function storageReady() {
  const secret = useRuntimeConfig().serverSecretKey
  return typeof secret === 'string' && secret.length >= 32
}

/** Connect with Bluesky is on only when the key, the URL and storage are. */
export function blueskyOAuthConfigured() {
  return (
    storageReady() &&
    Boolean(blueskyOAuthBaseUrl()) &&
    looksLikeSigningKey(process.env[BLUESKY_OAUTH_KEY_ENV])
  )
}

function notConfigured(): never {
  throw new SocialNetworkError(
    'oauth_not_configured',
    'Connect with Bluesky is not switched on yet. Use an app password for now.',
    501,
  )
}

let clientPromise: Promise<NodeOAuthClient> | null = null

async function buildClient(): Promise<NodeOAuthClient> {
  const baseUrl = blueskyOAuthBaseUrl()
  const rawKey = process.env[BLUESKY_OAUTH_KEY_ENV]
  if (!baseUrl || !rawKey || !blueskyOAuthConfigured()) notConfigured()
  let key: JoseKey
  try {
    key = await JoseKey.fromImportable(
      normalizeSigningKeyInput(rawKey),
      'kr-bluesky-1',
    )
  } catch {
    notConfigured()
  }
  return new NodeOAuthClient({
    clientMetadata: buildBlueskyClientMetadata(baseUrl),
    keyset: [key],
    requestLock: requestLocalLock,
    stateStore: {
      get: (key) => readStored<NodeSavedState>('state', key),
      set: (key, value) =>
        writeStored('state', key, value, BLUESKY_OAUTH_STATE_TTL_MS),
      del: (key) => deleteStored('state', key),
    },
    sessionStore: {
      get: (key) => readStored<NodeSavedSession>('session', key),
      set: (key, value) => writeStored('session', key, value),
      del: (key) => deleteStored('session', key),
    },
  })
}

export async function getBlueskyOAuthClient() {
  if (!clientPromise) {
    clientPromise = buildClient().catch((error) => {
      clientPromise = null
      throw error
    })
  }
  return clientPromise
}

export async function savePendingConnection(value: PendingBlueskyConnection) {
  const token = crypto.randomBytes(32).toString('base64url')
  await writeStored('pending', token, value, BLUESKY_OAUTH_PENDING_TTL_MS)
  return token
}

/** Read and remove a pending confirmation, so a link works only once. */
export async function takePendingConnection(token: string) {
  const value = await readStored<PendingBlueskyConnection>('pending', token)
  await deleteStored('pending', token)
  return value
}

/**
 * Revoke the stored Bluesky OAuth session for a DID once no agent profile
 * still uses it. Failures are swallowed: the row is gone either way.
 */
export async function revokeBlueskyOAuthIfUnused(
  did: string | null | undefined,
) {
  if (!did) return
  const stillUsed = await prisma.agentSocialAccount.count({
    where: { platform: 'bluesky', method: 'oauth', did },
  })
  if (stillUsed > 0) return
  try {
    const client = await getBlueskyOAuthClient()
    await client.revoke(did)
  } catch {
    await deleteStored('session', did).catch(() => undefined)
  }
}

/** The DID of a profile's current Connect with Bluesky row, if it has one. */
export async function currentBlueskyOAuthDid(profileId: number) {
  const row = await prisma.agentSocialAccount.findUnique({
    where: {
      agentProfileId_platform: {
        agentProfileId: profileId,
        platform: 'bluesky',
      },
    },
    select: { method: true, did: true },
  })
  return row?.method === 'oauth' ? row.did : null
}
