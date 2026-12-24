import { parseHeadFeatures, type HeadFeatures } from './headFeatures'
import { parseMakeover, type Makeover } from './makeover'
import { parseStarterPieces, type StarterPieces } from './starterCostume'

export type PlayerAppearance = {
  body: 'default'
  skin: string
  hair: string
  outfit: string
  gloves: string
  pieces?: StarterPieces
  head?: HeadFeatures
  makeover?: Makeover
}

export type PlayerAvatar = {
  version: 1
  revision: number
  appearance: PlayerAppearance
}

export const defaultAppearance = (): PlayerAppearance => ({
  body: 'default',
  skin: '#b98768',
  hair: '#352b28',
  outfit: '#347b81',
  gloves: '#263746',
})

function exact(value: unknown, keys: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid avatar object.')
  const row = value as Record<string, unknown>
  if (
    Object.keys(row).length !== keys.length ||
    keys.some((key) => !Object.hasOwn(row, key))
  )
    throw new Error('Invalid avatar fields.')
  return row
}

function color(value: unknown): string {
  if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value))
    throw new Error('Invalid avatar color.')
  return value.toLowerCase()
}

function revision(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 2_147_483_647
  )
    throw new Error('Invalid avatar revision.')
  return value
}

export function parseAppearance(value: unknown): PlayerAppearance {
  const keys = ['body', 'skin', 'hair', 'outfit', 'gloves']
  if (value && typeof value === 'object' && Object.hasOwn(value, 'pieces'))
    keys.push('pieces')
  if (value && typeof value === 'object' && Object.hasOwn(value, 'head'))
    keys.push('head')
  if (value && typeof value === 'object' && Object.hasOwn(value, 'makeover'))
    keys.push('makeover')
  const row = exact(value, keys)
  if (row.body !== 'default') throw new Error('Unsupported avatar body.')
  return {
    body: 'default',
    skin: color(row.skin),
    hair: color(row.hair),
    outfit: color(row.outfit),
    gloves: color(row.gloves),
    ...(Object.hasOwn(row, 'pieces')
      ? { pieces: parseStarterPieces(row.pieces) }
      : {}),
    ...(Object.hasOwn(row, 'head')
      ? { head: parseHeadFeatures(row.head) }
      : {}),
    ...(Object.hasOwn(row, 'makeover')
      ? { makeover: parseMakeover(row.makeover) }
      : {}),
  }
}

export function parseAvatar(value: unknown): PlayerAvatar {
  const row = exact(value, ['version', 'revision', 'appearance'])
  if (row.version !== 1) throw new Error('Unsupported avatar version.')
  return {
    version: 1,
    revision: revision(row.revision),
    appearance: parseAppearance(row.appearance),
  }
}

export function parseAvatarUpdate(value: unknown) {
  const row = exact(value, ['baseRevision', 'appearance'])
  const baseRevision = revision(row.baseRevision)
  if (baseRevision === 2_147_483_647)
    throw new Error('Avatar revision exhausted.')
  return {
    baseRevision,
    appearance:
      row.appearance === null
        ? defaultAppearance()
        : parseAppearance(row.appearance),
  }
}

export function defaultAvatar(): PlayerAvatar {
  return { version: 1, revision: 0, appearance: defaultAppearance() }
}

export type AvatarStorage = {
  read(userId: number): Promise<{ revision: number; payload: string } | null>
  create(userId: number, revision: number, payload: string): Promise<boolean>
  update(
    userId: number,
    baseRevision: number,
    revision: number,
    payload: string,
  ): Promise<boolean>
}

export class AvatarConflict extends Error {}

export async function loadPlayerAvatar(
  storage: AvatarStorage,
  userId: number,
): Promise<PlayerAvatar> {
  const row = await storage.read(userId)
  return row
    ? parseAvatar({
        version: 1,
        revision: row.revision,
        appearance: JSON.parse(row.payload),
      })
    : defaultAvatar()
}

export async function savePlayerAvatar(
  storage: AvatarStorage,
  userId: number,
  input: ReturnType<typeof parseAvatarUpdate>,
): Promise<PlayerAvatar> {
  const { baseRevision, appearance } = input
  const revision = baseRevision + 1
  const payload = JSON.stringify(appearance)
  const saved =
    baseRevision === 0
      ? await storage.create(userId, revision, payload)
      : await storage.update(userId, baseRevision, revision, payload)
  if (!saved) throw new AvatarConflict('Avatar changed on another device.')
  return { version: 1, revision, appearance }
}
