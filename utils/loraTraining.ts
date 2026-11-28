// Shared LoRA Studio rules: what a training request may ask the render box for,
// how its captions and sample prompts are built, and how long a run should take.
// The kr-lora-train agent (conductor ops/home-server/lora_train_agent.py) reads
// the settings this module produces; keep the field names in step with it.

export const LORA_TRAINING_STATUSES = [
  'DRAFT',
  'PENDING',
  'TRAINING',
  'DONE',
  'FAILED',
  'CANCELLED',
] as const

export type LoraTrainingStatus = (typeof LORA_TRAINING_STATUSES)[number]

export const LORA_TRAINING_ACTIVE_STATUSES: LoraTrainingStatus[] = [
  'PENDING',
  'TRAINING',
]

export const LORA_TRAINING_EDITABLE_STATUSES: LoraTrainingStatus[] = [
  'DRAFT',
  'FAILED',
  'CANCELLED',
]

export const LORA_TRAINING_ARCHITECTURES = ['SDXL', 'SD15', 'FLUX'] as const

export type LoraTrainingArchitecture =
  (typeof LORA_TRAINING_ARCHITECTURES)[number]

export const LORA_TRAINING_KINDS = [
  'CHARACTER',
  'STYLE',
  'CONCEPT',
  'OBJECT',
  'CLOTHING',
  'CREATURE',
  'SETTING',
] as const

export type LoraTrainingKind = (typeof LORA_TRAINING_KINDS)[number]

export const LORA_TRAINING_OPTIMIZERS = [
  'AdamW8bit',
  'AdamW',
  'Adafactor',
  'Prodigy',
] as const

export type LoraTrainingOptimizer = (typeof LORA_TRAINING_OPTIMIZERS)[number]

export const LORA_TRAINING_SCHEDULERS = [
  'constant',
  'constant_with_warmup',
  'cosine',
  'cosine_with_restarts',
] as const

export type LoraTrainingScheduler = (typeof LORA_TRAINING_SCHEDULERS)[number]

export const LORA_TRAINING_IMAGE_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
] as const

export const LORA_TRAINING_MIN_IMAGES = 5
export const LORA_TRAINING_MAX_IMAGES = 200
export const LORA_TRAINING_FOLDER_PREFIX = 'lora'

export type LoraTrainingSettings = {
  epochs: number
  repeats: number
  networkDim: number
  networkAlpha: number
  learningRate: number
  textEncoderLearningRate: number
  resolution: number
  batchSize: number
  optimizer: LoraTrainingOptimizer
  lrScheduler: LoraTrainingScheduler
  saveEveryNEpochs: number
  flipAugment: boolean
  shuffleCaption: boolean
  keepTokens: number
  noiseOffset: number
  minSnrGamma: number
  seed: number
}

export type LoraTrainingImage = {
  file: string
  caption: string
}

export type LoraSampleStyle = {
  key: string
  label: string
  style: string
  scene: string
  styleSubject: string
}

export type LoraSamplePlan = {
  styles: string[]
  strength: number
  imagesPerStyle: number
  checkpoints: string[]
}

export type LoraSampleJob = {
  styleKey: string
  styleLabel: string
  checkpoint: string | null
  engine: string
  jobId: number | null
  error?: string | null
}

export type LoraTrainingProgress = {
  phase: string
  step?: number | null
  totalSteps?: number | null
  epoch?: number | null
  totalEpochs?: number | null
  loss?: number | null
  secondsPerStep?: number | null
  message?: string | null
  at?: string | null
}

const BASE_DEFAULTS: LoraTrainingSettings = {
  epochs: 10,
  repeats: 10,
  networkDim: 16,
  networkAlpha: 8,
  learningRate: 0.0001,
  textEncoderLearningRate: 0,
  resolution: 1024,
  batchSize: 1,
  optimizer: 'AdamW8bit',
  lrScheduler: 'cosine',
  saveEveryNEpochs: 2,
  flipAugment: false,
  shuffleCaption: false,
  keepTokens: 1,
  noiseOffset: 0,
  minSnrGamma: 5,
  seed: 42,
}

export function defaultLoraTrainingSettings(
  architecture: LoraTrainingArchitecture = 'SDXL',
  kind: LoraTrainingKind = 'CHARACTER',
): LoraTrainingSettings {
  const settings = { ...BASE_DEFAULTS }
  if (architecture === 'SD15') {
    settings.resolution = 512
    settings.networkDim = 32
    settings.networkAlpha = 16
    settings.textEncoderLearningRate = 0.00005
  }
  if (architecture === 'FLUX') {
    settings.networkDim = 16
    settings.networkAlpha = 16
    settings.epochs = 8
    settings.minSnrGamma = 0
  }
  if (kind === 'STYLE') {
    settings.flipAugment = true
    settings.shuffleCaption = true
    settings.networkDim = Math.max(settings.networkDim, 32)
    settings.networkAlpha = Math.max(settings.networkAlpha, 16)
  }
  return settings
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
  integer = true,
): number {
  const parsed = typeof value === 'string' ? Number(value) : value
  if (typeof parsed !== 'number' || !Number.isFinite(parsed)) return fallback
  const bounded = Math.min(max, Math.max(min, parsed))
  return integer ? Math.round(bounded) : bounded
}

function pick<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

export function normalizeLoraTrainingSettings(
  input: unknown,
  architecture: LoraTrainingArchitecture = 'SDXL',
  kind: LoraTrainingKind = 'CHARACTER',
): LoraTrainingSettings {
  const defaults = defaultLoraTrainingSettings(architecture, kind)
  const raw =
    input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  const resolution = clampNumber(raw.resolution, 512, 1536, defaults.resolution)
  const networkDim = clampNumber(raw.networkDim, 2, 128, defaults.networkDim)

  return {
    epochs: clampNumber(raw.epochs, 1, 40, defaults.epochs),
    repeats: clampNumber(raw.repeats, 1, 50, defaults.repeats),
    networkDim,
    networkAlpha: clampNumber(
      raw.networkAlpha,
      1,
      networkDim,
      Math.min(defaults.networkAlpha, networkDim),
    ),
    learningRate: clampNumber(
      raw.learningRate,
      0.000001,
      0.01,
      defaults.learningRate,
      false,
    ),
    textEncoderLearningRate:
      architecture === 'FLUX'
        ? 0
        : clampNumber(
            raw.textEncoderLearningRate,
            0,
            0.001,
            defaults.textEncoderLearningRate,
            false,
          ),
    resolution: Math.round(resolution / 64) * 64,
    batchSize: clampNumber(raw.batchSize, 1, 4, defaults.batchSize),
    optimizer: pick(
      raw.optimizer,
      LORA_TRAINING_OPTIMIZERS,
      defaults.optimizer,
    ),
    lrScheduler: pick(
      raw.lrScheduler,
      LORA_TRAINING_SCHEDULERS,
      defaults.lrScheduler,
    ),
    saveEveryNEpochs: clampNumber(
      raw.saveEveryNEpochs,
      1,
      40,
      defaults.saveEveryNEpochs,
    ),
    flipAugment:
      typeof raw.flipAugment === 'boolean'
        ? raw.flipAugment
        : defaults.flipAugment,
    shuffleCaption:
      typeof raw.shuffleCaption === 'boolean'
        ? raw.shuffleCaption
        : defaults.shuffleCaption,
    keepTokens: clampNumber(raw.keepTokens, 0, 8, defaults.keepTokens),
    noiseOffset: clampNumber(
      raw.noiseOffset,
      0,
      0.2,
      defaults.noiseOffset,
      false,
    ),
    minSnrGamma: clampNumber(
      raw.minSnrGamma,
      0,
      20,
      defaults.minSnrGamma,
      false,
    ),
    seed: clampNumber(raw.seed, 0, 2_147_483_647, defaults.seed),
  }
}

export function normalizeLoraTrainingArchitecture(
  value: unknown,
): LoraTrainingArchitecture {
  const upper = String(value ?? '').toUpperCase()
  return pick(upper, LORA_TRAINING_ARCHITECTURES, 'SDXL')
}

export function normalizeLoraTrainingKind(value: unknown): LoraTrainingKind {
  const upper = String(value ?? '').toUpperCase()
  return pick(upper, LORA_TRAINING_KINDS, 'CHARACTER')
}

const TRIGGER_PATTERN = /^[a-z][a-z0-9_]{2,47}$/

export function normalizeLoraTrigger(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 48)
}

export function isValidLoraTrigger(value: unknown): boolean {
  return typeof value === 'string' && TRIGGER_PATTERN.test(value)
}

const FOLDER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/

export function isValidLoraFolderName(value: unknown): value is string {
  return typeof value === 'string' && FOLDER_PATTERN.test(value)
}

export function normalizeLoraFolderName(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/[\s.]+/g, '-')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .replace(/^[-_]+/, '')
    .slice(0, 80)
}

export function isLoraTrainingImageFile(name: unknown): name is string {
  if (typeof name !== 'string' || !name || name.startsWith('.')) return false
  if (name.includes('/') || name.includes('\\') || name.includes('..')) {
    return false
  }
  const lower = name.toLowerCase()
  return LORA_TRAINING_IMAGE_EXTENSIONS.some((extension) =>
    lower.endsWith(extension),
  )
}

export function captionSidecarName(file: string): string {
  const dot = file.lastIndexOf('.')
  return `${dot > 0 ? file.slice(0, dot) : file}.txt`
}

function splitTags(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
}

export function buildLoraCaption(
  trigger: string,
  classWord: string,
  identityTags: string,
  imageCaption: string,
): string {
  const seen = new Set<string>()
  const parts: string[] = []
  for (const part of [
    trigger,
    classWord,
    ...splitTags(identityTags),
    ...splitTags(imageCaption),
  ]) {
    const clean = part.trim()
    const key = clean.toLowerCase()
    if (!clean || seen.has(key)) continue
    seen.add(key)
    parts.push(clean)
  }
  return parts.join(', ')
}

export function normalizeLoraTrainingImages(
  input: unknown,
): LoraTrainingImage[] {
  if (!Array.isArray(input)) return []
  const seen = new Set<string>()
  const images: LoraTrainingImage[] = []
  for (const entry of input) {
    const record: Record<string, unknown> =
      entry && typeof entry === 'object'
        ? (entry as Record<string, unknown>)
        : { file: entry }
    const file = typeof record.file === 'string' ? record.file.trim() : ''
    if (!isLoraTrainingImageFile(file) || seen.has(file)) continue
    seen.add(file)
    images.push({
      file,
      caption:
        typeof record.caption === 'string'
          ? record.caption.replace(/\s+/g, ' ').trim().slice(0, 1000)
          : '',
    })
    if (images.length >= LORA_TRAINING_MAX_IMAGES) break
  }
  return images
}

export function estimateLoraTrainingSteps(
  imageCount: number,
  settings: Pick<LoraTrainingSettings, 'epochs' | 'repeats' | 'batchSize'>,
): number {
  if (imageCount <= 0) return 0
  return (
    Math.ceil(
      (imageCount * settings.repeats) / Math.max(1, settings.batchSize),
    ) * settings.epochs
  )
}

const SECONDS_PER_STEP: Record<LoraTrainingArchitecture, number> = {
  SDXL: 2.1,
  SD15: 0.8,
  FLUX: 6,
}

export function estimateLoraTrainingSeconds(
  architecture: LoraTrainingArchitecture,
  imageCount: number,
  settings: LoraTrainingSettings,
): number {
  const resolutionFactor = (settings.resolution / 1024) ** 2
  return Math.round(
    estimateLoraTrainingSteps(imageCount, settings) *
      SECONDS_PER_STEP[architecture] *
      Math.max(0.25, resolutionFactor) *
      Math.max(1, settings.batchSize * 0.85),
  )
}

export function loraOutputName(trigger: string, version: number): string {
  return `${trigger}_v${Math.max(1, Math.round(version))}`
}

export const LORA_SAMPLE_STYLES: LoraSampleStyle[] = [
  {
    key: 'photo',
    label: 'Photograph',
    style:
      'photorealistic studio photograph, soft key light, shallow depth of field, 85mm lens',
    scene: 'standing in a sunlit loft with large plants',
    styleSubject: 'an elderly fisherman mending a net on a wooden pier',
  },
  {
    key: 'watercolor',
    label: 'Watercolor',
    style:
      'loose watercolor illustration, wet-on-wet washes, visible paper grain, soft pastel palette',
    scene: 'walking through a spring market with flower stalls',
    styleSubject: 'a quiet harbor town at dawn with fishing boats',
  },
  {
    key: 'anime',
    label: 'Anime',
    style:
      'anime key visual, clean line art, cel shading, vibrant saturated colors',
    scene: 'on a rooftop at sunset with the city skyline behind',
    styleSubject: 'a schoolgirl on a bicycle riding past cherry blossoms',
  },
  {
    key: 'oil',
    label: 'Oil painting',
    style:
      'impressionist oil painting, thick impasto brushstrokes, warm golden light',
    scene: 'sitting in a cafe garden on a summer afternoon',
    styleSubject: 'a bowl of lemons and a copper kettle on a rustic table',
  },
  {
    key: 'ink',
    label: 'Comic ink',
    style:
      'bold comic book inking, flat colors, halftone shading, dynamic angle',
    scene: 'leaping across rooftops at night under a full moon',
    styleSubject: 'a masked hero landing in a rainy alley',
  },
  {
    key: 'render3d',
    label: '3D render',
    style:
      'stylized 3d animated film render, soft global illumination, subsurface scattering',
    scene: 'exploring a cozy workshop full of gadgets',
    styleSubject: 'a curious robot watering a windowsill garden',
  },
  {
    key: 'sketch',
    label: 'Pencil sketch',
    style:
      'graphite pencil sketch on cream paper, cross-hatching, expressive construction lines',
    scene: 'reading a book in an armchair',
    styleSubject: 'a cathedral facade seen from a cobbled square',
  },
  {
    key: 'pixel',
    label: 'Pixel art',
    style: '16-bit pixel art, limited palette, crisp pixel clusters, dithering',
    scene: 'adventuring through a forest dungeon entrance',
    styleSubject: 'a cozy village inn beside a waterfall',
  },
  {
    key: 'neon',
    label: 'Neon noir',
    style:
      'cyberpunk neon noir, rain-slick streets, magenta and teal rim light, cinematic',
    scene: 'standing under glowing signs on a rainy street',
    styleSubject: 'a noodle stand on a crowded rainy street at night',
  },
  {
    key: 'stainedglass',
    label: 'Stained glass',
    style:
      'stained glass artwork, bold leading lines, jewel-toned glass, backlit glow',
    scene: 'surrounded by stylized vines and stars',
    styleSubject: 'a phoenix rising over a mountain range',
  },
  {
    key: 'claymation',
    label: 'Claymation',
    style:
      'claymation stop-motion still, handmade clay textures, fingerprints, miniature set',
    scene: 'baking cookies in a tiny kitchen',
    styleSubject: 'a fox family having a picnic in a meadow',
  },
  {
    key: 'ukiyoe',
    label: 'Woodblock',
    style:
      'japanese woodblock print, ukiyo-e linework, flat layered color, textured washi paper',
    scene: 'crossing a wooden bridge in the rain',
    styleSubject: 'a great wave curling over small boats',
  },
]

export const DEFAULT_LORA_SAMPLE_STYLE_KEYS = [
  'photo',
  'watercolor',
  'anime',
  'oil',
  'ink',
  'render3d',
  'sketch',
  'pixel',
]

export function normalizeLoraSamplePlan(input: unknown): LoraSamplePlan {
  const raw =
    input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  const known = new Set(LORA_SAMPLE_STYLES.map((style) => style.key))
  const styles = Array.isArray(raw.styles)
    ? [...new Set(raw.styles.map(String).filter((key) => known.has(key)))]
    : []
  const checkpoints = Array.isArray(raw.checkpoints)
    ? [
        ...new Set(
          raw.checkpoints
            .map((value) => String(value ?? '').trim())
            .filter((value) => value && value.length <= 512),
        ),
      ].slice(0, 4)
    : []
  return {
    styles: styles.length ? styles : [...DEFAULT_LORA_SAMPLE_STYLE_KEYS],
    strength: clampNumber(raw.strength, 0.1, 1.5, 0.8, false),
    imagesPerStyle: clampNumber(raw.imagesPerStyle, 1, 4, 1),
    checkpoints,
  }
}

export function buildLoraSamplePrompt(
  kind: LoraTrainingKind,
  trigger: string,
  classWord: string,
  identityTags: string,
  style: LoraSampleStyle,
): string {
  if (kind === 'STYLE') {
    return [trigger, style.styleSubject, classWord].filter(Boolean).join(', ')
  }
  const subject = [trigger, classWord, ...splitTags(identityTags).slice(0, 6)]
    .filter(Boolean)
    .join(', ')
  return `${subject}, ${style.scene}, ${style.style}`
}

export type LoraSampleLane = {
  engine: string
  checkpoint: string | null
  width: number
  height: number
}

export function loraSampleLanes(
  architecture: LoraTrainingArchitecture,
  baseModel: string,
  extraCheckpoints: string[],
): LoraSampleLane[] {
  if (architecture === 'FLUX') {
    return [{ engine: 'krea2', checkpoint: null, width: 1024, height: 1024 }]
  }
  const size = architecture === 'SD15' ? 768 : 1024
  const checkpoints = [baseModel, ...extraCheckpoints].filter(
    (value, index, list) => value && list.indexOf(value) === index,
  )
  return checkpoints.map((checkpoint) => ({
    engine: 'comfy',
    checkpoint,
    width: size,
    height: size,
  }))
}

export function parseJsonField<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value.trim()) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}
