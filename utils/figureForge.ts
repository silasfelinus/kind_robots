export const FIGURE_BODIES = {
  female: {
    label: 'Female',
    prompt:
      'nude adult woman with complete natural female anatomy, breasts, nipples, navel and vulva all sculpted accurately',
  },
  male: {
    label: 'Male',
    prompt:
      'nude adult man with complete natural male anatomy, chest, nipples, navel, relaxed penis and scrotum all sculpted accurately',
  },
} as const

export const FIGURE_AGES = {
  thirties: { label: '30s', prompt: 'in their mid thirties' },
  fifties: { label: '50s', prompt: 'in their fifties' },
  seventies: { label: '70s', prompt: 'in their seventies' },
} as const

export const FIGURE_BUILDS = {
  average: { label: 'Average', prompt: 'average build' },
  lean: { label: 'Lean', prompt: 'lean long-limbed build' },
  muscular: { label: 'Muscular', prompt: 'heavily muscled build' },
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
  age: 'thirties',
  build: 'average',
  style: 'natural',
  pose: 'a',
  engine: 'krea2',
  details: '',
}

const FIGURE_NEGATIVE =
  'clothing, underwear, censor bar, featureless crotch, child, teenager, extra limbs, fused fingers, cropped, props, text'

const MINOR =
  /\b(?:child\w*|kids?|kiddo|teens?|teen-?age\w*|pre-?teens?|tweens?|adolescen\w*|minors?|under-?age\w*|juvenile\w*|infants?|toddlers?|bab(?:y|ies)|girls?|boys?|school ?(?:girl|boy)s?|lolis?|lolicon|shotas?|shotacon|jailbait|pubescent|pre-?pubescent|puberty|barely legal|youthful|young(?:er|est)?|little (?:sister|brother))\b/i
const AGE_BEFORE =
  /\b(\d{1,3})\s*-?\s*(?:years?|yrs?|y\/?o|yo)\b|\b(?:age[ds]?|looks?|turning)\s*:?\s*(\d{1,3})\b/gi
const AGE_WORDS =
  /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)[ -]years?\b/i
const SEXUAL =
  /\b(?:sexy|sexual\w*|sexuali[sz]\w*|erotic\w*|porn\w*|hentai|nsfw|fetish\w*|bondage|bdsm|arous\w*|erect(?:ion)?|orgasm\w*|masturbat\w*|penetrat\w*|intercourse|blow ?jobs?|cum(?:ming|shot)?|horny|seduc\w*|provocative\w*|spread(?:ing)? (?:legs|open)|legs spread|lingerie|fuck\w*|slut\w*|whores?)\b/i
const REAL_PERSON =
  /\bmy (?:wife|husband|partner|girlfriend|boyfriend|ex(?:[- ]\w+)?|neighbou?rs?|co-?workers?|boss|friends?|sister|brother|mom|mother|dad|father|teacher|son|daughter)\b|\b(?:real (?:person|people|woman|man)|celebrit(?:y|ies)|actor|actress|politicians?|look-?alikes?|deepfakes?|looks? (?:just |exactly )?like|resembl\w+|likeness|famous)\b/i
const FULL_NAME = /\b\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+\b/u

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
  if (SEXUAL.test(text))
    return 'Figure Forge makes neutral reference bodies. Describe shape and anatomy, not sexual content.'
  if (REAL_PERSON.test(text) || FULL_NAME.test(text))
    return 'Figure Forge makes invented people only. Describe the body without naming or comparing it to someone.'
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
