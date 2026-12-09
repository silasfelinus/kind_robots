import { createError, defineEventHandler, readBody } from 'h3'
import { requireSuperfamousPlayer } from '~/server/utils/superfamousOnlineHttp'
import {
  createSuperfamousLobby,
  createSuperfamousOpen,
  joinSuperfamousOpen,
  rematchSuperfamous,
  updateSuperfamousMatch,
  type SfOnlineAction,
} from '~/server/utils/superfamousOnlineService'

export default defineEventHandler(async (event) => {
  const account = await requireSuperfamousPlayer(event)
  const body = await readBody<Record<string, unknown>>(event)
  const invalid = () => {
    throw createError({ statusCode: 400, message: 'Invalid match request.' })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid()
  if (body.action === 'create-open') {
    if (Object.keys(body).length !== 2 || typeof body.seats !== 'number')
      return invalid()
    return {
      success: true,
      data: await createSuperfamousOpen(account, body.seats),
    }
  }
  if (body.action === 'create') {
    if (
      Object.keys(body).length !== 2 ||
      !Array.isArray(body.opponents) ||
      body.opponents.length < 1 ||
      body.opponents.length > 3 ||
      !body.opponents.every((id) => Number.isSafeInteger(id) && id > 0)
    )
      return invalid()
    return {
      success: true,
      data: await createSuperfamousLobby(account, body.opponents),
    }
  }
  if (
    typeof body.id !== 'string' ||
    !/^[a-z0-9-]{36}$/i.test(body.id) ||
    typeof body.revision !== 'number' ||
    !Number.isSafeInteger(body.revision) ||
    body.revision < 0
  )
    return invalid()
  if (body.action === 'join-open' || body.action === 'rematch') {
    if (Object.keys(body).length !== 3) return invalid()
    return {
      success: true,
      data:
        body.action === 'join-open'
          ? await joinSuperfamousOpen(body.id, account, body.revision)
          : await rematchSuperfamous(body.id, account, body.revision),
    }
  }
  let action: SfOnlineAction
  if (
    body.action === 'accept' ||
    body.action === 'start' ||
    body.action === 'resign'
  ) {
    if (Object.keys(body).length !== 3) return invalid()
    action = { type: body.action }
  } else if (body.action === 'pick' && Object.keys(body).length === 4) {
    if (typeof body.pick !== 'string' || body.pick.length > 100)
      return invalid()
    action = { type: 'pick', pick: body.pick }
  } else if (body.action === 'command' && Object.keys(body).length === 4) {
    if (
      !body.command ||
      typeof body.command !== 'object' ||
      Array.isArray(body.command) ||
      JSON.stringify(body.command).length > 4096
    )
      return invalid()
    action = { type: 'command', command: body.command }
  } else return invalid()
  return {
    success: true,
    data: await updateSuperfamousMatch(body.id, account, body.revision, action),
  }
})
