// /server/utils/contentFileStore.ts
//
// Generated content that is not an ArtImage (voiced Slime Radio segments,
// Mandarin pronunciation clips) kept on the media share instead of in a
// database blob (Silas, 2026-12-12: audio and anything else produced as
// Content lives in the same kindrobots folder as the images, moved
// automatically).
//
// Same rules as artImageOffload.ts, without the ArtImage specifics:
//   - opt in on an explicit IMAGES_PATH, and the root must already exist, so a
//     serverless filesystem or a typo'd path never looks like durable storage;
//   - a file counts as stored only after it is read back and hashed identical;
//   - never throws: a failed write returns null and the caller keeps the bytes
//     in the database exactly as before.
//
// No prisma import, so utils/scripts/verifyContentFileStore.test.ts can run in
// the DB-free contract-tests workflow.
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { getImageStorageRoot } from './imageStorageRoot'

function digest(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

/** Eight hex characters of the content hash, for unguessable file names. */
export function contentTag(bytes: Uint8Array): string {
  return digest(bytes).slice(0, 8)
}

async function writableShareRoot(): Promise<string | null> {
  const configured = process.env.IMAGES_PATH?.trim()
  if (!configured) return null
  const root = path.resolve(configured)
  try {
    return (await fs.stat(root)).isDirectory() ? root : null
  } catch {
    return null
  }
}

function insideRoot(root: string, relative: string): string | null {
  const absolute = path.resolve(root, relative)
  return absolute.startsWith(root + path.sep) ? absolute : null
}

/**
 * Write `bytes` to `<IMAGES_PATH>/<relative>` and return its served path
 * (`/images/<relative>`), or null when this install has no share or the write
 * did not verify.
 */
export async function storeContentFile(
  relative: string,
  bytes: Uint8Array,
): Promise<string | null> {
  try {
    const root = await writableShareRoot()
    if (!root || !bytes.length) return null
    const absolute = insideRoot(root, relative)
    if (!absolute) return null

    await fs.mkdir(path.dirname(absolute), { recursive: true })
    await fs.writeFile(absolute, bytes)
    const readBack = await fs.readFile(absolute)
    if (digest(readBack) !== digest(bytes)) return null

    return `/images/${path.relative(root, absolute).split(path.sep).join('/')}`
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`❌ Content file ${relative} not stored: ${message}`)
    return null
  }
}

/** The bytes behind a served `/images/...` path, or null. */
export async function readContentFile(
  servedPath: string | null | undefined,
): Promise<Buffer | null> {
  const served = String(servedPath || '').split('?')[0] ?? ''
  if (!served.startsWith('/images/')) return null
  const root = getImageStorageRoot()
  const absolute = insideRoot(root, served.slice('/images/'.length))
  if (!absolute) return null
  try {
    return await fs.readFile(absolute)
  } catch {
    return null
  }
}

/**
 * Remove a file this module stored, once nothing points at it any more (a
 * re-voiced segment replaces its file). Only ever touches `audio/` on the
 * share, and never throws.
 */
export async function removeContentFile(
  servedPath: string | null | undefined,
): Promise<void> {
  const served = String(servedPath || '').split('?')[0] ?? ''
  if (!served.startsWith('/images/audio/')) return
  const root = await writableShareRoot()
  if (!root) return
  const absolute = insideRoot(root, served.slice('/images/'.length))
  if (!absolute) return
  await fs.rm(absolute, { force: true }).catch(() => undefined)
}
