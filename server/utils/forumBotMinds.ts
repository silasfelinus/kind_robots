// /server/utils/forumBotMinds.ts
//
// Gives every bot an education, philosophers and philosophies once. The
// ready-made bots, and copies of them, get the ones written for them; any
// other bot gets the school that suits its bio. Only bots nobody was asked
// about are touched, so what a maker wrote or emptied stays that way.
import prisma from './prisma'
import { suggestForumBotMind, type ForumBotMind } from '~/utils/forumBotMind'
import { FORUM_BOT_PRESETS } from '~/utils/forumBotPresets'
import { FORUM_BOT_PRESET_MINDS } from '~/utils/forumBotPresets/minds'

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
    where: { isActive: true, ...NOT_ASKED },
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
