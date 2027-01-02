import {
  createError,
  defineEventHandler,
  getRequestHeader,
  setHeader,
  type H3Event,
} from 'h3'
import {
  PRIVATE_UPLOAD_BYTES,
  privateUploadRights,
  stageStudioUpload,
  StudioStagingError,
  type StudioStageReview,
} from './studioPrivateStageWriter'

type UploadAuth = { user: { id: number }; isAdmin: boolean; kind: string }

export function createStudioPrivateUpload(deps: {
  authorize(event: H3Event): Promise<UploadAuth>
  root(): string | null
  serialize(
    root: string,
    owner: number,
    digest: string,
    install: () => Promise<StudioStageReview>,
  ): Promise<StudioStageReview>
  error(error: unknown): { statusCode?: number }
}) {
  return defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'private, no-store')
    try {
      const auth = await deps.authorize(event)
      if (!auth.isAdmin || auth.kind !== 'jwt')
        throw createError({
          statusCode: 403,
          message: 'Studio sign-in required.',
        })
      const root = deps.root()
      if (!root)
        throw createError({
          statusCode: 503,
          message: 'Private Studio uploads are not configured.',
        })
      const size = getRequestHeader(event, 'content-length') ?? ''
      if (
        !/^[1-9][0-9]{0,7}$/.test(size) ||
        Number(size) > PRIVATE_UPLOAD_BYTES ||
        getRequestHeader(event, 'transfer-encoding') !== undefined
      )
        throw createError({
          statusCode: 413,
          message: 'Choose a GLB under 16 MiB.',
        })
      const rights = privateUploadRights(
        getRequestHeader(event, 'x-studio-private-rights'),
      )
      if (
        getRequestHeader(event, 'content-type') !== 'model/gltf-binary' ||
        getRequestHeader(event, 'content-encoding') !== undefined ||
        getRequestHeader(event, 'x-studio-general-audience') !== 'confirmed' ||
        !rights
      )
        throw createError({
          statusCode: 400,
          message: 'Confirm private-use rights and general-audience content.',
        })
      const bytes = Buffer.alloc(Number(size))
      let offset = 0
      for await (const part of event.node.req) {
        const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part)
        if (chunk.length > bytes.length - offset)
          throw createError({
            statusCode: 413,
            message: 'Upload is too large.',
          })
        offset += chunk.copy(bytes, offset)
      }
      if (offset !== bytes.length)
        throw createError({ statusCode: 400, message: 'Incomplete GLB.' })
      const owner = auth.user.id
      const data = await stageStudioUpload(
        root,
        owner,
        rights,
        bytes,
        (digest, install) => deps.serialize(root, owner, digest, install),
      )
      return { success: true, data, statusCode: 200 }
    } catch (error) {
      const failure = deps.error(
        error instanceof StudioStagingError
          ? createError({
              statusCode: error.statusCode,
              message: error.message,
            })
          : error,
      )
      event.node.res.statusCode = failure.statusCode || 500
      return failure
    }
  })
}
