// /utils/characterFields.ts
//
// What may be sent to create or change a Character. The routes refuse anything
// else, so the store leaves the rest of a loaded row out when it saves one.
export const CHARACTER_WRITABLE_FIELDS = [
  'name',
  'slug',
  'honorific',
  'title',
  'role',
  'class',
  'species',
  'gender',
  'presentation',
  'genre',
  'alignment',
  'personality',
  'sampleResponse',
  'voice',
  'drive',
  'backstory',
  'achievements',
  'quirks',
  'education',
  'philosophers',
  'philosophies',
  'luck',
  'might',
  'wits',
  'grace',
  'charm',
  'empathy',
  'artPrompt',
  'imagePath',
  'icon',
  'allowReviews',
  'experience',
  'level',
  'designer',
  'isPublic',
  'isMature',
  'isActive',
  'artImageId',
  'rewardIds',
  'scenarioIds',
  'dreamIds',
] as const

/** Shown when a Character has no picture, or the picture is gone. */
export const CHARACTER_PLACEHOLDER =
  '/images/characters/fallbacks/alien-01.webp'

/** A name with its title: "Amica, Mascot Prime", "Ampersand the Conjunction".
 * Everyone starts as an "adventurer", so only a title somebody gave shows. */
export function characterFullName(character: {
  name?: string | null
  honorific?: string | null
}): string {
  const name = character.name?.trim() ?? ''
  const title = character.honorific?.trim() ?? ''
  if (!title || title === 'adventurer') return name
  if (!name) return title
  if (name.toLowerCase().includes(title.toLowerCase())) return name
  if (/^[A-Z][a-z]+\.$/.test(title)) return `${title} ${name}`
  return /^the\s/i.test(title) ? `${name} ${title}` : `${name}, ${title}`
}
