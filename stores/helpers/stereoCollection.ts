type AccessOptions = { mode: 'readwrite' }
export type StereoDirectory = FileSystemDirectoryHandle & {
  queryPermission: (options: AccessOptions) => Promise<PermissionState>
  requestPermission: (options: AccessOptions) => Promise<PermissionState>
}
const access: AccessOptions = { mode: 'readwrite' }

function picker() {
  return (
    window as Window & {
      showDirectoryPicker?: (options: {
        id: string
        mode: 'readwrite'
      }) => Promise<StereoDirectory>
    }
  ).showDirectoryPicker
}

export function supportsStereoCollection() {
  return typeof window !== 'undefined' && typeof picker() === 'function'
}

const folderName = {
  image: 'Converted Images',
  video: 'Converted Videos',
}

function collectionStore() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('kr-stereo-collection', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('folders')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () =>
      reject(new Error('Close other Video Gen tabs and retry.'))
  })
}

export async function restoreStereoCollection(owner: string) {
  const db = await collectionStore()
  try {
    return await new Promise<StereoDirectory | undefined>((resolve, reject) => {
      const request = db
        .transaction('folders')
        .objectStore('folders')
        .get(owner)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

export async function rememberStereoCollection(
  owner: string,
  folder: StereoDirectory,
) {
  const db = await collectionStore()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('folders', 'readwrite')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = transaction.onerror
      transaction.objectStore('folders').put(folder, owner)
    })
  } finally {
    db.close()
  }
}

export async function pickStereoCollection() {
  const choose = picker()
  if (!choose) throw new Error('Folder auto-save needs desktop Chrome or Edge.')
  const folder = await choose.call(window, {
    id: 'kr-stereo-collection',
    mode: 'readwrite',
  })
  if ((await folder.queryPermission(access)) !== 'granted')
    throw new Error('The 3D collection needs write access to save conversions.')
  return folder
}

export async function canWriteStereoCollection(
  folder: StereoDirectory,
  ask = false,
) {
  return (
    (await (ask
      ? folder.requestPermission(access)
      : folder.queryPermission(access))) === 'granted'
  )
}

export async function saveStereoResult(
  root: StereoDirectory,
  blob: Blob,
  name: string,
  kind: 'image' | 'video',
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  if (!(await canWriteStereoCollection(root)))
    throw new Error('Reconnect the collection to save automatically.')
  signal.throwIfAborted()
  const folder = await root.getDirectoryHandle(folderName[kind], {
    create: true,
  })
  const ext = kind === 'image' ? '.png' : '.mp4'
  const safe = name
    .slice(0, -('.Full-SBS' + ext).length)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
  const fileName = safe + '-' + crypto.randomUUID() + '.Full-SBS' + ext
  signal.throwIfAborted()
  const file = await folder.getFileHandle(fileName, { create: true })
  let writer: FileSystemWritableFileStream | undefined
  try {
    writer = await file.createWritable()
    signal.throwIfAborted()
    await writer.write(blob)
    signal.throwIfAborted()
    await writer.close()
    return folderName[kind] + '/' + fileName
  } catch (error) {
    await writer?.abort().catch(() => {})
    await folder.removeEntry(fileName).catch(() => {})
    throw error
  }
}
