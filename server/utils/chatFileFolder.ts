// server/utils/chatFileFolder.ts
//
// Where files sent along with a text live (utils/chatFile.ts): the private
// kindrobots folder, never public/images. Nothing here knows about chats.
// The folder is called "vault" because Serendipity's own folder reader never
// opens anything in a folder with that name (conductor files_index.py).
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createError } from 'h3'
import {
  CHAT_FILE_MAX_BYTES,
  chatFileExtension,
  chatFileKind,
  chatFileName,
  type ChatFileKind,
} from '@/utils/chatFile'

const FOLDER = ['serendipity-files', 'vault']
const STORAGE_KEY =
  /^[1-9]\d*\/[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}\.(?:pdf|txt|md)$/

export type ChatFileUpload = { name: string; bytes: Buffer; isMature: boolean }
export type CheckedChatFile = {
  kind: ChatFileKind
  fileName: string
  bytes: Buffer
  isMature: boolean
}

export function refuseFile(statusCode: number, message: string) {
  return createError({ statusCode, message })
}

/** The folder files live in. In the container a folder that is not mounted
 * would be lost with the next deploy, so there it has to be another disk. */
async function filesRoot() {
  const configured = process.env.PRIVATE_PATH?.trim()
  const missing = refuseFile(
    503,
    'The private kindrobots folder is not connected, so files cannot be kept or opened right now.',
  )
  if (!configured) throw missing
  const root = path.resolve(configured)
  try {
    const [folder, system] = await Promise.all([stat(root), stat('/')])
    if (
      !folder.isDirectory() ||
      (process.env.NODE_ENV === 'production' && folder.dev === system.dev)
    )
      throw missing
  } catch {
    throw missing
  }
  return path.join(root, ...FOLDER)
}

function fileAt(root: string, storageKey: string) {
  if (!STORAGE_KEY.test(storageKey))
    throw refuseFile(404, 'That file is not here any more.')
  return path.join(root, ...storageKey.split('/'))
}

function isPdf(bytes: Buffer) {
  return (
    bytes.subarray(0, 1024).includes('%PDF-') &&
    bytes.subarray(-2048).includes('%%EOF')
  )
}

function isPlainText(bytes: Buffer) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    // eslint-disable-next-line no-control-regex
    return !/[\0-\x08\x0e-\x1a\x1c-\x1f]/.test(text)
  } catch {
    return false
  }
}

/** The file of a request, checked by what is in it. Nothing is kept yet. */
export function acceptChatFile(
  upload: ChatFileUpload | null | undefined,
  viewer: { isAdmin: boolean; eligible: boolean },
): CheckedChatFile | null {
  if (!upload) return null
  if (!viewer.isAdmin)
    throw refuseFile(403, 'Administrator access is required to send a file.')
  if (upload.isMature && !viewer.eligible)
    throw refuseFile(403, 'Mature content is off for this account.')
  const kind = chatFileKind(upload.name)
  if (!kind) throw refuseFile(400, 'Choose a PDF, TXT or MD file.')
  if (!upload.bytes.length) throw refuseFile(400, 'That file is empty.')
  if (upload.bytes.length > CHAT_FILE_MAX_BYTES)
    throw refuseFile(413, 'That file is too large to send.')
  if (kind === 'PDF' ? !isPdf(upload.bytes) : !isPlainText(upload.bytes))
    throw refuseFile(
      400,
      kind === 'PDF'
        ? 'That does not look like a whole PDF.'
        : 'That does not look like plain text. Save it as UTF-8 and try again.',
    )
  return {
    kind,
    fileName: chatFileName(upload.name, kind),
    bytes: upload.bytes,
    isMature: upload.isMature,
  }
}

/** Writes the file and returns where it is. */
export async function writeChatFile(userId: number, file: CheckedChatFile) {
  const root = await filesRoot()
  const storageKey = `${userId}/${randomUUID()}.${chatFileExtension(file.kind)}`
  const target = fileAt(root, storageKey)
  const partial = `${target}.partial`
  try {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(partial, file.bytes, { flag: 'wx' })
    await rename(partial, target)
  } catch (error) {
    await rm(partial, { force: true }).catch(() => {})
    console.error('[chat-files] could not write a file', error)
    throw refuseFile(
      503,
      'The private kindrobots folder would not take that file. Nothing was sent.',
    )
  }
  return storageKey
}

export async function readChatFile(storageKey: string) {
  const target = fileAt(await filesRoot(), storageKey)
  try {
    return await readFile(target)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      throw refuseFile(404, 'That file is not in the folder any more.')
    throw error
  }
}

/** Deletes files for good. Throws when the folder is away or a file will not
 * go, so that the text it belongs to stays until it can. */
export async function removeChatFiles(storageKeys: readonly string[]) {
  if (!storageKeys.length) return
  const root = await filesRoot()
  for (const storageKey of storageKeys)
    await rm(fileAt(root, storageKey), { force: true })
}

/** Everything a deleted account kept. */
export async function removeAccountChatFiles(userId: number) {
  await rm(path.join(await filesRoot(), String(userId)), {
    recursive: true,
    force: true,
  })
}
