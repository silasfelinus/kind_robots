import prisma from '~/server/utils/prisma'
import {
  CHARACTER_SLUG_PREFIX,
  MAX_CHARACTERS,
  readSavedCharacter,
} from '~/server/utils/animatorCharacters'
import { sceneRoute } from '~/server/utils/animatorSavedScenes'
import { sentToHolodeck } from '~/server/utils/holodeckCharacters'

export default sceneRoute(async (_event, owner) => {
  const rows = await prisma.arcadeCabinetSave.findMany({
    where: {
      userId: owner.userId,
      gameSlug: { startsWith: CHARACTER_SLUG_PREFIX },
    },
    orderBy: { updatedAt: 'desc' },
    take: MAX_CHARACTERS,
    select: { gameSlug: true, payload: true, updatedAt: true },
  })
  const sent = await sentToHolodeck(owner.userId)
  return rows.map((row) => {
    const saved = readSavedCharacter(row.payload)
    const id = row.gameSlug.slice(CHARACTER_SLUG_PREFIX.length)
    const sentAt = sent.get(id)
    return {
      id,
      name: saved?.name ?? 'Unreadable character',
      readable: saved !== null,
      holodeck: !sentAt ? 'out' : sentAt < row.updatedAt ? 'behind' : 'in',
    }
  })
})
