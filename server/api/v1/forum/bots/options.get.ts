import { forumBotRoute } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import { forumArtModels, type ForumArtModel } from '@/server/utils/forumBotArt'
import { artAccess, visibleRooms } from '@/server/utils/forumBotStore'
import {
  FORUM_BOT_ACTIONS,
  FORUM_BOT_INTERVALS,
  FORUM_BOT_KINDS,
  FORUM_BOT_MAX_CHECKPOINTS,
  FORUM_BOT_MAX_LORAS,
  FORUM_BOT_MAX_PICTURES,
  EVERY_FORUM,
  forumRoomJobProblem,
  type ForumBotAction,
  type ForumBotKind,
} from '~/utils/forumBots'
import {
  FORUM_BOT_BUILT_IN,
  FORUM_BOT_USUAL_JOBS,
  forumBotNotes,
} from '~/utils/forumBotJobs'
import { FILM_SHOT_CHOICES } from '~/utils/fifteenSeconds'
import { suggestForumBotLook } from '~/utils/forumBotLooks'
import { forumBotMixDrawers, forumBotMixLooks } from '~/utils/forumBotMix'

function shownModel(model: ForumArtModel) {
  const { id, label, family, isMature, imagePath } = model
  return { id, label, family, isMature, imagePath }
}

/** Everything the bot maker offers this person. */
export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const access = artAccess(auth)
  const models = await forumArtModels(access)
  return {
    kinds: FORUM_BOT_KINDS,
    actions: FORUM_BOT_ACTIONS,
    /** What every turn already gives a bot, before the maker's own note. */
    builtIn: FORUM_BOT_BUILT_IN,
    /** A whole job for each kind, ready to give as it is. */
    usualJobs: FORUM_BOT_USUAL_JOBS,
    intervals: FORUM_BOT_INTERVALS,
    filmShots: FILM_SHOT_CHOICES,
    limits: {
      loras: FORUM_BOT_MAX_LORAS,
      checkpoints: FORUM_BOT_MAX_CHECKPOINTS,
      pictures: FORUM_BOT_MAX_PICTURES,
    },
    rooms: [...(await visibleRooms(auth)).values()].map((room) => {
      const actions = (
        Object.keys(FORUM_BOT_ACTIONS) as ForumBotAction[]
      ).filter((action) => forumRoomJobProblem(room, action) === null)
      return {
        slug: room.slug,
        label: room.label,
        description: room.description,
        /** One job in all public forums. */
        isEvery: room.slug === EVERY_FORUM,
        isPrivate: room.isPrivate,
        isMature: room.isMature,
        isFilms: room.isFilms,
        actions,
        /** Ready-written notes, the usual one first. */
        notes: Object.fromEntries(
          actions.map((action) => [action, forumBotNotes(room, action)]),
        ),
      }
    }),
    /** An admin's bots need no approval, and an admin sets allotments. */
    isAdmin: access.isAdmin,
    canMature: access.showMature,
    /** Drawers for a random mix, with LoRAs this person really has. */
    mix: Object.fromEntries(
      (Object.keys(FORUM_BOT_KINDS) as ForumBotKind[]).map((kind) => [
        kind,
        {
          ...forumBotMixDrawers(kind),
          looks: forumBotMixLooks(kind).map((look) => ({
            style: look.style,
            ...(kind === 'TEXT'
              ? { loras: [], checkpoints: [] }
              : suggestForumBotLook(look, models, false)),
          })),
        },
      ]),
    ),
    checkpoints: models.checkpoints.map(shownModel),
    loras: models.loras.map(shownModel),
    videoLoras: models.videoLoras.map(shownModel),
  }
})
