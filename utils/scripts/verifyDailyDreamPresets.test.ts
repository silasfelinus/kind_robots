import {
  estimateDailyDreamBatch,
  type DailyDreamQueueOverview,
} from '../dailyDreamBatchEstimate'
import assert from 'node:assert/strict'
import { effectScope, reactive } from 'vue'
import { createDailyDreamPreparedRunState } from '../../stores/helpers/dailyDreamPreparedRunState'
import { readFileSync } from 'node:fs'
import {
  dailyDreamStarterPresets,
  dailyDreamPresetOrdinals,
  normalizeDailyDreamPreset,
  normalizeDailyDreamPresetLine,
} from '../dailyDreamPresets'
import {
  DREAM_STUDIO_PRESET_COVERS,
  dreamStudioCardArt,
  dreamStudioPresetCoverUrl,
} from '../dreamStudioCardArt'

import {
  buildDailyDreamDerivativePlan,
  DAILY_DREAM_DERIVATIVE_PRESETS,
} from '../dailyDreamDerivativePresets'

import {
  summarizeDailyDreamPreparedRun,
  dailyDreamRunCanRetry,
  dailyDreamRunViewState,
  mergeDailyDreamPreparedRuns,
} from '../dailyDreamPreparedRuns'

const starters = dailyDreamStarterPresets(123)
assert.equal(starters.length, 6)
const vampire = starters[0]!
assert.equal(vampire.input?.pitchCount, 5)
assert.deepEqual(vampire.input?.outputs[0]?.ingredients, [
  { key: 'animal', type: 'facet', mode: 'random', taxonomy: 'ANIMAL' },
  { key: 'hunter', type: 'phrase', text: 'vampire hunter' },
  { key: 'genre-a', type: 'facet', mode: 'random', taxonomy: 'GENRE' },
  { key: 'genre-b', type: 'facet', mode: 'random', taxonomy: 'GENRE' },
  { key: 'anthropomorphic', type: 'facet', mode: 'fixed', id: 123 },
])
assert.equal(dailyDreamStarterPresets()[0]?.input, null)
assert.ok(dailyDreamStarterPresets()[0]?.unavailableReason)
assert.equal(DREAM_STUDIO_PRESET_COVERS.length, 9)
assert.equal(dreamStudioCardArt('fang-and-fur')?.jobId, 83821)
assert.equal(
  dreamStudioPresetCoverUrl('walkable-worlds'),
  '/api/daily-dream-studio/card-art/walkable-worlds',
)
assert.equal(dreamStudioPresetCoverUrl('made-up'), null)
const draft = {
  name: vampire.name,
  description: vampire.description,
  input: vampire.input,
  coverKey: vampire.coverKey,
  isPublic: false,
  isMature: false,
}
assert.deepEqual(normalizeDailyDreamPreset(draft), draft)
assert.throws(() => normalizeDailyDreamPreset({ ...draft, name: ' ' }))
assert.throws(() =>
  normalizeDailyDreamPreset({ ...draft, coverKey: 'arbitrary-art-id' }),
)
const selection = {
  batchKey: 'daily-batch',
  lineKey: 'line-1',
  sourceKind: 'starter',
  sourceKey: vampire.presetKey,
  sourceRevision: 1,
  quantity: 100,
  pitchCount: 5,
}
assert.deepEqual(normalizeDailyDreamPresetLine(selection), selection)
assert.throws(() =>
  normalizeDailyDreamPresetLine({ ...selection, quantity: 0 }),
)
assert.throws(() =>
  normalizeDailyDreamPresetLine({ ...selection, pitchCount: 6 }),
)
assert.deepEqual(
  dailyDreamPresetOrdinals(100, 0),
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
)
assert.deepEqual(dailyDreamPresetOrdinals(100, 97), [98, 99, 100])
assert.deepEqual(dailyDreamPresetOrdinals(100, 100), [])
assert.equal(dailyDreamPresetOrdinals(10000, 9990).length, 10)
const runtime = readFileSync('server/utils/dailyDreamPresets.ts', 'utf8')
assert.ok(runtime.includes('dailyDreamDraftWhere(auth)'))
assert.ok(runtime.includes('userId_batchKey_lineKey'))
assert.ok(runtime.includes('presetBatchLineId: line.id'))
assert.match(
  runtime,
  /submitDailyDreamRequest\(\s*row\.id,\s*row\.revision,\s*auth,\s*expectedModels,?\s*\)/,
)
assert.ok(runtime.includes('resolveDailyDreamDraft(rawSnapshot, auth)'))
assert.ok(runtime.includes('dailyDreamScheduleFor('))

const consoleSource = readFileSync(
  'components/dreams/daily-dream-preset-console.vue',
  'utf8',
)
const studio = readFileSync('components/dreams/daily-dream-studio.vue', 'utf8')
assert.ok(consoleSource.includes('dreamStudioPresetCoverUrl(card.coverKey)'))
assert.ok(consoleSource.includes('await store.prepare(line)'))
const presetStoreSource = readFileSync(
  'stores/dailyDreamPresetStore.ts',
  'utf8',
)
assert.ok(consoleSource.includes('store.submitPrepared('))
assert.ok(presetStoreSource.includes('await enqueue(line.id)'))
assert.ok(consoleSource.includes('sourceRevision: card.revision'))
assert.ok(presetStoreSource.includes('next.push(result.line)'))
assert.ok(consoleSource.includes('user.userId === viewer'))
assert.ok(consoleSource.includes('line.nextOrdinal !== null'))
assert.ok(studio.includes('<daily-dream-preset-console'))
assert.ok(studio.includes('await presets.save('))

const overview: DailyDreamQueueOverview = {
  todayKey: '2026-12-15',
  stages: {
    pitch: { capacity: 24, usedToday: 20, queued: 2 },
    create: { capacity: 12, usedToday: 12, queued: 0 },
  },
  providers: { agent: 'READY', local: 'PROVIDER_UNAVAILABLE' },
}
const estimated = estimateDailyDreamBatch(overview, [
  { provider: 'agent', quantity: 3, pitchCount: 5 },
  { provider: 'local', quantity: 1, pitchCount: 0 },
])
assert.equal(estimated[0]?.etaDay, '2026-12-16')
assert.equal(estimated[1]?.etaDay, null)
assert.equal(estimated[1]?.days, 1)
assert.equal(
  estimateDailyDreamBatch(overview, [
    { provider: 'agent', quantity: 2147483647, pitchCount: 1 },
  ])[0]?.etaDay,
  null,
)
assert.equal(
  estimateDailyDreamBatch(overview, [
    { provider: 'agent', quantity: 2, pitchCount: 1 },
  ])[0]?.days,
  0,
)
const queueOverviewRoute = readFileSync(
  'server/api/daily-dream-studio/preset-batches/overview.get.ts',
  'utf8',
)
assert.ok(queueOverviewRoute.includes('await requireDailyDreamMember(event)'))
assert.ok(queueOverviewRoute.includes('private, no-store'))
assert.ok(consoleSource.includes('estimateDailyDreamBatch('))
assert.ok(studio.includes('v-model="presetCoverKey"'))
assert.ok(studio.includes('coverKey: presetCoverKey.value'))
const derivativeInput = {
  preset: 'character-sheets' as const,
  mode: 'random' as const,
  count: 5,
  selected: [],
  variants: 4,
  imageModel: { engine: 'comfy' as const, checkpointId: 41 },
  provider: 'agent' as const,
  meshProfile: 'mv-turbo' as const,
}
const sheetPlan = buildDailyDreamDerivativePlan(derivativeInput, [])
assert.equal(sheetPlan.maxArtifacts, 20)
assert.equal(sheetPlan.steps[0]?.operation, 'character-sheet')
assert.equal(DAILY_DREAM_DERIVATIVE_PRESETS.length, 3)
assert.equal(
  buildDailyDreamDerivativePlan(
    { ...derivativeInput, preset: 'characters-in-3d', variants: 1 },
    [],
  ).maxArtifacts,
  10,
)
const scene = buildDailyDreamDerivativePlan(
  { ...derivativeInput, preset: 'walkable-worlds', variants: 2 },
  [],
)
assert.equal(scene.maxArtifacts, 30)
assert.deepEqual(scene.steps[3]?.dependencies, [
  { from: 'step', key: 'scene-plan' },
  { from: 'step', key: 'meshes' },
])
assert.throws(() =>
  buildDailyDreamDerivativePlan(
    { ...derivativeInput, imageModel: { engine: 'krea2' } },
    [],
  ),
)
assert.throws(() =>
  buildDailyDreamDerivativePlan(
    {
      ...derivativeInput,
      mode: 'selected',
      selected: [{ mode: 'fixed', kind: 'location', id: 1 }],
    },
    [],
  ),
)
const picked = buildDailyDreamDerivativePlan(
  {
    ...derivativeInput,
    mode: 'selected',
    selected: [
      { mode: 'fixed', kind: 'character', id: 2 },
      { mode: 'fixed', kind: 'character', id: 3 },
    ],
  },
  [],
)
assert.equal(picked.maxArtifacts, 8)
const derivativeComposer = readFileSync(
  'components/dreams/daily-dream-derivative-composer.vue',
  'utf8',
)
assert.ok(consoleSource.includes('<daily-dream-derivative-composer'))
assert.ok(
  derivativeComposer.includes('/api/daily-dream-studio/recipe-profiles'),
)
assert.ok(derivativeComposer.includes('No generation is started'))
assert.ok(!derivativeComposer.includes('/enqueue'))
assert.ok(derivativeComposer.includes('request !== epoch'))
const preparedFixture = {
  id: 41,
  revision: 1,
  requestKey: 'run-one',
  status: 'PREPARED',
  isPublic: false,
  isMature: false,
  createdAt: '2026-12-16T12:00:00Z',
  snapshot: {
    version: 1,
    requestKey: 'run-one',
    recipe: sheetPlan.recipe,
    maxArtifacts: 20,
    sources: [
      {
        key: 'subjects',
        artifacts: [1, 2, 3, 4, 5].map((id) => ({
          id,
          digest: 'a'.repeat(64),
        })),
      },
    ],
  },
}
const preparedSummary = summarizeDailyDreamPreparedRun(preparedFixture)
assert.equal(preparedSummary.sourceCount, 5)
assert.equal(preparedSummary.maxArtifacts, 20)
assert.equal(preparedSummary.sheetExecutable, true)
assert.equal(preparedSummary.deliveredViews, 0)
assert.equal(
  summarizeDailyDreamPreparedRun({
    ...preparedFixture,
    snapshot: { ...preparedFixture.snapshot, maxArtifacts: 21 },
  }).sheetExecutable,
  false,
)
assert.deepEqual(preparedSummary.operations, ['character-sheet'])
assert.ok(!('snapshot' in preparedSummary))
assert.throws(() =>
  summarizeDailyDreamPreparedRun({ ...preparedFixture, requestKey: 'other' }),
)
assert.throws(() =>
  summarizeDailyDreamPreparedRun({ ...preparedFixture, snapshot: {} }),
)
assert.throws(() =>
  summarizeDailyDreamPreparedRun({ ...preparedFixture, revision: 0 }),
)
const cancelled = summarizeDailyDreamPreparedRun({
  ...preparedFixture,
  revision: 2,
  status: 'CANCELLED',
})
assert.deepEqual(mergeDailyDreamPreparedRuns([cancelled], [preparedSummary]), [
  cancelled,
])
assert.deepEqual(
  mergeDailyDreamPreparedRuns(
    [preparedSummary],
    [cancelled, { ...preparedSummary, id: 42 }],
  ).map((row) => [row.id, row.status]),
  [
    [42, 'PREPARED'],
    [41, 'CANCELLED'],
  ],
)
const savedRunRoute = readFileSync(
  'server/api/daily-dream-studio/recipe-runs/index.get.ts',
  'utf8',
)
assert.ok(savedRunRoute.includes('await requireDailyDreamMember(event)'))
assert.ok(savedRunRoute.includes('dailyDreamDraftWhere(auth)'))
assert.ok(savedRunRoute.includes('assertDailyDreamRunReplay('))
assert.ok(savedRunRoute.includes('private, no-store'))
const savedRunControls = readFileSync(
  'components/dreams/daily-dream-prepared-runs.vue',
  'utf8',
)
assert.ok(derivativeComposer.includes('<daily-dream-prepared-runs'))
const savedRunStore = readFileSync(
  'stores/helpers/dailyDreamPreparedRunState.ts',
  'utf8',
)
assert.ok(savedRunControls.includes('useDailyDreamPreparedRunStore()'))
assert.ok(!savedRunControls.includes('performFetch'))
assert.ok(savedRunStore.includes('retryKey ??= crypto.randomUUID()'))
assert.ok(savedRunStore.includes('epoch !== ownerEpoch'))
assert.ok(savedRunStore.includes('revision: row.revision'))
assert.ok(savedRunStore.includes('user.isLoggedIn'))
assert.ok(savedRunStore.includes('if (active) void loadRuns(true)'))
assert.ok(savedRunStore.includes('active = false'))
assert.ok(!savedRunStore.includes('/enqueue'))

async function testSavedRunAccountIsolation() {
  const account = reactive({
    userId: 7,
    isLoggedIn: true,
    showMature: false,
    isFamily: true,
    isAdmin: false,
  })
  type Reply = { success: boolean; data?: unknown; message?: string }
  const requests: {
    url: string
    options?: RequestInit
    resolve: (reply: Reply) => void
  }[] = []
  const transport = <T>(url: string, options?: RequestInit) =>
    new Promise<Reply>((resolve) => {
      requests.push({ url, options, resolve })
    }) as Promise<{ success: boolean; data?: T; message?: string }>
  const scope = effectScope()
  const runs = scope.run(() =>
    createDailyDreamPreparedRunState(account, transport),
  )!
  const reply = (index: number, data: unknown) =>
    requests[index]!.resolve({ success: true, data })
  const page = (items: unknown[]) => ({ items, nextBefore: null })
  const settle = async () => {
    await Promise.resolve()
    await Promise.resolve()
  }
  try {
    const oldLoad = runs.activate()
    assert.equal(requests.length, 1)
    account.userId = 8
    assert.equal(requests.length, 2)
    reply(1, page([{ ...preparedSummary, id: 82 }]))
    await settle()
    reply(0, page([preparedSummary]))
    await oldLoad
    assert.deepEqual(
      runs.rows.value.map((row) => row.id),
      [82],
    )
    assert.equal(runs.available.value, true)

    const input = {
      recipe: sheetPlan.recipe,
      isPublic: false,
      isMature: false,
    }
    const oldPrepare = runs.prepare(input)
    assert.equal(requests.length, 3)
    account.isLoggedIn = false
    assert.equal(runs.rows.value.length, 0)
    assert.equal(runs.busy.value, false)
    reply(2, preparedFixture)
    await oldPrepare
    assert.equal(runs.rows.value.length, 0)
    assert.equal(runs.prepared.value, null)

    account.isLoggedIn = true
    reply(3, page([]))
    await settle()
    const failed = runs.prepare(input)
    const firstBody = JSON.parse(String(requests[4]!.options?.body))
    requests[4]!.resolve({ success: false, message: 'Transport lost' })
    await failed
    const retry = runs.prepare(input)
    const secondBody = JSON.parse(String(requests[5]!.options?.body))
    assert.equal(firstBody.requestKey, secondBody.requestKey)
    runs.resetPlan()
    reply(5, preparedFixture)
    await retry
    assert.equal(runs.prepared.value, null)
    assert.deepEqual(
      runs.rows.value.map((row) => row.id),
      [41],
    )

    const start = runs.advance(runs.rows.value[0]!)
    assert.ok(requests[6]!.url.endsWith('/41/advance'))
    assert.deepEqual(JSON.parse(String(requests[6]!.options?.body)), {
      revision: 1,
    })
    await runs.advance(runs.rows.value[0]!)
    assert.equal(requests.length, 7)
    const activeFixture = { ...preparedFixture, status: 'ACTIVE', revision: 2 }
    reply(6, { state: 'PENDING', run: activeFixture })
    await start
    assert.equal(runs.rows.value[0]?.revision, 2)
    assert.equal(runs.observed.value[41]?.state, 'PENDING')
    const staleAdvance = runs.advance(runs.rows.value[0]!)
    account.isLoggedIn = false
    reply(7, { state: 'RUNNING', run: activeFixture })
    await staleAdvance
    assert.equal(runs.rows.value.length, 0)
    assert.deepEqual(runs.observed.value, {})
    account.isLoggedIn = true
    reply(8, page([]))
    await settle()

    const newPlan = runs.prepare(input)
    const thirdBody = JSON.parse(String(requests[9]!.options?.body))
    assert.notEqual(thirdBody.requestKey, firstBody.requestKey)
    runs.deactivate()
    reply(9, preparedFixture)
    await newPlan
    assert.equal(runs.rows.value.length, 0)
    assert.equal(runs.prepared.value, null)
  } finally {
    runs.deactivate()
    scope.stop()
  }
}
await testSavedRunAccountIsolation()

const failedSummary = {
  ...preparedSummary,
  status: 'ACTIVE',
  remainingRetries: 2,
  currentView: {
    state: 'FAILED' as const,
    retryAllowed: true,
    cancelAllowed: true,
  },
}
assert.equal(dailyDreamRunCanRetry(failedSummary), true)
assert.equal(
  dailyDreamRunViewState(failedSummary, {
    revision: failedSummary.revision,
    state: 'RUNNING',
  }),
  'FAILED',
)
assert.equal(
  dailyDreamRunCanRetry({ ...failedSummary, remainingRetries: 0 }),
  false,
)
assert.equal(
  dailyDreamRunCanRetry({
    ...failedSummary,
    currentView: { state: 'FAILED', retryAllowed: false, cancelAllowed: false },
  }),
  false,
)
assert.equal(
  dailyDreamRunCanRetry(
    { ...failedSummary, currentView: undefined },
    { revision: failedSummary.revision, state: 'FAILED' },
  ),
  true,
)
assert.equal(
  dailyDreamRunCanRetry(
    { ...failedSummary, currentView: null },
    { revision: failedSummary.revision, state: 'FAILED' },
  ),
  false,
)
assert.ok(savedRunRoute.includes('projectDailyDreamCurrentView'))
assert.ok(!savedRunRoute.includes('payload: true'))
