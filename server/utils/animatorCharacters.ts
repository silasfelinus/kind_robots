import { createError, getRouterParam, readBody, type H3Event } from 'h3'
import { readAccountSave } from './gameSaves'
import prisma from './prisma'
import type { SceneViewer } from './animatorSceneAccess'
import { record } from '~/utils/animatorSceneRead'
import {
  MAX_RECIPE_JSON,
  readCharacterRecipe,
  type CharacterRecipe,
} from '~/utils/characterRecipe'

/**
 * Built characters are account saves, one row each under this slug prefix.
 * They are cast for scenes, and never touch the account's own avatar.
 */
export const CHARACTER_SLUG_PREFIX = 'animator-character:'
export const MAX_CHARACTERS = 100
const CHARACTER_ID = /^[a-f0-9]{16}$/
const NAME_MAX = 60

export type SavedCharacter = { name: string; recipe: CharacterRecipe }

export const characterSlug = (id: string) => CHARACTER_SLUG_PREFIX + id

function characterName(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const name = value.replace(/\p{C}/gu, ' ').replace(/\s+/g, ' ').trim()
  return name && name.length <= NAME_MAX ? name : null
}

function character(value: unknown): SavedCharacter | null {
  if (!record(value)) return null
  const name = characterName(value.name)
  const recipe = readCharacterRecipe(value.recipe)
  return name && recipe ? { name, recipe } : null
}

export function readSavedCharacter(payload: string): SavedCharacter | null {
  try {
    const row: unknown = JSON.parse(payload)
    return record(row) && row.version === 1 ? character(row) : null
  } catch {
    return null
  }
}

export function characterPayload(saved: SavedCharacter): string {
  return JSON.stringify({ version: 1, ...saved })
}

export function routeCharacterId(event: H3Event): string {
  const id = getRouterParam(event, 'id') ?? ''
  if (!CHARACTER_ID.test(id))
    throw createError({ statusCode: 404, message: 'Character not found.' })
  return id
}

export async function readCharacterBody(event: H3Event) {
  const body = await readBody<unknown>(event).catch(() => null)
  const saved = character(body)
  if (
    !record(body) ||
    !saved ||
    characterPayload(saved).length > MAX_RECIPE_JSON
  )
    throw createError({
      statusCode: 400,
      message: `Give the character a name of up to ${NAME_MAX} characters and try again.`,
    })
  return { body, saved }
}

export async function findCharacter(owner: SceneViewer, id: string) {
  const row = await readAccountSave(
    prisma.arcadeCabinetSave,
    owner.userId,
    characterSlug(id),
  )
  if (!row)
    throw createError({ statusCode: 404, message: 'Character not found.' })
  const saved = readSavedCharacter(row.payload)
  if (!saved)
    throw createError({
      statusCode: 409,
      message: 'This character was saved in a format this studio cannot read.',
    })
  return { row, saved }
}

export async function ownsCharacter(userId: number, id: string) {
  const row = await readAccountSave(
    prisma.arcadeCabinetSave,
    userId,
    characterSlug(id),
  )
  return Boolean(row && readSavedCharacter(row.payload))
}
