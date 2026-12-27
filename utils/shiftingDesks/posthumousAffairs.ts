import data from './posthumousAffairs.json'
import { isEmployeeIdentity, type EmployeeIdentity } from './preferences'
import { filedReceiptFor, type RewardArchive, type RunReceipt } from './rewards'
import {
  endingFor,
  favorAvailable,
  METERS,
  METER_LIMITS,
  type Meters,
  type RunState,
} from './rules'

type Aid = 'unused-society-favor' | 'unused-mutation'
type Choice = {
  id: string
  label: string
  intent: string
  effect: Partial<Meters>
  requires?: Aid | null
  consume?: Aid | null
  burden: string
  result: string
  next?: string
  outcome?: string
}
type Scene = Omit<(typeof data.scenes)[number], 'choices'> & {
  choices: Choice[]
}

const scenes = new Map(
  (data.scenes as Scene[]).map((scene) => [scene.id, scene]),
)
const callbackFlags = new Set(data.callbacks.map(({ flag }) => flag))
const sourcePattern = /^(.+):position-eliminated(?::[a-z0-9]+)?$/
const limit = data.scenes.length

export const POSTHUMOUS_AFFAIRS = data

export type PosthumousSource = {
  receiptId: string
  endingId: typeof data.entry_ending
  completedAt: string
  seed: string
  jobTitle: string
  jobId?: string
  identity?: EmployeeIdentity
  flags: string[]
  aids: Record<Aid, boolean>
}

export type PosthumousReceipt = {
  id: string
  sourceReceiptId: string
  outcomeId: string
  trail: string[]
  burdens: string[]
}

export type PosthumousProgress = {
  source: PosthumousSource
  sceneId: string | null
  trail: string[]
  burdens: string[]
  meters: Meters
  aids: Record<Aid, boolean>
  receipt: PosthumousReceipt | null
}

export type PosthumousSidecar = {
  version: 1
  progress: PosthumousProgress
  receipts: PosthumousReceipt[]
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function shortString(value: unknown, max: number): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= max &&
    !/[\r\n]/.test(value)
  )
}

function readSource(input: unknown): PosthumousSource | null {
  if (
    !record(input) ||
    input.endingId !== data.entry_ending ||
    !shortString(input.receiptId, 512) ||
    !shortString(input.seed, 256) ||
    sourcePattern.exec(input.receiptId)?.[1] !== input.seed ||
    !shortString(input.completedAt, 64) ||
    !Number.isFinite(Date.parse(input.completedAt)) ||
    !shortString(input.jobTitle, 160) ||
    (input.jobId !== undefined && !shortString(input.jobId, 100)) ||
    (input.identity !== undefined && !isEmployeeIdentity(input.identity)) ||
    !Array.isArray(input.flags) ||
    input.flags.length > 256 ||
    !input.flags.every((flag: unknown) => typeof flag === 'string')
  )
    return null
  const aids = record(input.aids) ? input.aids : {}
  return {
    receiptId: input.receiptId,
    endingId: data.entry_ending,
    completedAt: input.completedAt,
    seed: input.seed,
    jobTitle: input.jobTitle,
    ...(input.jobId === undefined ? {} : { jobId: input.jobId }),
    ...(input.identity === undefined
      ? {}
      : { identity: { ...input.identity } }),
    flags: [
      ...new Set<string>(
        input.flags.filter((flag: string) => callbackFlags.has(flag)),
      ),
    ].sort(),
    aids: {
      'unused-society-favor': aids['unused-society-favor'] === true,
      'unused-mutation': aids['unused-mutation'] === true,
    },
  }
}

export function posthumousSourceFromArchive(
  receipt: RunReceipt,
): PosthumousSource | null {
  return readSource({
    ...receipt,
    receiptId: receipt.id,
    seed: sourcePattern.exec(receipt.id)?.[1],
  })
}

export function posthumousSourceFromRun(
  run: RunState,
  archive: RewardArchive,
): PosthumousSource | null {
  if (
    run.status !== 'eliminated' ||
    run.pending ||
    endingFor(run)?.id !== data.entry_ending
  )
    return null
  const filed = filedReceiptFor(archive, run)
  const source = filed && posthumousSourceFromArchive(filed)
  if (!source || source.seed !== run.seed) return null
  return {
    ...source,
    aids: {
      'unused-society-favor': favorAvailable(run),
      'unused-mutation': !run.mutationUsed,
    },
  }
}

export function openPosthumousFile(
  source: PosthumousSource,
): PosthumousProgress {
  return {
    source,
    sceneId: data.scenes[0]!.id,
    trail: [],
    burdens: [],
    meters: { ...data.initial },
    aids: { ...source.aids },
    receipt: null,
  }
}

export function posthumousChoices(progress: PosthumousProgress) {
  const scene = progress.sceneId && scenes.get(progress.sceneId)
  return scene
    ? scene.choices.map((choice) => ({
        ...choice,
        lockedReason:
          choice.requires && !progress.aids[choice.requires]
            ? choice.requires === 'unused-society-favor'
              ? 'No unused, unbetrayed society favor was filed.'
              : 'No unused mutation was filed.'
            : null,
      }))
    : []
}

export function posthumousCallbacks(progress: PosthumousProgress): string[] {
  return data.callbacks
    .filter(
      (item) =>
        item.scene === progress.sceneId &&
        progress.source.flags.includes(item.flag),
    )
    .map((item) => item.text)
}

export function choosePosthumous(
  progress: PosthumousProgress,
  sceneId: string,
  choiceId: string,
): PosthumousProgress {
  if (
    progress.receipt ||
    sceneId !== progress.sceneId ||
    progress.trail.length >= limit
  )
    return progress
  const choice = posthumousChoices(progress).find((c) => c.id === choiceId)
  if (
    !choice ||
    choice.lockedReason ||
    (choice.consume && !progress.aids[choice.consume])
  )
    return progress
  const meters = { ...progress.meters }
  for (const meter of METERS) {
    const { min, max } = METER_LIMITS[meter]
    meters[meter] =
      meter === 'successors'
        ? 0
        : Math.max(
            min,
            Math.min(max, meters[meter] + (choice.effect[meter] ?? 0)),
          )
  }
  const trail = [...progress.trail, choice.id]
  const burdens = [...progress.burdens, choice.burden]
  const aids = { ...progress.aids }
  if (choice.consume) aids[choice.consume] = false
  const receipt = choice.outcome
    ? {
        id: JSON.stringify([data.id, progress.source.receiptId, ...trail]),
        sourceReceiptId: progress.source.receiptId,
        outcomeId: choice.outcome,
        trail: [...trail],
        burdens: [...burdens],
      }
    : null
  return {
    ...progress,
    sceneId: choice.next ?? null,
    trail,
    meters,
    burdens,
    aids,
    receipt,
  }
}

function replay(
  source: PosthumousSource,
  trail: unknown,
): PosthumousProgress | null {
  if (!Array.isArray(trail) || trail.length > limit) return null
  let progress = openPosthumousFile(source)
  for (const id of trail) {
    if (typeof id !== 'string' || !progress.sceneId) return null
    const next = choosePosthumous(progress, progress.sceneId, id)
    if (next === progress) return null
    progress = next
  }
  return progress
}

export function savePosthumousProgress(
  progress: PosthumousProgress,
  previous: readonly PosthumousReceipt[] = [],
) {
  const receiptTrails = previous
    .filter((r) => r.sourceReceiptId === progress.source.receiptId)
    .map((r) => r.trail)
  if (progress.receipt) receiptTrails.push(progress.receipt.trail)
  return {
    version: 1 as const,
    source: progress.source,
    trail: progress.trail,
    receiptTrails,
  }
}

export function readPosthumousSidecar(
  input: unknown,
): PosthumousSidecar | null {
  if (!record(input) || input.version !== 1) return null
  const source = readSource(input.source)
  if (!source) return null
  const progress = replay(source, input.trail)
  if (!progress) return null
  const receipts = new Map<string, PosthumousReceipt>()
  for (const trail of Array.isArray(input.receiptTrails)
    ? input.receiptTrails.slice(0, 24)
    : []) {
    const receipt = replay(source, trail)?.receipt
    if (receipt) receipts.set(receipt.id, receipt)
  }
  if (progress.receipt) receipts.set(progress.receipt.id, progress.receipt)
  return { version: 1, progress, receipts: [...receipts.values()] }
}
