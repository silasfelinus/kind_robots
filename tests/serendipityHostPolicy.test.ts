import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  hostScopeState,
  type HostAccountPolicy,
  type HostInventory,
  type HostPolicyAck,
  type HostScopeRequest,
} from '../utils/serendipityHostPolicy'

const now = 1_000_000
const caller = { accountId: 12, active: true, admin: true }
const read = { scopeId: 'repo_one', action: 'repo-review' } as const
const request: HostScopeRequest = {
  ...read,
  accountId: 12,
  hostId: 'paired',
  policyRevision: 2,
  persona: 'companion:sabrina',
  origin: 'companion',
}
const host: HostInventory = {
  id: 'paired',
  ownerId: 12,
  enrolled: true,
  online: true,
  epoch: 'boot_1',
  revision: 1,
  scopes: [
    {
      id: read.scopeId,
      kind: 'repository',
      actions: ['repo-review', 'repo-write'],
    },
    { id: 'media_one', kind: 'media', actions: ['media-read'] },
    { id: 'routine_one', kind: 'routine', actions: ['routine-run'] },
  ],
}
const policy: HostAccountPolicy = {
  accountId: 12,
  hostId: 'paired',
  revision: 2,
  grants: [{ ...read, enabled: true, expiresAt: now + 600_000 }],
  restrictions: [],
}
const ack: HostPolicyAck = {
  accountId: 12,
  hostId: 'paired',
  epoch: 'boot_1',
  inventoryRevision: 1,
  policyRevision: 2,
  checkedAt: now - 1000,
  expiresAt: now + 1000,
  confirmed: [read],
}

function state(
  options: {
    target?: HostScopeRequest
    actor?: typeof caller
    inventory?: HostInventory | null
    saved?: HostAccountPolicy | null
    proof?: HostPolicyAck | null
  } = {},
) {
  const {
    target = request,
    actor = caller,
    inventory = host,
    saved = policy,
    proof = ack,
  } = options
  return hostScopeState(target, actor, inventory, saved, proof, now)
}

test('an edit is never a host-confirmed grant', () => {
  assert.equal(state({ saved: null, proof: null }), 'available')
  assert.equal(state({ proof: null }), 'proposed')
  assert.equal(state(), 'effective')
  assert.equal(state({ proof: { ...ack, confirmed: [] } }), 'proposed')
})

test('role, identity, persona and host are required', () => {
  for (const actor of [
    { ...caller, admin: false },
    { ...caller, active: false },
    { ...caller, accountId: 13 },
  ])
    assert.equal(state({ actor }), 'denied')
  assert.equal(state({ inventory: { ...host, enrolled: false } }), 'denied')
  assert.equal(state({ inventory: { ...host, ownerId: 99 } }), 'denied')
  assert.equal(state({ target: { ...request, persona: null } }), 'denied')
})

test('acknowledgements are fenced by host, epoch, revision and age', () => {
  for (const proof of [
    { ...ack, hostId: 'wrong' },
    { ...ack, accountId: 99 },
    { ...ack, epoch: 'boot_0' },
    { ...ack, inventoryRevision: 0 },
    { ...ack, policyRevision: 1 },
    { ...ack, expiresAt: now },
    { ...ack, checkedAt: now + 1 },
    { ...ack, expiresAt: now + 600_000 },
  ])
    assert.equal(state({ proof }), 'stale')
  assert.equal(state({ inventory: { ...host, online: false } }), 'stale')
  assert.equal(state({ saved: { ...policy, revision: 3 } }), 'stale')
})

test('persona limits only narrow and revocation overrides old proof', () => {
  const restricted: HostAccountPolicy = {
    ...policy,
    restrictions: [{ persona: 'companion:sabrina', allow: [] }],
  }
  assert.equal(state({ saved: restricted }), 'denied')
  assert.equal(
    state({
      saved: { ...restricted, grants: [] },
      proof: ack,
    }),
    'available',
  )
  const revoked = {
    ...policy,
    grants: [{ ...policy.grants[0]!, enabled: false }],
  }
  assert.equal(state({ saved: revoked }), 'revoked')
  assert.equal(
    state({
      saved: {
        ...policy,
        grants: [{ ...policy.grants[0]!, expiresAt: now }],
      },
    }),
    'revoked',
  )
  assert.equal(
    state({
      saved: { ...policy, grants: [...policy.grants, ...policy.grants] },
    }),
    'denied',
  )
})

test('repo read never grants writes, routines, remote Todos or paths', () => {
  assert.equal(
    state({ target: { ...request, action: 'repo-write' } }),
    'available',
  )
  assert.equal(
    state({
      target: { ...request, scopeId: 'routine_one', action: 'routine-run' },
    }),
    'available',
  )
  for (const target of [
    { ...request, origin: 'remote-todo' as const },
    { ...request, scopeId: '../code' },
    { ...request, scopeId: 'D:\\code' },
    { ...request, scopeId: '\\\\server\\share' },
    { ...request, scopeId: 'media_one', action: 'repo-write' as const },
    { ...request, scopeId: 'unknown' },
  ])
    assert.equal(state({ target }), 'denied')
})
