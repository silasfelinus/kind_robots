// /server/utils/agentSocialNetworks.ts
//
// Talks to Bluesky and Moltbook on behalf of an AgentProfile owner. Pure
// functions with an injectable fetch so they can be tested without network
// access. Secrets passed in here are never logged, never returned, and are
// only ever sent to the service they belong to.

export type SocialPlatform = 'bluesky' | 'moltbook'
export type SocialStatus =
  'not_connected' | 'pending_claim' | 'connected' | 'needs_attention'

export type FetchLike = (
  input: string,
  init?: {
    method?: string
    headers?: Record<string, string>
    body?: string
    redirect?: 'error' | 'follow' | 'manual'
    signal?: AbortSignal
  },
) => Promise<{
  ok: boolean
  status: number
  json: () => Promise<unknown>
}>

export const SOCIAL_PLATFORMS: SocialPlatform[] = ['bluesky', 'moltbook']
export const MOLTBOOK_API = 'https://www.moltbook.com/api/v1'
export const BLUESKY_RESOLVE_URL =
  'https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle'
export const PLC_DIRECTORY = 'https://plc.directory'
export const BLUESKY_APP_PASSWORD_PATTERN =
  /^[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/
const DID_PATTERN = /^did:(plc:[a-z2-7]{24}|web:[a-z0-9.-]+)$/
const MOLTBOOK_NAME_PATTERN = /^[A-Za-z0-9_-]{2,40}$/
const MOLTBOOK_CLAIM_HOSTS = new Set(['www.moltbook.com', 'moltbook.com'])
const REQUEST_TIMEOUT_MS = 10_000

export class SocialNetworkError extends Error {
  code: string
  statusCode: number

  constructor(code: string, message: string, statusCode = 400) {
    super(message)
    this.name = 'SocialNetworkError'
    this.code = code
    this.statusCode = statusCode
  }
}

export function isSocialPlatform(value: unknown): value is SocialPlatform {
  return value === 'bluesky' || value === 'moltbook'
}

function invalid(message: string): never {
  throw new SocialNetworkError('invalid_input', message, 400)
}

function onlyKeys(body: Record<string, unknown>, allowed: string[]) {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) invalid(`Unsupported field: ${key}.`)
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    invalid('Send a JSON object.')
  }
  return value as Record<string, unknown>
}

export function normalizeBlueskyHandle(value: unknown): string {
  if (typeof value !== 'string') invalid('Enter a Bluesky handle.')
  let handle = value.trim().replace(/^@/, '').toLowerCase()
  if (!handle) invalid('Enter a Bluesky handle.')
  if (!handle.includes('.')) handle = `${handle}.bsky.social`
  const labels = handle.split('.')
  const validLabel = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/
  if (
    handle.length > 253 ||
    labels.some((label) => !validLabel.test(label)) ||
    /^[0-9]+$/.test(labels[labels.length - 1] ?? '')
  ) {
    invalid('That does not look like a Bluesky handle.')
  }
  return handle
}

export function parseBlueskyAppPasswordInput(raw: unknown) {
  const body = asRecord(raw)
  onlyKeys(body, ['handle', 'appPassword'])
  const handle = normalizeBlueskyHandle(body.handle)
  const appPassword =
    typeof body.appPassword === 'string'
      ? body.appPassword.trim().toLowerCase()
      : ''
  if (!BLUESKY_APP_PASSWORD_PATTERN.test(appPassword)) {
    invalid(
      'Use an app password from Bluesky settings (four groups of four characters), not the main account password.',
    )
  }
  return { handle, appPassword }
}

export type MoltbookInput =
  | { mode: 'register'; name: string; description: string }
  | { mode: 'key'; apiKey: string }

export function parseMoltbookInput(raw: unknown): MoltbookInput {
  const body = asRecord(raw)
  if (body.mode === 'register') {
    onlyKeys(body, ['mode', 'name', 'description'])
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!MOLTBOOK_NAME_PATTERN.test(name)) {
      invalid(
        'Moltbook names are 2 to 40 letters, numbers, dashes or underscores.',
      )
    }
    const description =
      typeof body.description === 'string' ? body.description.trim() : ''
    if (description.length > 500) {
      invalid('Keep the description to 500 characters or fewer.')
    }
    return { mode: 'register', name, description }
  }
  if (body.mode === 'key') {
    onlyKeys(body, ['mode', 'apiKey'])
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : ''
    if (apiKey.length < 16 || apiKey.length > 200 || /\s/.test(apiKey)) {
      invalid('That does not look like a Moltbook API key.')
    }
    return { mode: 'key', apiKey }
  }
  invalid('Choose whether to register a new agent or add an existing key.')
}

export function isSafePublicHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  const host = url.hostname.toLowerCase()
  if (url.protocol !== 'https:' || url.username || url.password) return false
  if (url.port && url.port !== '443') return false
  if (!host.includes('.') || host.endsWith('.local')) return false
  if (host === 'localhost' || host.endsWith('.localhost')) return false
  if (/^[0-9.]+$/.test(host) || host.includes(':') || host.startsWith('[')) {
    return false
  }
  return true
}

export function safeMoltbookClaimUrl(value: unknown): string | null {
  if (!isSafePublicHttpsUrl(value)) return null
  const url = new URL(value)
  return MOLTBOOK_CLAIM_HOSTS.has(url.hostname.toLowerCase()) ? url.href : null
}

async function readJson(response: { json: () => Promise<unknown> }) {
  try {
    const data = await response.json()
    return data && typeof data === 'object'
      ? (data as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

async function request(
  fetcher: FetchLike,
  url: string,
  init: Parameters<FetchLike>[1] = {},
) {
  try {
    return await fetcher(url, {
      ...init,
      redirect: 'error',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch {
    throw new SocialNetworkError(
      'network_unreachable',
      'We could not reach that service just now. Please try again in a minute.',
      502,
    )
  }
}

export async function resolveBlueskyDid(
  handle: string,
  fetcher: FetchLike,
): Promise<string> {
  const response = await request(
    fetcher,
    `${BLUESKY_RESOLVE_URL}?handle=${encodeURIComponent(handle)}`,
  )
  const data = await readJson(response)
  const did = typeof data.did === 'string' ? data.did : ''
  if (!response.ok || !DID_PATTERN.test(did)) {
    throw new SocialNetworkError(
      'bluesky_handle_not_found',
      'Bluesky could not find that handle. Check the spelling and try again.',
      400,
    )
  }
  return did
}

export async function resolveBlueskyPds(
  did: string,
  fetcher: FetchLike,
): Promise<string> {
  const documentUrl = did.startsWith('did:plc:')
    ? `${PLC_DIRECTORY}/${did}`
    : `https://${did.slice('did:web:'.length)}/.well-known/did.json`
  if (!isSafePublicHttpsUrl(documentUrl)) {
    throw new SocialNetworkError(
      'bluesky_unsupported_host',
      'That Bluesky account is hosted somewhere we cannot connect to.',
      400,
    )
  }
  const response = await request(fetcher, documentUrl)
  const data = await readJson(response)
  const services = Array.isArray(data.service) ? data.service : []
  const pds = services.find((service) => {
    const entry = service as Record<string, unknown>
    return (
      typeof entry?.id === 'string' &&
      entry.id.endsWith('#atproto_pds') &&
      entry.type === 'AtprotoPersonalDataServer'
    )
  }) as Record<string, unknown> | undefined
  const endpoint = pds?.serviceEndpoint
  if (!response.ok || !isSafePublicHttpsUrl(endpoint)) {
    throw new SocialNetworkError(
      'bluesky_unsupported_host',
      'That Bluesky account is hosted somewhere we cannot connect to.',
      400,
    )
  }
  return new URL(endpoint).origin
}

export const BLUESKY_PROFILE_URL =
  'https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile'

/** The public handle for a DID, or null when Bluesky does not say. */
export async function readBlueskyHandle(
  did: string,
  fetcher: FetchLike,
): Promise<string | null> {
  if (!DID_PATTERN.test(did)) return null
  try {
    const response = await request(
      fetcher,
      `${BLUESKY_PROFILE_URL}?actor=${encodeURIComponent(did)}`,
    )
    const data = await readJson(response)
    if (!response.ok || data.did !== did) return null
    return normalizeBlueskyHandle(data.handle)
  } catch {
    return null
  }
}

export async function verifyBlueskyAppPassword(
  input: { handle: string; appPassword: string },
  fetcher: FetchLike,
) {
  const did = await resolveBlueskyDid(input.handle, fetcher)
  const serviceUrl = await resolveBlueskyPds(did, fetcher)
  const response = await request(
    fetcher,
    `${serviceUrl}/xrpc/com.atproto.server.createSession`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: input.handle,
        password: input.appPassword,
      }),
    },
  )
  const data = await readJson(response)
  if (!response.ok || data.did !== did) {
    throw new SocialNetworkError(
      'bluesky_rejected',
      'Bluesky did not accept that handle and app password. Make a fresh app password and try again.',
      400,
    )
  }
  const refreshJwt =
    typeof data.refreshJwt === 'string' ? data.refreshJwt : null
  if (refreshJwt) {
    await request(
      fetcher,
      `${serviceUrl}/xrpc/com.atproto.server.deleteSession`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${refreshJwt}` },
      },
    ).catch(() => undefined)
  }
  const handle =
    typeof data.handle === 'string' && data.handle ? data.handle : input.handle
  return { did, handle: handle.slice(0, 255), serviceUrl }
}

function moltbookAgent(data: Record<string, unknown>) {
  const nested = data.agent
  return nested && typeof nested === 'object'
    ? (nested as Record<string, unknown>)
    : data
}

export async function registerMoltbookAgent(
  input: { name: string; description: string },
  fetcher: FetchLike,
) {
  const response = await request(fetcher, `${MOLTBOOK_API}/agents/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: input.name,
      description: input.description,
    }),
  })
  const data = await readJson(response)
  if (response.status === 409) {
    throw new SocialNetworkError(
      'moltbook_name_taken',
      'That name is already taken on Moltbook. Try another one.',
      409,
    )
  }
  if (response.status === 429) {
    throw new SocialNetworkError(
      'moltbook_rate_limited',
      'Moltbook is asking us to slow down. Please try again later.',
      429,
    )
  }
  const agent = moltbookAgent(data)
  const apiKey = typeof agent.api_key === 'string' ? agent.api_key : ''
  const claimUrl = safeMoltbookClaimUrl(agent.claim_url)
  const verificationCode =
    typeof agent.verification_code === 'string'
      ? agent.verification_code.slice(0, 64)
      : null
  if (!response.ok || apiKey.length < 16 || !claimUrl) {
    throw new SocialNetworkError(
      'moltbook_register_failed',
      'Moltbook did not finish registering the agent. Please try again.',
      502,
    )
  }
  return { apiKey, claimUrl, verificationCode, handle: input.name }
}

function moltbookHeaders(apiKey: string) {
  return { Authorization: `Bearer ${apiKey}` }
}

export async function checkMoltbookStatus(
  apiKey: string,
  fetcher: FetchLike,
): Promise<SocialStatus> {
  const response = await request(fetcher, `${MOLTBOOK_API}/agents/status`, {
    headers: moltbookHeaders(apiKey),
  })
  if (response.status === 401 || response.status === 403) {
    return 'needs_attention'
  }
  const data = await readJson(response)
  if (!response.ok) {
    throw new SocialNetworkError(
      'moltbook_unavailable',
      'Moltbook did not answer just now. Please try again in a minute.',
      502,
    )
  }
  const status = data.status ?? moltbookAgent(data).status
  if (status === 'claimed') return 'connected'
  if (status === 'pending_claim') return 'pending_claim'
  return 'needs_attention'
}

export async function readMoltbookAgentName(
  apiKey: string,
  fetcher: FetchLike,
): Promise<string> {
  const response = await request(fetcher, `${MOLTBOOK_API}/agents/me`, {
    headers: moltbookHeaders(apiKey),
  })
  const data = await readJson(response)
  const name = moltbookAgent(data).name
  if (!response.ok || typeof name !== 'string' || !name) {
    throw new SocialNetworkError(
      'moltbook_key_rejected',
      'Moltbook did not accept that API key.',
      400,
    )
  }
  return name.slice(0, 255)
}

export type SocialAccountRow = {
  platform: string
  status: string
  method: string
  handle: string | null
  did: string | null
  claimUrl: string | null
  verificationCode: string | null
  connectedAt: Date | null
  lastCheckedAt: Date | null
}

export function toSocialAccountView(row: SocialAccountRow) {
  const pending = row.status === 'pending_claim'
  return {
    platform: row.platform,
    status: row.status,
    method: row.method,
    handle: row.handle,
    did: row.did,
    claimUrl: pending ? safeMoltbookClaimUrl(row.claimUrl) : null,
    verificationCode: pending ? row.verificationCode : null,
    connectedAt: row.connectedAt?.toISOString() ?? null,
    lastCheckedAt: row.lastCheckedAt?.toISOString() ?? null,
  }
}
