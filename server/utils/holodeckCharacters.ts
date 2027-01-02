import { createHash } from 'node:crypto'
import { createError, getRouterParam, readRawBody, type H3Event } from 'h3'
import { readAccountSave } from './gameSaves'
import prisma from './prisma'
import { MeshRefusal, parseGlb } from '~/utils/meshGlb'

/**
 * The light copy of a built character that its owner sent to Holodeck, one row
 * each beside the character. Anyone of the household who stands in a room with
 * it may see it. Taking it out, or deleting the character, ends that.
 */
export const HOLODECK_SLUG_PREFIX = 'holodeck-character:'
const MAX_BYTES = 2 * 1024 * 1024
const MAX_TRIANGLES = 16_000
const CLIPS = ['idle', 'walk', 'wave', 'dance']
const EXTENSIONS = ['KHR_mesh_quantization', 'EXT_texture_webp']
const REFERENCE = /^([1-9]\d{0,9})-([a-f0-9]{16})$/

export const holodeckSlug = (id: string) => HOLODECK_SLUG_PREFIX + id

function refusal(message: string) {
  return createError({ statusCode: 400, message })
}

function checkLightCharacter(bytes: Uint8Array) {
  const { doc } = parseGlb(bytes)
  const clips = (doc.animations ?? []) as { name?: string }[]
  const triangles = (doc.meshes ?? [])
    .flatMap(({ primitives }) => primitives)
    .reduce((sum, { indices }) => {
      const corners = doc.accessors?.[indices ?? -1]?.count
      return sum + (corners ? corners / 3 : Infinity)
    }, 0)
  if (
    doc.skins?.length !== 1 ||
    CLIPS.some((name) => !clips.some((clip) => clip.name === name)) ||
    triangles > MAX_TRIANGLES ||
    (doc.extensionsUsed ?? []).some((name) => !EXTENSIONS.includes(name))
  )
    throw new MeshRefusal('This is not a character a headset can show.')
}

export async function readLightCharacter(event: H3Event): Promise<Buffer> {
  const bytes = await readRawBody(event, false).catch(() => undefined)
  if (!bytes?.length || bytes.length > MAX_BYTES)
    throw refusal('The character is missing or larger than 2 MB.')
  try {
    checkLightCharacter(bytes)
  } catch (error) {
    throw refusal(
      error instanceof MeshRefusal
        ? error.message
        : 'This character could not be read.',
    )
  }
  return bytes
}

export async function sendToHolodeck(
  userId: number,
  id: string,
  bytes: Buffer,
) {
  const key = { userId, gameSlug: holodeckSlug(id) }
  const payload = bytes.toString('base64')
  await prisma.arcadeCabinetSave.upsert({
    where: { userId_gameSlug: key },
    create: { ...key, payload },
    update: { payload, revision: { increment: 1 } },
    select: { revision: true },
  })
}

export async function takeOutOfHolodeck(userId: number, id: string) {
  await prisma.arcadeCabinetSave.deleteMany({
    where: { userId, gameSlug: holodeckSlug(id) },
  })
}

/** When each character of this owner was last sent, by id. */
export async function sentToHolodeck(userId: number) {
  const rows = await prisma.arcadeCabinetSave.findMany({
    where: { userId, gameSlug: { startsWith: HOLODECK_SLUG_PREFIX } },
    select: { gameSlug: true, updatedAt: true },
  })
  return new Map(
    rows.map(({ gameSlug, updatedAt }) => [
      gameSlug.slice(HOLODECK_SLUG_PREFIX.length),
      updatedAt,
    ]),
  )
}

/** The model behind an "owner-character" reference in a room. */
export async function holodeckCharacterModel(event: H3Event) {
  const match = REFERENCE.exec(getRouterParam(event, 'ref') ?? '')
  const row =
    match &&
    (await readAccountSave(
      prisma.arcadeCabinetSave,
      Number(match[1]),
      holodeckSlug(match[2]!),
    ))
  if (!row) throw createError({ statusCode: 404, message: 'Not in Holodeck.' })
  const bytes = Buffer.from(row.payload, 'base64')
  return { bytes, sha256: createHash('sha256').update(bytes).digest('hex') }
}
