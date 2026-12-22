// The Nam Edition recordings, the orchestra and the voices, are delivered with the app and live on the media
// share, beside the rest of the audio (Silas, 2026-12-12). Each file is named
// for its own contents, so one that is already there never needs replacing.
import fs from 'node:fs/promises'
import path from 'node:path'
import { NAM_RECORDINGS } from '~/utils/kindBand/hero/nam/recorded'
import { NAM_VOICES } from '~/utils/kindBand/hero/nam/voice-pack'
import {
  readContentFile,
  storeContentFile,
} from '~/server/utils/contentFileStore'

const SHELF = 'audio/kind-band/nam'
const SOUNDS = [...NAM_RECORDINGS, ...NAM_VOICES.flatMap(({ takes }) => takes)]
const DELIVERED = ['.output/public', 'public'].map((root) =>
  path.resolve(root, 'kind-band/nam'),
)

async function delivered(file: string): Promise<Buffer | null> {
  for (const folder of DELIVERED) {
    const bytes = await fs.readFile(path.join(folder, file)).catch(() => null)
    if (bytes) return bytes
  }
  return null
}

/** Copies over whatever the share does not have yet. Returns what it stored. */
export async function shelveSoundtrack(): Promise<string[]> {
  if (!process.env.IMAGES_PATH?.trim()) return []
  const stored: string[] = []
  for (const { file, bytes: size } of SOUNDS) {
    const kept = await readContentFile(`/images/${SHELF}/${file}`)
    if (kept?.length === size) continue
    const bytes = await delivered(file)
    if (!bytes) continue
    const served = await storeContentFile(`${SHELF}/${file}`, bytes)
    if (served) stored.push(served)
  }
  return stored
}
