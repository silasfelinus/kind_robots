// /utils/gameCastBackfill/index.ts
//
// Cast backfill: turn a Play game's own cast code into Character resources
// and link each one to the game (GameAppearance, status WIRED, source
// BACKFILL). Phase 2 of the World explorer plan (Claude Doc "Kind Robots World
// explorer: resource map and plan", 2026-12-13).
//
// Like utils/gameAppearanceBackfill.ts, a wave is data. buildCastWaveSql()
// turns it into the statements a Prisma migration carries, so the rows land on
// the same unattended path every schema change takes (scripts/deploy-unraid.sh
// runs `prisma migrate deploy`). For each character the SQL:
// Canon rows that another sync owns (the Zuzu reconcile) are link only:
// matched by pinned id and slug, never created, filled or re-slugged.
// 1. looks for an existing row: a pinned id AND slug, then any reuse slug,
//    then the wave's namespaced slug, then a name that exactly one public
//    row has (a private row belongs to someone and is never adopted);
// 2. inserts a bare row (name, slug, game) only when nothing matched;
// 3. fills ONLY the empty fields of the row. A field that already
//    holds text, hand-written or a first draft, is never overwritten, and
//    nothing is ever deleted;
// 4. links the row to the game, leaving an existing CARD or CANON link as it
//    was and promoting a PLANNED link to WIRED.
//
// Re-running a wave is a no-op. verifyGameCastBackfill.test.ts pins each
// migration file to this builder's output.
import { findGame, isGameRole } from '../gameRegistry'
import { sqlString } from '../gameAppearanceBackfill'

export type CastFields = {
  species?: string
  class?: string
  title?: string
  honorific?: string
  backstory?: string
  personality?: string
  voice?: string
  sampleResponse?: string
  quirks?: string
  drive?: string
  presentation?: string
  artPrompt?: string
  imagePath?: string
}

export type CastCharacter = {
  /** The game's own id for this character, stored as gameEntityKey. */
  key: string
  name: string
  role: string
  /** Namespaced slug given to a new row, or to a reused row with none. */
  slug: string
  /** An existing row known by id: matched only when id AND slug agree. */
  pin?: { id: number; slug: string }
  /** Other slugs an existing row for this character may carry. */
  reuseSlugs?: string[]
  /** Match an existing row by exact name when exactly one row has it. */
  matchByName: boolean
  /**
   * A canon row owned by another sync (the Zuzu reconcile): link it when the
   * pin matches, and never create, fill or re-slug it. Needs a pin.
   */
  linkOnly?: boolean
  /**
   * For a link-only character with no pin: the row another game's backfill
   * already linked under this key (a Space Couch navigator visiting Comet
   * City), however that row was matched there.
   */
  linkVia?: { gameKey: string; gameEntityKey: string }
  /** Further games the same row appears in, each linked like the first. */
  alsoIn?: Array<{ gameKey: string; role: string; key?: string }>
  /** Hidden from other visitors, for characters the game keeps secret. */
  secret?: boolean
  evidence: string
  fields: CastFields
}

export type CastWave = {
  key: string
  title: string
  gameKey: string
  characters: CastCharacter[]
}

const FIELD_LIMITS: Record<keyof CastFields, number | null> = {
  species: 764,
  class: 764,
  title: 256,
  honorific: 256,
  backstory: null,
  personality: null,
  voice: null,
  sampleResponse: null,
  quirks: null,
  drive: 764,
  presentation: 764,
  artPrompt: null,
  imagePath: 764,
}

const FIELD_ORDER = Object.keys(FIELD_LIMITS) as (keyof CastFields)[]

export const CHARACTER_OWNER_USER_ID = 1
export const COMPACT_ART_PROMPT_MAX = 280

/** Trim to a limit at a word boundary, ending with an ellipsis when cut. */
export function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, '')}…`
}

export function castSlug(...parts: string[]): string {
  return parts
    .join('-')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 255)
}

/** Field values exactly as they will be written, clipped to column limits. */
export function castFieldValues(
  character: CastCharacter,
): Array<[keyof CastFields | 'compactArtPrompt', string]> {
  const values: Array<[keyof CastFields | 'compactArtPrompt', string]> = []
  for (const field of FIELD_ORDER) {
    const raw = character.fields[field]?.trim()
    if (!raw) continue
    const limit = FIELD_LIMITS[field]
    values.push([field, limit ? clip(raw, limit) : raw])
  }
  const art = character.fields.artPrompt?.trim()
  if (art) values.push(['compactArtPrompt', clip(art, COMPACT_ART_PROMPT_MAX)])
  return values
}

export function validateCastWave(wave: CastWave): string[] {
  const problems: string[] = []
  const game = findGame(wave.gameKey)
  if (!game) return [`${wave.key}: unknown game ${wave.gameKey}`]
  const slugs = new Set<string>()
  const keys = new Set<string>()
  const names = new Set<string>()
  for (const character of wave.characters) {
    const label = `${wave.key}/${character.key}`
    if (!character.name.trim()) problems.push(`${label}: missing name`)
    if (character.name.length > 256) problems.push(`${label}: name too long`)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(character.slug)) {
      problems.push(`${label}: bad slug ${character.slug}`)
    }
    if (slugs.has(character.slug)) {
      problems.push(`${label}: duplicate slug ${character.slug}`)
    }
    slugs.add(character.slug)
    if (keys.has(character.key)) problems.push(`${label}: duplicate key`)
    keys.add(character.key)
    const name = character.name.toLowerCase()
    if (character.matchByName && names.has(name)) {
      problems.push(`${label}: name ${character.name} matches twice`)
    }
    names.add(name)
    if (!isGameRole(game.key, character.role)) {
      problems.push(`${label}: ${game.key} has no role ${character.role}`)
    }
    if (character.pin && !(character.pin.id > 0 && character.pin.slug)) {
      problems.push(`${label}: a pin needs a positive id and a slug`)
    }
    if (
      character.linkOnly &&
      ((!character.pin && !character.linkVia) || character.matchByName)
    ) {
      problems.push(
        `${label}: a link-only character matches by its pin or another game's link alone`,
      )
    }
    if (character.linkVia && !character.linkOnly) {
      problems.push(`${label}: linkVia is for link-only characters`)
    }
    if (character.linkVia && !findGame(character.linkVia.gameKey)) {
      problems.push(`${label}: unknown game ${character.linkVia.gameKey}`)
    }
    for (const extra of character.alsoIn ?? []) {
      const other = findGame(extra.gameKey)
      if (!other) problems.push(`${label}: unknown game ${extra.gameKey}`)
      else if (other.key === game.key) {
        problems.push(`${label}: ${other.key} is already the wave's game`)
      } else if (!isGameRole(other.key, extra.role)) {
        problems.push(`${label}: ${other.key} has no role ${extra.role}`)
      }
    }
    if (!character.fields.backstory && !character.fields.personality) {
      problems.push(`${label}: needs a backstory or personality`)
    }
  }
  return problems
}

type Game = NonNullable<ReturnType<typeof findGame>>

function linkStatement(game: Game, role: string, key: string): string {
  return [
    'INSERT INTO `GameAppearance` (`entityType`, `entityId`, `gameKey`, `role`, `gameEntityKey`, `status`, `source`, `projectId`, `updatedAt`)',
    `SELECT 'character', @cid, ${sqlString(game.key)}, ${sqlString(role)}, ${sqlString(key)}, 'WIRED', 'BACKFILL', (SELECT MIN(\`id\`) FROM \`Project\` WHERE \`conductorSlug\` = ${sqlString(game.conductorSlug)}), CURRENT_TIMESTAMP(3) FROM DUAL WHERE @cid IS NOT NULL`,
    "ON DUPLICATE KEY UPDATE `status` = IF(`status` = 'PLANNED', 'WIRED', `status`), `gameEntityKey` = COALESCE(`gameEntityKey`, VALUES(`gameEntityKey`));",
  ].join('\n')
}

function linkStatements(game: Game, character: CastCharacter): string[] {
  return [
    linkStatement(game, character.role, character.key),
    ...(character.alsoIn ?? []).map((extra) =>
      linkStatement(
        findGame(extra.gameKey)!,
        extra.role,
        extra.key ?? character.key,
      ),
    ),
  ]
}

function matchStatements(character: CastCharacter): string[] {
  const lines = ['SET @cid := NULL;']
  if (character.pin) {
    lines.push(
      `SET @cid := (SELECT \`id\` FROM \`Character\` WHERE \`id\` = ${character.pin.id} AND \`slug\` = ${sqlString(character.pin.slug)});`,
    )
  }
  const slugs = [...(character.reuseSlugs ?? []), character.slug]
  lines.push(
    `SET @cid := COALESCE(@cid, (SELECT MIN(\`id\`) FROM \`Character\` WHERE \`slug\` IN (${slugs.map(sqlString).join(', ')})));`,
  )
  if (character.matchByName) {
    lines.push(
      `SET @cid := COALESCE(@cid, (SELECT MIN(\`id\`) FROM \`Character\` WHERE \`name\` = ${sqlString(character.name)} AND \`isPublic\` = TRUE HAVING COUNT(*) = 1));`,
    )
  }
  return lines
}

export function buildCastCharacterSql(
  wave: CastWave,
  character: CastCharacter,
): string {
  const game = findGame(wave.gameKey)
  if (!game) throw new Error(`unknown game ${wave.gameKey}`)
  if (character.linkOnly && character.pin) {
    return [
      `-- ${character.name} (${character.role}, ${character.key}): ${character.evidence}; canon row, link only`,
      'SET @cid := NULL;',
      `SET @cid := (SELECT \`id\` FROM \`Character\` WHERE \`id\` = ${character.pin.id} AND \`slug\` = ${sqlString(character.pin.slug)});`,
      ...linkStatements(game, character),
    ].join('\n')
  }
  if (character.linkOnly && character.linkVia) {
    return [
      `-- ${character.name} (${character.role}, ${character.key}): ${character.evidence}; link only, the row ${character.linkVia.gameKey} links as ${character.linkVia.gameEntityKey}`,
      'SET @cid := NULL;',
      `SET @cid := (SELECT MIN(\`entityId\`) FROM \`GameAppearance\` WHERE \`entityType\` = 'character' AND \`gameKey\` = ${sqlString(character.linkVia.gameKey)} AND \`gameEntityKey\` = ${sqlString(character.linkVia.gameEntityKey)});`,
      ...linkStatements(game, character),
    ].join('\n')
  }
  const values = castFieldValues(character)
  const honorific = values.find(([field]) => field === 'honorific')
  const insertColumns = [
    'name',
    'slug',
    ...(honorific ? ['honorific'] : []),
    'genre',
    'designer',
    'isPublic',
    'userId',
    'updatedAt',
  ]
  const insertValues = [
    sqlString(clip(character.name, 256)),
    sqlString(character.slug),
    ...(honorific ? [sqlString(honorific[1])] : []),
    sqlString(game.key),
    sqlString(game.title),
    character.secret ? 'FALSE' : 'TRUE',
    `(SELECT \`id\` FROM \`User\` WHERE \`id\` = ${CHARACTER_OWNER_USER_ID})`,
    'CURRENT_TIMESTAMP(3)',
  ]
  const fills = [
    ...values
      .filter(([field]) => field !== 'honorific')
      .map(
        ([field, value]) =>
          `  \`${field}\` = COALESCE(NULLIF(TRIM(\`${field}\`), ''), ${sqlString(value)})`,
      ),
    `  \`genre\` = COALESCE(NULLIF(TRIM(\`genre\`), ''), ${sqlString(game.key)})`,
    `  \`designer\` = COALESCE(NULLIF(TRIM(\`designer\`), ''), ${sqlString(game.title)})`,
    `  \`slug\` = COALESCE(\`slug\`, ${sqlString(character.slug)})`,
  ]
  return [
    `-- ${character.name} (${character.role}, ${character.key}): ${character.evidence}`,
    ...matchStatements(character),
    `INSERT INTO \`Character\` (${insertColumns.map((column) => `\`${column}\``).join(', ')})`,
    `SELECT ${insertValues.join(', ')} FROM DUAL WHERE @cid IS NULL;`,
    `SET @cid := COALESCE(@cid, (SELECT \`id\` FROM \`Character\` WHERE \`slug\` = ${sqlString(character.slug)}));`,
    'UPDATE `Character` SET',
    fills.join(',\n'),
    'WHERE `id` = @cid;',
    ...linkStatements(game, character),
  ].join('\n')
}

export function buildCastWaveSql(wave: CastWave): string {
  const problems = validateCastWave(wave)
  if (problems.length) {
    throw new Error(`Cast wave ${wave.key} is invalid:\n${problems.join('\n')}`)
  }
  const header = [
    `-- Cast backfill wave: ${wave.key} (${wave.title}).`,
    '-- Generated by utils/gameCastBackfill; regenerate with',
    `-- npx tsx utils/scripts/planGameCastBackfill.ts --wave ${wave.key} --sql`,
    '-- Each character reuses an existing row (pinned id and slug, a known',
    '-- slug, or a name exactly one public row has) before it inserts one, fills only',
    '-- empty fields, never deletes, and links the row to the game.',
  ].join('\n')
  return `${header}\n\n${wave.characters.map((character) => buildCastCharacterSql(wave, character)).join('\n\n')}\n`
}

export type CastPlanSummary = {
  wave: string
  game: string
  total: number
  byRole: Record<string, number>
  pinned: number
  linkOnly: number
  withReuseSlugs: number
  secret: number
  withArt: number
  linkedElsewhere: number
}

export function summarizeCastWave(wave: CastWave): CastPlanSummary {
  const byRole: Record<string, number> = {}
  for (const character of wave.characters) {
    byRole[character.role] = (byRole[character.role] ?? 0) + 1
  }
  return {
    wave: wave.key,
    game: findGame(wave.gameKey)?.title ?? wave.gameKey,
    total: wave.characters.length,
    byRole,
    pinned: wave.characters.filter((c) => c.pin).length,
    linkOnly: wave.characters.filter((c) => c.linkOnly).length,
    withReuseSlugs: wave.characters.filter((c) => c.reuseSlugs?.length).length,
    secret: wave.characters.filter((c) => c.secret).length,
    withArt: wave.characters.filter((c) => c.fields.imagePath).length,
    linkedElsewhere: wave.characters.filter((c) => c.alsoIn?.length).length,
  }
}
