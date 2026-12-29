// GET /api/creative-profiles/catalog/:id — everything about one of your own
// characters, for reading on Rainbow Butterflies before bringing it over.
import {
  characterCatalogCards,
  characterCatalogSelect,
} from '@/server/utils/characterCatalog'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { creativePanel } from '@/server/utils/creativeProfileRoute'
import { forumBotRoute, refuse, routeId } from '@/server/utils/forumBotRoute'
import { requireOwnSignIn } from '@/server/utils/forumRooms'
import prisma from '@/server/utils/prisma'

export default forumBotRoute(async (event) => {
  const auth = await requireOwnSignIn(event)
  const id = routeId(event)
  if (id > 2_147_483_647) refuse(404, 'That character was not found.')
  const hideMature = !viewerShowsMature(auth.user)
  const row = await prisma.character.findFirst({
    where: {
      id,
      userId: auth.user.id,
      isActive: true,
      ...(hideMature ? { isMature: false } : {}),
    },
    select: {
      ...characterCatalogSelect,
      honorific: true,
      class: true,
      alignment: true,
      gender: true,
      genre: true,
      designer: true,
      presentation: true,
      personality: true,
      drive: true,
      quirks: true,
      voice: true,
      sampleResponse: true,
      achievements: true,
      charm: true,
      empathy: true,
      grace: true,
      luck: true,
      might: true,
      wits: true,
    },
  })
  if (!row) refuse(404, 'That character was not found.')
  const {
    ArtImage: _art,
    imagePath: _path,
    icon: _icon,
    charm,
    empathy,
    grace,
    luck,
    might,
    wits,
    ...about
  } = row
  const [[card], panel] = await Promise.all([
    characterCatalogCards([row], auth.user.id, hideMature),
    creativePanel(auth, { partnerKind: 'CHARACTER', partnerId: id }),
  ])
  return {
    ...about,
    card: card!,
    stats: { charm, empathy, grace, luck, might, wits },
    mind: panel.mind,
    crafts: panel.crafts,
    needsApproval: panel.needsApproval,
  }
})
