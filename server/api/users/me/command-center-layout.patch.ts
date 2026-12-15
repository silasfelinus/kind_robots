// /server/api/users/me/command-center-layout.patch.ts
// Saves the signed-in admin's Command Center habitat layout on the User row.
// Body: { layout: HabitatLayout[] | null }; null clears it back to default.
import { defineEventHandler, createError, readBody } from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import {
  LAYOUT_MAX_CHARS,
  defaultDeviceLayout,
  isLayoutDevice,
  normalizeLayout,
  parseDeviceLayouts,
} from '../../../../utils/commandCenterHabitats'

export default defineEventHandler(async (event) => {
  try {
    const { user } = await requireAdminApiUser(event)
    const body = await readBody<Record<string, unknown>>(event)
    if (!body || !('layout' in body)) {
      throw createError({ statusCode: 400, message: 'layout is required.' })
    }

    if ('device' in body) {
      if (!isLayoutDevice(body.device)) {
        throw createError({ statusCode: 400, message: 'Invalid device.' })
      }
      const device = body.device
      const layout =
        body.layout === null
          ? defaultDeviceLayout(device)
          : normalizeLayout(body.layout)
      if (!layout) {
        throw createError({ statusCode: 400, message: 'Invalid layout.' })
      }
      for (let attempt = 0; attempt < 3; attempt++) {
        const row = await prisma.user.findUnique({
          where: { id: user.id },
          select: { commandCenterLayout: true },
        })
        if (!row) {
          throw createError({ statusCode: 404, message: 'User not found.' })
        }
        const layouts = parseDeviceLayouts(row.commandCenterLayout)
        if (!layouts) {
          throw createError({
            statusCode: 409,
            message: 'Saved layout cannot be read safely.',
          })
        }
        layouts[device] = layout
        const stored = JSON.stringify({ version: 1, ...layouts })
        if (stored.length > LAYOUT_MAX_CHARS) {
          throw createError({ statusCode: 413, message: 'Layout too large.' })
        }
        const result = await prisma.user.updateMany({
          where: { id: user.id, commandCenterLayout: row.commandCenterLayout },
          data: { commandCenterLayout: stored },
        })
        if (result.count === 1) {
          return {
            success: true,
            message: 'Device layout saved.',
            data: { layout, device },
          }
        }
      }
      throw createError({
        statusCode: 409,
        message: 'Layout changed elsewhere. Please try again.',
      })
    }

    let stored: string | null = null
    if (body.layout !== null) {
      const layout = normalizeLayout(body.layout)
      if (!layout) {
        throw createError({ statusCode: 400, message: 'Invalid layout.' })
      }
      stored = JSON.stringify(layout)
      if (stored.length > LAYOUT_MAX_CHARS) {
        throw createError({ statusCode: 413, message: 'Layout too large.' })
      }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { commandCenterLayout: stored },
      select: { id: true },
    })

    return {
      success: true,
      message: stored ? 'Command Center layout saved.' : 'Layout reset.',
      data: { layout: stored ? JSON.parse(stored) : null },
    }
  } catch (err) {
    const handled = errorHandler(err)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message || 'Save failed.' }
  }
})
