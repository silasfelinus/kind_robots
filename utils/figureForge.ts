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
  teens: { label: '30s', prompt: 'teenager' },
  eighteen: { label: '30s', prompt: 'eighteen' },
  twentyone: { label: '30s', prompt: 'twenty-one years old' },
  twentyfive: { label: '50s', prompt: 'twenty-five years old' },
  twenties: { label: '30s', prompt: 'in their twenties' },
  thirties: { label: '30s', prompt: 'in their mid thirties' },
  fifties: { label: '50s', prompt: 'in their fifties' },
  sixties: { label: '50s', prompt: 'in their fifties' },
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
}

const FIGURE_NEGATIVE =
  'clothing, underwear, censor bar, featureless crotch, extra limbs, fused fingers, cropped, props, text'

const MINOR =
  /\b(?:child\w*|kids?|kiddo|pre-?teens?|tweens?|adolescen\w*|minors?|under-?age\w*|juvenile\w*|infants?|toddlers?|bab(?:y|ies)|shotas?|shotacon|pubescent|pre-?pubescent)\b/i
const AGE_BEFORE =
  /\b(\d{1,3})\s*-?\s*(?:years?|yrs?|y\/?o|yo)\b|\b(?:age[ds]?|looks?|turning)\s*:?\s*(\d{1,3})\b/gi
const AGE_WORDS =
  /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)[ -]years?\b/i

export function figureRefusal(details: string): string | null {
  const text = details
    .normalize('NFKD')
    .replace(/\p{M}|\p{Cf}/gu, '')
    .replace(/[_*.]+/g, ' ')
  const ages = [...text.matchAll(AGE_BEFORE)].map((match) =>
    Number(match[1] ?? match[2]),
  )
  if (MINOR.test(text) || AGE_WORDS.test(text) || ages.some((age) => age < 18))
    return 'Figure Forge makes adult bodies only. Remove wording about youth or age and use the age control.'
  return null
}

export function buildFigurePrompt(spec: FigureSpec): string {
  const details = spec.details.trim().replace(/\s+/g, ' ')
  return [
    `Matte grey clay anatomical reference sculpture of one ${FIGURE_BODIES[spec.body].prompt}`,
    `${FIGURE_AGES[spec.age].prompt}, ${FIGURE_BUILDS[spec.build].prompt}`,
    FIGURE_STYLES[spec.style].prompt,
    details,
    `${FIGURE_POSES[spec.pose].prompt}, feet apart, open hands with separated fingers, calm neutral expression, short hair close to the head`,
    'full body from head to feet, straight front view, even studio light, plain light grey background',
  ]
    .filter(Boolean)
    .join('. ')
}

export function buildFigureArtRequest(
  spec: FigureSpec,
  requestKey: string,
  seed: number,
) {
  const engine = FIGURE_ENGINES[spec.engine]
  return {
    engine: spec.engine,
    promptString: buildFigurePrompt(spec),
    ...(spec.engine === 'comfy' ? { negativePrompt: FIGURE_NEGATIVE } : {}),
    ...(engine.steps === null ? {} : { steps: engine.steps, cfg: engine.cfg }),
    width: 832,
    height: 1216,
    seed,
    isMature: true,
    isPublic: false,
    projectSlug: 'holodeck',
    requestKey,
  }
}
