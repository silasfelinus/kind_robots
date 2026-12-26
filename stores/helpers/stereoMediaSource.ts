import {
  restoreStereoCollection,
  rememberStereoCollection,
  type StereoDirectory,
} from './stereoCollection'
import { stereoKind, stereoLimits } from '../../utils/stereoVideo'

type Reader = StereoDirectory & {
  queryPermission: (options: { mode: 'read' }) => Promise<PermissionState>
  requestPermission: (options: { mode: 'read' }) => Promise<PermissionState>
  values: () => AsyncIterable<FileSystemHandle>
}
export type StereoMediaEntry = {
  name: string
  key: string
  handle: FileSystemDirectoryHandle | FileSystemFileHandle
  kind: 'folder' | 'image' | 'video'
}

const sourceKind = (name: string) =>
  /\.full-sbs\.(png|mp4)$/i.test(name) ? null : stereoKind(name)

export async function restoreMediaSource(owner: string) {
  return (await restoreStereoCollection('source:' + owner)) as
    Reader | undefined
}
export async function rememberMediaSource(owner: string, root: Reader) {
  await rememberStereoCollection('source:' + owner, root)
}

export async function pickMediaSource() {
  const choose = (
    window as Window & {
      showDirectoryPicker?: (options: {
        id: string
        mode: 'read'
      }) => Promise<Reader>
    }
  ).showDirectoryPicker
  if (!choose)
    throw new Error('Use desktop Chrome or Edge to browse a media folder.')
  return await choose.call(window, {
    id: 'kr-stereo-media-source',
    mode: 'read',
  })
}
export async function canReadMedia(root: Reader, ask = false) {
  return (
    (await (ask
      ? root.requestPermission({ mode: 'read' })
      : root.queryPermission({ mode: 'read' }))) === 'granted'
  )
}
export async function listStereoMedia(
  folder: FileSystemDirectoryHandle,
  prefix: string,
) {
  const entries: StereoMediaEntry[] = []
  let scanned = 0
  for await (const handle of (folder as Reader).values()) {
    if (scanned++ >= 5000) break
    if (handle.kind === 'directory')
      entries.push({
        name: handle.name,
        key: prefix + '/' + handle.name,
        kind: 'folder',
        handle: handle as FileSystemDirectoryHandle,
      })
    else {
      const kind = sourceKind(handle.name)
      if (kind)
        entries.push({
          name: handle.name,
          key: prefix + '/' + handle.name,
          kind,
          handle: handle as FileSystemFileHandle,
        })
    }
  }
  entries.sort(
    (a, b) =>
      Number(b.kind === 'folder') - Number(a.kind === 'folder') ||
      a.name.localeCompare(b.name, undefined, { numeric: true }),
  )
  return { entries, limited: scanned > 5000 }
}

export async function stereoFilesFrom(entries: readonly StereoMediaEntry[]) {
  const files: File[] = []
  let scanned = 0
  let exhausted = false
  async function add(handle: FileSystemHandle, depth: number) {
    if (exhausted || scanned++ >= 5000 || depth > 32) {
      exhausted = true
      return
    }
    if (handle.kind === 'directory') {
      for await (const entry of (handle as Reader).values()) {
        if (exhausted) break
        await add(entry, depth + 1)
      }
    } else if (sourceKind(handle.name)) {
      const file = await (handle as FileSystemFileHandle).getFile()
      if (file.size && file.size <= stereoLimits.bytes) files.push(file)
      if (files.length > stereoLimits.files) exhausted = true
    }
  }
  for (const entry of entries) {
    if (exhausted) break
    await add(entry.handle, 0)
  }
  return { files: files.slice(0, stereoLimits.files), limited: exhausted }
}
