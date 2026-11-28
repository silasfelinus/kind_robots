// /stores/loraTrainingStore.ts
//
// Admin > LoRA Studio. Owns every LoRA Studio API call: the site LoRA list,
// images/lora/ folders and uploads, the draft being edited, submit / cancel /
// retrain / samples / adopt, and polling while a training runs on the render
// box (kr-lora-train).
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import {
  DEFAULT_LORA_SAMPLE_STYLE_KEYS,
  defaultLoraTrainingSettings,
  estimateLoraTrainingSeconds,
  estimateLoraTrainingSteps,
  LORA_TRAINING_EDITABLE_STATUSES,
  LORA_TRAINING_MIN_IMAGES,
  normalizeLoraFolderName,
  normalizeLoraTrainingSettings,
  normalizeLoraTrigger,
  type LoraSampleJob,
  type LoraSamplePlan,
  type LoraTrainingArchitecture,
  type LoraTrainingImage,
  type LoraTrainingKind,
  type LoraTrainingProgress,
  type LoraTrainingSettings,
  type LoraTrainingStatus,
} from '@/utils/loraTraining'

export type LoraStudioResource = {
  id: number
  name: string
  customLabel: string | null
  localPath: string | null
  imagePath: string | null
  previewImageUrl: string | null
  isActive?: boolean
  isMature: boolean
  isPublic: boolean
  generation: string | null
  defaultTrigger?: string | null
  triggerWords?: string | null
  loraCategory?: string | null
  trainingId?: number | null
}

export type LoraStudioTraining = {
  id: number
  createdAt: string
  updatedAt: string | null
  status: LoraTrainingStatus
  source: string
  name: string
  trigger: string
  version: number
  outputName: string
  classWord: string
  kind: LoraTrainingKind
  identityTags: string
  folder: string | null
  architecture: LoraTrainingArchitecture
  baseModel: string
  settings: LoraTrainingSettings
  images: LoraTrainingImage[]
  samplePlan: LoraSamplePlan
  sampleJobs: LoraSampleJob[]
  progress: LoraTrainingProgress | null
  logTail: string | null
  error: string | null
  notes: string
  isMature: boolean
  priority: number
  attempts: number
  claimedBy: string | null
  startedAt: string | null
  finishedAt: string | null
  outputFile: string | null
  resourceId: number | null
  sourceTrainingId: number | null
  estimatedSteps: number
  estimatedSeconds: number
  resource?: LoraStudioResource | null
}

export type LoraStudioFolder = {
  folder: string
  imageCount: number
  coverUrl: string | null
  modifiedAt: string | null
  trainingIds: number[]
}

export type LoraStudioFolderImage = {
  file: string
  url: string
  bytes: number
  modifiedAt: string
  caption: string
}

export type LoraStudioSample = LoraSampleJob & {
  status: string
  artImageId: number | null
  imageUrl: string | null
  jobError: string | null
}

export type LoraStudioBaseModel = {
  id: number
  label: string
  localPath: string
  architecture: LoraTrainingArchitecture
  isMature: boolean
}

export type LoraStudioDraft = {
  id: number | null
  name: string
  trigger: string
  classWord: string
  kind: LoraTrainingKind
  identityTags: string
  folder: string
  architecture: LoraTrainingArchitecture
  baseModel: string
  settings: LoraTrainingSettings
  selected: Record<string, boolean>
  captions: Record<string, string>
  samplePlan: LoraSamplePlan
  notes: string
  isMature: boolean
  priority: number
}

type ListPayload = {
  trainings: LoraStudioTraining[]
  folders: LoraStudioFolder[]
  queue: { paused: boolean; pausedBy: string | null; note: string | null }
}

type DetailPayload = {
  training: LoraStudioTraining
  folderImages: LoraStudioFolderImage[]
  samples: LoraStudioSample[]
  resource: LoraStudioResource | null
  versions: Array<{
    id: number
    version: number
    status: string
    resourceId: number | null
  }>
}

export type LoraStudioView = 'library' | 'editor' | 'detail'

const POLL_MS = 15_000
const DEFAULT_BASE_MODEL = 'Illustrious/arthemyWesternArt_v30.safetensors'

function emptyDraft(folder = ''): LoraStudioDraft {
  const trigger = normalizeLoraTrigger(folder)
  return {
    id: null,
    name: folder,
    trigger,
    classWord: '',
    kind: 'CHARACTER',
    identityTags: '',
    folder,
    architecture: 'SDXL',
    baseModel: DEFAULT_BASE_MODEL,
    settings: defaultLoraTrainingSettings('SDXL', 'CHARACTER'),
    selected: {},
    captions: {},
    samplePlan: {
      styles: [...DEFAULT_LORA_SAMPLE_STYLE_KEYS],
      strength: 0.8,
      imagesPerStyle: 1,
      checkpoints: [],
    },
    notes: '',
    isMature: false,
    priority: 0,
  }
}

export const useLoraTrainingStore = defineStore('loraTrainingStore', () => {
  const trainings = ref<LoraStudioTraining[]>([])
  const folders = ref<LoraStudioFolder[]>([])
  const queue = ref<ListPayload['queue']>({
    paused: false,
    pausedBy: null,
    note: null,
  })
  const baseModels = ref<LoraStudioBaseModel[]>([])
  const view = ref<LoraStudioView>('library')
  const detail = ref<DetailPayload | null>(null)
  const draft = ref<LoraStudioDraft>(emptyDraft())
  const folderImages = ref<LoraStudioFolderImage[]>([])
  const adoptResults = ref<LoraStudioResource[]>([])

  const loading = ref(false)
  const saving = ref(false)
  const uploading = ref(false)
  const message = ref('')
  const error = ref('')
  let pollTimer: ReturnType<typeof setTimeout> | null = null

  const activeTrainings = computed(() =>
    trainings.value.filter(
      (row) => row.status === 'PENDING' || row.status === 'TRAINING',
    ),
  )
  const siteLoras = computed(() =>
    trainings.value.filter((row) => row.status === 'DONE'),
  )
  const drafts = computed(() =>
    trainings.value.filter(
      (row) =>
        row.status === 'DRAFT' ||
        row.status === 'FAILED' ||
        row.status === 'CANCELLED',
    ),
  )
  const newFolders = computed(() =>
    folders.value.filter((folder) => folder.trainingIds.length === 0),
  )

  const selectedImages = computed<LoraTrainingImage[]>(() =>
    folderImages.value
      .filter((image) => draft.value.selected[image.file])
      .map((image) => ({
        file: image.file,
        caption: (draft.value.captions[image.file] ?? image.caption).trim(),
      })),
  )
  const draftSettings = computed(() =>
    normalizeLoraTrainingSettings(
      draft.value.settings,
      draft.value.architecture,
      draft.value.kind,
    ),
  )
  const draftSteps = computed(() =>
    estimateLoraTrainingSteps(selectedImages.value.length, draftSettings.value),
  )
  const draftSeconds = computed(() =>
    estimateLoraTrainingSeconds(
      draft.value.architecture,
      selectedImages.value.length,
      draftSettings.value,
    ),
  )
  const draftProblems = computed(() => {
    const problems: string[] = []
    if (!/^[a-z][a-z0-9_]{2,47}$/.test(draft.value.trigger)) {
      problems.push('Trigger word: 3-48 lowercase letters, digits or _.')
    }
    if (!draft.value.folder) problems.push('Pick or create an images folder.')
    if (!draft.value.baseModel) problems.push('Pick a base model.')
    if (selectedImages.value.length < LORA_TRAINING_MIN_IMAGES) {
      problems.push(
        `Select at least ${LORA_TRAINING_MIN_IMAGES} images (${selectedImages.value.length} now).`,
      )
    }
    return problems
  })
  const draftEditable = computed(() => {
    if (!draft.value.id) return true
    const row = trainings.value.find((item) => item.id === draft.value.id)
    return !row || LORA_TRAINING_EDITABLE_STATUSES.includes(row.status)
  })
  const baseModelsForDraft = computed(() =>
    baseModels.value.filter(
      (model) => model.architecture === draft.value.architecture,
    ),
  )

  function setMessage(text: string) {
    message.value = text
    error.value = ''
  }

  function setError(text: string) {
    error.value = text
    message.value = ''
  }

  async function fetchAll(): Promise<boolean> {
    loading.value = true
    try {
      const response = await performFetch<ListPayload>('/api/lora/training')
      if (!response.success || !response.data) {
        setError(response.message || 'Failed to load LoRA Studio.')
        return false
      }
      trainings.value = response.data.trainings
      folders.value = response.data.folders
      queue.value = response.data.queue
      schedulePoll()
      return true
    } finally {
      loading.value = false
    }
  }

  async function fetchBaseModels(): Promise<void> {
    if (baseModels.value.length) return
    const response = await performFetch<{ models: LoraStudioBaseModel[] }>(
      '/api/lora/training/base-models',
    )
    if (response.success && response.data) {
      baseModels.value = response.data.models
    }
  }

  function schedulePoll() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
    if (!import.meta.client) return
    const running =
      activeTrainings.value.length > 0 ||
      (detail.value?.samples ?? []).some(
        (sample) => sample.status === 'PENDING' || sample.status === 'RUNNING',
      )
    if (!running) return
    pollTimer = setTimeout(async () => {
      await fetchAll()
      if (view.value === 'detail' && detail.value) {
        await openTraining(detail.value.training.id, false)
      }
    }, POLL_MS)
  }

  function stopPolling() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  async function loadFolderImages(folder: string): Promise<boolean> {
    if (!folder) {
      folderImages.value = []
      return true
    }
    const response = await performFetch<{
      images: LoraStudioFolderImage[]
    }>(`/api/lora/training/folders/${encodeURIComponent(folder)}`)
    if (!response.success || !response.data) {
      setError(response.message || 'Failed to read the folder.')
      return false
    }
    folderImages.value = response.data.images
    return true
  }

  async function startFromFolder(folder: string) {
    await fetchBaseModels()
    draft.value = emptyDraft(folder)
    await loadFolderImages(folder)
    draft.value.selected = Object.fromEntries(
      folderImages.value.map((image) => [image.file, true]),
    )
    view.value = 'editor'
  }

  async function startBlank() {
    await fetchBaseModels()
    draft.value = emptyDraft()
    folderImages.value = []
    view.value = 'editor'
  }

  async function editTraining(row: LoraStudioTraining) {
    await fetchBaseModels()
    draft.value = {
      id: row.id,
      name: row.name,
      trigger: row.trigger,
      classWord: row.classWord,
      kind: row.kind,
      identityTags: row.identityTags,
      folder: row.folder ?? '',
      architecture: row.architecture,
      baseModel: row.baseModel,
      settings: { ...row.settings },
      selected: Object.fromEntries(
        row.images.map((image) => [image.file, true]),
      ),
      captions: Object.fromEntries(
        row.images.map((image) => [image.file, image.caption]),
      ),
      samplePlan: { ...row.samplePlan },
      notes: row.notes,
      isMature: row.isMature,
      priority: row.priority,
    }
    await loadFolderImages(draft.value.folder)
    view.value = 'editor'
  }

  async function openTraining(id: number, switchView = true): Promise<boolean> {
    const response = await performFetch<DetailPayload>(
      `/api/lora/training/${id}`,
    )
    if (!response.success || !response.data) {
      setError(response.message || 'Failed to load the LoRA.')
      return false
    }
    detail.value = response.data
    if (switchView) view.value = 'detail'
    schedulePoll()
    return true
  }

  function backToLibrary() {
    view.value = 'library'
    detail.value = null
    void fetchAll()
  }

  function setArchitecture(architecture: LoraTrainingArchitecture) {
    draft.value.architecture = architecture
    draft.value.settings = defaultLoraTrainingSettings(
      architecture,
      draft.value.kind,
    )
    const current = baseModels.value.find(
      (model) => model.localPath === draft.value.baseModel,
    )
    if (!current || current.architecture !== architecture) {
      draft.value.baseModel =
        baseModels.value.find((model) => model.architecture === architecture)
          ?.localPath ?? ''
    }
  }

  function setKind(kind: LoraTrainingKind) {
    draft.value.kind = kind
    draft.value.settings = defaultLoraTrainingSettings(
      draft.value.architecture,
      kind,
    )
  }

  function resetSettings() {
    draft.value.settings = defaultLoraTrainingSettings(
      draft.value.architecture,
      draft.value.kind,
    )
  }

  function toggleImage(file: string) {
    draft.value.selected = {
      ...draft.value.selected,
      [file]: !draft.value.selected[file],
    }
  }

  function selectAllImages(selected: boolean) {
    draft.value.selected = Object.fromEntries(
      folderImages.value.map((image) => [image.file, selected]),
    )
  }

  function setCaption(file: string, caption: string) {
    draft.value.captions = { ...draft.value.captions, [file]: caption }
  }

  async function chooseFolder(folder: string) {
    draft.value.folder = folder
    if (!draft.value.trigger) draft.value.trigger = normalizeLoraTrigger(folder)
    if (!draft.value.name) draft.value.name = folder
    await loadFolderImages(folder)
    draft.value.selected = Object.fromEntries(
      folderImages.value.map((image) => [image.file, true]),
    )
  }

  async function createFolder(name: string): Promise<boolean> {
    const folder = normalizeLoraFolderName(name)
    const response = await performFetch<{ folder: string }>(
      '/api/lora/training/folders',
      { method: 'POST', body: JSON.stringify({ folder }) },
    )
    if (!response.success || !response.data) {
      setError(response.message || 'Failed to create the folder.')
      return false
    }
    await fetchAll()
    await chooseFolder(response.data.folder)
    setMessage(response.message)
    return true
  }

  async function uploadImages(files: File[]): Promise<boolean> {
    const folder = draft.value.folder
    if (!folder) {
      setError('Pick or create a folder before uploading.')
      return false
    }
    if (!files.length) return false
    uploading.value = true
    try {
      const form = new FormData()
      for (const file of files) form.append('files', file, file.name)
      const response = await performFetch<{
        saved: string[]
        images: LoraStudioFolderImage[]
      }>(
        `/api/lora/training/folders/${encodeURIComponent(folder)}/upload`,
        { method: 'POST', body: form },
        0,
        180_000,
      )
      if (!response.success || !response.data) {
        setError(response.message || 'Upload failed.')
        return false
      }
      folderImages.value = response.data.images
      const selected = { ...draft.value.selected }
      for (const file of response.data.saved) selected[file] = true
      draft.value.selected = selected
      setMessage(response.message)
      return true
    } finally {
      uploading.value = false
    }
  }

  function draftBody(submit: boolean) {
    return {
      name: draft.value.name,
      trigger: draft.value.trigger,
      classWord: draft.value.classWord,
      kind: draft.value.kind,
      identityTags: draft.value.identityTags,
      folder: draft.value.folder || null,
      architecture: draft.value.architecture,
      baseModel: draft.value.baseModel,
      settings: draftSettings.value,
      images: selectedImages.value,
      samplePlan: draft.value.samplePlan,
      notes: draft.value.notes,
      isMature: draft.value.isMature,
      priority: draft.value.priority,
      submit,
    }
  }

  async function saveDraft(submit = false): Promise<boolean> {
    saving.value = true
    try {
      const id = draft.value.id
      const body = draftBody(submit)
      const response = id
        ? await performFetch<{ training: LoraStudioTraining }>(
            `/api/lora/training/${id}`,
            {
              method: 'PATCH',
              body: JSON.stringify({
                ...body,
                trigger: undefined,
                submit: undefined,
              }),
            },
          )
        : await performFetch<{ training: LoraStudioTraining }>(
            '/api/lora/training',
            { method: 'POST', body: JSON.stringify(body) },
          )
      if (!response.success || !response.data) {
        setError(response.message || 'Failed to save.')
        return false
      }
      draft.value.id = response.data.training.id
      if (id && submit) {
        return await submitTraining(id)
      }
      setMessage(response.message)
      await fetchAll()
      if (submit) await openTraining(response.data.training.id)
      return true
    } finally {
      saving.value = false
    }
  }

  async function submitTraining(id: number): Promise<boolean> {
    const response = await performFetch<{ training: LoraStudioTraining }>(
      `/api/lora/training/${id}/submit`,
      { method: 'POST' },
    )
    if (!response.success) {
      setError(response.message || 'Failed to submit.')
      return false
    }
    setMessage(response.message)
    await fetchAll()
    await openTraining(id)
    return true
  }

  async function cancelTraining(id: number): Promise<boolean> {
    const response = await performFetch<{ status: string }>(
      `/api/lora/training/${id}`,
      { method: 'DELETE' },
    )
    if (!response.success) {
      setError(response.message || 'Failed to cancel.')
      return false
    }
    setMessage(response.message)
    await fetchAll()
    if (response.data?.status === 'DELETED') {
      view.value = 'library'
      detail.value = null
    } else if (detail.value?.training.id === id) {
      await openTraining(id, false)
    }
    return true
  }

  async function retrain(id: number): Promise<boolean> {
    const response = await performFetch<{ training: LoraStudioTraining }>(
      `/api/lora/training/${id}/retrain`,
      { method: 'POST' },
    )
    if (!response.success || !response.data) {
      setError(response.message || 'Failed to start a retrain.')
      return false
    }
    setMessage(response.message)
    await fetchAll()
    await editTraining(response.data.training)
    return true
  }

  async function queueSamples(
    id: number,
    plan: Partial<LoraSamplePlan>,
  ): Promise<boolean> {
    saving.value = true
    try {
      const response = await performFetch<{ jobs: LoraSampleJob[] }>(
        `/api/lora/training/${id}/samples`,
        { method: 'POST', body: JSON.stringify(plan) },
        0,
        120_000,
      )
      if (!response.success) {
        setError(response.message || 'Failed to queue samples.')
        return false
      }
      setMessage(response.message)
      await openTraining(id, false)
      return true
    } finally {
      saving.value = false
    }
  }

  async function updateDetails(
    id: number,
    patch: {
      name?: string
      notes?: string
      isMature?: boolean
      priority?: number
      samplePlan?: LoraSamplePlan
    },
  ): Promise<boolean> {
    const response = await performFetch<{ training: LoraStudioTraining }>(
      `/api/lora/training/${id}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    )
    if (!response.success) {
      setError(response.message || 'Failed to save.')
      return false
    }
    setMessage(response.message)
    await openTraining(id, false)
    return true
  }

  async function searchAdoptable(search: string): Promise<void> {
    const response = await performFetch<{ resources: LoraStudioResource[] }>(
      `/api/lora/training/lora-resources?search=${encodeURIComponent(search)}`,
    )
    adoptResults.value =
      response.success && response.data ? response.data.resources : []
  }

  async function adopt(input: {
    resourceId: number
    trigger?: string
    kind?: LoraTrainingKind
    classWord?: string
    baseModel?: string
  }): Promise<boolean> {
    const response = await performFetch<{ training: LoraStudioTraining }>(
      '/api/lora/training/adopt',
      { method: 'POST', body: JSON.stringify(input) },
    )
    if (!response.success || !response.data) {
      setError(response.message || 'Failed to adopt the LoRA.')
      return false
    }
    setMessage(response.message)
    await fetchAll()
    await openTraining(response.data.training.id)
    return true
  }

  return {
    trainings,
    folders,
    queue,
    baseModels,
    view,
    detail,
    draft,
    folderImages,
    adoptResults,
    loading,
    saving,
    uploading,
    message,
    error,
    activeTrainings,
    siteLoras,
    drafts,
    newFolders,
    selectedImages,
    draftSettings,
    draftSteps,
    draftSeconds,
    draftProblems,
    draftEditable,
    baseModelsForDraft,
    fetchAll,
    fetchBaseModels,
    stopPolling,
    startFromFolder,
    startBlank,
    editTraining,
    openTraining,
    backToLibrary,
    setArchitecture,
    setKind,
    resetSettings,
    toggleImage,
    selectAllImages,
    setCaption,
    chooseFolder,
    createFolder,
    uploadImages,
    saveDraft,
    submitTraining,
    cancelTraining,
    retrain,
    queueSamples,
    updateDetails,
    searchAdoptable,
    adopt,
    clearMessages: () => {
      message.value = ''
      error.value = ''
    },
  }
})
