// /server/utils/forumBotMinds.ts
//
// Gives every bot an education, philosophers and philosophies once. The
// ready-made bots, and copies of them, get the ones written for them; any
// other bot gets the school that suits its bio. Only bots nobody was asked
// about are touched, so what a maker wrote or emptied stays that way.
//
// A Character of Kind Robots has its own, and its bot follows that one
// (creativeProfiles.ts). The site owner's own Characters are filled in here
// too; other people's only when their owner writes one or brings them over.
import prisma from './prisma'
import { mindOf } from './creativeProfiles'
import { characterFacts, creativeBio } from '~/utils/creativeProfiles'
import { suggestForumBotMind, type ForumBotMind } from '~/utils/forumBotMind'
import { FORUM_BOT_PRESETS } from '~/utils/forumBotPresets'
import { FORUM_BOT_PRESET_MINDS } from '~/utils/forumBotPresets/minds'

const SITE_OWNER = 1
const NOT_ASKED = { education: null, philosophers: null, philosophies: null }

/** The mind a bot starts with when its maker gave it none. */
export function startingForumBotMind(
  bot: { name: string; kind: string; bio: string },
  presetKey?: string,
): ForumBotMind {
  const key =
    presetKey ??
    FORUM_BOT_PRESETS.find(
      (preset) => preset.name === bot.name && preset.kind === bot.kind,
    )?.key
  return (key && FORUM_BOT_PRESET_MINDS[key]) || suggestForumBotMind(bot)
}

/** Fill in every bot that has none yet. Returns how many there were. */
export async function giveForumBotsMinds(): Promise<number> {
  const bots = await prisma.forumBot.findMany({
    where: { isActive: true, characterId: null, ...NOT_ASKED },
    select: { id: true, name: true, kind: true, bio: true },
  })
  if (!bots.length) return 0
  const presets = await prisma.forumBotPreset.findMany({
    where: { botId: { in: bots.map((bot) => bot.id) } },
    select: { key: true, botId: true },
  })
  let given = 0
  for (const bot of bots) {
    const key = presets.find((preset) => preset.botId === bot.id)?.key
    const { count } = await prisma.forumBot.updateMany({
      where: { id: bot.id, ...NOT_ASKED },
      data: startingForumBotMind(bot, key),
    })
    given += count
  }
  return given
}

/** The mind a Character starts with when nobody wrote it one. */
export function startingCharacterMind(
  row: { name: string } & Parameters<typeof characterFacts>[0],
): ForumBotMind {
  const bio = creativeBio(row.name, characterFacts(row))
  return suggestForumBotMind({ name: row.name, bio })
}

/** Fill in the site owner's Characters that have none, and everybody's that is
 * on Rainbow Butterflies with one already. Returns how many there were. */
export async function giveCharactersMinds(): Promise<number> {
  const bots = await prisma.forumBot.findMany({
    where: { isActive: true, characterId: { not: null } },
    orderBy: { id: 'desc' },
  })
  const rows = await prisma.character.findMany({
    where: {
      isActive: true,
      ...NOT_ASKED,
      OR: [
        { userId: SITE_OWNER },
        { id: { in: bots.flatMap((bot) => bot.characterId ?? []) } },
      ],
    },
    select: {
      id: true,
      userId: true,
      name: true,
      title: true,
      role: true,
      species: true,
      personality: true,
      backstory: true,
      quirks: true,
    },
  })
  let given = 0
  for (const row of rows) {
    const bot = bots.find(
      (entry) => entry.characterId === row.id && entry.userId === row.userId,
    )
    if (!bot && row.userId !== SITE_OWNER) continue
    const { count } = await prisma.character.updateMany({
      where: { id: row.id, ...NOT_ASKED },
      data: (bot && mindOf(bot)) ?? startingCharacterMind(row),
    })
    given += count
  }
  return given
}
