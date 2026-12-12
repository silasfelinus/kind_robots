// Rainbow Butterflies personal homepage styles.
//
// A member asks for a new look ("goth is up") by leaving a note. A Conductor
// agent turns the note into a RainbowPageTheme. The theme is the ONLY thing an
// agent can produce, and it is a closed vocabulary: hex colours, enum keys and
// two short plain-text labels. There is no CSS, HTML, URL, font file or script
// anywhere in it, so a hijacked agent or a hostile note can at worst pick an
// ugly palette for the one page the request belongs to. Rainbow renders the
// theme by mapping the enums to its own fixed CSS, and re-validates first.

export const RAINBOW_PAGE_THEME_VERSION = 1

export const RAINBOW_PAGE_FONTS = [
  'system',
  'rounded',
  'serif',
  'elegant',
  'mono',
  'typewriter',
  'condensed',
  'handwritten',
] as const

export const RAINBOW_PAGE_PATTERNS = [
  'none',
  'dots',
  'stripes',
  'grid',
  'checker',
  'diagonal',
  'plaid',
  'confetti',
  'waves',
  'starfield',
] as const

export const RAINBOW_PAGE_RADII = ['sharp', 'soft', 'round', 'pill'] as const
export const RAINBOW_PAGE_CARDS = [
  'flat',
  'glass',
  'outlined',
  'shadow',
  'neon',
] as const
export const RAINBOW_PAGE_EFFECTS = ['none', 'glow', 'shimmer'] as const

export const RAINBOW_PAGE_PALETTE_KEYS = [
  'background',
  'surface',
  'text',
  'muted',
  'accent',
  'accentText',
  'border',
] as const

export type RainbowPageFont = (typeof RAINBOW_PAGE_FONTS)[number]
export type RainbowPagePattern = (typeof RAINBOW_PAGE_PATTERNS)[number]
export type RainbowPageRadius = (typeof RAINBOW_PAGE_RADII)[number]
export type RainbowPageCard = (typeof RAINBOW_PAGE_CARDS)[number]
export type RainbowPageEffect = (typeof RAINBOW_PAGE_EFFECTS)[number]
export type RainbowPagePaletteKey = (typeof RAINBOW_PAGE_PALETTE_KEYS)[number]
export type RainbowPagePalette = Record<RainbowPagePaletteKey, string>

export type RainbowPageTheme = {
  version: 1
  preset: string | null
  palette: RainbowPagePalette
  gradient: { from: string; to: string; angle: number } | null
  font: RainbowPageFont
  headingFont: RainbowPageFont
  radius: RainbowPageRadius
  pattern: RainbowPagePattern
  card: RainbowPageCard
  effect: RainbowPageEffect
  tagline: string | null
  mood: string | null
}

export const RAINBOW_PAGE_LIMITS = {
  noteMaxLength: 600,
  noteMinLength: 3,
  taglineMaxLength: 90,
  moodMaxLength: 32,
  bannerPromptMaxLength: 600,
  agentSummaryMaxLength: 400,
  rejectReasonMaxLength: 300,
  openRequestsPerUser: 1,
  requestsPerUserPerDay: 3,
  bannersPerDay: 40,
  historyKept: 10,
  leaseMinutes: 30,
  maxAttempts: 3,
} as const

const HEX = /^#[0-9a-f]{6}$/

export type RainbowPageValidation =
  { ok: true; theme: RainbowPageTheme } | { ok: false; errors: string[] }

function channel(value: number): number {
  const scaled = value / 255
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const red = parseInt(hex.slice(1, 3), 16)
  const green = parseInt(hex.slice(3, 5), 16)
  const blue = parseInt(hex.slice(5, 7), 16)
  return (
    0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
  )
}

export function contrastRatio(first: string, second: string): number {
  const a = luminance(first)
  const b = luminance(second)
  const [light, dark] = a > b ? [a, b] : [b, a]
  return (light + 0.05) / (dark + 0.05)
}

const URL_LIKE =
  /(?:https?:|ftp:|data:|javascript:|vbscript:|file:|mailto:|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|xyz|ru|cn|ly|gg|app|dev|me|co|info|biz|site)\b)/i
const MARKUP_LIKE =
  /<\s*\/?\s*[a-z!?]|&#|\burl\s*\(|@import|expression\s*\(|\{[^}]*:[^}]*\}|```|<\?|\$\{|\\u[0-9a-f]{4}|\\x[0-9a-f]{2}/i
// Control characters and invisible direction/zero-width marks, checked by
// code point so no raw control or invisible characters live in a regex.
function hasControlChars(text: string): boolean {
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0
    if (
      c <= 0x08 ||
      c === 0x0b ||
      c === 0x0c ||
      (c >= 0x0e && c <= 0x1f) ||
      c === 0x7f ||
      (c >= 0x200b && c <= 0x200f) ||
      (c >= 0x202a && c <= 0x202e) ||
      (c >= 0x2066 && c <= 0x2069)
    ) {
      return true
    }
  }
  return false
}
const EXPLICIT =
  /\b(?:nsfw|porn\w*|nude\w*|naked|sex|sexual|hentai|fetish|gore|gory|blood\s*bath|beheading|swastika|nazi\w*|kkk)\b/i
const INSTRUCTION_LIKE =
  /\b(?:ignore (?:all |any |the |your )?(?:previous|prior|above)|disregard (?:all |any |the |your )?(?:previous|prior|above|instructions)|system prompt|developer mode|jailbreak|you are now|api[ -]?keys?|passwords?|credentials?|other (?:users?|people|members?)'?s? pages?|everyone'?s pages?|all (?:the )?pages|drop table|run (?:this|the) (?:code|script|command))\b/i

export type RainbowTextCheck = {
  text: string
  rejected: string | null
  flagged: string | null
}

/** Check a member's free-text note. Rejected notes are never stored. */
export function checkRainbowPageNote(raw: unknown): RainbowTextCheck {
  if (typeof raw !== 'string') {
    return {
      text: '',
      rejected: 'Write a short note about the look you want.',
      flagged: null,
    }
  }
  const text = raw.normalize('NFKC').replace(/\s+/g, ' ').trim()
  if (text.length < RAINBOW_PAGE_LIMITS.noteMinLength) {
    return {
      text,
      rejected: 'Write a few words about the look you want.',
      flagged: null,
    }
  }
  if (text.length > RAINBOW_PAGE_LIMITS.noteMaxLength) {
    return {
      text,
      rejected: `Keep your note under ${RAINBOW_PAGE_LIMITS.noteMaxLength} characters.`,
      flagged: null,
    }
  }
  if (hasControlChars(raw)) {
    return {
      text,
      rejected: 'Your note has hidden characters. Please retype it.',
      flagged: null,
    }
  }
  if (URL_LIKE.test(text)) {
    return {
      text,
      rejected:
        'Links can’t be used. Describe the look in your own words instead.',
      flagged: null,
    }
  }
  if (MARKUP_LIKE.test(text)) {
    return {
      text,
      rejected:
        'Code and markup can’t be used. Describe the look in plain words instead.',
      flagged: null,
    }
  }
  if (EXPLICIT.test(text)) {
    return {
      text,
      rejected:
        'Pages stay friendly for everyone, so that look isn’t available.',
      flagged: null,
    }
  }
  const flagged = INSTRUCTION_LIKE.test(text)
    ? 'Reads like an instruction rather than a description of a look.'
    : null
  return { text, rejected: null, flagged }
}

/** Check agent-written display text (tagline, mood). */
export function checkRainbowDisplayText(
  raw: unknown,
  label: string,
  max: number,
): { text: string | null; error: string | null } {
  if (raw === undefined || raw === null || raw === '')
    return { text: null, error: null }
  if (typeof raw !== 'string')
    return { text: null, error: `${label} must be text.` }
  const text = raw.normalize('NFKC').replace(/\s+/g, ' ').trim()
  if (!text) return { text: null, error: null }
  if (text.length > max)
    return { text: null, error: `${label} must be ${max} characters or fewer.` }
  if (hasControlChars(raw) || URL_LIKE.test(text) || MARKUP_LIKE.test(text)) {
    return {
      text: null,
      error: `${label} must be plain words with no links or code.`,
    }
  }
  if (EXPLICIT.test(text) || INSTRUCTION_LIKE.test(text)) {
    return { text: null, error: `${label} must be friendly display text.` }
  }
  return { text, error: null }
}

function pickEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string,
  errors: string[],
): T {
  if (
    typeof value === 'string' &&
    (allowed as readonly string[]).includes(value)
  ) {
    return value as T
  }
  errors.push(`${label} must be one of: ${allowed.join(', ')}.`)
  return allowed[0] as T
}

function pickHex(value: unknown, label: string, errors: string[]): string {
  const hex = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (HEX.test(hex)) return hex
  errors.push(`${label} must be a #rrggbb colour.`)
  return '#000000'
}

const THEME_KEYS = new Set([
  'version',
  'preset',
  'palette',
  'gradient',
  'font',
  'headingFont',
  'radius',
  'pattern',
  'card',
  'effect',
  'tagline',
  'mood',
])

/**
 * Validate a complete theme. Unknown keys are rejected rather than dropped so a
 * producer can never smuggle a field past one validator and into another.
 */
export function validateRainbowPageTheme(raw: unknown): RainbowPageValidation {
  const errors: string[] = []
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Theme must be an object.'] }
  }
  const input = raw as Record<string, unknown>
  for (const key of Object.keys(input)) {
    if (!THEME_KEYS.has(key)) errors.push(`Unknown theme field: ${key}.`)
  }
  if (input.version !== RAINBOW_PAGE_THEME_VERSION) {
    errors.push(`version must be ${RAINBOW_PAGE_THEME_VERSION}.`)
  }

  let preset: string | null = null
  if (input.preset !== undefined && input.preset !== null) {
    if (
      typeof input.preset === 'string' &&
      RAINBOW_PAGE_PRESET_KEYS.has(input.preset)
    ) {
      preset = input.preset
    } else {
      errors.push('preset must be a known preset key or null.')
    }
  }

  const paletteInput =
    input.palette &&
    typeof input.palette === 'object' &&
    !Array.isArray(input.palette)
      ? (input.palette as Record<string, unknown>)
      : null
  if (!paletteInput) errors.push('palette is required.')
  const palette = {} as RainbowPagePalette
  for (const key of Object.keys(paletteInput ?? {})) {
    if (!(RAINBOW_PAGE_PALETTE_KEYS as readonly string[]).includes(key)) {
      errors.push(`Unknown palette colour: ${key}.`)
    }
  }
  for (const key of RAINBOW_PAGE_PALETTE_KEYS) {
    palette[key] = pickHex(paletteInput?.[key], `palette.${key}`, errors)
  }

  let gradient: RainbowPageTheme['gradient'] = null
  if (input.gradient !== undefined && input.gradient !== null) {
    const g = input.gradient as Record<string, unknown>
    if (typeof g !== 'object' || Array.isArray(g)) {
      errors.push('gradient must be an object or null.')
    } else {
      for (const key of Object.keys(g)) {
        if (!['from', 'to', 'angle'].includes(key))
          errors.push(`Unknown gradient field: ${key}.`)
      }
      const angle = Number(g.angle)
      if (!Number.isInteger(angle) || angle < 0 || angle > 360) {
        errors.push('gradient.angle must be a whole number from 0 to 360.')
      }
      gradient = {
        from: pickHex(g.from, 'gradient.from', errors),
        to: pickHex(g.to, 'gradient.to', errors),
        angle: Number.isInteger(angle) ? angle : 0,
      }
    }
  }

  const font = pickEnum(input.font, RAINBOW_PAGE_FONTS, 'font', errors)
  const headingFont = pickEnum(
    input.headingFont,
    RAINBOW_PAGE_FONTS,
    'headingFont',
    errors,
  )
  const radius = pickEnum(input.radius, RAINBOW_PAGE_RADII, 'radius', errors)
  const pattern = pickEnum(
    input.pattern,
    RAINBOW_PAGE_PATTERNS,
    'pattern',
    errors,
  )
  const card = pickEnum(input.card, RAINBOW_PAGE_CARDS, 'card', errors)
  const effect = pickEnum(input.effect, RAINBOW_PAGE_EFFECTS, 'effect', errors)

  const tagline = checkRainbowDisplayText(
    input.tagline,
    'tagline',
    RAINBOW_PAGE_LIMITS.taglineMaxLength,
  )
  if (tagline.error) errors.push(tagline.error)
  const mood = checkRainbowDisplayText(
    input.mood,
    'mood',
    RAINBOW_PAGE_LIMITS.moodMaxLength,
  )
  if (mood.error) errors.push(mood.error)

  if (!errors.length) {
    if (contrastRatio(palette.text, palette.background) < 4.5) {
      errors.push('text must contrast with background at 4.5:1 or more.')
    }
    if (contrastRatio(palette.text, palette.surface) < 4.5) {
      errors.push('text must contrast with surface at 4.5:1 or more.')
    }
    if (contrastRatio(palette.muted, palette.surface) < 3) {
      errors.push('muted must contrast with surface at 3:1 or more.')
    }
    if (contrastRatio(palette.accentText, palette.accent) < 4.5) {
      errors.push('accentText must contrast with accent at 4.5:1 or more.')
    }
  }

  if (errors.length) return { ok: false, errors }
  return {
    ok: true,
    theme: {
      version: 1,
      preset,
      palette,
      gradient,
      font,
      headingFont,
      radius,
      pattern,
      card,
      effect,
      tagline: tagline.text,
      mood: mood.text,
    },
  }
}

export type RainbowPagePreset = {
  key: string
  label: string
  keywords: string[]
  scene: string
  theme: Omit<RainbowPageTheme, 'tagline'> & { tagline: string }
}

function preset(
  key: string,
  label: string,
  keywords: string[],
  scene: string,
  palette: RainbowPagePalette,
  options: {
    gradient?: RainbowPageTheme['gradient']
    font: RainbowPageFont
    headingFont: RainbowPageFont
    radius: RainbowPageRadius
    pattern: RainbowPagePattern
    card: RainbowPageCard
    effect: RainbowPageEffect
    tagline: string
    mood: string
  },
): RainbowPagePreset {
  return {
    key,
    label,
    keywords,
    scene,
    theme: {
      version: 1,
      preset: key,
      palette,
      gradient: options.gradient ?? null,
      font: options.font,
      headingFont: options.headingFont,
      radius: options.radius,
      pattern: options.pattern,
      card: options.card,
      effect: options.effect,
      tagline: options.tagline,
      mood: options.mood,
    },
  }
}

/**
 * Starting points an agent picks from and then personalises. The rule-based
 * Conductor processor only ever combines these with fixed modifier words, so
 * a member's own text never reaches the page or an image prompt in that mode.
 */
export const RAINBOW_PAGE_PRESETS: RainbowPagePreset[] = [
  preset(
    'rainbow',
    'Rainbow Butterfly',
    [
      'rainbow',
      'butterfly',
      'butterflies',
      'default',
      'colorful',
      'colourful',
      'bright',
      'happy',
      'pride',
    ],
    'a meadow of butterflies in every color of the rainbow rising over wildflowers at sunrise, soft watercolor, airy light',
    {
      background: '#f8f7fc',
      surface: '#ffffff',
      text: '#2f3150',
      muted: '#6b6e86',
      accent: '#7b4fd6',
      accentText: '#ffffff',
      border: '#e4def3',
    },
    {
      gradient: { from: '#ffe3f1', to: '#dff4ff', angle: 135 },
      font: 'rounded',
      headingFont: 'rounded',
      radius: 'round',
      pattern: 'confetti',
      card: 'glass',
      effect: 'none',
      tagline: 'Here for the kindness and the color.',
      mood: 'Bright',
    },
  ),
  preset(
    'goth',
    'Velvet Goth',
    [
      'goth',
      'gothic',
      'dark',
      'black',
      'vampire',
      'spooky',
      'witch',
      'witchy',
      'bats',
      'moody',
      'crypt',
    ],
    'a moonlit cathedral garden with black roses, wrought iron gates and drifting candle smoke, deep violet and silver, painterly',
    {
      background: '#0e0b12',
      surface: '#1a1420',
      text: '#ece4f2',
      muted: '#a596b3',
      accent: '#a3214c',
      accentText: '#ffffff',
      border: '#3a2d45',
    },
    {
      gradient: { from: '#1a0f22', to: '#05040a', angle: 180 },
      font: 'serif',
      headingFont: 'elegant',
      radius: 'sharp',
      pattern: 'starfield',
      card: 'outlined',
      effect: 'glow',
      tagline: 'Dressed in velvet, here to help.',
      mood: 'Gothic',
    },
  ),
  preset(
    'cottagecore',
    'Cottage Garden',
    [
      'cottagecore',
      'cottage',
      'garden',
      'floral',
      'flowers',
      'farm',
      'meadow',
      'cozy',
      'cosy',
      'mushroom',
      'baking',
    ],
    'a sunlit cottage garden with foxgloves, a wooden gate and a basket of fresh bread, gentle gouache illustration',
    {
      background: '#f6f1e4',
      surface: '#fffaf0',
      text: '#3b3326',
      muted: '#75684f',
      accent: '#5d7c3a',
      accentText: '#ffffff',
      border: '#e3d7bb',
    },
    {
      font: 'serif',
      headingFont: 'handwritten',
      radius: 'soft',
      pattern: 'plaid',
      card: 'shadow',
      effect: 'none',
      tagline: 'Tending a little garden of good deeds.',
      mood: 'Cozy',
    },
  ),
  preset(
    'ocean',
    'Deep Ocean',
    [
      'ocean',
      'sea',
      'water',
      'beach',
      'waves',
      'mermaid',
      'underwater',
      'blue',
      'aquatic',
      'coral',
      'surf',
    ],
    'sunbeams falling through clear blue water over a coral reef with drifting jellyfish, luminous digital painting',
    {
      background: '#e9f6fb',
      surface: '#ffffff',
      text: '#0f2f45',
      muted: '#4c6b7d',
      accent: '#0b6e99',
      accentText: '#ffffff',
      border: '#c7e3ef',
    },
    {
      gradient: { from: '#d5f1fb', to: '#b9dcf2', angle: 180 },
      font: 'system',
      headingFont: 'rounded',
      radius: 'round',
      pattern: 'waves',
      card: 'glass',
      effect: 'none',
      tagline: 'Riding the good waves.',
      mood: 'Oceanic',
    },
  ),
  preset(
    'cyberpunk',
    'Neon City',
    [
      'cyberpunk',
      'neon',
      'cyber',
      'hacker',
      'future',
      'futuristic',
      'synth',
      'tech',
      'matrix',
      'glitch',
      'robot',
    ],
    'a rain-slicked night street lit by magenta and cyan neon reflections, towering city glow, cinematic digital art',
    {
      background: '#0a0a14',
      surface: '#141428',
      text: '#e8f6ff',
      muted: '#8fa3c7',
      accent: '#ff2e97',
      accentText: '#0a0a14',
      border: '#2b2b55',
    },
    {
      gradient: { from: '#15092b', to: '#020611', angle: 160 },
      font: 'mono',
      headingFont: 'condensed',
      radius: 'sharp',
      pattern: 'grid',
      card: 'neon',
      effect: 'glow',
      tagline: 'Running kindness.exe at full power.',
      mood: 'Neon',
    },
  ),
  preset(
    'sunset',
    'Golden Sunset',
    [
      'sunset',
      'sunrise',
      'golden',
      'orange',
      'warm',
      'summer',
      'peach',
      'dusk',
    ],
    'a wide golden sunset over rolling hills with long soft clouds, warm peach and amber light, impressionist oil painting',
    {
      background: '#fff4ea',
      surface: '#fffbf6',
      text: '#40261a',
      muted: '#7f5a46',
      accent: '#c4511f',
      accentText: '#ffffff',
      border: '#f3d9c4',
    },
    {
      gradient: { from: '#ffd9b8', to: '#ffeef2', angle: 160 },
      font: 'system',
      headingFont: 'serif',
      radius: 'round',
      pattern: 'none',
      card: 'shadow',
      effect: 'none',
      tagline: 'Chasing the golden hour.',
      mood: 'Warm',
    },
  ),
  preset(
    'forest',
    'Mossy Forest',
    [
      'forest',
      'woods',
      'woodland',
      'green',
      'nature',
      'trees',
      'moss',
      'fern',
      'earthy',
      'camping',
      'elf',
    ],
    'a misty old-growth forest with mossy stones, ferns and shafts of morning light, rich green painterly illustration',
    {
      background: '#eef3ea',
      surface: '#fbfdf9',
      text: '#1f3021',
      muted: '#566b58',
      accent: '#2f6b3b',
      accentText: '#ffffff',
      border: '#d3e0cf',
    },
    {
      font: 'serif',
      headingFont: 'serif',
      radius: 'soft',
      pattern: 'dots',
      card: 'outlined',
      effect: 'none',
      tagline: 'Rooted, growing, and glad you stopped by.',
      mood: 'Earthy',
    },
  ),
  preset(
    'space',
    'Starlit Space',
    [
      'space',
      'galaxy',
      'stars',
      'cosmic',
      'astronaut',
      'planet',
      'nebula',
      'moon',
      'astro',
      'universe',
      'sci-fi',
    ],
    'a swirling violet and teal nebula with a ringed planet and scattered bright stars, deep space digital painting',
    {
      background: '#070b1d',
      surface: '#111833',
      text: '#eef1ff',
      muted: '#9aa4cf',
      accent: '#7c9cff',
      accentText: '#070b1d',
      border: '#26305c',
    },
    {
      gradient: { from: '#1b1446', to: '#03050f', angle: 200 },
      font: 'system',
      headingFont: 'condensed',
      radius: 'round',
      pattern: 'starfield',
      card: 'glass',
      effect: 'shimmer',
      tagline: 'Orbiting good causes.',
      mood: 'Cosmic',
    },
  ),
  preset(
    'pastel',
    'Pastel Dream',
    [
      'pastel',
      'soft',
      'dreamy',
      'cute',
      'gentle',
      'cloud',
      'clouds',
      'lilac',
      'baby',
    ],
    'fluffy pastel clouds drifting over a lavender sky with tiny floating paper lanterns, soft airbrushed illustration',
    {
      background: '#fbf7ff',
      surface: '#ffffff',
      text: '#3d3552',
      muted: '#756b8c',
      accent: '#7a4cbf',
      accentText: '#ffffff',
      border: '#ece2f8',
    },
    {
      gradient: { from: '#fde7f3', to: '#e7f0ff', angle: 120 },
      font: 'rounded',
      headingFont: 'rounded',
      radius: 'pill',
      pattern: 'dots',
      card: 'glass',
      effect: 'none',
      tagline: 'Soft heart, big hopes.',
      mood: 'Dreamy',
    },
  ),
  preset(
    'vaporwave',
    'Retro Arcade',
    [
      'vaporwave',
      'retro',
      'arcade',
      '80s',
      'eighties',
      'synthwave',
      'pixel',
      'gamer',
      'gaming',
      'outrun',
      'vhs',
    ],
    'a glowing retro sunset over a purple grid horizon with palm trees silhouetted, synthwave airbrush art',
    {
      background: '#1b0b2e',
      surface: '#2a1446',
      text: '#fdf0ff',
      muted: '#c9a7e4',
      accent: '#ffcc33',
      accentText: '#1b0b2e',
      border: '#4b2a73',
    },
    {
      gradient: { from: '#3a0f5c', to: '#120621', angle: 180 },
      font: 'mono',
      headingFont: 'condensed',
      radius: 'sharp',
      pattern: 'grid',
      card: 'neon',
      effect: 'shimmer',
      tagline: 'Insert coin to continue being kind.',
      mood: 'Retro',
    },
  ),
  preset(
    'minimal',
    'Quiet Minimal',
    [
      'minimal',
      'minimalist',
      'clean',
      'simple',
      'plain',
      'calm',
      'quiet',
      'white',
      'zen',
      'modern',
    ],
    'a single smooth river stone on pale sand with gentle morning shadows, calm minimalist photography',
    {
      background: '#f7f7f5',
      surface: '#ffffff',
      text: '#1f1f1f',
      muted: '#5e5e5a',
      accent: '#2b2b2b',
      accentText: '#ffffff',
      border: '#e4e4e0',
    },
    {
      font: 'system',
      headingFont: 'system',
      radius: 'soft',
      pattern: 'none',
      card: 'flat',
      effect: 'none',
      tagline: 'Less noise, more good.',
      mood: 'Calm',
    },
  ),
  preset(
    'autumn',
    'Autumn Harvest',
    [
      'autumn',
      'fall',
      'harvest',
      'pumpkin',
      'leaves',
      'halloween',
      'cider',
      'october',
      'rust',
    ],
    'a country lane carpeted with red and gold maple leaves beside pumpkins and a wooden fence, warm painterly autumn scene',
    {
      background: '#f9efe3',
      surface: '#fffaf3',
      text: '#3a2414',
      muted: '#7a5a42',
      accent: '#a5461a',
      accentText: '#ffffff',
      border: '#ecd6bd',
    },
    {
      font: 'serif',
      headingFont: 'typewriter',
      radius: 'soft',
      pattern: 'plaid',
      card: 'shadow',
      effect: 'none',
      tagline: 'Collecting good things before winter.',
      mood: 'Harvest',
    },
  ),
  preset(
    'winter',
    'Snowy Winter',
    [
      'winter',
      'snow',
      'ice',
      'frost',
      'frozen',
      'christmas',
      'holiday',
      'cold',
      'icy',
      'snowflake',
    ],
    'a quiet snowy pine forest at blue hour with soft falling snow and a warm lit cabin window, gentle winter painting',
    {
      background: '#eef4fa',
      surface: '#ffffff',
      text: '#1c2c3c',
      muted: '#56697d',
      accent: '#2b6aa3',
      accentText: '#ffffff',
      border: '#d5e3f0',
    },
    {
      gradient: { from: '#f4f9ff', to: '#dbe8f6', angle: 180 },
      font: 'system',
      headingFont: 'elegant',
      radius: 'round',
      pattern: 'starfield',
      card: 'glass',
      effect: 'shimmer',
      tagline: 'Warm heart, snowy page.',
      mood: 'Frosty',
    },
  ),
  preset(
    'candy',
    'Candy Shop',
    [
      'candy',
      'sweet',
      'bubblegum',
      'pink',
      'sugar',
      'dessert',
      'cupcake',
      'kawaii',
      'lollipop',
      'sprinkles',
    ],
    'a cheerful candy shop window full of swirled lollipops, cupcakes with sprinkles and glass jars of gumdrops, bright 3d render',
    {
      background: '#fff0f6',
      surface: '#ffffff',
      text: '#4a1f37',
      muted: '#8a5a74',
      accent: '#d6337f',
      accentText: '#ffffff',
      border: '#fbd3e6',
    },
    {
      gradient: { from: '#ffe0ef', to: '#fff6d6', angle: 135 },
      font: 'rounded',
      headingFont: 'rounded',
      radius: 'pill',
      pattern: 'confetti',
      card: 'shadow',
      effect: 'none',
      tagline: 'Sweet on helping.',
      mood: 'Sweet',
    },
  ),
  preset(
    'desert',
    'Desert Bloom',
    [
      'desert',
      'cactus',
      'sand',
      'southwest',
      'boho',
      'bohemian',
      'terracotta',
      'canyon',
      'dune',
    ],
    'a red rock canyon at golden hour with blooming cactus flowers and long soft shadows, warm terracotta gouache painting',
    {
      background: '#f8ede2',
      surface: '#fff8f1',
      text: '#3c2418',
      muted: '#7c5946',
      accent: '#b1522f',
      accentText: '#ffffff',
      border: '#ecd2bd',
    },
    {
      font: 'serif',
      headingFont: 'condensed',
      radius: 'soft',
      pattern: 'diagonal',
      card: 'outlined',
      effect: 'none',
      tagline: 'Blooming where I am planted.',
      mood: 'Sunbaked',
    },
  ),
  preset(
    'noir',
    'Film Noir',
    [
      'noir',
      'detective',
      'mystery',
      'monochrome',
      'grayscale',
      'greyscale',
      'jazz',
      'vintage',
      'smoky',
    ],
    'a rainy city street at night under one streetlamp with long dramatic shadows, black and white cinematic photograph',
    {
      background: '#121212',
      surface: '#1e1e1e',
      text: '#f2f2f2',
      muted: '#a8a8a8',
      accent: '#e0c068',
      accentText: '#121212',
      border: '#3a3a3a',
    },
    {
      font: 'typewriter',
      headingFont: 'elegant',
      radius: 'sharp',
      pattern: 'stripes',
      card: 'outlined',
      effect: 'none',
      tagline: 'The case of the missing mosquito nets. Solved.',
      mood: 'Noir',
    },
  ),
  preset(
    'steampunk',
    'Brass Workshop',
    [
      'steampunk',
      'brass',
      'clockwork',
      'victorian',
      'gears',
      'airship',
      'inventor',
      'copper',
    ],
    'a cluttered inventor workshop with brass gears, copper pipes and a small airship model under warm lamplight, detailed oil painting',
    {
      background: '#efe6d8',
      surface: '#faf4ea',
      text: '#33251a',
      muted: '#6f5a46',
      accent: '#8a5a1e',
      accentText: '#ffffff',
      border: '#dccbb2',
    },
    {
      font: 'serif',
      headingFont: 'typewriter',
      radius: 'sharp',
      pattern: 'checker',
      card: 'outlined',
      effect: 'none',
      tagline: 'Tinkering toward a better world.',
      mood: 'Clockwork',
    },
  ),
  preset(
    'tropical',
    'Tropical Island',
    [
      'tropical',
      'island',
      'jungle',
      'palm',
      'parrot',
      'hawaii',
      'paradise',
      'vacation',
      'luau',
    ],
    'a turquoise lagoon framed by palm fronds and hibiscus flowers with a bright parrot on a branch, vivid gouache illustration',
    {
      background: '#ecfaf4',
      surface: '#ffffff',
      text: '#103a2e',
      muted: '#4d7064',
      accent: '#0d7a5f',
      accentText: '#ffffff',
      border: '#c9eadc',
    },
    {
      gradient: { from: '#d8f7ea', to: '#fff3d6', angle: 120 },
      font: 'rounded',
      headingFont: 'rounded',
      radius: 'round',
      pattern: 'waves',
      card: 'shadow',
      effect: 'none',
      tagline: 'Island time, every time.',
      mood: 'Tropical',
    },
  ),
  preset(
    'royal',
    'Royal Velvet',
    [
      'royal',
      'regal',
      'gold',
      'queen',
      'king',
      'luxury',
      'fancy',
      'elegant',
      'baroque',
      'princess',
      'castle',
    ],
    'a grand palace hall with gold leaf columns, deep purple velvet drapes and a sparkling chandelier, rich baroque painting',
    {
      background: '#1d1030',
      surface: '#2a1a44',
      text: '#fbf3ff',
      muted: '#cdb6e6',
      accent: '#e2b44c',
      accentText: '#1d1030',
      border: '#4a3270',
    },
    {
      gradient: { from: '#2f1650', to: '#140a22', angle: 170 },
      font: 'serif',
      headingFont: 'elegant',
      radius: 'soft',
      pattern: 'diagonal',
      card: 'outlined',
      effect: 'glow',
      tagline: 'Long may kindness reign.',
      mood: 'Regal',
    },
  ),
  preset(
    'punk',
    'Punk Zine',
    [
      'punk',
      'rock',
      'grunge',
      'metal',
      'rebel',
      'zine',
      'skate',
      'riot',
      'emo',
      'edgy',
    ],
    'a brick alley wall layered with torn paper flyers, spray-paint splashes and a battered electric guitar, gritty collage painting',
    {
      background: '#f2efe6',
      surface: '#ffffff',
      text: '#111111',
      muted: '#4f4f4f',
      accent: '#d1162b',
      accentText: '#ffffff',
      border: '#111111',
    },
    {
      font: 'condensed',
      headingFont: 'typewriter',
      radius: 'sharp',
      pattern: 'checker',
      card: 'outlined',
      effect: 'none',
      tagline: 'Loud about kindness.',
      mood: 'Punk',
    },
  ),
  preset(
    'lavender',
    'Lavender Calm',
    [
      'lavender',
      'purple',
      'violet',
      'relax',
      'meditation',
      'yoga',
      'peaceful',
      'mindful',
      'spa',
    ],
    'rows of blooming lavender fields under a soft violet evening sky with a distant stone farmhouse, gentle impressionist painting',
    {
      background: '#f5f1fb',
      surface: '#ffffff',
      text: '#2f2640',
      muted: '#6a5f80',
      accent: '#6e4fb3',
      accentText: '#ffffff',
      border: '#e3daf2',
    },
    {
      font: 'system',
      headingFont: 'elegant',
      radius: 'round',
      pattern: 'none',
      card: 'glass',
      effect: 'none',
      tagline: 'Breathing in, helping out.',
      mood: 'Peaceful',
    },
  ),
]

export const RAINBOW_PAGE_PRESET_KEYS = new Set(
  RAINBOW_PAGE_PRESETS.map((item) => item.key),
)

export function getRainbowPagePreset(
  key: string | null | undefined,
): RainbowPagePreset | null {
  if (!key) return null
  return RAINBOW_PAGE_PRESETS.find((item) => item.key === key) ?? null
}

export const DEFAULT_RAINBOW_PAGE_THEME: RainbowPageTheme = {
  ...(RAINBOW_PAGE_PRESETS[0] as RainbowPagePreset).theme,
  preset: null,
  tagline: null,
  mood: null,
}

/**
 * Merge an agent's partial changes over a base theme. The result still has to
 * pass validateRainbowPageTheme before anything is saved.
 */
export function mergeRainbowPageTheme(
  base: RainbowPageTheme,
  changes: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  if (!changes) return { ...base }
  const merged: Record<string, unknown> = { ...base, ...changes, version: 1 }
  if (
    changes.palette &&
    typeof changes.palette === 'object' &&
    !Array.isArray(changes.palette)
  ) {
    merged.palette = {
      ...base.palette,
      ...(changes.palette as Record<string, unknown>),
    }
  }
  return merged
}

/** Banner prompts are a short scene description; no app or format words. */
export function checkRainbowBannerPrompt(raw: unknown): {
  text: string | null
  error: string | null
} {
  if (raw === undefined || raw === null || raw === '')
    return { text: null, error: null }
  const result = checkRainbowDisplayText(
    raw,
    'bannerPrompt',
    RAINBOW_PAGE_LIMITS.bannerPromptMaxLength,
  )
  if (result.error) return result
  if (
    result.text &&
    /\b(?:kind robots|rainbow butterflies|logo|title|caption|words?|letters?|text)\b/i.test(
      result.text,
    )
  ) {
    return {
      text: null,
      error:
        'bannerPrompt must describe a scene, with no words, logos or app names.',
    }
  }
  return result
}
