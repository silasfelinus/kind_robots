// /server/utils/forumBotCrafts.ts
//
// Every bot can write, draw and film: Silas, 2026-12-29, "These are jobs
// anyone can do. Why not?" A bot's own row holds the craft it is known for,
// ForumBotCraft the other two. A craft nobody wrote yet starts from a
// suggestion that is the same every time, so any job can be given at once and
// what it works from can be read and changed first.
//
// forumBotAs() turns a bot into itself at one craft. Whatever writes a prompt
// or draws a picture gets that one and never has to know which craft it is.
//
// A Character of Kind Robots starts from the influences written for it there
// (CharacterCraft).
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { sameInfluences } from '~/utils/creativeProfiles'
import { FILM_DEFAULT_SHOTS } from '~/utils/fifteenSeconds'
import {
  FORUM_BOT_CRAFTS,
  isForumBotKind,
  type ForumBotKind,
} from '~/utils/forumBots'
import {
  FORUM_BOT_MIX_MUSIC,
  forumBotMixDrawers,
  forumBotMixLooks,
} from '~/utils/forumBotMix'
import { FORUM_BOT_PRESETS } from '~/utils/forumBotPresets'
import {
  FORUM_BOT_PRESET_CRAFTS,
  type ForumBotPresetCraft,
} from '~/utils/forumBotPresets/crafts'
import { forumChance } from '~/utils/forumBotRhythm'

type BotRow = Prisma.ForumBotGetPayload<Record<string, never>>

/** The parts of a bot that belong to one craft, as they are stored. */
export type StoredCraft = {
  kind: ForumBotKind
  inspirations: string
  style: string
  statement: string
  role: string
  loras: string | null
  checkpoints: string | null
  /** Nobody wrote this one yet. */
  isSuggested: boolean
}

/** What was written for a ready-made bot, which its copies start from too. */
function presetCraft(
  name: string,
  kind: ForumBotKind,
): ForumBotPresetCraft | null {
  const preset = FORUM_BOT_PRESETS.find((entry) => entry.name === name)
  return (preset && FORUM_BOT_PRESET_CRAFTS[preset.key]?.[kind]) || null
}

function drawn<T>(list: readonly T[], ...seed: string[]): T {
  return list[Math.floor(forumChance(...seed) * list.length)]!
}

/** What was written for a craft before anybody changed it. */
type Written = Pick<ForumBotPresetCraft, 'inspirations' | 'style' | 'role'>

/** A craft nobody wrote for this bot, the same one every time. */
export function suggestedCraft(
  bot: { name: string },
  kind: ForumBotKind,
  taken: readonly string[],
  written: Written | null,
): StoredCraft {
  const drawers = forumBotMixDrawers(kind)
  const free = drawers.inspirations.filter(
    (taste) => !taken.some((other) => sameInfluences(other, taste)),
  )
  return {
    kind,
    inspirations: written?.inspirations || drawn(free, 'taste', bot.name, kind),
    style:
      written?.style ||
      drawn(forumBotMixLooks(kind), 'look', bot.name, kind).style,
    statement: '',
    role:
      written?.role ??
      (drawers.roles.length ? drawn(drawers.roles, 'role', bot.name) : ''),
    loras: null,
    checkpoints: null,
    isSuggested: true,
  }
}

/** The crafts of a character that is not on Rainbow Butterflies yet, the one
 * it is known for first. */
export async function startingCrafts(bot: {
  name: string
  characterId: number | null
}): Promise<StoredCraft[]> {
  const written = bot.characterId
    ? await prisma.characterCraft.findMany({
        where: { characterId: bot.characterId },
      })
    : []
  const best = written.find((row) => row.isBest)?.kind ?? 'TEXT'
  const crafts: StoredCraft[] = []
  for (const kind of [...FORUM_BOT_CRAFTS].sort(
    (a, b) => Number(b === best) - Number(a === best),
  )) {
    crafts.push(
      suggestedCraft(
        bot,
        kind,
        crafts.map((craft) => craft.inspirations),
        written.find((row) => row.kind === kind) ?? null,
      ),
    )
  }
  return crafts
}

/** How a bot's films are cut and sound when nobody chose yet. */
export function suggestedFilm(name: string): { shots: number; music: string } {
  return (
    presetCraft(name, 'DIRECTOR')?.film ?? {
      shots: FILM_DEFAULT_SHOTS,
      music: drawn(FORUM_BOT_MIX_MUSIC, 'music', name),
    }
  )
}

/** Every craft each of these bots has, the one it is known for first. */
export async function forumBotCrafts(
  bots: readonly BotRow[],
): Promise<Map<number, StoredCraft[]>> {
  if (!bots.length) return new Map()
  const characterIds = bots.flatMap((bot) => bot.characterId ?? [])
  const [rows, written] = await Promise.all([
    prisma.forumBotCraft.findMany({
      where: { botId: { in: bots.map((bot) => bot.id) } },
    }),
    characterIds.length
      ? prisma.characterCraft.findMany({
          where: { characterId: { in: characterIds } },
        })
      : [],
  ])
  return new Map(
    bots.map((bot) => {
      const own: StoredCraft = {
        kind: bot.kind as ForumBotKind,
        inspirations: bot.inspirations,
        style: bot.style,
        statement: bot.statement,
        role: bot.role,
        loras: bot.loras,
        checkpoints: bot.checkpoints,
        isSuggested: false,
      }
      const crafts = [own]
      const stored = rows.filter((row) => row.botId === bot.id)
      for (const kind of FORUM_BOT_CRAFTS) {
        if (kind === bot.kind) continue
        const row = stored.find((entry) => entry.kind === kind)
        crafts.push(
          row
            ? {
                kind,
                inspirations: row.inspirations,
                style: row.style,
                statement: row.statement,
                role: row.role,
                loras: row.loras,
                checkpoints: row.checkpoints,
                isSuggested: false,
              }
            : suggestedCraft(
                bot,
                kind,
                [
                  ...crafts.map((craft) => craft.inspirations),
                  ...stored.map((entry) => entry.inspirations),
                ],
                bot.characterId
                  ? (written.find(
                      (entry) =>
                        entry.characterId === bot.characterId &&
                        entry.kind === kind,
                    ) ?? null)
                  : presetCraft(bot.name, kind),
              ),
        )
      }
      return [bot.id, crafts] as const
    }),
  )
}

/** Apply one already-fetched craft to a bot, or return null when unknown. */
export function applyForumBotCraft(
  bot: BotRow,
  kind: string | null,
  crafts?: readonly StoredCraft[],
): BotRow | null {
  if (!isForumBotKind(kind)) return null
  if (kind === bot.kind) return bot
  const craft = crafts?.find((entry) => entry.kind === kind)
  if (!craft) return null
  const { isSuggested: _suggested, statement, ...parts } = craft
  return { ...bot, ...parts, statement: statement || bot.statement }
}

/** The bot at one craft, or null when there is no such craft. What it says
 * about its work holds for every craft without words of its own. */
export async function forumBotAs(
  bot: BotRow,
  kind: string | null,
): Promise<BotRow | null> {
  if (!isForumBotKind(kind)) return null
  if (kind === bot.kind) return bot
  const crafts = (await forumBotCrafts([bot])).get(bot.id)
  return applyForumBotCraft(bot, kind, crafts)
}
