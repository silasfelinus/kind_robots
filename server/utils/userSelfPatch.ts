import { createError } from 'h3'

export const USER_SELF_PATCH_TEXT_FIELDS = new Set<string>([
  'username',
  'email',
  'name',
  'address1',
  'address2',
  'avatarImage',
  'bio',
  'city',
  'country',
  'state',
  'phone',
  'timezone',
  'languages',
  'discordUrl',
  'facebookUrl',
  'instagramUrl',
  'kindrobotsUrl',
  'twitterUrl',
  'designerName',
  'artPrompt',
])

export const USER_SELF_PATCH_BOOL_FIELDS = new Set<string>([
  'isPublic',
  'showMature',
  'customIcons',
  'allowFriendRequests',
  'listInDirectory',
])

export const USER_SELF_PATCH_JSON_FIELDS = new Set<string>([
  'vibes',
  'artModels',
  'textModels',
  'blockList',
  'hiddenServerIds',
])

export const USER_SELF_PATCH_DATE_FIELDS = new Set<string>(['birthday'])

export const USER_SELF_PATCH_ID_FIELDS = new Set<string>([
  'artImageId',
  'preferredArtServerId',
  'preferredTextServerId',
])

export const USER_SELF_PATCH_ENUM_FIELDS: Record<string, Set<string>> = {
  messagePolicy: new Set(['EVERYONE', 'FRIENDS', 'NONE']),
  newsletterFrequency: new Set([
    'NEVER',
    'SPECIAL',
    'MONTHLY',
    'WEEKLY',
    'DAILY',
  ]),
}

function toBooleanLike(value: unknown): boolean | undefined {
  if (value === undefined) return undefined
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'y', 'on'].includes(normalized)) return true
    if (['false', '0', 'no', 'n', 'off'].includes(normalized)) return false
  }
  if (typeof value === 'number') return value !== 0
  return undefined
}

function toDateLike(value: unknown): Date | undefined {
  if (value == null) return undefined
  const parsed = new Date(String(value))
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

function toStringOrJson(value: unknown): string | null {
  if (value == null) return null
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

function normalizeSmartBar(value: unknown): string | null {
  if (value == null) return null

  const rawValues = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [value]

  const ids = rawValues
    .map((entry) => Number(entry))
    .filter((id) => Number.isInteger(id) && id > 0)

  const uniqueIds = [...new Set(ids)]

  return uniqueIds.length ? uniqueIds.join(',') : ''
}

function normalizeOptionalId(value: unknown): number | null | undefined {
  if (value == null || value === '') return null

  const id = Number(value)

  return Number.isInteger(id) && id > 0 ? id : undefined
}

function isOversizedAvatarPayload(value: unknown): boolean {
  if (typeof value !== 'string') return false

  const clean = value.trim()

  return clean.startsWith('data:image/') || clean.length > 5000
}

export function buildSelfServiceUserPatch(
  body: Record<string, unknown>,
): Record<string, unknown> {
  const updateData: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(body)) {
    if (key === 'smartBar') {
      updateData[key] = normalizeSmartBar(value)
      continue
    }

    if (USER_SELF_PATCH_ID_FIELDS.has(key)) {
      const id = normalizeOptionalId(value)
      if (id !== undefined) updateData[key] = id
      continue
    }

    if (USER_SELF_PATCH_DATE_FIELDS.has(key)) {
      const parsed = toDateLike(value)
      if (parsed) updateData[key] = parsed
      else if (value == null) updateData[key] = null
      continue
    }

    if (USER_SELF_PATCH_BOOL_FIELDS.has(key)) {
      const flag = toBooleanLike(value)
      if (flag !== undefined) updateData[key] = flag
      continue
    }

    if (USER_SELF_PATCH_JSON_FIELDS.has(key)) {
      updateData[key] = toStringOrJson(value)
      continue
    }

    if (Object.hasOwn(USER_SELF_PATCH_ENUM_FIELDS, key)) {
      const enumValues = USER_SELF_PATCH_ENUM_FIELDS[key]
      if (enumValues && typeof value === 'string' && enumValues.has(value)) {
        updateData[key] = value
      }
      continue
    }

    if (USER_SELF_PATCH_TEXT_FIELDS.has(key)) {
      updateData[key] = value
      continue
    }
  }

  if (isOversizedAvatarPayload(updateData.avatarImage)) {
    if (updateData.artImageId) {
      delete updateData.avatarImage
    } else {
      throw createError({
        statusCode: 400,
        message:
          'Avatar image payload is too large. Save the image as ArtImage and set artImageId instead.',
      })
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw createError({
      statusCode: 400,
      message: 'No updatable fields present.',
    })
  }

  if (
    typeof updateData.smartBar === 'string' &&
    updateData.smartBar.length > 5000
  ) {
    throw createError({
      statusCode: 400,
      message: 'smartBar payload is too large.',
    })
  }

  return updateData
}
