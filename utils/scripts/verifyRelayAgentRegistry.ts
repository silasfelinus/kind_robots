// /utils/scripts/verifyRelayAgentRegistry.ts
import assert from 'node:assert/strict'
import {
  AUDIO_RELAY_MAX_AGE_MS,
  __resetRelayAgentRegistry,
  audioRelayReadiness,
  listRelayAgents,
  recordRelayClaimAttempt,
  readRelayCheckpointInventory,
  relayCheckpointEvidence,
  relayCheckpointNameDigest,
  RELAY_CHECKPOINT_MAX_AGE_MS,
  type RelayAgentStatus,
} from '../../server/utils/relayAgentRegistry'

import { readFileSync } from 'node:fs'
import {
  canonicalJson,
  hashArtImageData,
  sha256,
  enrichArtJobPayload,
} from '../../server/utils/artJobProvenance'
import { artRequestKeyFingerprint } from '../../server/utils/artRequestKey'
import {
  isDreamDerivativeArtKey,
  isDreamDerivativeArtPayload,
  dreamDerivativeRelayEligible,
  readFrozenDreamDerivativeClaim,
} from '../../server/utils/dailyDreamDerivativeClaimContract'

// Empty registry.
__resetRelayAgentRegistry()
assert.deepEqual(listRelayAgents(), [])

// A claim attempt is recorded even when it never won a job — this is the
// "invisible without pm2 access" gap the registry exists to close.
recordRelayClaimAttempt({
  agentId: 'relay-alpha',
  supportsInputImages: false,
  engines: ['A1111'],
  agentVersion: '1.2.3',
})

let agents = listRelayAgents()
assert.equal(agents.length, 1)
assert.equal(agents[0]!.agentId, 'relay-alpha')
assert.equal(agents[0]!.supportsInputImages, false)
assert.deepEqual(agents[0]!.engines, ['A1111'])
assert.equal(agents[0]!.agentVersion, '1.2.3')
assert.ok(agents[0]!.lastSeenAt instanceof Date)

// Missing/blank agentVersion normalizes to null rather than '' — so the UI
// can render an explicit "unknown" instead of a blank version string.
recordRelayClaimAttempt({
  agentId: 'relay-beta',
  supportsInputImages: true,
  engines: ['A1111', 'COMFY'],
  agentVersion: '   ',
})
agents = listRelayAgents()
const beta = agents.find((a) => a.agentId === 'relay-beta')
assert.equal(beta?.agentVersion, null)

recordRelayClaimAttempt({
  agentId: 'relay-gamma',
  supportsInputImages: true,
  engines: ['COMFY'],
})
agents = listRelayAgents()
const gamma = agents.find((a) => a.agentId === 'relay-gamma')
assert.equal(gamma?.agentVersion, null)

// Re-recording the same agentId overwrites in place (last-write-wins) rather
// than accumulating duplicate entries.
recordRelayClaimAttempt({
  agentId: 'relay-alpha',
  supportsInputImages: true,
  engines: ['A1111', 'COMFY'],
  agentVersion: '1.3.0',
})
agents = listRelayAgents()
assert.equal(agents.filter((a) => a.agentId === 'relay-alpha').length, 1)
const alpha = agents.find((a) => a.agentId === 'relay-alpha')
assert.equal(alpha?.supportsInputImages, true)
assert.equal(alpha?.agentVersion, '1.3.0')

// listRelayAgents() sorts most-recently-seen first.
__resetRelayAgentRegistry()
recordRelayClaimAttempt({
  agentId: 'old-relay',
  supportsInputImages: true,
  engines: ['A1111'],
})
await new Promise((resolve) => setTimeout(resolve, 5))
recordRelayClaimAttempt({
  agentId: 'new-relay',
  supportsInputImages: true,
  engines: ['A1111'],
})
agents = listRelayAgents()
assert.deepEqual(
  agents.map((a) => a.agentId),
  ['new-relay', 'old-relay'],
)

// supportsAudio defaults to false and is kept when declared (kind_robots#3606).
assert.equal(agents[0]!.supportsAudio, false)
__resetRelayAgentRegistry()
recordRelayClaimAttempt({
  agentId: 'ace-relay',
  supportsInputImages: true,
  supportsAudio: true,
  engines: ['COMFY'],
})
agents = listRelayAgents()
assert.equal(agents[0]!.supportsAudio, true)

const now = new Date('2026-10-14T12:00:00Z')
const seen = (agoMs: number) => new Date(now.getTime() - agoMs)
const relay = (overrides: Partial<RelayAgentStatus>): RelayAgentStatus => ({
  agentId: 'relay',
  lastSeenAt: seen(1000),
  supportsInputImages: true,
  supportsAudio: true,
  engines: ['COMFY'],
  agentVersion: null,
  ...overrides,
})
assert.deepEqual(audioRelayReadiness([relay({})], now), {
  ready: true,
  agentIds: ['relay'],
  reason: 'A live COMFY relay advertises supportsAudio.',
})
assert.equal(audioRelayReadiness([], now).ready, false)
assert.equal(
  audioRelayReadiness([relay({ supportsAudio: false })], now).ready,
  false,
)
assert.equal(
  audioRelayReadiness([relay({ engines: ['A1111'] })], now).ready,
  false,
)
assert.equal(
  audioRelayReadiness(
    [relay({ lastSeenAt: seen(AUDIO_RELAY_MAX_AGE_MS + 1) })],
    now,
  ).reason,
  'No relay has polled recently.',
)

console.log('Relay agent registry verified.')

const sampledAtMs = now.getTime() - 1000
const checkpoint = 'pony/character.safetensors'
const digest = relayCheckpointNameDigest(checkpoint)
assert.equal(digest, relayCheckpointNameDigest('pony\\character.safetensors'))
assert.notEqual(
  digest,
  relayCheckpointNameDigest('other/character.safetensors'),
)
const inventory = { sampledAtMs, digests: [digest] }
assert.deepEqual(readRelayCheckpointInventory(inventory), inventory)
assert.equal(
  readRelayCheckpointInventory({ ...inventory, digests: ['bad'] }),
  null,
)
assert.equal(
  readRelayCheckpointInventory({
    ...inventory,
    digests: Array(4097).fill(digest),
  }),
  null,
)
assert.equal(
  readRelayCheckpointInventory({ ...inventory, sampledAtMs: 'yesterday' }),
  null,
)
const matching = relay({ checkpointInventory: inventory })
const unreported = relay({})
const missing = relay({ checkpointInventory: { ...inventory, digests: [] } })
assert.equal(
  relayCheckpointEvidence([matching], checkpoint, true, now.getTime()),
  'NAME_ADVERTISED',
)
assert.equal(
  relayCheckpointEvidence([missing], checkpoint, true, now.getTime()),
  'NOT_LISTED',
)
assert.equal(
  relayCheckpointEvidence(
    [missing, unreported],
    checkpoint,
    true,
    now.getTime(),
  ),
  'INVENTORY_UNVERIFIED',
)
assert.equal(
  relayCheckpointEvidence(
    [matching, unreported],
    checkpoint,
    true,
    now.getTime(),
  ),
  'NAME_ADVERTISED',
)
assert.equal(
  relayCheckpointEvidence(
    [relay({ supportsInputImages: false, checkpointInventory: inventory })],
    checkpoint,
    true,
    now.getTime(),
  ),
  'NO_COMPATIBLE_RELAY',
)
assert.equal(
  relayCheckpointEvidence(
    [relay({ supportsInputImages: false, checkpointInventory: inventory })],
    checkpoint,
    false,
    now.getTime(),
  ),
  'NAME_ADVERTISED',
)
assert.equal(
  relayCheckpointEvidence(
    [
      relay({
        checkpointInventory: {
          ...inventory,
          sampledAtMs: now.getTime() - RELAY_CHECKPOINT_MAX_AGE_MS - 1,
        },
      }),
    ],
    checkpoint,
    true,
    now.getTime(),
  ),
  'INVENTORY_UNVERIFIED',
)
assert.equal(
  relayCheckpointEvidence(
    [
      relay({
        checkpointInventory: { ...inventory, sampledAtMs: now.getTime() + 1 },
      }),
    ],
    checkpoint,
    true,
    now.getTime(),
  ),
  'INVENTORY_UNVERIFIED',
)
assert.equal(
  relayCheckpointEvidence(
    [
      relay({
        lastSeenAt: seen(AUDIO_RELAY_MAX_AGE_MS + 1),
        checkpointInventory: inventory,
      }),
    ],
    checkpoint,
    true,
    now.getTime(),
  ),
  'NO_COMPATIBLE_RELAY',
)

const derivativeKey =
  'ddsheet:' +
  sha256(
    canonicalJson({
      userId: 7,
      version: 1,
      runKey: 'run',
      stepKey: 'sheet',
      characterId: 9,
      ordinal: 1,
    }),
  )
const derivativeSeed = Number.parseInt(sha256(derivativeKey).slice(0, 7), 16)
const derivativeName = 'ddsheet-' + sha256(derivativeKey).slice(0, 32) + '.png'
const referenceData =
  'data:image/png;base64,' +
  Buffer.from('synthetic reference bytes').toString('base64')
const derivativeWorkflow = {
  '1': {
    class_type: 'CheckpointLoaderSimple',
    inputs: { ckpt_name: checkpoint },
  },
  '2': { class_type: 'CLIPTextEncode', inputs: { text: 'Red fox' } },
  '4': { class_type: 'LoadImage', inputs: { image: derivativeName } },
  '6': { class_type: 'KSampler', inputs: { seed: derivativeSeed } },
}
const derivative = enrichArtJobPayload(
  'COMFY',
  {
    engine: 'comfy',
    requestKey: derivativeKey,
    promptString: 'Red fox',
    workflow: derivativeWorkflow,
    images: [{ name: derivativeName, imageData: referenceData }],
    resources: { checkpointResourceId: 41, checkpointName: checkpoint },
    save: { isPublic: false, isMature: false, artCollectionIds: [] },
    dreamStudioDerivative: {
      version: 1,
      runKey: 'run',
      stepKey: 'sheet',
      characterId: 9,
      ordinal: 1,
      sourceImageId: 22,
      sourceImageHash: hashArtImageData(referenceData),
      profileDigest: 'a'.repeat(64),
      workflowDigest: sha256(canonicalJson(derivativeWorkflow)),
      seed: derivativeSeed,
    },
  },
  {
    projectSlug: 'daily-dream-studio',
    idempotencyKey: derivativeKey,
    requireCompletionProof: true,
  },
).payload
const derivativeJob = {
  userId: 7,
  engine: 'COMFY',
  projectSlug: 'daily-dream-studio',
  attemptFingerprint: artRequestKeyFingerprint(derivativeKey),
}
const capability = {
  supportsInputImages: true,
  supportsCompletionProof: true,
  supportsDerivativeAttemptReceipt: true,
  engines: ['COMFY'],
  checkpointInventory: inventory,
}
assert.ok(isDreamDerivativeArtKey(' DDSHEET:legacy '))
assert.ok(isDreamDerivativeArtPayload({ dreamStudioDerivative: {} }))
assert.ok(!isDreamDerivativeArtPayload({ requestKey: 'ddcreate:71:1' }))
assert.ok(dreamDerivativeRelayEligible(derivative, capability, now.getTime()))
for (const unsupported of [
  { ...capability, supportsInputImages: false },
  { ...capability, supportsCompletionProof: false },
  { ...capability, supportsDerivativeAttemptReceipt: false },
  { ...capability, supportsDerivativeAttemptReceipt: undefined },
  { ...capability, engines: ['A1111'] },
  { ...capability, checkpointInventory: null },
  {
    ...capability,
    checkpointInventory: {
      ...inventory,
      digests: [relayCheckpointNameDigest('other/character.safetensors')],
    },
  },
  {
    ...capability,
    checkpointInventory: {
      ...inventory,
      sampledAtMs: now.getTime() - RELAY_CHECKPOINT_MAX_AGE_MS - 1,
    },
  },
]) {
  assert.equal(
    dreamDerivativeRelayEligible(derivative, unsupported, now.getTime()),
    false,
  )
  assert.equal(
    dreamDerivativeRelayEligible(
      { requestKey: 'ddcreate:1:1' },
      unsupported,
      now.getTime(),
    ),
    true,
  )
}
assert.equal(
  readFrozenDreamDerivativeClaim(derivative, derivativeJob)?.checkpointId,
  41,
)
assert.equal(
  readFrozenDreamDerivativeClaim(derivative, { ...derivativeJob, userId: 8 }),
  null,
)
assert.equal(
  readFrozenDreamDerivativeClaim(
    { ...derivative, workflow: {} },
    derivativeJob,
  ),
  null,
)
assert.equal(
  readFrozenDreamDerivativeClaim(
    { ...derivative, images: [{ name: derivativeName, imageData: 'Zm9v' }] },
    derivativeJob,
  ),
  null,
)
assert.equal(
  readFrozenDreamDerivativeClaim(
    {
      ...derivative,
      resources: {
        checkpointResourceId: 41,
        checkpointName: 'other/character.safetensors',
      },
    },
    derivativeJob,
  ),
  null,
)
assert.equal(
  readFrozenDreamDerivativeClaim(
    { ...derivative, entityArt: {} },
    derivativeJob,
  ),
  null,
)
for (const route of ['edit', 'requeue', 'reenqueue'])
  assert.ok(
    readFileSync(
      'server/api/art/queue/[id]/' + route + '.post.ts',
      'utf8',
    ).includes('isDreamDerivativeArtPayload(original)'),
  )
assert.ok(
  readFileSync(
    'server/api/art/queue/reenqueue-failed.post.ts',
    'utf8',
  ).includes('isDreamDerivativeArtPayload(original)'),
)
assert.ok(
  readFileSync('server/api/art/queue/index.post.ts', 'utf8').includes(
    'isDreamDerivativeArtPayload(rawPayload)',
  ),
)
assert.ok(
  readFileSync('server/api/art/queue/claim.post.ts', 'utf8').includes(
    'isDreamDerivativeArtPayload(candidate.payload)',
  ),
)

__resetRelayAgentRegistry()
recordRelayClaimAttempt({
  agentId: 'receipt-relay',
  supportsInputImages: true,
  supportsDerivativeAttemptReceipt: true,
  engines: ['COMFY'],
})
assert.equal(listRelayAgents()[0]?.supportsDerivativeAttemptReceipt, true)
recordRelayClaimAttempt({
  agentId: 'receipt-relay',
  supportsInputImages: true,
  engines: ['COMFY'],
})
assert.equal(listRelayAgents()[0]?.supportsDerivativeAttemptReceipt, false)
