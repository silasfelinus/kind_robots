// utils/holodeck/companionAvatar.ts
//
// The Holodeck looks of the two companions, Serendipity and Sabrina Casanova.
// One shared look per sister (not per viewer): the owner dresses them in the
// Holodeck avatar maker and everyone who may see a sister sees that version.
// Same v1 procedural appearance as a player avatar, so the Holodeck renders
// and edits both with one body and one wardrobe. Sabrina is mature-only.
import {
  parseAppearance,
  parseAvatarUpdate,
  type PlayerAppearance,
} from './playerAvatar'

export const COMPANION_SLUGS = ['serendipity', 'sabrina'] as const
export type CompanionSlug = (typeof COMPANION_SLUGS)[number]

export const COMPANION_NAMES: Record<CompanionSlug, string> = {
  serendipity: 'Serendipity',
  sabrina: 'Sabrina Casanova',
}

/** Colors taken from each sister's full-body design (Conductor's CHARACTER-FOUNDRY.md). */
export const COMPANION_DEFAULTS: Record<CompanionSlug, PlayerAppearance> = {
  // Warm golden skin, black curls, purple jumpsuit with teal trim.
  serendipity: {
    body: 'default',
    skin: '#f8a860',
    hair: '#1d1a24',
    outfit: '#5f3577',
    gloves: '#3b9898',
  },
  // Light freckled skin, red bouffant, burgundy jumpsuit and long gloves.
  sabrina: {
    body: 'default',
    skin: '#edb48c',
    hair: '#b5451f',
    outfit: '#7b212d',
    gloves: '#781f2c',
  },
}

export type CompanionAvatar = {
  slug: CompanionSlug
  name: string
  editable: boolean
  version: 1
  revision: number
  appearance: PlayerAppearance
}

export function parseCompanionSlug(value: unknown): CompanionSlug | null {
  return typeof value === 'string' &&
    (COMPANION_SLUGS as readonly string[]).includes(value)
    ? (value as CompanionSlug)
    : null
}

/** Serendipity is for everyone; Sabrina only for mature-allowed viewers. */
export function visibleCompanions(mature: boolean): CompanionSlug[] {
  return COMPANION_SLUGS.filter((slug) => slug !== 'sabrina' || mature)
}

export type CompanionStorage = {
  read(
    slugs: readonly CompanionSlug[],
  ): Promise<{ slug: string; revision: number; payload: string }[]>
  create(
    slug: CompanionSlug,
    revision: number,
    payload: string,
    userId: number,
  ): Promise<boolean>
  update(
    slug: CompanionSlug,
    baseRevision: number,
    revision: number,
    payload: string,
    userId: number,
  ): Promise<boolean>
}

export class CompanionAvatarConflict extends Error {}

function companion(
  slug: CompanionSlug,
  editable: boolean,
  revision: number,
  appearance: PlayerAppearance,
): CompanionAvatar {
  return {
    slug,
    name: COMPANION_NAMES[slug],
    editable,
    version: 1,
    revision,
    appearance,
  }
}

export async function loadCompanionAvatars(
  storage: CompanionStorage,
  slugs: readonly CompanionSlug[],
  editable: boolean,
): Promise<CompanionAvatar[]> {
  const rows = new Map(
    (await storage.read(slugs)).map((row) => [row.slug, row] as const),
  )
  return slugs.map((slug) => {
    const row = rows.get(slug)
    if (!row)
      return companion(slug, editable, 0, { ...COMPANION_DEFAULTS[slug] })
    // A stored look that no longer parses falls back to the default rather
    // than breaking the room; the next save replaces it.
    let appearance: PlayerAppearance
    try {
      appearance = parseAppearance(JSON.parse(row.payload))
    } catch {
      appearance = { ...COMPANION_DEFAULTS[slug] }
    }
    return companion(slug, editable, row.revision, appearance)
  })
}

export function parseCompanionUpdate(value: unknown) {
  const row =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  // A reset (null appearance) restores the sister's own default look, not
  // the generic player default that parseAvatarUpdate would choose.
  const reset = row?.appearance === null
  const parsed = parseAvatarUpdate(value)
  return {
    baseRevision: parsed.baseRevision,
    reset,
    appearance: parsed.appearance,
  }
}

export async function saveCompanionAvatar(
  storage: CompanionStorage,
  slug: CompanionSlug,
  userId: number,
  input: ReturnType<typeof parseCompanionUpdate>,
): Promise<CompanionAvatar> {
  const appearance = input.reset
    ? { ...COMPANION_DEFAULTS[slug] }
    : input.appearance
  const revision = input.baseRevision + 1
  const payload = JSON.stringify(appearance)
  const saved =
    input.baseRevision === 0
      ? await storage.create(slug, revision, payload, userId)
      : await storage.update(
          slug,
          input.baseRevision,
          revision,
          payload,
          userId,
        )
  if (!saved)
    throw new CompanionAvatarConflict('Companion look changed elsewhere.')
  return companion(slug, true, revision, appearance)
}
