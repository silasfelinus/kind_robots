import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { forumArtModels } from '@/server/utils/forumBotArt'
import { artAccess, visibleRooms } from '@/server/utils/forumBotStore'
import {
  FORUM_BOT_ACTIONS,
  FORUM_BOT_ADMIN_KINDS,
  FORUM_BOT_INTERVALS,
  FORUM_BOT_KINDS,
  FORUM_BOT_MAX_CHECKPOINTS,
  FORUM_BOT_MAX_LORAS,
  FORUM_BOT_MAX_PICTURES,
  forumRoomTakes,
  type ForumBotAction,
  type ForumBotKind,
} from '~/utils/forumBots'
import { FILM_SHOT_CHOICES } from '~/utils/fifteenSeconds'

/** Everything the bot maker offers this person. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const access = artAccess(auth)
  return {
    kinds: Object.fromEntries(
      Object.entries(FORUM_BOT_KINDS).filter(
        ([kind]) =>
          access.isAdmin ||
          !FORUM_BOT_ADMIN_KINDS.includes(kind as ForumBotKind),
      ),
    ),
    actions: FORUM_BOT_ACTIONS,
    intervals: FORUM_BOT_INTERVALS,
    filmShots: FILM_SHOT_CHOICES,
    limits: {
      loras: FORUM_BOT_MAX_LORAS,
      checkpoints: FORUM_BOT_MAX_CHECKPOINTS,
      pictures: FORUM_BOT_MAX_PICTURES,
    },
    rooms: [...(await visibleRooms(auth)).values()].map((room) => ({
      slug: room.slug,
      label: room.label,
      isPrivate: room.isPrivate,
      isMature: room.isMature,
      actions: (Object.keys(FORUM_BOT_ACTIONS) as ForumBotAction[]).filter(
        (action) => forumRoomTakes(room.slug, action),
      ),
    })),
    /** An admin's bots need no approval, and an admin sets allotments. */
    isAdmin: access.isAdmin,
    ...(await forumArtModels(access)),
  }
})
