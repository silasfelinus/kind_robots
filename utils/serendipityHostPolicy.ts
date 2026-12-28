/** Host policy evaluator; all authority inputs must be supplied by trusted
 * server/host lookups, not request JSON or model output. No filesystem paths,
 * credentials, shell commands or browser claims are accepted or returned. */
export type HostScopeAction =
  | 'folder-read'
  | 'folder-full'
  | 'media-read'
  | 'asset-read'
  | 'repo-review'
  | 'repo-write'
  | 'routine-run'

type ScopeKind = 'folder' | 'media' | 'asset' | 'repository' | 'routine'
type ScopeAction = { scopeId: string; action: HostScopeAction }
type Scope = {
  id: string
  kind: ScopeKind
  actions: readonly HostScopeAction[]
}

const actionsByKind: Record<ScopeKind, readonly HostScopeAction[]> = {
  folder: ['folder-read', 'folder-full'],
  media: ['media-read'],
  asset: ['asset-read'],
  repository: ['repo-review', 'repo-write'],
  routine: ['routine-run'],
}

export type HostInventory = {
  id: string
  ownerId: number
  enrolled: boolean
  online: boolean
  epoch: string
  revision: number
  scopes: readonly Scope[]
}

export type HostAccountPolicy = {
  accountId: number
  hostId: string
  revision: number
  grants: readonly (ScopeAction & { enabled: boolean; expiresAt: number })[]
  restrictions: readonly {
    persona: string
    allow: readonly ScopeAction[]
  }[]
}

export type HostPolicyAck = {
  accountId: number
  hostId: string
  epoch: string
  inventoryRevision: number
  policyRevision: number
  checkedAt: number
  expiresAt: number
  confirmed: readonly ScopeAction[]
}

export type HostScopeRequest = ScopeAction & {
  accountId: number
  hostId: string
  policyRevision: number
  /** Who is asking, as `companion:serendipity`, `bot:12` or `character:5`. */
  persona: string | null
  origin: 'companion' | 'notebook' | 'remote-todo'
}

export type HostScopeState =
  'available' | 'proposed' | 'effective' | 'stale' | 'revoked' | 'denied'

const opaqueId = /^[a-zA-Z0-9_-]{1,100}$/
const personaKey = /^[a-z]{1,12}:[a-z0-9-]{1,24}$/
const ACK_MAX_MS = 5 * 60_000

function sameAction(a: ScopeAction, b: ScopeAction) {
  return a.scopeId === b.scopeId && a.action === b.action
}

/** Reuse at dispatch AND immediately before each sensitive host operation.
 * 'effective' only proves policy agreement, never an executed operation or
 * canonical path containment; the adapter must enforce those independently. */
export function hostScopeState(
  request: HostScopeRequest,
  caller: { accountId: number; active: boolean; admin: boolean },
  host: HostInventory | null,
  policy: HostAccountPolicy | null,
  ack: HostPolicyAck | null,
  now: number,
): HostScopeState {
  if (
    !caller.active ||
    !caller.admin ||
    caller.accountId !== request.accountId ||
    !host?.enrolled ||
    host.ownerId !== caller.accountId ||
    host.id !== request.hostId ||
    (request.origin !== 'companion' && request.origin !== 'notebook') ||
    !host.epoch ||
    !Number.isSafeInteger(host.revision) ||
    host.revision < 1 ||
    !request.persona ||
    !personaKey.test(request.persona) ||
    !opaqueId.test(request.scopeId) ||
    !Number.isFinite(now)
  )
    return 'denied'

  const scopes = host.scopes.filter((scope) => scope.id === request.scopeId)
  const scope = scopes[0]
  if (
    scopes.length !== 1 ||
    !scope ||
    !actionsByKind[scope.kind]?.includes(request.action) ||
    !scope.actions.includes(request.action)
  )
    return 'denied'

  if (!policy) return 'available'
  if (
    policy.accountId !== request.accountId ||
    policy.hostId !== request.hostId ||
    !Number.isSafeInteger(policy.revision) ||
    policy.revision < 1
  )
    return 'denied'

  const grants = policy.grants.filter((grant) => sameAction(grant, request))
  if (grants.length === 0) return 'available'
  if (grants.length !== 1) return 'denied'
  const grant = grants[0]!
  if (
    !grant.enabled ||
    !Number.isFinite(grant.expiresAt) ||
    grant.expiresAt <= now
  )
    return 'revoked'

  const restrictions = policy.restrictions.filter(
    (restriction) => restriction.persona === request.persona,
  )
  if (
    restrictions.length > 1 ||
    (restrictions[0] &&
      !restrictions[0].allow.some((entry) => sameAction(entry, request)))
  )
    return 'denied'

  if (request.policyRevision !== policy.revision || !host.online) return 'stale'
  if (!ack) return 'proposed'
  if (
    ack.hostId !== host.id ||
    ack.accountId !== request.accountId ||
    ack.epoch !== host.epoch ||
    ack.inventoryRevision !== host.revision ||
    ack.policyRevision !== policy.revision ||
    !Number.isFinite(ack.checkedAt) ||
    !Number.isFinite(ack.expiresAt) ||
    ack.checkedAt > now ||
    ack.expiresAt <= now ||
    ack.expiresAt - ack.checkedAt > ACK_MAX_MS
  )
    return 'stale'
  return ack.confirmed.some((entry) => sameAction(entry, request))
    ? 'effective'
    : 'proposed'
}
