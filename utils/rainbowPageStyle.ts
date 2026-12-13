// Rainbow Butterflies personal homepage styles.
//
// A family member or admin asks for a new look ("goth is up") by leaving a
// note. A Conductor agent picks the note up and designs the page from scratch:
// its own stylesheet, its own vector art, studio renders it orders, and a few
// short text sections. Nothing on the site reads or interprets the note, and
// no model is called from the site.
//
// Everything the agent sends passes the checks in this file, and Rainbow runs
// the same checks again before it renders:
// - the stylesheet is parsed and rebuilt rule by rule, every selector is
//   prefixed with the page's own wrapper, and nothing can load from outside
//   (no @import, no fonts, no url() except the page's own named assets);
// - vector art is plain SVG with no scripts, event handlers or outside links,
//   and Rainbow only ever shows it as an image, where browsers run no script;
// - text is plain words with no links or code.
// The page wrapper clips and contains its own paint, so even a fixed overlay
// stays inside that one page.

export const RAINBOW_PAGE_THEME_VERSION = 2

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
  version: 2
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
  /** The agent's own stylesheet, unscoped. Rainbow scopes it to the page. */
  css: string | null
  /** Named art the stylesheet (url(asset:name)) and sections can use. */
  assets: Record<string, RainbowPageAsset>
  sections: RainbowPageSection[]
}

export const RAINBOW_PAGE_LIMITS = {
  noteMaxLength: 2000,
  noteMinLength: 3,
  taglineMaxLength: 90,
  moodMaxLength: 32,
  artPromptMaxLength: 600,
  agentSummaryMaxLength: 400,
  rejectReasonMaxLength: 300,
  cssMaxLength: 16000,
  cssMaxRules: 300,
  svgMaxLength: 24000,
  assetsMax: 8,
  artPerApply: 4,
  sectionsMax: 6,
  sectionHeadingMaxLength: 80,
  sectionTextMaxLength: 600,
  themeMaxBytes: 160000,
  openRequestsPerUser: 1,
  requestsPerUserPerDay: 3,
  artPerDay: 40,
  historyKept: 10,
  leaseMinutes: 90,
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

// ---------------------------------------------------------------------------
// Stylesheet
// ---------------------------------------------------------------------------

const NAME = /^[a-z][a-z0-9-]{0,23}$/
const KEYFRAMES_NAME = /^kp-[a-z0-9-]{1,40}$/
const PROPERTY = /^(?:--[a-z0-9-]{1,40}|-?[a-z][a-z0-9-]{0,40})$/
const BANNED_CSS: Array<[RegExp, string]> = [
  [
    /@(?!media\b|supports\b|container\b|keyframes\b|-webkit-keyframes\b)/i,
    'Only @media, @supports, @container and @keyframes are allowed.',
  ],
  [/expression\s*\(/i, 'expression() is not allowed.'],
  [/(?:java|vb)script\s*:/i, 'Script links are not allowed.'],
  [/\bbehavior\s*:|-moz-binding/i, 'Behaviours and bindings are not allowed.'],
  [
    /\b(?:image-set|src|element|paint|env|cross-fade)\s*\(/i,
    'Only url(asset:name) can point at an image.',
  ],
  [
    /(?:^|[^-\w])(?:html|body|:root|:host|::?backdrop)(?![-\w])/i,
    'Style only this page, not html, body or :root.',
  ],
]

export type RainbowCssResult =
  { ok: true; css: string; assets: string[] } | { ok: false; errors: string[] }

type CssCursor = { text: string; pos: number }

/** Read up to (not including) one of `stops` at nesting depth 0, honouring strings and brackets. */
function readUntil(cursor: CssCursor, stops: string): string {
  let depth = 0
  let quote: string | null = null
  const start = cursor.pos
  while (cursor.pos < cursor.text.length) {
    const ch = cursor.text[cursor.pos] as string
    if (quote) {
      if (ch === quote) quote = null
      else if (ch === '\n' || ch === '{' || ch === '}' || ch === ';') {
        throw new Error(
          'Strings must be on one line with no braces or semicolons.',
        )
      }
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(' || ch === '[') depth += 1
    else if (ch === ')' || ch === ']') {
      depth -= 1
      if (depth < 0) throw new Error('Unbalanced brackets.')
    } else if (depth === 0 && stops.includes(ch)) break
    cursor.pos += 1
  }
  if (quote) throw new Error('Unclosed string.')
  if (depth !== 0) throw new Error('Unbalanced brackets.')
  return cursor.text.slice(start, cursor.pos)
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let start = 0
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] as string
    if (quote) {
      if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(' || ch === '[') depth += 1
    else if (ch === ')' || ch === ']') depth -= 1
    else if (depth === 0 && ch === separator) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts
}

const URL_REF = /url\(\s*(['"]?)([^'")]*)\1\s*\)/gi

function checkDeclarations(body: string, assets: Set<string>): string {
  const out: string[] = []
  for (const part of splitTopLevel(body, ';')) {
    const declaration = part.trim()
    if (!declaration) continue
    const colon = declaration.indexOf(':')
    if (colon <= 0)
      throw new Error(`Not a declaration: ${declaration.slice(0, 40)}`)
    const property = declaration.slice(0, colon).trim().toLowerCase()
    let value = declaration.slice(colon + 1).trim()
    if (!PROPERTY.test(property))
      throw new Error(`Unknown property name: ${property.slice(0, 40)}`)
    if (!value) throw new Error(`${property} has no value.`)
    const urls = value.match(/url\s*\(/gi)?.length ?? 0
    let matched = 0
    value = value.replace(URL_REF, (_whole, _q, ref: string) => {
      const name = ref.trim().replace(/^asset:/i, '')
      if (!/^asset:/i.test(ref.trim()) || !NAME.test(name)) {
        throw new Error(
          'url() may only name one of the page’s own assets, as url(asset:name).',
        )
      }
      matched += 1
      assets.add(name)
      return `url(asset:${name})`
    })
    if (urls !== matched)
      throw new Error(
        'url() may only name one of the page’s own assets, as url(asset:name).',
      )
    out.push(`${property}: ${value.replace(/\s+/g, ' ')}`)
  }
  return out.join('; ')
}

function scopeSelectors(prelude: string, scope: string | null): string {
  const selectors = splitTopLevel(prelude, ',').map((item) =>
    item.trim().replace(/\s+/g, ' '),
  )
  if (!selectors.length || selectors.some((item) => !item))
    throw new Error('Empty selector.')
  return selectors
    .map((selector) => {
      if (selector.includes('&')) throw new Error('Nesting (&) is not allowed.')
      if (!scope) return selector
      if (selector === ':scope') return scope
      if (selector.startsWith(':scope')) return `${scope}${selector.slice(6)}`
      return `${scope} ${selector}`
    })
    .join(', ')
}

function parseBlockList(
  cursor: CssCursor,
  scope: string | null,
  assets: Set<string>,
  depth: number,
  counter: { rules: number },
): string {
  const out: string[] = []
  for (;;) {
    const prelude = readUntil(cursor, '{}').trim()
    const ch = cursor.text[cursor.pos]
    if (ch === undefined) {
      if (prelude) throw new Error('A rule is missing its { } block.')
      if (depth > 0) throw new Error('Unbalanced braces.')
      break
    }
    if (ch === '}') {
      if (prelude) throw new Error('A rule is missing its { } block.')
      if (depth === 0) throw new Error('Unbalanced braces.')
      break
    }
    if (!prelude) throw new Error('A { } block is missing its selector.')
    if (prelude.includes(';')) throw new Error('Stray semicolon before a rule.')
    cursor.pos += 1 // past '{'
    counter.rules += 1
    if (counter.rules > RAINBOW_PAGE_LIMITS.cssMaxRules) {
      throw new Error(
        `Keep the stylesheet to ${RAINBOW_PAGE_LIMITS.cssMaxRules} rules.`,
      )
    }
    if (prelude.startsWith('@')) {
      const match =
        /^@(-webkit-keyframes|keyframes|media|supports|container)\b\s*(.*)$/is.exec(
          prelude,
        )
      if (!match)
        throw new Error(
          'Only @media, @supports, @container and @keyframes are allowed.',
        )
      const kind = (match[1] as string).toLowerCase()
      const rest = (match[2] as string).trim().replace(/\s+/g, ' ')
      if (kind.endsWith('keyframes')) {
        if (!KEYFRAMES_NAME.test(rest))
          throw new Error(
            'Keyframes names must start with kp- (for example kp-drift).',
          )
        const frames: string[] = []
        for (;;) {
          const framePrelude = readUntil(cursor, '{}').trim()
          const next = cursor.text[cursor.pos]
          if (next === '}') {
            if (framePrelude)
              throw new Error('A keyframe is missing its { } block.')
            break
          }
          if (next === undefined) throw new Error('Unbalanced braces.')
          if (
            !/^(?:from|to|\d{1,3}(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d{1,3}(?:\.\d+)?%))*$/i.test(
              framePrelude,
            )
          ) {
            throw new Error('Keyframe steps must be from, to or percentages.')
          }
          cursor.pos += 1
          const body = readUntil(cursor, '{}')
          if (cursor.text[cursor.pos] !== '}')
            throw new Error('Keyframe steps cannot nest.')
          cursor.pos += 1
          frames.push(
            `${framePrelude.replace(/\s+/g, ' ')} { ${checkDeclarations(body, assets)} }`,
          )
        }
        cursor.pos += 1
        out.push(`@keyframes ${rest} { ${frames.join(' ')} }`)
        continue
      }
      if (depth >= 2)
        throw new Error(
          'Nest @media, @supports and @container at most two deep.',
        )
      if (!rest || /[{};]/.test(rest))
        throw new Error(`@${kind} needs a condition.`)
      const inner = parseBlockList(cursor, scope, assets, depth + 1, counter)
      cursor.pos += 1 // past '}'
      out.push(`@${kind} ${rest} { ${inner} }`)
      continue
    }
    const selectors = scopeSelectors(prelude, scope)
    const body = readUntil(cursor, '{}')
    if (cursor.text[cursor.pos] !== '}')
      throw new Error('Rules cannot nest; use separate selectors.')
    cursor.pos += 1
    out.push(`${selectors} { ${checkDeclarations(body, assets)} }`)
  }
  return out.join('\n')
}

/**
 * Parse and rebuild an agent's stylesheet. With `scope`, every selector is
 * prefixed with it (Rainbow passes the page wrapper's class). Asset references
 * stay as url(asset:name) for the renderer to swap for real image addresses.
 */
export function checkRainbowPageCss(
  raw: unknown,
  scope: string | null = null,
): RainbowCssResult {
  if (raw === undefined || raw === null || raw === '')
    return { ok: true, css: '', assets: [] }
  if (typeof raw !== 'string')
    return { ok: false, errors: ['css must be text.'] }
  if (raw.length > RAINBOW_PAGE_LIMITS.cssMaxLength) {
    return {
      ok: false,
      errors: [
        `Keep css under ${RAINBOW_PAGE_LIMITS.cssMaxLength} characters.`,
      ],
    }
  }
  if (hasControlChars(raw))
    return { ok: false, errors: ['css has hidden characters.'] }
  const unclosed = raw.split('/*').length - 1 !== raw.split('*/').length - 1
  if (unclosed) return { ok: false, errors: ['css has an unclosed comment.'] }
  const text = raw.normalize('NFC').replace(/\/\*[\s\S]*?\*\//g, ' ')
  if (/[<\\]/.test(text))
    return { ok: false, errors: ['css cannot contain < or backslashes.'] }
  const errors = BANNED_CSS.filter(([pattern]) => pattern.test(text)).map(
    ([, message]) => message,
  )
  if (errors.length) return { ok: false, errors }
  const assets = new Set<string>()
  try {
    const css = parseBlockList({ text, pos: 0 }, scope, assets, 0, { rules: 0 })
    return { ok: true, css, assets: [...assets].sort() }
  } catch (error) {
    return { ok: false, errors: [`css: ${(error as Error).message}`] }
  }
}

// ---------------------------------------------------------------------------
// Assets and sections
// ---------------------------------------------------------------------------

const SVG_BANNED: Array<[RegExp, string]> = [
  [
    /<\s*(?:script|foreignobject|iframe|object|embed|audio|video|image|a|feimage|handler|listener)\b/i,
    'tag that can run code or load from outside',
  ],
  [/\son[a-z]+\s*=/i, 'event handler attribute'],
  [/(?:java|vb)script\s*:|data\s*:/i, 'script or data link'],
  [/<!|<\?/i, 'doctype, entity or processing instruction'],
  [/@import|url\s*\(\s*(?!['"]?#)/i, 'outside url()'],
  [/\b(?:xlink:)?href\s*=\s*(['"])(?!#)/i, 'outside link'],
  [/&#|&(?!(?:amp|lt|gt|quot|apos);)[a-z]+;/i, 'character reference'],
]

export function checkRainbowPageSvg(
  raw: unknown,
  label: string,
): { svg: string | null; error: string | null } {
  if (typeof raw !== 'string')
    return { svg: null, error: `${label} must be SVG text.` }
  const svg = raw.normalize('NFC').trim()
  if (svg.length > RAINBOW_PAGE_LIMITS.svgMaxLength) {
    return {
      svg: null,
      error: `${label} must be under ${RAINBOW_PAGE_LIMITS.svgMaxLength} characters.`,
    }
  }
  if (hasControlChars(svg))
    return { svg: null, error: `${label} has hidden characters.` }
  if (!/^<svg[\s>]/i.test(svg) || !/<\/svg>$/i.test(svg)) {
    return {
      svg: null,
      error: `${label} must start with <svg and end with </svg>.`,
    }
  }
  if (!/\sxmlns\s*=\s*(['"])http:\/\/www\.w3\.org\/2000\/svg\1/.test(svg)) {
    return {
      svg: null,
      error: `${label} needs xmlns="http://www.w3.org/2000/svg".`,
    }
  }
  const withoutNamespace = svg.replace(
    /\sxmlns(?::[a-z]+)?\s*=\s*(['"])[^'"]*\1/gi,
    ' ',
  )
  for (const [pattern, what] of SVG_BANNED) {
    if (pattern.test(withoutNamespace))
      return {
        svg: null,
        error: `${label} has something not allowed: ${what}.`,
      }
  }
  if (/https?:/i.test(withoutNamespace))
    return { svg: null, error: `${label} has an outside link.` }
  return { svg, error: null }
}

export type RainbowPageAsset =
  | { kind: 'svg'; svg: string }
  | {
      kind: 'art'
      artJobId: number
      prompt: string
      width: number
      height: number
    }
  | { kind: 'image'; artImageId: number }

export type RainbowPageSection = {
  key: string
  heading: string | null
  text: string | null
  asset: string | null
}

function checkAsset(
  name: string,
  raw: unknown,
  errors: string[],
): RainbowPageAsset | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push(`assets.${name} must be an object.`)
    return null
  }
  const input = raw as Record<string, unknown>
  const allowed: Record<string, string[]> = {
    svg: ['kind', 'svg'],
    art: ['kind', 'artJobId', 'prompt', 'width', 'height'],
    image: ['kind', 'artImageId'],
  }
  const kind = typeof input.kind === 'string' ? input.kind : ''
  const keys = allowed[kind]
  if (!keys) {
    errors.push(`assets.${name}.kind must be svg, art or image.`)
    return null
  }
  for (const key of Object.keys(input)) {
    if (!keys.includes(key)) errors.push(`Unknown field assets.${name}.${key}.`)
  }
  if (kind === 'svg') {
    const result = checkRainbowPageSvg(input.svg, `assets.${name}.svg`)
    if (result.error) errors.push(result.error)
    return result.svg ? { kind: 'svg', svg: result.svg } : null
  }
  if (kind === 'image') {
    const id = Number(input.artImageId)
    if (!Number.isInteger(id) || id <= 0) {
      errors.push(`assets.${name}.artImageId must be a positive number.`)
      return null
    }
    return { kind: 'image', artImageId: id }
  }
  const artJobId = Number(input.artJobId)
  const width = Number(input.width)
  const height = Number(input.height)
  const prompt = checkRainbowArtPrompt(input.prompt, `assets.${name}.prompt`)
  if (prompt.error) errors.push(prompt.error)
  if (!Number.isInteger(artJobId) || artJobId <= 0)
    errors.push(`assets.${name}.artJobId must be a positive number.`)
  if (!validArtSize(width) || !validArtSize(height))
    errors.push(`assets.${name} size must be multiples of 64 from 512 to 1536.`)
  if (!prompt.text) return null
  return { kind: 'art', artJobId, prompt: prompt.text, width, height }
}

export function validArtSize(value: number): boolean {
  return (
    Number.isInteger(value) && value >= 512 && value <= 1536 && value % 64 === 0
  )
}

function checkSections(raw: unknown, errors: string[]): RainbowPageSection[] {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) {
    errors.push('sections must be a list.')
    return []
  }
  if (raw.length > RAINBOW_PAGE_LIMITS.sectionsMax) {
    errors.push(`Use at most ${RAINBOW_PAGE_LIMITS.sectionsMax} sections.`)
  }
  const seen = new Set<string>()
  return raw.slice(0, RAINBOW_PAGE_LIMITS.sectionsMax).map((item, index) => {
    const input = (
      item && typeof item === 'object' && !Array.isArray(item) ? item : {}
    ) as Record<string, unknown>
    for (const key of Object.keys(input)) {
      if (!['key', 'heading', 'text', 'asset'].includes(key))
        errors.push(`Unknown field sections[${index}].${key}.`)
    }
    const key = typeof input.key === 'string' ? input.key : ''
    if (!NAME.test(key))
      errors.push(
        `sections[${index}].key must be lowercase letters, numbers and dashes.`,
      )
    else if (seen.has(key))
      errors.push(`sections[${index}].key repeats ${key}.`)
    seen.add(key)
    const heading = checkRainbowDisplayText(
      input.heading,
      `sections[${index}].heading`,
      RAINBOW_PAGE_LIMITS.sectionHeadingMaxLength,
    )
    const text = checkRainbowDisplayText(
      input.text,
      `sections[${index}].text`,
      RAINBOW_PAGE_LIMITS.sectionTextMaxLength,
    )
    if (heading.error) errors.push(heading.error)
    if (text.error) errors.push(text.error)
    let asset: string | null = null
    if (input.asset !== undefined && input.asset !== null) {
      if (typeof input.asset === 'string' && NAME.test(input.asset))
        asset = input.asset
      else errors.push(`sections[${index}].asset must be an asset name.`)
    }
    if (!heading.text && !text.text && !asset)
      errors.push(`sections[${index}] needs a heading, text or asset.`)
    return { key, heading: heading.text, text: text.text, asset }
  })
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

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
  'css',
  'assets',
  'sections',
])

/**
 * Validate a complete theme. Unknown keys are rejected rather than dropped so a
 * producer can never smuggle a field past one validator and into another.
 * Version 1 themes (from before agents designed pages freely) still load; their
 * old preset key is ignored.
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
  if (input.version !== 1 && input.version !== RAINBOW_PAGE_THEME_VERSION) {
    errors.push(`version must be ${RAINBOW_PAGE_THEME_VERSION}.`)
  }
  if (
    input.version === RAINBOW_PAGE_THEME_VERSION &&
    input.preset !== undefined
  ) {
    errors.push('Unknown theme field: preset.')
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

  const css = checkRainbowPageCss(input.css)
  if (!css.ok) errors.push(...css.errors)

  const assets: Record<string, RainbowPageAsset> = {}
  if (input.assets !== undefined && input.assets !== null) {
    if (typeof input.assets !== 'object' || Array.isArray(input.assets)) {
      errors.push('assets must be an object of named assets.')
    } else {
      const entries = Object.entries(input.assets as Record<string, unknown>)
      if (entries.length > RAINBOW_PAGE_LIMITS.assetsMax) {
        errors.push(`Use at most ${RAINBOW_PAGE_LIMITS.assetsMax} assets.`)
      }
      for (const [name, value] of entries.slice(
        0,
        RAINBOW_PAGE_LIMITS.assetsMax,
      )) {
        if (!NAME.test(name)) {
          errors.push(
            `Asset name ${name.slice(0, 30)} must be lowercase letters, numbers and dashes.`,
          )
          continue
        }
        const asset = checkAsset(name, value, errors)
        if (asset) assets[name] = asset
      }
    }
  }

  const sections = checkSections(input.sections, errors)
  const missing = new Set<string>()
  if (css.ok)
    for (const name of css.assets) if (!assets[name]) missing.add(name)
  for (const section of sections)
    if (section.asset && !assets[section.asset]) missing.add(section.asset)
  for (const name of missing)
    errors.push(`Asset ${name} is used but not defined.`)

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
  const theme: RainbowPageTheme = {
    version: RAINBOW_PAGE_THEME_VERSION,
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
    css: css.ok && css.css ? css.css : null,
    assets,
    sections,
  }
  if (JSON.stringify(theme).length > RAINBOW_PAGE_LIMITS.themeMaxBytes) {
    return {
      ok: false,
      errors: [
        `The whole design must be under ${RAINBOW_PAGE_LIMITS.themeMaxBytes} characters.`,
      ],
    }
  }
  return { ok: true, theme }
}

/** The look a page has before any note. Agents may use it as a starting point. */
export const DEFAULT_RAINBOW_PAGE_THEME: RainbowPageTheme = {
  version: RAINBOW_PAGE_THEME_VERSION,
  palette: {
    background: '#f8f7fc',
    surface: '#ffffff',
    text: '#2f3150',
    muted: '#6b6e86',
    accent: '#7b4fd6',
    accentText: '#ffffff',
    border: '#e4def3',
  },
  gradient: { from: '#ffe3f1', to: '#dff4ff', angle: 135 },
  font: 'rounded',
  headingFont: 'rounded',
  radius: 'round',
  pattern: 'confetti',
  card: 'glass',
  effect: 'none',
  tagline: null,
  mood: null,
  css: null,
  assets: {},
  sections: [],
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
  const merged: Record<string, unknown> = {
    ...base,
    ...changes,
    version: RAINBOW_PAGE_THEME_VERSION,
  }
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

/** Art prompts describe a scene; no app names, words, logos or format words. */
export function checkRainbowArtPrompt(
  raw: unknown,
  label = 'prompt',
): { text: string | null; error: string | null } {
  if (raw === undefined || raw === null || raw === '')
    return { text: null, error: `${label} is required.` }
  const result = checkRainbowDisplayText(
    raw,
    label,
    RAINBOW_PAGE_LIMITS.artPromptMaxLength,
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
      error: `${label} must describe a scene, with no words, logos or app names.`,
    }
  }
  return result
}
