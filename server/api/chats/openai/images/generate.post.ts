// /server/api/openai/images/generate.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { requireMachineUser } from '../../../../utils/authGuard'
import prisma from '../../../../utils/prisma'
import { errorHandler } from './../../../../utils/error'
import { saveImage } from '../../../../utils/saveImage'
import { offloadArtImageBytes } from '../../../../utils/artImageOffload'
import { manaGate } from '../../../../utils/manaGate'
import { estimateArtCostUsd } from '../../../../utils/manaCost'
import { safeFetch } from '../../../../utils/safeFetch'
import {
  attachPrematureCloseAbort,
  readJsonWithSizeCap,
  readUpstreamErrorDetail,
} from '../../../../utils/textProviderService'
import { resolveMaturityPrivacy } from '~/utils/maturityPrivacy'
import {
  type RequestData,
  validateAndLoadArtCollectionId,
  validateAndLoadDesignerName,
  validateAndLoadDreamIds,
  validateAndLoadPromptId,
  validateAndLoadUserId,
} from '../../../art'

type OpenAiImageGenerateRequest = RequestData & {
  prompt?: string | null
  model?: string | null
  size?: string | null
  quality?: string | null
  background?: string | null
  outputFormat?: string | null
  serverId?: number | null
  serverName?: string | null
}

type OpenAiImageResponse = {
  data?: Array<{
    b64_json?: string
    revised_prompt?: string
  }>
  error?: {
    message?: string
  }
}

export default defineEventHandler(async (event) => {
  const abortController = new AbortController()
  const detachClose = attachPrematureCloseAbort(event, abortController)

  try {
    const requestData = await readBody<OpenAiImageGenerateRequest>(event)

    const prompt =
      requestData.prompt?.trim() || requestData.promptString?.trim()

    if (!prompt) {
      throw createError({
        statusCode: 400,
        message: 'Missing required field: "promptString".',
      })
    }

    // t-015: shared machine auth (session JWT, user apiKey, or beta admin
    // token) via requireMachineUser, replacing the inline apiKey-only lookup.
    const { user } = await requireMachineUser(event)

    if (user.id !== requestData.userId) {
      throw createError({
        statusCode: 403,
        message:
          'User ID in the request does not match the authenticated user.',
      })
    }

    const model = requestData.model || 'gpt-image-2'
    const size = requestData.size || '1024x1024'
    const imageSize = parseImageSize(size)

    const gate = await manaGate(event, {
      kind: 'art',
      estCostUsd: estimateArtCostUsd({
        engine: 'openai',
        steps: requestData.steps,
        width: imageSize.width,
        height: imageSize.height,
      }),
      serverId: requestData.serverId ?? null,
    })

    const apiKey = process.env.OPENAI_API_KEY

    if (!apiKey) {
      throw createError({
        statusCode: 500,
        message: 'OPENAI_API_KEY is not configured.',
      })
    }

    const validatedData: Partial<RequestData> = {}

    validatedData.userId = await validateAndLoadUserId(
      requestData,
      validatedData,
    )

    validatedData.dreamIds = await validateAndLoadDreamIds(requestData)

    validatedData.promptId = await validateAndLoadPromptId(
      requestData,
      validatedData,
    )

    validatedData.artCollectionId =
      await validateAndLoadArtCollectionId(requestData)

    validatedData.designer = validateAndLoadDesignerName(requestData)

    const response = await safeFetch(
      'https://api.openai.com/v1/images/generations',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          prompt,
          size,
          quality: requestData.quality || 'auto',
          background: requestData.background || 'auto',
          output_format: requestData.outputFormat || 'png',
        }),
      },
      { connectTimeoutMs: 120_000, signal: abortController.signal },
    )

    if (!response.ok) {
      const details = await readUpstreamErrorDetail(response, {
        abortController,
      })

      throw createError({
        statusCode: response.status,
        message:
          details ||
          `OpenAI Images failed: ${response.status} ${response.statusText}`,
      })
    }

    const responseData = (await readJsonWithSizeCap(response, undefined, {
      idleTimeoutMs: 60_000,
      abortController,
    })) as OpenAiImageResponse

    const imageBase64 = responseData.data?.[0]?.b64_json

    if (!imageBase64) {
      throw createError({
        statusCode: 502,
        message: 'OpenAI Images returned no base64 image data.',
      })
    }

    const savedImage = await saveImage(
      imageBase64,
      validatedData.userId ?? user.id,
    )

    if (!savedImage.id) {
      throw createError({
        statusCode: 500,
        message: 'Failed to save generated OpenAI image.',
      })
    }

    const visibility = resolveMaturityPrivacy(requestData)
    const updatedImage = await prisma.artImage.update({
      where: {
        id: savedImage.id,
      },
      data: {
        path: savedImage.fileName,
        // Not imagePath — see the same fix in comfy/sdxl/generate.post.ts.
        // savedImage.fileName is a bare upload name, and file.get.ts would
        // redirect to it as though it were a URL.
        fileName: savedImage.fileName,
        fileType: 'png',
        cfg: requestData.cfg ?? null,
        cfgHalf: requestData.cfgHalf ?? false,
        checkpoint: model,
        sampler: 'openai-images',
        seed: requestData.seed ?? -1,
        steps: requestData.steps ?? null,
        designer: validatedData.designer ?? null,
        promptString: prompt,
        artPrompt: prompt,
        negativePrompt: requestData.negativePrompt ?? null,
        isPublic: visibility.isPublic,
        isMature: visibility.isMature,
        userId: validatedData.userId ?? user.id,
        serverId: requestData.serverId ?? null,
        serverName: requestData.serverName || 'OpenAI Images',
        serverUrl: 'https://api.openai.com/v1/images/generations',
        Dreams: validatedData.dreamIds?.length
          ? {
              connect: validatedData.dreamIds.map((id) => ({ id })),
            }
          : undefined,
        Prompts: validatedData.promptId
          ? {
              connect: {
                id: validatedData.promptId,
              },
            }
          : undefined,
        ArtCollections: validatedData.artCollectionId
          ? {
              connect: {
                id: validatedData.artCollectionId,
              },
            }
          : undefined,
      },
    })

    const { balance } = await gate.commit(`openai-image:${updatedImage.id}`)

    // Same offload as comfy/sdxl: drop the database copy once the file is on
    // the share, but keep imageData in this response so the client still
    // renders instantly. No-op unless IMAGES_PATH is set.
    const offload = await offloadArtImageBytes(updatedImage.id)
    const responseImage = offload.offloaded
      ? { ...updatedImage, imagePath: offload.imagePath ?? updatedImage.imagePath }
      : updatedImage

    event.node.res.statusCode = 201

    return {
      success: true,
      message: 'OpenAI image generated successfully.',
      data: responseImage,
      mana: {
        balance,
        charged: gate.cost,
        free: gate.free,
      },
    }
  } catch (error: unknown) {
    if (
      abortController.signal.aborted &&
      (event.node.res.destroyed || event.node.res.writableEnded)
    ) {
      return
    }

    const handledError = errorHandler(error)
    event.node.res.statusCode = handledError.statusCode || 500

    return {
      success: false,
      statusCode: handledError.statusCode || 500,
      message: handledError.message || 'Failed to generate OpenAI image.',
    }
  } finally {
    detachClose()
  }
})

function parseImageSize(size: string): { width: number; height: number } {
  const [rawWidth, rawHeight] = size.split('x')
  const width = Number(rawWidth)
  const height = Number(rawHeight)

  return {
    width: Number.isFinite(width) ? width : 1024,
    height: Number.isFinite(height) ? height : 1024,
  }
}
