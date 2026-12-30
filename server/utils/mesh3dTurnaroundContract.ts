type Row = Record<string, unknown>

export const TURNAROUND_MESH_REVISION = 2 as const
export const TURNAROUND_MESH_PROFILE = 'mv-turbo' as const
export const TURNAROUND_MESH_ANGLES = Object.freeze([
  'front',
  'left',
  'back',
  'right',
] as const)
type Angle = (typeof TURNAROUND_MESH_ANGLES)[number]

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const SHA256_HEX = /^[0-9a-f]{64}$/
const MAX_ID = 2 ** 31 - 1

function record(value: unknown): Row | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Row)
    : null
}

function integer(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  )
}

function sha256(value: unknown): value is string {
  return typeof value === 'string' && SHA256_HEX.test(value)
}

export type TurnaroundMeshDraft = Readonly<{
  schemaVersion: typeof TURNAROUND_MESH_REVISION
  profile: typeof TURNAROUND_MESH_PROFILE
  sheetId: string
  sheetRevision: number
  seed: number
}>

// Browser input is a lookup, not proof. No owner, maturity, angles, raw image,
// URL, workflow or claim fields come from the requester.
export function parseTurnaroundMeshDraft(
  value: unknown,
): TurnaroundMeshDraft | null {
  const draft = record(value)
  const fields = [
    'schemaVersion',
    'profile',
    'sheetId',
    'sheetRevision',
    'seed',
  ]
  if (
    !draft ||
    Reflect.ownKeys(draft).length !== fields.length ||
    !fields.every((field) => Object.hasOwn(draft, field)) ||
    draft.schemaVersion !== TURNAROUND_MESH_REVISION ||
    draft.profile !== TURNAROUND_MESH_PROFILE ||
    typeof draft.sheetId !== 'string' ||
    !UUID_V4.test(draft.sheetId) ||
    !integer(draft.sheetRevision, 1, MAX_ID) ||
    !integer(draft.seed, 0, 2 ** 32 - 1)
  )
    return null
  return Object.freeze({
    schemaVersion: TURNAROUND_MESH_REVISION,
    profile: TURNAROUND_MESH_PROFILE,
    sheetId: draft.sheetId,
    sheetRevision: draft.sheetRevision,
    seed: draft.seed,
  })
}

type VerifiedWorkerCapability = {
  schemaVersion: number
  profile: string
  supportsFourAngleInputs: boolean
}

type ServerLookup = {
  // The future adapters must read authoritative private server records. The
  // current browser-only sheet history cannot implement either lookup.
  loadSavedSheet: (
    ownerId: number,
    draft: TurnaroundMeshDraft,
  ) => Promise<unknown>
  loadApprovedOutput: (jobId: number, artImageId: number) => Promise<unknown>
}

type AngleRecord = Readonly<{
  artImageId: number
  jobId: number
  contentSha256: string
}>

function angleRecord(value: unknown): AngleRecord | null {
  const row = record(value)
  if (
    !row ||
    !integer(row.artImageId, 1, MAX_ID) ||
    !integer(row.jobId, 1, MAX_ID) ||
    !sha256(row.contentSha256)
  )
    return null
  return Object.freeze({
    artImageId: row.artImageId,
    jobId: row.jobId,
    contentSha256: row.contentSha256,
  })
}

type SheetProvenance = Readonly<{
  pose: 'a' | 't'
  isMature: boolean
  angles: Readonly<Record<Angle, AngleRecord>>
}>

function parseStoredSheet(
  value: unknown,
  draft: TurnaroundMeshDraft,
  ownerId: number,
): SheetProvenance | null {
  const sheet = record(value)
  if (
    !sheet ||
    sheet.kind !== 'verified-figure-turnaround' ||
    sheet.ownerId !== ownerId ||
    sheet.sheetId !== draft.sheetId ||
    sheet.sheetRevision !== draft.sheetRevision ||
    sheet.isPublic !== false ||
    typeof sheet.isMature !== 'boolean' ||
    (sheet.pose !== 'a' && sheet.pose !== 't')
  )
    return null

  const sources = record(sheet.angles)
  if (
    !sources ||
    Reflect.ownKeys(sources).length !== TURNAROUND_MESH_ANGLES.length ||
    !TURNAROUND_MESH_ANGLES.every((angle) => Object.hasOwn(sources, angle))
  )
    return null

  const front = angleRecord(sources.front)
  const left = angleRecord(sources.left)
  const back = angleRecord(sources.back)
  const right = angleRecord(sources.right)
  if (!front || !left || !back || !right) return null
  const refs = [front, left, back, right]
  if (
    new Set(refs.map((ref) => ref.artImageId)).size !== refs.length ||
    new Set(refs.map((ref) => ref.jobId)).size !== refs.length ||
    new Set(refs.map((ref) => ref.contentSha256)).size !== refs.length
  )
    return null

  return Object.freeze({
    pose: sheet.pose,
    isMature: sheet.isMature,
    angles: Object.freeze({ front, left, back, right }),
  })
}

export type TurnaroundMeshManifest = TurnaroundMeshDraft &
  SheetProvenance &
  Readonly<{
    media: 'mesh-3d'
    ownerId: number
    isPublic: false
  }>

// Pure, inactive contract. These settings are verified server facts, never
// fields submitted by the browser. No live route, scheduler or relay invokes it.
export async function prepareTurnaroundMeshManifest(
  value: unknown,
  server: {
    enabled?: boolean
    worker?: VerifiedWorkerCapability
    requester: {
      id: number
      isActive: boolean
      isAdmin: boolean
      showMature: boolean
    }
    lookup: ServerLookup
  },
): Promise<TurnaroundMeshManifest | null> {
  const draft = parseTurnaroundMeshDraft(value)
  const { requester, worker } = server
  const { id: ownerId, isAdmin, isActive, showMature } = requester
  if (
    !draft ||
    server.enabled !== true ||
    worker?.schemaVersion !== TURNAROUND_MESH_REVISION ||
    worker.profile !== TURNAROUND_MESH_PROFILE ||
    worker.supportsFourAngleInputs !== true ||
    isActive !== true ||
    isAdmin !== true ||
    !integer(ownerId, 1, MAX_ID)
  )
    return null

  const sheet = parseStoredSheet(
    await server.lookup.loadSavedSheet(ownerId, draft),
    draft,
    ownerId,
  )
  if (!sheet || (sheet.isMature && showMature !== true)) return null

  let isMature = sheet.isMature
  for (const angle of TURNAROUND_MESH_ANGLES) {
    const source = sheet.angles[angle]
    const receipt = record(
      await server.lookup.loadApprovedOutput(source.jobId, source.artImageId),
    )
    if (
      !receipt ||
      receipt.kind !== 'verified-figure-turnaround-view' ||
      receipt.angle !== angle ||
      receipt.pose !== sheet.pose ||
      receipt.ownerId !== ownerId ||
      receipt.sheetId !== draft.sheetId ||
      receipt.sheetRevision !== draft.sheetRevision ||
      receipt.jobId !== source.jobId ||
      receipt.artImageId !== source.artImageId ||
      receipt.contentSha256 !== source.contentSha256 ||
      receipt.jobStatus !== 'DONE' ||
      receipt.approved !== true ||
      receipt.isActive !== true ||
      receipt.isPublic !== false ||
      typeof receipt.isMature !== 'boolean'
    )
      return null

    if (receipt.isMature && showMature !== true) return null
    isMature ||= receipt.isMature
  }

  return Object.freeze({
    ...draft,
    media: 'mesh-3d',
    ownerId,
    pose: sheet.pose,
    angles: sheet.angles,
    isPublic: false,
    isMature,
  })
}

// Fixed ordering for future request, staging, and completion digest binding.
// The manifest itself is not authorization to send reference bytes or render.
export function canonicalTurnaroundMeshManifest(
  manifest: TurnaroundMeshManifest,
): string {
  return JSON.stringify([
    manifest.media,
    manifest.schemaVersion,
    manifest.profile,
    manifest.ownerId,
    manifest.sheetId,
    manifest.sheetRevision,
    manifest.pose,
    manifest.isPublic,
    manifest.isMature,
    manifest.seed,
    TURNAROUND_MESH_ANGLES.map((angle) => {
      const ref = manifest.angles[angle]
      return [angle, ref.artImageId, ref.jobId, ref.contentSha256]
    }),
  ])
}
