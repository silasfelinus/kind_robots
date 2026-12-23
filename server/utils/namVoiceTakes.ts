import { randomBytes } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createError } from 'h3'
import {
  readContentFile,
  removeContentFile,
  storeContentFile,
} from './contentFileStore'
import {
  deriveMediaSigningKey,
  signMediaCapability,
  verifyMediaCapability,
} from './signedMediaCapability'
import { NAM_VOICES } from '~/utils/kindBand/hero/nam/voices'
import {
  isTakeFile,
  TAKE_FOLDER,
  TAKE_LIMIT_BYTES,
  takeTime,
} from '~/utils/kindBand/nam/takes'
import type { HumanTake, TakesByLine } from '~/utils/kindBand/nam/takes'

export const HANDOVER_TTL_MS = 3 * 24 * 60 * 60 * 1000
const KEY_LABEL = 'kind-robots/nam-voice-takes/v1'
const LINES = new Set(NAM_VOICES.map(({ id }) => id))

const EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
}
const TYPES: Record<string, string> = {
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
}

export function assertVoiceLine(value: unknown): string {
  const line = String(value ?? '')
  if (!LINES.has(line))
    throw createError({ statusCode: 404, message: 'No such line.' })
  return line
}

export function assertTakeFile(value: unknown): string {
  const file = String(value ?? '')
  if (!isTakeFile(file))
    throw createError({ statusCode: 404, message: 'No such recording.' })
  return file
}

const served = (line: string, file: string) =>
  `/images/${TAKE_FOLDER}/${line}/${file}`

const shareRoot = () => {
  const root = process.env.IMAGES_PATH?.trim()
  return root ? path.resolve(root) : null
}

async function takesOf(line: string): Promise<HumanTake[]> {
  const root = shareRoot()
  if (!root) return []
  const folder = path.join(root, TAKE_FOLDER, line)
  const files = await fs.readdir(folder).catch(() => [])
  const takes = await Promise.all(
    files.filter(isTakeFile).map(async (file) => {
      const stat = await fs.stat(path.join(folder, file)).catch(() => null)
      return stat ? { line, file, at: takeTime(file), bytes: stat.size } : null
    }),
  )
  return takes
    .filter((take): take is HumanTake => take !== null)
    .sort((a, b) => b.at - a.at)
}

export async function listTakes(): Promise<TakesByLine> {
  const root = shareRoot()
  if (!root) return {}
  const folders = await fs.readdir(path.join(root, TAKE_FOLDER)).catch(() => [])
  const found = await Promise.all(
    folders
      .filter((line) => LINES.has(line))
      .map(async (line) => [line, await takesOf(line)] as const),
  )
  return Object.fromEntries(found.filter(([, takes]) => takes.length))
}

export async function saveTake(
  line: string,
  type: string | undefined,
  bytes: Uint8Array,
): Promise<HumanTake[]> {
  const extension =
    EXTENSIONS[
      String(type ?? '')
        .split(';')[0]!
        .trim()
    ]
  if (!extension)
    throw createError({
      statusCode: 415,
      message: 'That is not a recording this page can keep.',
    })
  if (!bytes.length)
    throw createError({ statusCode: 400, message: 'The recording is empty.' })
  if (bytes.length > TAKE_LIMIT_BYTES)
    throw createError({
      statusCode: 413,
      message: 'That recording is too long.',
    })
  const file = `${Date.now()}-${randomBytes(16).toString('hex')}.${extension}`
  if (!(await storeContentFile(`${TAKE_FOLDER}/${line}/${file}`, bytes)))
    throw createError({
      statusCode: 503,
      message: 'The media share did not take the recording.',
    })
  return takesOf(line)
}

export async function removeTake(
  line: string,
  file: string,
): Promise<HumanTake[]> {
  await removeContentFile(served(line, file))
  return takesOf(line)
}

export async function readTake(line: string, file: string) {
  const bytes = await readContentFile(served(line, file))
  if (!bytes)
    throw createError({ statusCode: 404, message: 'No such recording.' })
  return {
    bytes,
    type: TYPES[file.split('.').pop() ?? ''] ?? 'application/octet-stream',
  }
}

/** A link that reads every take for a few days, and can do nothing else. */
export function handoverQuery(now = Date.now()): {
  query: string
  expiresAt: number
} {
  const expiresAt = now + HANDOVER_TTL_MS
  const signature = signMediaCapability(
    deriveMediaSigningKey(KEY_LABEL),
    `handover:${expiresAt}`,
  )
  return { query: `exp=${expiresAt}&sig=${signature}`, expiresAt }
}

export const handoverIsValid = (
  expiresAt: unknown,
  signature: unknown,
  now = Date.now(),
) =>
  verifyMediaCapability(
    deriveMediaSigningKey(KEY_LABEL),
    `handover:${Number(expiresAt)}`,
    expiresAt,
    signature,
    now,
    HANDOVER_TTL_MS,
  )
