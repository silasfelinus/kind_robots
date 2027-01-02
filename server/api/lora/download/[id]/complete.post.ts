// /server/api/lora/download/[id]/complete.post.ts
//
// The import agent reports a claimed download's outcome. On success it has
// dropped the file into Lora/import (where the watcher catalogs + Resources
// it); it passes back the resulting resourceId when known. On failure, rows
// with attempts remaining return to PENDING so claim.post.ts retries them
// unless final: true is set; exhausted rows transition to FAILED.
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import { errorHandler } from '../../../../utils/error'
import { requireMachineUser } from '../../../../utils/authGuard'
import { completeLoraDownload } from '../../../../utils/loraQueue'

type CompleteBody = {
  success?: boolean
  resourceId?: number | null
  error?: string | null
  final?: boolean | null
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)

    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to complete downloads.',
      })
    }

    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid download id.' })
    }

    const body = (await readBody<CompleteBody>(event).catch(
      () => null,
    )) as CompleteBody | null

    const ok = body?.success !== false
    const resourceId =
      Number.isInteger(Number(body?.resourceId)) && Number(body?.resourceId) > 0
        ? Number(body?.resourceId)
        : null
    const errorText =
      typeof body?.error === 'string' ? body.error.slice(0, 4000) : null

    const result = await completeLoraDownload(prisma, {
      id,
      ok,
      resourceId,
      errorText,
      final: body?.final === true,
    })

    return {
      success: true,
      message: ok
        ? 'Download completed.'
        : result.requeued
          ? 'Download returned to queue for retry.'
          : 'Download marked failed.',
      data: { request: result.request },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to complete download.',
      statusCode,
    }
  }
})
