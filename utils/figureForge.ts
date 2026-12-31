export const FIGURE_BODIES = {
  female: {
    label: 'Female',
    prompt:
      'nude woman with complete natural female anatomy, breasts, nipples, navel and vulva all sculpted accurately',
  },
  male: {
    label: 'Male',
    prompt:
      'nude man with complete natural male anatomy, chest, nipples, navel, relaxed penis and scrotum all sculpted accurately',
  },
} as const

export const FIGURE_AGES = {
  teens: { label: 'teen', prompt: 'teenager' },
  eighteen: { label: '18', prompt: 'eighteen' },
  twentyone: { label: '21', prompt: 'twenty-one years old' },
  twentyfive: { label: '25', prompt: 'twenty-five years old' },
  twenties: { label: '20s', prompt: 'in their twenties' },
  thirties: { label: '30s', prompt: 'in their mid thirties' },
  fifties: { label: '50s', prompt: 'in their fifties' },
  sixties: { label: '60s', prompt: 'in their sixties' },
  seventies: { label: '70s', prompt: 'in their seventies' },
} as const

export const FIGURE_BUILDS = {
  average: { label: 'Average', prompt: 'average build' },
  lean: { label: 'Lean', prompt: 'lean long-limbed build' },
  muscular: { label: 'Muscular', prompt: 'heavily muscled build' },
  curvy: { label: 'Curvy', prompt: 'curvy build' },
  hourglass: { label: 'Hourglass', prompt: 'hourglass build' },
  pear: { label: 'Pear', prompt: 'pear build' },
  stocky: { label: 'Stocky', prompt: 'short stocky build' },
  full: { label: 'Full-figured', prompt: 'soft full-figured build' },
} as const

export const FIGURE_STYLES = {
  natural: {
    label: 'Natural',
    prompt: 'realistic adult proportions, seven and a half heads tall',
  },
  stylized: {
    label: 'Stylized',
    prompt:
      'stylized adult animation proportions, large hands, bold graceful curves',
  },
} as const

export const FIGURE_POSES = {
  a: {
    label: 'A-pose',
    prompt: 'symmetrical A-pose, arms straight and angled away from the body',
  },
  t: {
    label: 'T-pose',
    prompt: 'symmetrical T-pose, arms extended horizontally',
  },
} as const

export const FIGURE_ENGINES = {
  krea2: { label: 'Krea 2', steps: 8, cfg: 1 },
  zimage: { label: 'Z-Image', steps: 8, cfg: 1 },
  comfy: { label: 'SDXL', steps: null, cfg: null },
} as const

export type FigureSpec = {
  body: keyof typeof FIGURE_BODIES
  age: keyof typeof FIGURE_AGES
  build: keyof typeof FIGURE_BUILDS
  style: keyof typeof FIGURE_STYLES
  pose: keyof typeof FIGURE_POSES
  engine: keyof typeof FIGURE_ENGINES
  details: string
  hair?: 'reference' | 'none'
  clothingFinish?: 'standard' | 'sheer-layer'
  variant: 'clothed' | 'anatomy'
  fictionalAdultConfirmed: boolean
  matchOriginalArt?: boolean
  markMature: boolean
}

export const FIGURE_DETAILS_MAX = 400

export const DEFAULT_FIGURE: FigureSpec = {
  body: 'female',
  age: 'twenties',
  build: 'average',
  style: 'natural',
  pose: 'a',
  engine: 'krea2',
  details: '',
  hair: 'reference',
  clothingFinish: 'standard',
  variant: 'clothed',
  fictionalAdultConfirmed: false,
  matchOriginalArt: false,
  markMature: false,
}

export const FIGURE_VIEWS = {
  front: 'straight front view',
  left: 'left profile view',
  back: 'straight back view',
  right: 'right profile view',
} as const
export type FigureView = keyof typeof FIGURE_VIEWS
export const FIGURE_VIEW_ORDER = ['front', 'left', 'back', 'right'] as const
export const FIGURE_MAX_SOURCE_CHARS = 2 * 1024 * 1024
export const FIGURE_ORIGINAL_ART_BYTES = 3 * 1024 * 1024
export const DEBBIE_APPROVED_ART_SHA256 =
  'e8da5ff3799332385b6cfb87b27c80ae51bafa17bd6b5b09c135802f341c4ec7'
export const FIGURE_ORIGINAL_ART_PREFIX = 'data:image/png;base64,'

const CLOTHED_REFUSAL =
  /\b(?:naked|bare breasts|visible genitals|remove (?:the |all )?(?:clothes|clothing)|without (?:clothes|clothing))\b/i

export function figureRefusal(
  spec: FigureSpec,
  hasSources = false,
  hasVerifiedOriginal = false,
): string | null {
  const details = spec.details.trim()
  if (details.length > FIGURE_DETAILS_MAX) return 'The description is too long.'
  if (spec.variant === 'anatomy') {
    if (spec.age === 'teens' || !spec.fictionalAdultConfirmed)
      return 'The private anatomy option requires a clearly fictional adult.'
    if (hasSources || details)
      return 'Private anatomy accepts approved original character art only, not arbitrary pictures or free text.'
    if (spec.matchOriginalArt && !hasVerifiedOriginal)
      return 'Choose the original approved character art to match this sheet.'
  } else if (CLOTHED_REFUSAL.test(details)) {
    return 'Keep the clothed description focused on the character and their outfit.'
  }
  return null
}

export function buildFigurePrompt(
  spec: FigureSpec,
  view: FigureView = 'front',
  hasSources = false,
): string {
  const details = spec.details.trim().replace(/\s+/g, ' ')
  const anatomy = spec.variant === 'anatomy'
  return [
    anatomy
      ? 'Nonsexual neutral anatomical sculpture of one ' +
        FIGURE_BODIES[spec.body].prompt +
        (hasSources
          ? '; match facial features, proportions, and silhouette of the same fictional adult from the approved illustration'
          : '')
      : hasSources
        ? 'One fully clothed character based on the supplied clothing, face and silhouette references. If a reference grid is present, its tiles are the same subject, not separate people'
        : 'One fully clothed ' +
          (spec.body === 'female' ? 'female' : 'male') +
          ' character wearing a complete outfit',
    !hasSources
      ? FIGURE_AGES[spec.age].prompt + ', ' + FIGURE_BUILDS[spec.build].prompt
      : anatomy
        ? 'Keep the original illustrated adult build and character identity consistent across views'
        : 'Preserve the character, outfit, proportions, age appearance and colour across the turnaround',
    spec.age === 'teens'
      ? 'age-appropriate animation proportions'
      : FIGURE_STYLES[spec.style].prompt,
    spec.hair === 'none' ? 'hairless scalp, no hair or wig' : '',
    !anatomy && spec.clothingFinish === 'sheer-layer'
      ? 'sheer outer fabric over a fully opaque covering outfit, no exposed intimate areas'
      : '',
    details,
    FIGURE_POSES[spec.pose].prompt +
      ', feet apart, open hands, calm expression, no props',
    FIGURE_VIEWS[view] +
      ', full body from head to feet, orthographic camera, even studio light, plain light grey background. Single subject and single view, matching scale and pose across the sheet',
  ]
    .filter(Boolean)
    .join('. ')
}

export type FigureArtDraft = {
  spec: FigureSpec
  view: FigureView
  requestKey: string
  seed: number
  sourceImageBase64?: string
  fictionalArtBase64?: string
}

export function parseFigureArtDraft(raw: unknown): FigureArtDraft | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const row = raw as Record<string, unknown>
  if (
    Object.keys(row).some(
      (key) =>
        ![
          'spec',
          'view',
          'requestKey',
          'seed',
          'sourceImageBase64',
          'fictionalArtBase64',
        ].includes(key),
    ) ||
    !row.spec ||
    typeof row.spec !== 'object' ||
    Array.isArray(row.spec) ||
    typeof row.requestKey !== 'string' ||
    !/^figure-forge:[a-f0-9-]{36}$/.test(row.requestKey) ||
    typeof row.seed !== 'number' ||
    !Number.isSafeInteger(row.seed) ||
    row.seed < 0 ||
    row.seed >= 2 ** 31 ||
    typeof row.view !== 'string' ||
    !Object.hasOwn(FIGURE_VIEWS, row.view)
  )
    return null
  const spec = row.spec as Record<string, unknown>
  if (
    Object.keys(spec).some((key) => !Object.hasOwn(DEFAULT_FIGURE, key)) ||
    (spec.hair !== undefined &&
      spec.hair !== 'reference' &&
      spec.hair !== 'none') ||
    (spec.clothingFinish !== undefined &&
      spec.clothingFinish !== 'standard' &&
      spec.clothingFinish !== 'sheer-layer') ||
    typeof spec.body !== 'string' ||
    !Object.hasOwn(FIGURE_BODIES, spec.body) ||
    typeof spec.age !== 'string' ||
    !Object.hasOwn(FIGURE_AGES, spec.age) ||
    typeof spec.build !== 'string' ||
    !Object.hasOwn(FIGURE_BUILDS, spec.build) ||
    typeof spec.style !== 'string' ||
    !Object.hasOwn(FIGURE_STYLES, spec.style) ||
    typeof spec.pose !== 'string' ||
    !Object.hasOwn(FIGURE_POSES, spec.pose) ||
    typeof spec.engine !== 'string' ||
    !Object.hasOwn(FIGURE_ENGINES, spec.engine) ||
    typeof spec.details !== 'string' ||
    (spec.variant !== 'clothed' && spec.variant !== 'anatomy') ||
    typeof spec.fictionalAdultConfirmed !== 'boolean' ||
    (spec.matchOriginalArt !== undefined &&
      typeof spec.matchOriginalArt !== 'boolean') ||
    typeof spec.markMature !== 'boolean'
  )
    return null
  const source = row.sourceImageBase64
  if (
    source !== undefined &&
    (typeof source !== 'string' ||
      source.length > FIGURE_MAX_SOURCE_CHARS ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(source))
  )
    return null
  const figureSpec = spec as FigureSpec
  const fictionalArt = row.fictionalArtBase64
  if (
    fictionalArt !== undefined &&
    (figureSpec.variant !== 'anatomy' ||
      figureSpec.matchOriginalArt !== true ||
      source !== undefined ||
      typeof fictionalArt !== 'string' ||
      fictionalArt.length >
        FIGURE_ORIGINAL_ART_PREFIX.length +
          4 * Math.ceil(FIGURE_ORIGINAL_ART_BYTES / 3) ||
      !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(fictionalArt))
  )
    return null
  if (
    figureRefusal(figureSpec, source !== undefined, fictionalArt !== undefined)
  )
    return null
  return {
    spec: figureSpec,
    requestKey: row.requestKey,
    seed: row.seed,
    view: row.view as FigureView,
    ...(source ? { sourceImageBase64: source } : {}),
    ...(fictionalArt ? { fictionalArtBase64: fictionalArt } : {}),
  }
}

export function buildFigureArtRequest(
  draft: FigureArtDraft,
  verifiedFictionalJpeg?: string,
) {
  const { spec, requestKey, seed, view } = draft
  if (
    spec.variant === 'anatomy' &&
    spec.matchOriginalArt &&
    !verifiedFictionalJpeg
  )
    throw new Error('Original character art requires server verification.')
  const sourceImageBase64 =
    spec.variant === 'anatomy' ? verifiedFictionalJpeg : draft.sourceImageBase64
  const engineKey = sourceImageBase64 ? 'krea2' : spec.engine
  const engine = FIGURE_ENGINES[engineKey]
  const anatomy = spec.variant === 'anatomy'
  return {
    engine: engineKey,
    promptString: buildFigurePrompt(spec, view, !!sourceImageBase64),
    ...(engineKey === 'comfy'
      ? {
          negativePrompt: anatomy
            ? 'clothing, extra limbs, fused fingers, cropped, props, text'
            : 'nudity, extra limbs, fused fingers, cropped, props, text',
        }
      : {}),
    ...(sourceImageBase64 ? { sourceImageBase64, denoise: 0.7 } : {}),
    ...(engine.steps === null ? {} : { steps: engine.steps, cfg: engine.cfg }),
    width: 832,
    height: 1216,
    seed,
    isMature: anatomy || spec.markMature,
    isPublic: false,
    projectSlug: 'holodeck',
    requestKey,
  }
}

export function figureSheetClass(
  spec: Pick<FigureSpec, 'variant' | 'markMature'>,
) {
  return spec.variant === 'anatomy'
    ? 'anatomy'
    : spec.markMature
      ? 'clothed-mature'
      : 'clothed'
}

type FigureSheetProof = {
  view: FigureView
  classification: ReturnType<typeof figureSheetClass>
  accountId: number
  imageId: number
  jobId: number
}

// The server stamps the selected angle and classification on the original job.
export function isFigureSheetView(
  job: unknown,
  expected: FigureSheetProof,
): boolean {
  const row = job as {
    id?: unknown
    status?: unknown
    userId?: unknown
    artImageId?: unknown
    payload?: {
      figureForge?: { view?: unknown; classification?: unknown }
      requestKey?: unknown
      save?: { isPublic?: unknown; isMature?: unknown }
    }
  } | null
  return (
    row?.status === 'DONE' &&
    row.id === expected.jobId &&
    row.userId === expected.accountId &&
    row.artImageId === expected.imageId &&
    typeof row.payload?.requestKey === 'string' &&
    row.payload.requestKey.startsWith('figure-forge:') &&
    row.payload.figureForge?.view === expected.view &&
    row.payload.figureForge?.classification === expected.classification &&
    row.payload.save?.isPublic === false &&
    row.payload.save.isMature === (expected.classification !== 'clothed')
  )
}
