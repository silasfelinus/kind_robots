// /server/api/comfy/flux/generate.post.ts
//
// Direct/relay-only synchronous Flux render. Dials the Comfy server inline, so
// it only works from a caller on the home tailnet (relay agent or on-box tool).
// The browser enqueues via /api/art/enqueue instead (engine "flux"), which
// reuses this route's workflow builder (./utils/workflow.ts).
import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '../../../utils/error'
import { resolveServer } from '../../../utils/serverResolver'
import { authAndGate } from '../../../utils/comfyGate'
import { canSendSiteProxyToken } from '../../../utils/siteProviderKeyPolicy'
import {
  buildFluxWorkflowFromRequest,
  type FluxVariant,
} from './utils/workflow'
import {
  assertComfyServer,
  createComfyClient,
  getComfyBaseUrl,
  getFirstComfyImage,
  stringifyServerError,
} from '../../../utils/comfyClient'

const { postComfyPrompt, waitForComfyHistory, fetchComfyImageAsDataUrl } =
  createComfyClient()

type FluxGenerateRequest = {
  variant?: FluxVariant | null
  serverId?: number | null
  serverName?: string | null
  prompt?: string | null
  negativePrompt?: string | null
  width?: number | null
  height?: number | null
  steps?: number | null
  cfg?: number | null
  guidance?: number | null
  seed?: number | null
  wildcardSeed?: number | null
  sampler?: string | null
  scheduler?: string | null
  denoise?: number | null
  timeoutMs?: number | null
}

const defaultTimeoutMs = 180_000

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<FluxGenerateRequest>(event)

    const gate = await authAndGate(event, {
      engine: 'flux',
      steps: body.steps,
      width: body.width,
      height: body.height,
      serverId: body.serverId ?? null,
    })

    const server = await resolveServer({
      userId: gate.user.id,
      serverId: body.serverId ?? null,
      serverName: body.serverName ?? null,
      capability: 'comfy',
    })

    assertComfyServer(server)

    const baseUrl = getComfyBaseUrl(server)
    const sendProxyToken = canSendSiteProxyToken(server)

    const { workflow, variant } = buildFluxWorkflowFromRequest(body)

    const promptResponse = await postComfyPrompt(
      baseUrl,
      workflow,
      sendProxyToken,
    )

    if (!promptResponse.prompt_id) {
      throw createError({
        statusCode: 502,
        message: `Comfy did not return a prompt_id.${
          promptResponse.node_errors
            ? ` Node errors: ${stringifyServerError(promptResponse.node_errors)}`
            : ''
        }`,
      })
    }

    const historyEntry = await waitForComfyHistory({
      baseUrl,
      promptId: promptResponse.prompt_id,
      timeoutMs: body.timeoutMs ?? defaultTimeoutMs,
      sendProxyToken,
    })

    const imageOutput = getFirstComfyImage(historyEntry)

    if (!imageOutput?.filename) {
      throw createError({
        statusCode: 502,
        message: 'Comfy completed but returned no image output.',
      })
    }

    const imageData = await fetchComfyImageAsDataUrl(
      baseUrl,
      imageOutput,
      sendProxyToken,
    )
    const { balance } = await gate.commit(`flux:${promptResponse.prompt_id}`)

    return {
      success: true,
      message: `Flux ${variant} image generated successfully.`,
      variant,
      promptId: promptResponse.prompt_id,
      queuePosition: promptResponse.number ?? null,
      imageData,
      filename: imageOutput.filename,
      subfolder: imageOutput.subfolder ?? '',
      type: imageOutput.type ?? 'output',
      serverId: server.id,
      serverName: server.title,
      baseUrl,
      mana: {
        balance,
        charged: gate.cost,
      },
    }
  } catch (error: unknown) {
    const handledError = errorHandler(error)
    event.node.res.statusCode = handledError.statusCode || 500

    return {
      success: false,
      statusCode: handledError.statusCode || 500,
      message: handledError.message || 'Failed to generate Flux image.',
    }
  }
})
