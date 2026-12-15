// /server/api/users/me/command-center-layout.get.ts
// The signed-in admin's saved Command Center habitat layout, so the mosaic
// follows the account across devices. data.layout is null until one is saved.
import { defineEventHandler } from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import { normalizeLayout } from '../../../../utils/commandCenterHabitats'

function parseStored(value: string | null) {
  if (!value) return null
  try {
    return normalizeLayout(JSON.parse(value))
  } catch {
    return null
  }
}

export default defineEventHandler(async (event) => {
  try {
    const { user } = await requireAdminApiUser(event)
    const row = await prisma.user.findUnique({
      where: { id: user.id },
      select: { commandCenterLayout: true },
    })
    return {
      success: true,
      message: 'Command Center layout loaded.',
      data: { layout: parseStored(row?.commandCenterLayout ?? null) },
    }
  } catch (err) {
    const handled = errorHandler(err)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message || 'Load failed.' }
  }
})
