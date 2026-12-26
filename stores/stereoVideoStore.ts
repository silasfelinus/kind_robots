import {
  canReadMedia,
  listStereoMedia,
  pickMediaSource,
  rememberMediaSource,
  restoreMediaSource,
  stereoFilesFrom,
  type StereoMediaEntry,
} from './helpers/stereoMediaSource'
import {
  canWriteStereoCollection,
  pickStereoCollection,
  rememberStereoCollection,
  restoreStereoCollection,
  saveStereoResult,
  supportsStereoCollection,
  type StereoDirectory,
} from './helpers/stereoCollection'
import { defineStore } from 'pinia'
import { stereoKind, stereoLimits, stereoName } from '../utils/stereoVideo'

type Job = {
  id: number
  file: File
  kind: 'image' | 'video'
  state: 'ready' | 'working' | 'done' | 'failed'
  stage: string
  progress: number
  url?: string
  blob?: Blob
  saved?: string
}
export const useStereoVideoStore = defineStore('stereo-video', () => {
  const user = useUserStore()
  const rows = shallowRef<Job[]>([])
  const notice = ref('')
  const busy = ref(false)
  const sourceOpen = ref(false)
  const sourceBusy = ref(false)
  const sourceRoot =
    shallowRef<Awaited<ReturnType<typeof restoreMediaSource>>>()
  const sourcePath = shallowRef<FileSystemDirectoryHandle[]>([])
  const sourceEntries = shallowRef<StereoMediaEntry[]>([])
  const sourcePicks = shallowRef<StereoMediaEntry[]>([])
  const sourceNotice = ref('')
  const sourceName = computed(() => sourceRoot.value?.name ?? '')
  const directory = shallowRef<StereoDirectory>()
  const linked = ref(false)
  const saving = ref(false)
  const supported = ref(false)
  const collectionName = computed(() => directory.value?.name || '')
  let saveScope: AbortController | undefined
  let generation = 0
  const selected = ref<number | null>(null)
  const strength = ref(1.4)
  const preview = computed(() =>
    rows.value.find((row) => row.id === selected.value),
  )
  let nextId = 0
  let batch: AbortController | undefined

  function patch(id: number, update: Partial<Job>) {
    rows.value = rows.value.map((row) =>
      row.id === id ? { ...row, ...update } : row,
    )
  }

  function clear() {
    batch?.abort()
    batch = undefined
    busy.value = false
    for (const row of rows.value) if (row.url) URL.revokeObjectURL(row.url)
    rows.value = []
    notice.value = ''
    selected.value = null
  }

  function choose(files: FileList | readonly File[]) {
    if (!user.isAdmin || busy.value || saving.value) return
    notice.value = ''
    let skipped = 0
    for (const file of Array.from(files)) {
      const kind = stereoKind(file.name)
      if (
        !kind ||
        !file.size ||
        file.size > stereoLimits.bytes ||
        rows.value.length === stereoLimits.files
      ) {
        skipped++
        continue
      }
      rows.value = [
        ...rows.value,
        {
          id: ++nextId,
          file,
          kind,
          state: 'ready',
          stage: 'Ready',
          progress: 0,
        },
      ]
    }
    selected.value ??= rows.value[0]?.id ?? null
    if (skipped)
      notice.value =
        skipped +
        ' skipped: unsupported, empty, over 100 MB, or after the 12-file limit.'
  }

  async function initializeCollection() {
    supported.value = supportsStereoCollection()
    if (!supported.value || !user.isAdmin || !user.user?.id) return
    const scope = generation
    try {
      const owner = String(user.user.id)
      const [folder, source] = await Promise.all([
        restoreStereoCollection(owner),
        restoreMediaSource(owner),
      ])
      const allowed = folder ? await canWriteStereoCollection(folder) : false
      if (scope === generation && user.isAdmin) {
        directory.value = folder
        sourceRoot.value = source
        linked.value = allowed
      }
    } catch {
      /* A new selection can still be used for this session. */
    }
  }

  async function openMediaFolder(folders: FileSystemDirectoryHandle[]) {
    const folder = folders.at(-1)
    if (!folder) return
    const scope = generation
    sourceBusy.value = true
    sourceNotice.value = ''
    try {
      const { entries, limited } = await listStereoMedia(
        folder,
        folders.map((f) => f.name).join('/'),
      )
      if (scope !== generation || !user.isAdmin) return
      sourceEntries.value = entries
      sourcePath.value = folders
      if (limited)
        sourceNotice.value =
          'Showing items from the first 5,000 entries in this folder.'
    } catch {
      if (scope === generation)
        sourceNotice.value =
          'Could not read this folder. Reconnect the media source.'
    } finally {
      if (scope === generation) sourceBusy.value = false
    }
  }

  async function browseMedia(change = false) {
    if (
      !user.isAdmin ||
      busy.value ||
      saving.value ||
      sourceBusy.value ||
      !user.user?.id
    )
      return
    const owner = String(user.user.id)
    const scope = generation
    try {
      const old = !change ? sourceRoot.value : undefined
      const root = old || (await pickMediaSource())
      if (scope !== generation || !user.isAdmin) return
      if (old && !(await canReadMedia(root, true))) return
      if (scope !== generation || !user.isAdmin) return
      if (old !== root) sourcePicks.value = []
      sourceRoot.value = root
      sourceOpen.value = true
      await openMediaFolder([root])
      if (scope === generation && user.isAdmin)
        await rememberMediaSource(owner, root).catch(() => {})
    } catch (error) {
      if (
        scope === generation &&
        !(error instanceof DOMException && error.name === 'AbortError')
      )
        notice.value = 'Could not open the media collection.'
    }
  }

  function toggleSource(entry: StereoMediaEntry) {
    if (sourcePicks.value.some((item) => item.key === entry.key))
      sourcePicks.value = sourcePicks.value.filter(
        (item) => item.key !== entry.key,
      )
    else if (sourcePicks.value.length < stereoLimits.files)
      sourcePicks.value = [...sourcePicks.value, entry]
    else sourceNotice.value = 'Select up to 12 files or folders at a time.'
  }

  async function useMedia(entries = sourcePicks.value) {
    if (!user.isAdmin || sourceBusy.value || !entries.length) return
    const scope = generation
    sourceBusy.value = true
    try {
      const { files, limited } = await stereoFilesFrom(entries)
      if (scope !== generation || !user.isAdmin) return
      if (!files.length) {
        sourceNotice.value = 'No supported files up to 100 MB were found.'
        return
      }
      choose(files)
      if (limited)
        notice.value =
          'Selected up to 12 supported files. More are available in the media browser.'
      sourcePicks.value = []
      sourceOpen.value = false
    } catch {
      if (scope === generation)
        sourceNotice.value = 'Could not read a selected file.'
    } finally {
      if (scope === generation) sourceBusy.value = false
    }
  }

  async function linkCollection(reconnect = false) {
    if (
      busy.value ||
      saving.value ||
      !user.isAdmin ||
      !supported.value ||
      !user.user?.id
    )
      return
    const scope = generation
    const owner = String(user.user.id)
    try {
      const folder =
        reconnect && directory.value
          ? directory.value
          : await pickStereoCollection()
      if (!(await canWriteStereoCollection(folder, reconnect))) return
      if (scope !== generation || !user.isAdmin) return
      directory.value = folder
      linked.value = true
      notice.value = ''
      await rememberStereoCollection(owner, folder).catch(() => {
        if (scope === generation)
          notice.value = 'Collection is connected for this visit only.'
      })
      await saveFinished()
    } catch (error) {
      if (
        scope === generation &&
        !(error instanceof DOMException && error.name === 'AbortError')
      )
        notice.value =
          error instanceof Error
            ? error.message
            : 'Could not open the collection.'
    }
  }

  async function syncResult(row: Job, result: Blob, signal: AbortSignal) {
    if (!linked.value || !directory.value || !user.isAdmin) return
    try {
      const path = await saveStereoResult(
        directory.value,
        result,
        stereoName(row.file.name, row.kind),
        row.kind,
        signal,
      )
      if (!signal.aborted)
        patch(row.id, { saved: path, stage: 'Saved to the 3D collection' })
    } catch {
      if (!signal.aborted)
        patch(row.id, {
          stage: 'Export ready. Could not save to the collection.',
        })
    }
  }

  async function saveFinished() {
    if (saving.value || busy.value || !linked.value || !user.isAdmin) return
    const scope = new AbortController()
    saveScope = scope
    saving.value = true
    try {
      for (const row of rows.value) {
        if (scope.signal.aborted || !user.isAdmin) break
        if (row.blob && !row.saved)
          await syncResult(row, row.blob, scope.signal)
      }
    } finally {
      if (saveScope === scope) {
        saveScope = undefined
        saving.value = false
      }
    }
  }

  function exit() {
    generation++
    sourceOpen.value = false
    sourceBusy.value = false
    sourceRoot.value = undefined
    sourcePath.value = []
    sourceEntries.value = []
    sourcePicks.value = []
    sourceNotice.value = ''
    saveScope?.abort()
    saveScope = undefined
    saving.value = false
    directory.value = undefined
    linked.value = false
    clear()
  }

  async function convert() {
    if (
      busy.value ||
      saving.value ||
      !user.isAdmin ||
      !rows.value.some((row) => row.state !== 'done')
    )
      return
    const scope = new AbortController()
    batch = scope
    busy.value = true
    const { signal } = scope
    try {
      const { createStereoRenderer, exportStereo } =
        await import('./helpers/stereoVideoExporter')
      signal.throwIfAborted()
      let active = 0
      const progress = (stage: string, value: number) => {
        if (!signal.aborted) patch(active, { stage, progress: value })
      }
      const renderer = createStereoRenderer(signal, progress)
      renderer.setStrength(strength.value / 100)
      try {
        for (const row of rows.value) {
          if (signal.aborted || !user.isAdmin) break
          if (row.state === 'done' || batch !== scope) continue
          active = row.id
          patch(row.id, {
            state: 'working',
            stage: 'Opening source',
            progress: 0,
          })
          try {
            const result = await exportStereo(
              row.file,
              renderer.frame,
              signal,
              progress,
            )
            if (signal.aborted || !user.isAdmin || batch !== scope) break
            patch(row.id, {
              state: 'done',
              stage: 'Ready to download',
              progress: 1,
              url: URL.createObjectURL(result),
              blob: result,
            })
            await syncResult(row, result, signal)
          } catch (error) {
            if (signal.aborted) break
            patch(row.id, {
              state: 'failed',
              stage:
                error instanceof Error ? error.message : 'Conversion failed.',
            })
          }
        }
      } finally {
        renderer.close()
      }
    } catch (error) {
      if (!signal.aborted)
        notice.value =
          error instanceof Error
            ? error.message
            : 'The converter could not start.'
    } finally {
      if (batch === scope) {
        batch = undefined
        busy.value = false
        rows.value = rows.value.map((row) =>
          row.state === 'working'
            ? { ...row, state: 'ready', stage: 'Cancelled. Ready to retry.' }
            : row,
        )
      }
    }
  }

  function cancel() {
    batch?.abort()
  }

  watch(
    () => [user.user?.id, user.isAdmin],
    () => {
      exit()
      void initializeCollection()
    },
  )

  return {
    busy,
    browseMedia,
    openMediaFolder,
    sourceBusy,
    sourceEntries,
    sourceName,
    sourceNotice,
    sourceOpen,
    sourcePath,
    sourcePicks,
    toggleSource,
    useMedia,
    collectionName,
    exit,
    initializeCollection,
    linkCollection,
    linked,
    saveFinished,
    saving,
    supported,
    cancel,
    choose,
    clear,
    convert,
    notice,
    preview,
    rows,
    selected,
    stereoName,
    strength,
  }
})
