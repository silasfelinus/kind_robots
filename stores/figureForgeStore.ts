import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import {
  isFigureExpressionKey,
  isFigureExpressionReceipt,
} from '@/utils/figureExpressionSheet'
import {
  DEFAULT_FIGURE,
  FIGURE_VIEW_ORDER,
  DEBBIE_APPROVED_ART_SHA256,
  FIGURE_ORIGINAL_ART_BYTES,
  type FigureView,
  figureRefusal,
  parseFigureArtDraft,
  figureSheetClass,
  isFigureSheetView,
  type FigureSpec,
} from '@/utils/figureForge'
type StudioMeshProfile = 'mv-turbo' | 'trellis2'

type JobView = {
  status: string
  artImageId: number | null
  error: string | null
}
type Stage = 'idle' | 'image' | 'review' | 'mesh' | 'done'
type SavedForge = {
  imageJobId: number | null
  imageId: number | null
  meshJobId: number | null
}

type NamedSheet = { id: string; name: string; spec: FigureSpec }

const STORAGE_KEY = 'kind-robots:figure-forge:v2'
const POLL_MS = 5000
const MAX_SEED = 2 ** 31 - 1

export const useFigureForgeStore = defineStore('figureForge', () => {
  const userStore = useUserStore()
  const spec = reactive<FigureSpec>({ ...DEFAULT_FIGURE })
  const profile = ref<StudioMeshProfile>('mv-turbo')
  const activeView = ref<FigureView>('front')
  const viewOrder = FIGURE_VIEW_ORDER
  const referenceSources = ref<string[]>([])
  const sourceImageBase64 = ref('')
  const fictionalArtBase64 = ref('')
  const preparingReferences = ref(false)
  let referenceVersion = 0
  let sheetExport: AbortController | null = null
  const exportingTurnaroundSheet = ref(false)
  const sheetSlotRevision = ref(0)
  const showMature = computed(() => userStore.showMature)
  const accountId = computed(() => userStore.user?.id)
  const sheetClass = computed(() => figureSheetClass(spec))
  const activeSheetId = ref('')
  const shelfRevision = ref(0)
  const namedShelfKey = computed(
    () => `${STORAGE_KEY}:${accountId.value}:shelf`,
  )
  const storageKey = (view: FigureView = activeView.value) =>
    accountId.value
      ? `${STORAGE_KEY}:${accountId.value}:${sheetClass.value}:${
          activeSheetId.value ? `${activeSheetId.value}:` : ''
        }${view}`
      : null
  const savedSheets = computed(() => {
    void shelfRevision.value
    return readNamedSheets().filter(
      ({ spec: savedSpec }) =>
        figureSheetClass(savedSpec) === 'clothed' || showMature.value,
    )
  })
  const imageJobId = ref<number | null>(null)
  const imageId = ref<number | null>(null)
  const meshJobId = ref<number | null>(null)
  const imageUrl = ref('')
  const meshUrl = ref('')
  const jobStatus = ref('')
  const submitting = ref(false)
  const error = ref('')
  let timer: ReturnType<typeof setTimeout> | null = null
  let version = 0
  let sheetTimer: ReturnType<typeof setTimeout> | null = null
  let sheetWatchVersion = 0
  const addingViews = ref(false)

  const submissionSpec = computed(() => ({
    ...spec,
    details: spec.variant === 'anatomy' ? '' : spec.details,
  }))
  const refusal = computed(() =>
    figureRefusal(
      submissionSpec.value,
      !!sourceImageBase64.value,
      !!fictionalArtBase64.value,
    ),
  )
  const canUseMature = computed(
    () => sheetClass.value === 'clothed' || showMature.value,
  )
  const stage = computed<Stage>(() => {
    if (meshUrl.value) return 'done'
    if (meshJobId.value) return 'mesh'
    if (imageId.value) return 'review'
    if (imageJobId.value) return 'image'
    return 'idle'
  })
  const busy = computed(
    () =>
      submitting.value ||
      addingViews.value ||
      stage.value === 'image' ||
      stage.value === 'mesh',
  )

  const canCreateReference = computed(
    () =>
      !!accountId.value &&
      !busy.value &&
      !preparingReferences.value &&
      canUseMature.value &&
      !refusal.value,
  )

  const readyAngles = computed(() => {
    void sheetSlotRevision.value
    return viewOrder.filter((view) => !!readSavedView(view)?.imageId).length
  })
  const queuedAngles = computed(() => {
    void sheetSlotRevision.value
    return viewOrder.filter((view) => {
      const item = readSavedView(view)
      return item?.imageJobId && !item.imageId
    }).length
  })
  const namedOptionsLocked = computed(
    () => !!activeSheetId.value && readyAngles.value + queuedAngles.value > 0,
  )
  const canQueueTurnaround = computed(
    () =>
      canCreateReference.value &&
      !addingViews.value &&
      readyAngles.value + queuedAngles.value < viewOrder.length &&
      (spec.variant === 'anatomy' ||
        !!sourceImageBase64.value ||
        !!readSavedView('front')?.imageId),
  )

  const expressionJob = ref<{ key: string; id: number } | null>(null)
  const expressionUrl = ref('')
  const expressionStatus = ref('')
  const expressionBusy = ref(false)
  let expressionVersion = 0
  let expressionTimer: ReturnType<typeof setTimeout> | null = null
  const expressionStorage = computed(() =>
    accountId.value && activeSheetId.value && sheetClass.value === 'clothed'
      ? `${STORAGE_KEY}:${accountId.value}:${activeSheetId.value}:expression`
      : null,
  )
  const canGenerateExpression = computed(
    () =>
      !!expressionStorage.value &&
      !!sourceImageBase64.value &&
      !preparingReferences.value &&
      !expressionBusy.value,
  )

  function stopExpression() {
    expressionVersion++
    if (expressionTimer) clearTimeout(expressionTimer)
    expressionTimer = null
    if (expressionUrl.value) URL.revokeObjectURL(expressionUrl.value)
    expressionUrl.value = ''
    expressionJob.value = null
    expressionStatus.value = ''
    expressionBusy.value = false
  }

  async function pollExpression(current: number) {
    const receipt = expressionJob.value
    const owner = accountId.value
    if (!receipt || !owner || current !== expressionVersion) return
    expressionBusy.value = true
    expressionStatus.value = 'Waiting for expression sheet…'
    try {
      const result = await performFetch<{
        job: JobView & {
          id: number
          userId: number
          payload?: {
            requestKey?: unknown
            save?: { isPublic?: boolean; isMature?: boolean }
          }
        }
      }>(`/api/art/queue/${receipt.id}`, { cache: 'no-store' })
      if (current !== expressionVersion) return
      const job = result.success ? result.data?.job : null
      if (
        !job ||
        job.id !== receipt.id ||
        job.userId !== owner ||
        job.payload?.requestKey !== receipt.key ||
        !isFigureExpressionReceipt(job.payload) ||
        job.payload.save?.isPublic !== false ||
        job.payload.save?.isMature !== false
      )
        throw new Error('The private expression receipt is unavailable.')
      if (job.status === 'PENDING' || job.status === 'RUNNING') {
        expressionTimer = setTimeout(
          () => void pollExpression(current),
          POLL_MS,
        )
        return
      }
      if (
        job.status !== 'DONE' ||
        !Number.isSafeInteger(job.artImageId) ||
        !job.artImageId ||
        job.artImageId < 1
      )
        throw new Error(
          'The expression sheet could not be generated. You can retry with your references.',
        )
      const id = job.artImageId
      const token = userStore.token || userStore.user?.token || ''
      const response = await fetch(`/api/art/image/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(60000),
      })
      const record = response.ok ? (await response.json()).data : null
      if (current !== expressionVersion) return
      if (
        record?.id !== id ||
        record.userId !== owner ||
        record.isPublic !== false ||
        record.isMature !== false
      )
        throw new Error(
          'The saved expression sheet is no longer private to this account.',
        )
      const url = await fetchFile(`/api/art/images/${id}/file`, 'image/png')
      if (current !== expressionVersion) return URL.revokeObjectURL(url)
      expressionUrl.value = url
      expressionStatus.value = ''
      expressionBusy.value = false
    } catch (cause) {
      if (current !== expressionVersion) return
      expressionBusy.value = false
      expressionStatus.value =
        cause instanceof Error
          ? cause.message
          : 'Could not display expression sheet.'
    }
  }

  function reopenExpression() {
    stopExpression()
    const key = expressionStorage.value
    if (!key || !import.meta.client) return
    try {
      const receipt = JSON.parse(window.localStorage.getItem(key) ?? 'null')
      if (
        !receipt ||
        !isFigureExpressionKey(receipt.key) ||
        !Number.isSafeInteger(receipt.id) ||
        receipt.id < 1
      )
        return
      expressionJob.value = receipt
      void pollExpression(expressionVersion)
    } catch {}
  }

  async function generateExpression() {
    const storage = expressionStorage.value
    if (!canGenerateExpression.value || !storage) return
    stopExpression()
    const current = expressionVersion
    const key = `figure-expression:${crypto.randomUUID()}`
    expressionBusy.value = true
    expressionStatus.value = 'Submitting expression sheet…'
    try {
      const result = await performFetch<{ jobId: number }>('/api/art/enqueue', {
        method: 'POST',
        body: JSON.stringify({
          figureExpression: {
            requestKey: key,
            seed: newSeed(),
            sourceImageBase64: sourceImageBase64.value,
          },
        }),
      })
      if (current !== expressionVersion) return
      const id = result.success ? result.data?.jobId : null
      if (!id || !Number.isSafeInteger(id) || id < 1)
        throw new Error(
          result.message || 'Expression request was not accepted.',
        )
      expressionJob.value = { key, id }
      try {
        window.localStorage.setItem(storage, JSON.stringify({ key, id }))
      } catch {}
      await pollExpression(current)
    } catch (cause) {
      if (current !== expressionVersion) return
      expressionBusy.value = false
      expressionStatus.value =
        cause instanceof Error
          ? cause.message
          : 'Could not submit expression sheet.'
    }
  }

  watch(expressionStorage, reopenExpression, { flush: 'sync' })

  function readNamedSheets(): NamedSheet[] {
    if (!accountId.value || !import.meta.client) return []
    try {
      const saved: unknown = JSON.parse(
        window.localStorage.getItem(namedShelfKey.value) ?? '[]',
      )
      if (!Array.isArray(saved)) return []
      return saved.filter((item): item is NamedSheet => {
        if (
          typeof item?.id !== 'string' ||
          !/^[a-f0-9-]{36}$/.test(item.id) ||
          typeof item.name !== 'string' ||
          item.name.length < 1 ||
          item.name.length > 60 ||
          !item.spec ||
          (item.spec.matchOriginalArt !== undefined &&
            typeof item.spec.matchOriginalArt !== 'boolean')
        )
          return false
        return Boolean(
          parseFigureArtDraft({
            spec: { ...item.spec, matchOriginalArt: false },
            view: 'front',
            requestKey: `figure-forge:${item.id}`,
            seed: 0,
          }),
        )
      })
    } catch {
      return []
    }
  }

  function saveShelf(rows: NamedSheet[]) {
    window.localStorage.setItem(namedShelfKey.value, JSON.stringify(rows))
    shelfRevision.value++
  }

  function selectSheet(id: string) {
    if (submitting.value || addingViews.value) return
    const row = id ? savedSheets.value.find((item) => item.id === id) : null
    if (id && !row) return
    cancelSheetExport()
    stopSheetWatch()
    clearReferenceFiles()
    activeSheetId.value = id
    Object.assign(spec, DEFAULT_FIGURE, row?.spec)
    activeView.value = 'front'
    sheetSlotRevision.value++
    try {
      window.localStorage.setItem(`${namedShelfKey.value}:selected`, id)
    } catch {
      // Rendering is still usable if the browser disables local storage.
    }
    void resume()
    watchSavedAngles()
    if (!expressionJob.value) reopenExpression()
  }

  function newNamedSheet(name: string) {
    if (!accountId.value || submitting.value || addingViews.value) return false
    const title = name.trim().slice(0, 60)
    if (!title) return false
    try {
      const existing = readNamedSheets()
      if (existing.length >= 40)
        throw new Error('This browser has reached the 40-sheet limit.')
      const row: NamedSheet = {
        id: crypto.randomUUID(),
        name: title,
        spec: { ...DEFAULT_FIGURE },
      }
      saveShelf([row, ...existing])
      selectSheet(row.id)
      return true
    } catch (reason) {
      error.value =
        reason instanceof Error
          ? reason.message
          : 'The sheet could not be saved.'
      return false
    }
  }

  function openSheets() {
    if (!accountId.value || !import.meta.client) return
    let id = ''
    try {
      const stored = window.localStorage.getItem(
        `${namedShelfKey.value}:selected`,
      )
      if (stored && savedSheets.value.some((row) => row.id === stored))
        id = stored
    } catch {
      // Fall back to the previous unnamed workspace.
    }
    selectSheet(id)
  }

  function rememberSheetOptions() {
    if (!activeSheetId.value) return
    try {
      saveShelf(
        readNamedSheets().map((row) =>
          row.id === activeSheetId.value
            ? { ...row, spec: { ...submissionSpec.value } }
            : row,
        ),
      )
    } catch {
      // Job receipts remain private even if browser storage becomes unavailable.
    }
  }

  function readSavedView(view: FigureView): SavedForge | null {
    const key = storageKey(view)
    if (!key) return null
    try {
      const saved = JSON.parse(window.localStorage.getItem(key) ?? 'null')
      return saved && typeof saved === 'object' ? saved : null
    } catch {
      return null
    }
  }

  function exportSnapshot() {
    // The revision invalidates a localStorage read after a completed/replaced slot.
    void sheetSlotRevision.value
    if (!accountId.value || !canUseMature.value || !import.meta.client)
      return null
    const entries = viewOrder.map((view) => {
      const saved = readSavedView(view)
      return { view, jobId: saved?.imageJobId, imageId: saved?.imageId }
    })
    if (
      entries.some(
        ({ jobId, imageId }) =>
          typeof jobId !== 'number' ||
          !Number.isSafeInteger(jobId) ||
          jobId < 1 ||
          typeof imageId !== 'number' ||
          !Number.isSafeInteger(imageId) ||
          imageId < 1,
      ) ||
      new Set(entries.map((entry) => entry.imageId)).size !==
        viewOrder.length ||
      new Set(entries.map((entry) => entry.jobId)).size !== viewOrder.length
    )
      return null
    return {
      accountId: accountId.value,
      classification: sheetClass.value,
      entries,
    } as const
  }

  const canExportTurnaroundSheet = computed(
    () =>
      !exportingTurnaroundSheet.value &&
      !submitting.value &&
      !!exportSnapshot(),
  )

  async function exportTurnaroundSheet(): Promise<void> {
    const snapshot = exportSnapshot()
    if (!canExportTurnaroundSheet.value || !snapshot) return
    const token = userStore.token || userStore.user?.token || ''
    if (!token) return
    const controller = new AbortController()
    sheetExport = controller
    exportingTurnaroundSheet.value = true
    error.value = ''
    const snapshotKey = JSON.stringify(snapshot)
    const assertUnchanged = () => {
      if (
        controller.signal.aborted ||
        snapshotKey !== JSON.stringify(exportSnapshot())
      )
        throw new Error('The turnaround changed. Try downloading it again.')
    }
    const settings = {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store' as const,
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
    }
    try {
      const canvas = document.createElement('canvas')
      const cellWidth = 640
      const cellHeight = 864
      canvas.width = cellWidth * 2
      canvas.height = cellHeight * 2
      const context = canvas.getContext('2d')
      if (!context) throw new Error('The local sheet renderer is unavailable.')
      context.fillStyle = '#15191d'
      context.fillRect(0, 0, canvas.width, canvas.height)
      for (const [index, entry] of snapshot.entries.entries()) {
        assertUnchanged()
        const proof = await fetch(`/api/art/queue/${entry.jobId}`, {
          ...settings,
          redirect: 'error',
        })
        if (!proof.ok) throw new Error('A finished reference is unavailable.')
        const { data } = await proof.json()
        const job = data?.job
        if (
          job?.userId === snapshot.accountId &&
          job.artImageId === entry.imageId &&
          job.status === 'DONE' &&
          typeof job.payload?.requestKey === 'string' &&
          job.payload.requestKey.startsWith('figure-forge:') &&
          !job.payload?.figureForge
        )
          throw new Error(
            `The ${entry.view} view predates sheet exports. Rerender it to include it.`,
          )
        if (
          !entry.jobId ||
          !entry.imageId ||
          !isFigureSheetView(job, {
            view: entry.view,
            jobId: entry.jobId,
            imageId: entry.imageId,
            accountId: snapshot.accountId,
            classification: snapshot.classification,
          })
        )
          throw new Error(
            'A reference is not a finished private view for this sheet.',
          )
        assertUnchanged()
        const metadata = await fetch(`/api/art/image/${entry.imageId}`, {
          ...settings,
          redirect: 'error',
        })
        if (!metadata.ok) throw new Error('A reference record is unavailable.')
        const record = (await metadata.json()).data
        if (
          record?.id !== entry.imageId ||
          record.userId !== snapshot.accountId ||
          record.isPublic !== false ||
          record.isMature !== (snapshot.classification !== 'clothed')
        )
          throw new Error(
            'The saved reference owner or visibility has changed.',
          )
        assertUnchanged()
        const response = await fetch(
          `/api/art/images/${entry.imageId}/file`,
          settings,
        )
        if (
          !response.ok ||
          !response.headers.get('content-type')?.startsWith('image/')
        )
          throw new Error('A finished reference image could not be loaded.')
        const blob = await response.blob()
        if (blob.size > 12 * 1024 * 1024)
          throw new Error(
            'A reference image exceeds the local sheet size limit.',
          )
        const bitmap = await createImageBitmap(blob)
        try {
          assertUnchanged()
          if (
            !bitmap.width ||
            !bitmap.height ||
            bitmap.width * bitmap.height > 40000000
          )
            throw new Error(
              'A reference image exceeds the local sheet dimensions.',
            )
          const x = (index % 2) * cellWidth
          const y = Math.floor(index / 2) * cellHeight
          const scale = Math.min(
            (cellWidth - 44) / bitmap.width,
            (cellHeight - 80) / bitmap.height,
          )
          const w = bitmap.width * scale
          const h = bitmap.height * scale
          context.fillStyle = '#dde0e1'
          context.fillRect(x + 16, y + 16, cellWidth - 32, cellHeight - 64)
          context.drawImage(
            bitmap,
            x + (cellWidth - w) / 2,
            y + 16 + (cellHeight - 64 - h) / 2,
            w,
            h,
          )
          context.fillStyle = '#fff'
          context.font = '24px sans-serif'
          context.textAlign = 'center'
          context.fillText(
            entry.view.slice(0, 1).toUpperCase() + entry.view.slice(1),
            x + cellWidth / 2,
            y + cellHeight - 17,
          )
        } finally {
          bitmap.close()
        }
      }
      const output = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      )
      assertUnchanged()
      if (!output) throw new Error('The PNG could not be created.')
      const url = URL.createObjectURL(output)
      try {
        const download = document.createElement('a')
        download.href = url
        const sheetName = savedSheets.value.find(
          (row) => row.id === activeSheetId.value,
        )?.name
        const fileLabel = sheetName?.replace(/[^\p{L}\p{N}]+/gu, '-')
        download.download = `${fileLabel || 'figure-turnaround'}-${snapshot.classification}.png`
        download.click()
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (reason) {
      if (!controller.signal.aborted)
        error.value =
          reason instanceof Error
            ? reason.message
            : 'The sheet could not be exported.'
    } finally {
      if (sheetExport === controller) {
        sheetExport = null
        exportingTurnaroundSheet.value = false
      }
    }
  }

  function cancelSheetExport() {
    sheetExport?.abort()
    sheetExport = null
    exportingTurnaroundSheet.value = false
  }

  function persistView(view: FigureView, saved: SavedForge) {
    const key = storageKey(view)
    if (!key) return
    try {
      window.localStorage.setItem(key, JSON.stringify(saved))
      sheetSlotRevision.value++
    } catch {
      return
    }
  }

  function persist() {
    persistView(activeView.value, {
      imageJobId: imageJobId.value,
      imageId: imageId.value,
      meshJobId: meshJobId.value,
    })
  }

  function stopSheetWatch() {
    sheetWatchVersion++
    if (sheetTimer) clearTimeout(sheetTimer)
    sheetTimer = null
  }

  function watchSavedAngles() {
    stopSheetWatch()
    const current = sheetWatchVersion
    const check = async () => {
      if (current !== sheetWatchVersion || !canUseMature.value) return
      await Promise.all(
        viewOrder
          .filter((view) => view !== activeView.value)
          .map(async (view) => {
            const saved = readSavedView(view)
            const jobId = saved?.imageJobId
            if (!saved || !jobId || saved.imageId) return
            const result = await performFetch<{ job: JobView }>(
              `/api/art/queue/${jobId}`,
              { cache: 'no-store' },
            )
            if (
              current !== sheetWatchVersion ||
              view === activeView.value ||
              readSavedView(view)?.imageJobId !== jobId
            )
              return
            const job = result.success ? result.data?.job : null
            if (
              result.status === 403 ||
              result.status === 404 ||
              job?.status === 'FAILED' ||
              job?.status === 'CANCELLED' ||
              (job?.status === 'DONE' && !job.artImageId)
            ) {
              persistView(view, { ...saved, imageJobId: null })
            } else if (job?.status === 'DONE' && job.artImageId) {
              persistView(view, { ...saved, imageId: job.artImageId })
            }
          }),
      )
      if (current === sheetWatchVersion && queuedAngles.value)
        sheetTimer = setTimeout(() => void check(), POLL_MS)
    }
    if (queuedAngles.value) sheetTimer = setTimeout(() => void check(), POLL_MS)
  }

  async function queueTurnaround() {
    if (!canQueueTurnaround.value) return
    cancelSheetExport()
    rememberSheetOptions()
    const owner = accountId.value
    const classification = sheetClass.value
    const draftId = activeSheetId.value
    const requestSpec = { ...submissionSpec.value }
    const versionBefore = version
    const stillCurrent = () =>
      accountId.value === owner &&
      sheetClass.value === classification &&
      activeSheetId.value === draftId &&
      version === versionBefore &&
      canUseMature.value
    let source = sourceImageBase64.value
    const fictional = spec.variant === 'anatomy' ? fictionalArtBase64.value : ''
    addingViews.value = true
    let problem = ''
    try {
      if (!source && requestSpec.variant === 'clothed') {
        const front = readSavedView('front')?.imageId
        if (!front) return
        const url = await fetchFile(`/api/art/images/${front}/file`, 'image/')
        try {
          source = await referenceJpeg([await (await fetch(url)).blob()])
        } finally {
          URL.revokeObjectURL(url)
        }
      }
      const seed = newSeed()
      for (const view of viewOrder) {
        if (!stillCurrent()) return
        if (readSavedView(view)?.imageJobId) continue
        const jobId = await submit('/api/art/enqueue', {
          figureForge: {
            spec: requestSpec,
            view,
            requestKey: `figure-forge:${crypto.randomUUID()}`,
            seed,
            ...(source ? { sourceImageBase64: source } : {}),
            ...(fictional ? { fictionalArtBase64: fictional } : {}),
          },
        })
        if (!stillCurrent()) return
        if (!jobId) {
          problem = error.value || 'Some angles could not be queued.'
          break
        }
        persistView(view, { imageJobId: jobId, imageId: null, meshJobId: null })
      }
    } catch (reason) {
      if (stillCurrent())
        problem =
          reason instanceof Error
            ? reason.message
            : 'Could not queue the sheet.'
    } finally {
      addingViews.value = false
    }
    if (stillCurrent()) {
      await resume()
      watchSavedAngles()
      if (problem) error.value = problem
    }
  }

  function clearReferenceFiles() {
    referenceVersion++
    preparingReferences.value = false
    referenceSources.value.forEach((url) => URL.revokeObjectURL(url))
    referenceSources.value = []
    sourceImageBase64.value = ''
    fictionalArtBase64.value = ''
  }

  async function referenceJpeg(files: Blob[]) {
    const canvas = document.createElement('canvas')
    const multi = files.length > 1
    canvas.width = 1024
    canvas.height = files.length === 2 ? 512 : 1024
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image preparation is unavailable.')
    context.fillStyle = '#ddd'
    context.fillRect(0, 0, canvas.width, canvas.height)
    for (const [index, file] of files.entries()) {
      const bitmap = await createImageBitmap(file)
      try {
        if (
          !bitmap.width ||
          !bitmap.height ||
          bitmap.width * bitmap.height > 40000000
        )
          throw new Error('Choose reference images smaller than 40 megapixels.')
        const size = multi ? 512 : 1024
        const ratio = Math.min(size / bitmap.width, size / bitmap.height)
        const width = bitmap.width * ratio
        const height = bitmap.height * ratio
        context.drawImage(
          bitmap,
          (index % 2) * size + (size - width) / 2,
          Math.floor(index / 2) * size + (size - height) / 2,
          width,
          height,
        )
      } finally {
        bitmap.close()
      }
    }
    return canvas.toDataURL('image/jpeg', 0.86)
  }

  async function setReferenceFiles(files: File[]) {
    if (submitting.value || addingViews.value || !files.length) return
    if (spec.variant === 'anatomy') {
      if (!spec.matchOriginalArt || !showMature.value) return
      clearReferenceFiles()
      const file = files[0]
      if (
        files.length !== 1 ||
        !file ||
        file.type !== 'image/png' ||
        file.size > FIGURE_ORIGINAL_ART_BYTES
      ) {
        error.value = 'Choose one unmodified approved original character PNG.'
        return
      }
      const current = ++referenceVersion
      preparingReferences.value = true
      error.value = ''
      try {
        const hash = await crypto.subtle.digest(
          'SHA-256',
          await file.arrayBuffer(),
        )
        const hex = Array.from(new Uint8Array(hash), (byte) =>
          byte.toString(16).padStart(2, '0'),
        ).join('')
        if (hex !== DEBBIE_APPROVED_ART_SHA256)
          throw new Error('not an approved illustration')
        const data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('No artwork data'))
          reader.onerror = () => reject(new Error('Could not read the artwork'))
          reader.readAsDataURL(file)
        })
        if (
          current !== referenceVersion ||
          !spec.matchOriginalArt ||
          !showMature.value
        )
          return
        fictionalArtBase64.value = data
        referenceSources.value = [URL.createObjectURL(file)]
      } catch {
        if (current === referenceVersion)
          error.value =
            'That file is not an approved original. Use the unmodified Debbie pose sheet PNG.'
      } finally {
        if (current === referenceVersion) preparingReferences.value = false
      }
      return
    }
    if (
      files.length > 4 ||
      files.some(
        (file) =>
          !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
          file.size > 12 * 1024 * 1024,
      )
    ) {
      error.value =
        'Choose up to four JPEG, PNG, or WebP images, each at most 12 MB.'
      return
    }
    const current = ++referenceVersion
    preparingReferences.value = true
    error.value = ''
    try {
      const jpeg = await referenceJpeg(files)
      if (current !== referenceVersion) return
      clearReferenceFiles()
      referenceSources.value = files.map((file) => URL.createObjectURL(file))
      sourceImageBase64.value = jpeg
    } catch {
      if (current === referenceVersion)
        error.value = 'Could not prepare those reference images.'
    } finally {
      if (current === referenceVersion) preparingReferences.value = false
    }
  }

  function releaseMesh() {
    if (meshUrl.value) URL.revokeObjectURL(meshUrl.value)
    meshUrl.value = ''
  }

  function releaseImage() {
    if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = ''
  }

  function stop() {
    version++
    if (timer) clearTimeout(timer)
    timer = null
  }

  async function fetchFile(path: string, type: string) {
    const token = userStore.token || userStore.user?.token || ''
    const response = await fetch(path, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(60000),
    })
    if (
      !response.ok ||
      !(response.headers.get('content-type') || '').startsWith(type)
    )
      throw new Error('The finished file could not be loaded.')
    return URL.createObjectURL(await response.blob())
  }

  async function showImage(current: number) {
    if (!imageId.value) return
    const url = await fetchFile(
      `/api/art/images/${imageId.value}/file`,
      'image/',
    )
    if (current !== version) return URL.revokeObjectURL(url)
    releaseImage()
    imageUrl.value = url
  }

  async function showMesh(current: number) {
    const url = await fetchFile(
      `/api/art/queue/${meshJobId.value}/mesh`,
      'model/gltf-binary',
    )
    if (current !== version) return URL.revokeObjectURL(url)
    releaseMesh()
    meshUrl.value = url
  }

  function clearJob(meshing: boolean) {
    if (meshing) meshJobId.value = null
    else imageJobId.value = null
    persist()
  }

  function schedule(current: number) {
    if (current !== version) return
    timer = setTimeout(() => void poll(current), POLL_MS)
  }

  async function poll(current: number) {
    const meshing = meshJobId.value !== null
    const jobId = meshJobId.value ?? imageJobId.value
    if (current !== version || !jobId) return
    const result = await performFetch<{ job: JobView }>(
      `/api/art/queue/${jobId}`,
      { cache: 'no-store' },
    )
    if (current !== version) return
    const job = result.success ? result.data?.job : null
    if (!job) {
      error.value = result.message || 'Could not check the job.'
      if (result.status === 404 || result.status === 403) {
        clearJob(meshing)
        return
      }
      return schedule(current)
    }
    error.value = ''
    jobStatus.value = job.status
    if (job.status === 'FAILED' || job.status === 'CANCELLED') {
      error.value = job.error || `The job was ${job.status.toLowerCase()}.`
      clearJob(meshing)
      return
    }
    if (job.status !== 'DONE') return schedule(current)
    try {
      if (meshing) await showMesh(current)
      else {
        if (!job.artImageId)
          throw new Error('The job finished without an image.')
        imageId.value = job.artImageId
        persist()
        await showImage(current)
      }
    } catch (reason) {
      if (current !== version) return
      error.value = reason instanceof Error ? reason.message : 'Loading failed.'
      clearJob(meshing)
    }
  }

  async function submit(url: string, body: unknown): Promise<number | null> {
    submitting.value = true
    error.value = ''
    try {
      const result = await performFetch<{ jobId: number }>(url, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (!result.success || !result.data?.jobId) {
        error.value = result.message || 'The request was not accepted.'
        return null
      }
      return result.data.jobId
    } finally {
      submitting.value = false
    }
  }

  function newSeed() {
    return Math.floor(Math.random() * MAX_SEED)
  }

  async function createReference() {
    if (!canCreateReference.value || addingViews.value) return
    cancelSheetExport()
    rememberSheetOptions()
    stop()
    const current = version
    const seed = newSeed()
    let source = sourceImageBase64.value
    const fictional = spec.variant === 'anatomy' ? fictionalArtBase64.value : ''
    // A reviewed front view gives text-only characters an identity anchor.
    if (!source && spec.variant === 'clothed' && activeView.value !== 'front') {
      submitting.value = true
      try {
        const front = readSavedView('front')
        if (!front?.imageId)
          throw new Error('Generate and review the front view first.')
        const url = await fetchFile(
          `/api/art/images/${front.imageId}/file`,
          'image/',
        )
        try {
          source = await referenceJpeg([await (await fetch(url)).blob()])
        } finally {
          URL.revokeObjectURL(url)
        }
      } catch (reason) {
        if (current === version)
          error.value =
            reason instanceof Error
              ? reason.message
              : 'Could not load the front view.'
        return
      } finally {
        submitting.value = false
      }
    }
    if (current !== version) return
    const jobId = await submit('/api/art/enqueue', {
      figureForge: {
        spec: submissionSpec.value,
        view: activeView.value,
        requestKey: `figure-forge:${crypto.randomUUID()}`,
        seed,
        ...(source ? { sourceImageBase64: source } : {}),
        ...(fictional ? { fictionalArtBase64: fictional } : {}),
      },
    })
    if (!jobId || current !== version) return
    releaseImage()
    releaseMesh()
    imageId.value = null
    meshJobId.value = null
    imageJobId.value = jobId
    jobStatus.value = 'PENDING'
    persist()
    schedule(current)
  }

  async function createMesh() {
    if (busy.value || !canUseMature.value || !imageId.value || !imageUrl.value)
      return
    stop()
    const current = version
    const jobId = await submit('/api/chat-threads/mesh', {
      requestKey: `chat-mesh:${crypto.randomUUID()}`,
      referenceArtImageId: imageId.value,
      profile: profile.value,
    })
    if (!jobId || current !== version) return
    releaseMesh()
    meshJobId.value = jobId
    jobStatus.value = 'PENDING'
    persist()
    schedule(current)
  }

  async function resume() {
    stop()
    const current = version
    releaseImage()
    releaseMesh()
    imageJobId.value = null
    imageId.value = null
    meshJobId.value = null
    jobStatus.value = ''
    error.value = ''
    if (!storageKey() || !canUseMature.value) return
    try {
      const raw = window.localStorage.getItem(storageKey()!)
      if (raw) {
        const saved = JSON.parse(raw) as Partial<SavedForge>
        imageJobId.value = saved.imageJobId ?? null
        imageId.value = saved.imageId ?? null
        meshJobId.value = saved.meshJobId ?? null
      }
      if (imageId.value) await showImage(current)
    } catch {
      if (current === version)
        error.value = 'The last figure could not be reloaded.'
    }
    if (meshJobId.value || (imageJobId.value && !imageId.value))
      await poll(current)
  }

  function setActiveView(view: FigureView) {
    if (viewOrder.includes(view) && !submitting.value && !addingViews.value)
      activeView.value = view
  }

  watch(
    activeView,
    () => {
      if (import.meta.client) void resume()
    },
    { flush: 'sync' },
  )
  watch(
    [accountId, sheetClass, showMature],
    ([account], [priorAccount]) => {
      cancelSheetExport()
      if (account !== priorAccount || spec.variant === 'anatomy')
        clearReferenceFiles()
      if (import.meta.client) {
        if (account !== priorAccount) {
          stopSheetWatch()
          // Defer until an in-flight submission releases its UI lock.
          activeSheetId.value = ''
          void resume()
          openSheets()
        } else {
          if (
            activeSheetId.value &&
            !savedSheets.value.some((row) => row.id === activeSheetId.value)
          ) {
            activeSheetId.value = ''
            sheetSlotRevision.value++
          }
          void resume()
          watchSavedAngles()
        }
      }
    },
    { flush: 'sync' },
  )

  function close() {
    stopExpression()
    cancelSheetExport()
    stopSheetWatch()
    clearReferenceFiles()
    stop()
    releaseImage()
    releaseMesh()
  }

  return {
    canGenerateExpression,
    expressionStatus,
    expressionUrl,
    generateExpression,
    spec,
    profile,
    imageId,
    meshJobId,
    imageUrl,
    meshUrl,
    jobStatus,
    submitting,
    error,
    refusal,
    canUseMature,
    showMature,
    canCreateReference,
    canExportTurnaroundSheet,
    exportingTurnaroundSheet,
    exportTurnaroundSheet,
    activeSheetId,
    savedSheets,
    selectSheet,
    newNamedSheet,
    openSheets,
    namedOptionsLocked,
    readyAngles,
    queuedAngles,
    addingViews,
    canQueueTurnaround,
    queueTurnaround,
    activeView,
    viewOrder,
    setActiveView,
    referenceSources,
    preparingReferences,
    setReferenceFiles,
    clearReferenceFiles,
    stage,
    busy,
    createReference,
    createMesh,
    resume,
    close,
  }
})
