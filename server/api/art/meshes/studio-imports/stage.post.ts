import { createError } from 'h3'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { MESH_IMPORT_PREFIX } from '~/server/utils/meshImportReceipt'
import prisma from '~/server/utils/prisma'
import { studioPrivateApprovalDb } from '~/server/utils/studioPrivateApprovalDb'
import { privateStudioStage } from '~/server/utils/studioPrivateStage'
import { createStudioPrivateUpload } from '~/server/utils/studioPrivateStageUpload'
import { studioUploadRoot } from '~/server/utils/studioPrivateStageWriter'

export default createStudioPrivateUpload({
  authorize: requireHumanApiUser,
  root: studioUploadRoot,
  error: errorHandler,
  serialize(root, owner, digest, install) {
    const reader = privateStudioStage(root)
    if (!reader)
      throw createError({
        statusCode: 503,
        message: 'Private stage unavailable.',
      })
    return studioPrivateApprovalDb(prisma, reader).withFingerprint(
      owner,
      (MESH_IMPORT_PREFIX + digest).slice(0, 64),
      install,
    )
  },
})
