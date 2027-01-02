import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import {
  mkdir,
  open,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises'
import path from 'node:path'
import { createError } from 'h3'

// A finished 3D model on its way to Holodeck's 3D assets folder. See
// docs/model-installs.md. Conductor's main branch says which bytes may come
// in, by hash; kr-download takes them home and this copy is deleted.

// Opening this on the live site is Silas's decision.
export const MODEL_INSTALLS_OPEN = false

export const MODEL_INSTALL_BYTES = 64 * 1024 * 1024
const MAX_WAITING = 24
const MAX_RECEIVING = 2
const RECORDS =
  'https://raw.githubusercontent.com/silasfelinus/conductor/main/ops/home-server/model-installs/'
const SHA256 = /^[0-9a-f]{64}$/

type Entry = {
  status: 'waiting' | 'installed' | 'refused'
  name: string
  bytes: number
  reason?: string
}
export type WaitingModel = { sha256: string; name: string; bytes: number }

const refuse = (statusCode: number, message: string) =>
  createError({ statusCode, message })

export function modelSha256(value: unknown): string {
  if (typeof value === 'string' && SHA256.test(value)) return value
  throw refuse(400, 'Expected a lowercase SHA-256.')
}

/** The name the file will have at home: one plain file name ending in .glb. */
export function modelFileName(value: unknown): string {
  let name = ''
  try {
    name = decodeURIComponent(String(value ?? '')).normalize('NFC')
  } catch {
    name = ''
  }
  const stem = name.replace(/\.glb$/i, '')
  if (
    !/\.glb$/i.test(name) ||
    !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._()'-]{0,95}$/u.test(stem) ||
    /[ .]$/.test(stem) ||
    /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(stem)
  )
    throw refuse(400, 'Expected a plain file name ending in .glb.')
  return stem + '.glb'
}

/** In the container a folder that is not mounted is lost with each deploy. */
export async function modelInstallRoot(): Promise<string> {
  const configured = process.env.PRIVATE_PATH?.trim()
  const missing = refuse(503, 'The private folder is not connected.')
  if (!configured) throw missing
  const root = path.resolve(configured)
  const [folder, system] = await Promise.all([stat(root), stat('/')]).catch(
    () => {
      throw missing
    },
  )
  if (
    !folder.isDirectory() ||
    (process.env.NODE_ENV === 'production' && folder.dev === system.dev)
  )
    throw missing
  return path.join(root, 'model-installs')
}

const entryFile = (root: string, sha256: string) =>
  path.join(root, sha256, 'entry.json')
const modelFile = (root: string, sha256: string) =>
  path.join(root, sha256, 'model.glb')

async function readEntry(root: string, sha256: string): Promise<Entry | null> {
  const text = await readFile(entryFile(root, sha256), 'utf8').catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null
      throw error
    },
  )
  return text === null ? null : (JSON.parse(text) as Entry)
}

async function writeEntry(root: string, sha256: string, entry: Entry) {
  const draft = path.join(root, sha256, `.${randomUUID()}.json`)
  await writeFile(draft, JSON.stringify(entry), { mode: 0o600, flag: 'wx' })
  await rename(draft, entryFile(root, sha256))
}

export async function modelInstallStatus(root: string, sha256: string) {
  const entry = await readEntry(root, sha256)
  return {
    status: entry?.status ?? ('unknown' as const),
    ...(entry?.reason ? { reason: entry.reason } : {}),
  }
}

export async function waitingModels(root: string): Promise<WaitingModel[]> {
  const names = await readdir(root).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  const found: WaitingModel[] = []
  for (const sha256 of names.filter((name) => SHA256.test(name)).sort()) {
    const entry = await readEntry(root, sha256)
    if (entry?.status === 'waiting')
      found.push({ sha256, name: entry.name, bytes: entry.bytes })
  }
  return found
}

let lookups: number[] = []

/** The size Conductor's main branch records for these bytes, or a refusal. */
export async function recordedModelBytes(
  sha256: string,
  request: typeof fetch = fetch,
  now = Date.now(),
): Promise<number> {
  lookups = lookups.filter((at) => now - at < 60_000)
  if (lookups.length >= 30) throw refuse(429, 'Try again in a minute.')
  lookups.push(now)
  const response = await request(`${RECORDS}${sha256}.json`, {
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  }).catch(() => {
    throw refuse(502, 'Conductor could not be asked about this model.')
  })
  if (response.status === 404)
    throw refuse(403, 'Conductor has no record of this model.')
  if (!response.ok)
    throw refuse(502, 'Conductor could not be asked about this model.')
  const record = (await response.json().catch(() => null)) as {
    sha256?: unknown
    bytes?: unknown
  } | null
  const bytes = record?.bytes
  if (
    record?.sha256 !== sha256 ||
    typeof bytes !== 'number' ||
    !Number.isSafeInteger(bytes) ||
    bytes < 20 ||
    bytes > MODEL_INSTALL_BYTES
  )
    throw refuse(403, 'Conductor has no usable record of this model.')
  return bytes
}

let receiving = 0

/** Keep the bytes only if they are exactly the ones Conductor recorded. */
export async function receiveModel(
  root: string,
  model: WaitingModel,
  body: AsyncIterable<Uint8Array>,
) {
  const earlier = await readEntry(root, model.sha256)
  if (earlier && earlier.status !== 'refused')
    return { status: earlier.status, repeated: true }
  if (
    receiving >= MAX_RECEIVING ||
    (await waitingModels(root)).length >= MAX_WAITING
  )
    throw refuse(429, 'Other models are still on their way. Try again soon.')
  receiving++
  const draft = path.join(root, `.${randomUUID()}.part`)
  try {
    await mkdir(root, { recursive: true, mode: 0o700 })
    const hash = createHash('sha256')
    let size = 0
    const file = await open(draft, 'wx', 0o600)
    try {
      for await (const chunk of body) {
        size += chunk.length
        if (size > model.bytes) throw refuse(413, 'More bytes than recorded.')
        hash.update(chunk)
        await file.writeFile(chunk)
      }
    } finally {
      await file.close()
    }
    if (size !== model.bytes || hash.digest('hex') !== model.sha256)
      throw refuse(400, 'These are not the bytes Conductor recorded.')
    await mkdir(path.join(root, model.sha256), { recursive: true, mode: 0o700 })
    await rename(draft, modelFile(root, model.sha256))
    await writeEntry(root, model.sha256, {
      status: 'waiting',
      name: model.name,
      bytes: model.bytes,
    })
    return { status: 'waiting' as const, repeated: false }
  } finally {
    receiving--
    await rm(draft, { force: true })
  }
}

export async function openWaitingModel(root: string, sha256: string) {
  const entry = await readEntry(root, sha256)
  if (entry?.status !== 'waiting')
    throw refuse(404, 'No such model is waiting.')
  return {
    bytes: entry.bytes,
    stream: createReadStream(modelFile(root, sha256)),
  }
}

/** What the home computer did with it. The bytes are not needed after that. */
export async function settleModel(
  root: string,
  sha256: string,
  result: { status?: unknown; reason?: unknown } | null | undefined,
) {
  const entry = await readEntry(root, sha256)
  if (!entry) throw refuse(404, 'No such model is waiting.')
  const status = result?.status
  if (status !== 'installed' && status !== 'refused')
    throw refuse(400, 'Expected installed or refused.')
  if (entry.status === 'waiting')
    await writeEntry(root, sha256, {
      status,
      name: entry.name,
      bytes: entry.bytes,
      ...(status === 'refused' && typeof result?.reason === 'string'
        ? { reason: result.reason.slice(0, 200) }
        : {}),
    })
  await rm(modelFile(root, sha256), { force: true })
  return modelInstallStatus(root, sha256)
}
