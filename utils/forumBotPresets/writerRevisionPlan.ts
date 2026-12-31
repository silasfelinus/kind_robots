import { LEGACY_WRITER_PRESETS, WRITER_PRESETS } from './writers'
import { FORUM_BOT_PRESET_MINDS, LEGACY_FORUM_BOT_PRESET_MINDS } from './minds'
import {
  FORUM_BOT_PRESET_CRAFTS,
  LEGACY_FORUM_BOT_PRESET_CRAFTS,
} from './crafts'

type IdentityFields = {
  bio: string
  role: string
  statement: string
  inspirations: string
  style: string
  education: string | null
  philosophers: string | null
  philosophies: string | null
}

type CraftFields = {
  kind: string
  inspirations: string
  style: string
}

type ExistingWriter = IdentityFields & {
  id: number
  userId: number
  name: string
  kind: string
  isActive: boolean
  isMature: boolean
  characterId: number | null
  chatBotId: number | null
}

// A dry-run planner, not a startup migration. Only the original preset
// mapping may supply the key and bot ID. Never overwrite owner edits.
export function planWriterRevision(
  preset: { key: string; botId: number },
  bot: ExistingWriter,
  crafts: readonly CraftFields[],
) {
  const before = LEGACY_WRITER_PRESETS.find((row) => row.key === preset.key)
  const after = WRITER_PRESETS.find((row) => row.key === preset.key)
  if (
    !before ||
    !after ||
    bot.id !== preset.botId ||
    bot.userId !== 1 ||
    !bot.isActive ||
    bot.characterId !== null ||
    bot.chatBotId !== null ||
    bot.kind !== before.kind ||
    bot.name !== before.name ||
    bot.isMature !== Boolean(before.isMature)
  )
    return null

  const identity = (
    row: NonNullable<typeof before>,
    mind: (typeof FORUM_BOT_PRESET_MINDS)[string],
  ): IdentityFields => ({
    bio: row.bio,
    role: row.role ?? '',
    statement: row.statement,
    inspirations: row.inspirations,
    style: row.style,
    education: mind.education,
    philosophers: mind.philosophers,
    philosophies: mind.philosophies,
  })
  const original = identity(before, LEGACY_FORUM_BOT_PRESET_MINDS[preset.key]!)
  const revised = identity(after, FORUM_BOT_PRESET_MINDS[preset.key]!)
  const keys = Object.keys(original) as (keyof IdentityFields)[]
  const unchanged = keys.every((key) => bot[key] === original[key])
  if (!unchanged) return null

  const oldCrafts = LEGACY_FORUM_BOT_PRESET_CRAFTS[preset.key]
  const newCrafts = FORUM_BOT_PRESET_CRAFTS[preset.key]
  const craftPatches = (['ART', 'DIRECTOR'] as const).flatMap((kind) => {
    const saved = crafts.find((craft) => craft.kind === kind)
    const legacy = oldCrafts?.[kind]
    const revision = newCrafts?.[kind]
    if (
      !saved ||
      !legacy ||
      !revision ||
      saved.inspirations !== legacy.inspirations ||
      saved.style !== legacy.style
    )
      return []
    return [
      {
        kind,
        before: { inspirations: saved.inspirations, style: saved.style },
        after: { inspirations: revision.inspirations, style: revision.style },
      },
    ]
  })
  return { botId: bot.id, before: original, after: revised, craftPatches }
}
