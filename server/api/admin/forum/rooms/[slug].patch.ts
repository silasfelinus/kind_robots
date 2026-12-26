import { readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { forumBotRoute, refuse, routeSlug } from '@/server/utils/forumBotRoute'
import { findForumRoom } from '@/server/utils/forumRooms'
import { forumRoomViews, roomPictures } from '@/server/utils/forumRoomStore'

/** How many pictures a day a public forum makes from the voted ideas. */
export default forumBotRoute(async (event) => {
  await requireAdminApiUser(event)
  const body = await readBody<{ dailyPictures?: unknown } | undefined>(event)
  const dailyPictures = roomPictures(body?.dailyPictures)
  const room = await findForumRoom(routeSlug(event))
  if (!room || room.isPrivate) refuse(404, 'That forum was not found.')
  await prisma.forumRoom.upsert({
    where: { slug: room.slug },
    create: {
      slug: room.slug,
      label: room.label,
      description: room.description.slice(0, 300),
      isPrivate: false,
      dailyPictures,
    },
    update: { dailyPictures, nextPictureAt: null },
  })
  return { room: (await forumRoomViews([{ ...room, dailyPictures }]))[0]! }
})
