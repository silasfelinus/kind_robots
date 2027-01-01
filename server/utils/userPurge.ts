// /server/utils/userPurge.ts
import prisma from './prisma'
import { removeAccountChatFiles } from './chatFileFolder'
import { eraseForumRooms } from './forumRoomStore'
import type { OnlineMatch } from './onlineMatchService'
import { removeOnlineMatchMember } from './onlineMatchMemberRemoval'
import {
  SF_ONLINE_GAME,
  sfOnlineRemoveMember,
  type SfOnlineRecord,
} from './superfamousOnlineLobby'

export type UserPurgeCounts = Record<string, number>

// Delete the account and the content it owns instead of relying on SET NULL,
// which turns disposable Cypress fixtures into permanent orphan records.
export async function deleteUserWithOwnedData(
  userId: number,
): Promise<UserPurgeCounts> {
  const purged = await prisma.$transaction(
    async (tx) => {
      const counts: UserPurgeCounts = {}
      const track = (label: string, result: { count: number }) => {
        if (result.count > 0) counts[label] = result.count
      }

      // Match creation also locks all participants. Lock this account
      // before reading its member index so a concurrent invitation cannot
      // leave a new payload referencing the deleted account.
      await tx.$queryRaw`SELECT id FROM User WHERE id = ${userId} FOR UPDATE`
      const matches = await tx.asyncGameMatch.findMany({
        where: { Members: { some: { userId } } },
        select: { id: true, game: true, revision: true, payload: true },
      })
      for (const row of matches) {
        const next =
          row.game === SF_ONLINE_GAME
            ? sfOnlineRemoveMember(
                JSON.parse(row.payload) as SfOnlineRecord,
                userId,
              )
            : removeOnlineMatchMember(
                JSON.parse(row.payload) as OnlineMatch,
                userId,
              )
        const where = { id: row.id, revision: row.revision }
        const result = next
          ? await tx.asyncGameMatch.updateMany({
              where,
              data: {
                payload: JSON.stringify(next),
                status: next.status,
                revision: { increment: 1 },
              },
            })
          : await tx.asyncGameMatch.deleteMany({ where })
        // A concurrent accepted action must never be overwritten. Abort the
        // account transaction so the caller can retry against the latest row.
        if (result.count !== 1)
          throw new Error('Online match changed during account deletion.')
        const label = next ? 'sharedMatchesAnonymized' : 'ownedMatchesDeleted'
        counts[label] = (counts[label] ?? 0) + 1
      }

      track(
        'userRelations',
        await tx.userRelation.deleteMany({
          where: { OR: [{ userId }, { relatedUserId: userId }] },
        }),
      )
      track(
        'notifications',
        await tx.notification.deleteMany({
          where: { OR: [{ userId }, { actorId: userId }] },
        }),
      )
      track(
        'referrals',
        await tx.referral.deleteMany({
          where: { OR: [{ referrerId: userId }, { referredId: userId }] },
        }),
      )
      track('reactions', await tx.reaction.deleteMany({ where: { userId } }))
      track(
        'chatRoomMessages',
        await tx.chatRoomMessage.deleteMany({ where: { userId } }),
      )
      track(
        'collectibleWallets',
        await tx.collectibleWallet.deleteMany({ where: { userId } }),
      )
      track(
        'collectibleOwnership',
        await tx.collectibleOwnership.deleteMany({ where: { userId } }),
      )
      track(
        'collectiblePulls',
        await tx.collectiblePull.deleteMany({ where: { userId } }),
      )
      track('abodeLikes', await tx.abodeLike.deleteMany({ where: { userId } }))
      track('abodeVotes', await tx.abodeVote.deleteMany({ where: { userId } }))
      track(
        'abodeShares',
        await tx.abodeShare.deleteMany({ where: { userId } }),
      )

      const challenges = await tx.challenge.findMany({
        where: { userId },
        select: { id: true },
      })
      if (challenges.length > 0) {
        track(
          'challengeSubmissions',
          await tx.challengeSubmission.deleteMany({
            where: {
              challengeId: { in: challenges.map((challenge) => challenge.id) },
            },
          }),
        )
      }
      track('challenges', await tx.challenge.deleteMany({ where: { userId } }))

      const forumRooms = await tx.forumRoom.findMany({
        where: { userId },
        select: { id: true, slug: true },
      })
      if (forumRooms.length > 0) {
        await eraseForumRooms(tx, forumRooms)
        counts.forumRooms = forumRooms.length
      }
      const forumBots = await tx.forumBot.findMany({
        where: { userId },
        select: { id: true },
      })
      if (forumBots.length > 0) {
        const botId = { in: forumBots.map((bot) => bot.id) }
        await tx.forumBotSchedule.deleteMany({ where: { botId } })
        await tx.forumBotRun.deleteMany({ where: { botId } })
        await tx.forumBotFilmLook.deleteMany({ where: { botId } })
        await tx.forumBotCraft.deleteMany({ where: { botId } })
        await tx.forumArtIdeaVote.deleteMany({ where: { botId } })
        await tx.forumArtIdea.deleteMany({ where: { botId } })
        await tx.forumBotAuthor.deleteMany({ where: { botId } })
        track('forumBots', await tx.forumBot.deleteMany({ where: { userId } }))
      }
      await tx.forumArtIdeaVote.deleteMany({ where: { userId } })
      await tx.fifteenSecondsSettings.deleteMany({ where: { userId } })
      track(
        'films',
        await tx.fifteenSecondsFilm.deleteMany({ where: { userId } }),
      )

      // Delete dependent conversational rows before their bots.
      track('chats', await tx.chat.deleteMany({ where: { userId } }))
      track('bots', await tx.bot.deleteMany({ where: { userId } }))
      track('rewards', await tx.reward.deleteMany({ where: { userId } }))

      track(
        'artCollections',
        await tx.artCollection.deleteMany({ where: { userId } }),
      )
      track('projects', await tx.project.deleteMany({ where: { userId } }))
      track('facets', await tx.facet.deleteMany({ where: { userId } }))
      track('dreams', await tx.dream.deleteMany({ where: { userId } }))
      track('characters', await tx.character.deleteMany({ where: { userId } }))
      track('scenarios', await tx.scenario.deleteMany({ where: { userId } }))

      // ArtImages may reference prompts and servers, so remove them first.
      track('artImages', await tx.artImage.deleteMany({ where: { userId } }))
      track('prompts', await tx.prompt.deleteMany({ where: { userId } }))
      track('servers', await tx.server.deleteMany({ where: { userId } }))

      track(
        'manaTransactions',
        await tx.manaTransaction.deleteMany({ where: { userId } }),
      )
      track(
        'karmaTransactions',
        await tx.karmaTransaction.deleteMany({ where: { userId } }),
      )
      track(
        'achievementRecords',
        await tx.achievementRecord.deleteMany({ where: { userId } }),
      )

      await tx.user.delete({ where: { id: userId } })
      return counts
    },
    { timeout: 30000 },
  )
  await removeAccountChatFiles(userId).catch((error) => {
    console.warn(`[user-purge] chat files of ${userId} are still there`, error)
  })
  return purged
}
