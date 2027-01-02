import {
  createError,
  defineEventHandler,
  getRequestHeader,
  getRouterParam,
  readBody,
  sendStream,
  setHeader,
  type H3Event,
} from 'h3'
import {
  MODEL_INSTALL_BYTES,
  modelFileName,
  modelInstallStatus,
  modelSha256,
  openWaitingModel,
  receiveModel,
  settleModel,
  waitingModels,
} from './modelInstalls'

type Deps = {
  open: boolean
  root(): Promise<string>
  recordedBytes(sha256: string): Promise<number>
  authorizeMachine(
    event: H3Event,
  ): Promise<{ isAdmin: boolean; isServerKey: boolean }>
  error(error: unknown): { statusCode?: number }
}

export function createModelInstallRoutes(deps: Deps) {
  const route = (handle: (event: H3Event) => Promise<unknown>) =>
    defineEventHandler(async (event) => {
      setHeader(event, 'Cache-Control', 'private, no-store')
      try {
        if (!deps.open)
          throw createError({
            statusCode: 503,
            message: 'Model installs are not open.',
          })
        return await handle(event)
      } catch (error) {
        const failure = deps.error(error)
        event.node.res.statusCode = failure.statusCode || 500
        return failure
      }
    })
  const done = (data: unknown) => ({ success: true, data, statusCode: 200 })
  const sha256 = (event: H3Event) =>
    modelSha256(getRouterParam(event, 'sha256'))
  const home = async (event: H3Event) => {
    const auth = await deps.authorizeMachine(event)
    if (!auth.isAdmin && !auth.isServerKey)
      throw createError({
        statusCode: 403,
        message: 'Trusted download worker access required.',
      })
  }

  return {
    upload: route(async (event) => {
      const hash = sha256(event)
      const name = modelFileName(getRequestHeader(event, 'x-model-name'))
      const size = Number(getRequestHeader(event, 'content-length'))
      if (!Number.isSafeInteger(size) || size < 20)
        throw createError({
          statusCode: 411,
          message: 'Expected a Content-Length.',
        })
      if (size > MODEL_INSTALL_BYTES)
        throw createError({
          statusCode: 413,
          message: 'Choose a GLB under 64 MiB.',
        })
      const bytes = await deps.recordedBytes(hash)
      if (size !== bytes)
        throw createError({
          statusCode: 400,
          message: 'These are not the bytes Conductor recorded.',
        })
      return done(
        await receiveModel(
          await deps.root(),
          { sha256: hash, name, bytes },
          event.node.req,
        ),
      )
    }),
    status: route(async (event) =>
      done(await modelInstallStatus(await deps.root(), sha256(event))),
    ),
    waiting: route(async (event) => {
      await home(event)
      return done({ models: await waitingModels(await deps.root()) })
    }),
    file: route(async (event) => {
      await home(event)
      const model = await openWaitingModel(await deps.root(), sha256(event))
      setHeader(event, 'Content-Type', 'model/gltf-binary')
      setHeader(event, 'Content-Length', model.bytes)
      setHeader(event, 'X-Content-Type-Options', 'nosniff')
      return sendStream(event, model.stream)
    }),
    result: route(async (event) => {
      await home(event)
      return done(
        await settleModel(
          await deps.root(),
          sha256(event),
          await readBody(event),
        ),
      )
    }),
  }
}
