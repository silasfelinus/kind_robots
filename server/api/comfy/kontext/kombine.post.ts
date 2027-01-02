// /server/api/comfy/kontext/kombine.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '../../../utils/error'
import { resolveServer } from '../../../utils/serverResolver'
import { authAndGate } from '../../../utils/comfyGate'
import { canSendSiteProxyToken } from '../../../utils/siteProviderKeyPolicy'
import { kontextDualClipLoaderNode } from '../../../utils/fluxTextEncoders'
import {
  assertComfyServer,
  createComfyClient,
  getComfyBaseUrl,
  getFirstComfyImage,
  resolveSeed,
  stringifyServerError,
} from '../../../utils/comfyClient'

const {
  uploadImageToComfy,
  postComfyPrompt,
  waitForComfyHistory,
  fetchComfyImageAsDataUrl,
} = createComfyClient()

type KombineGenerateRequest = {
  serverId?: number | null
  serverName?: string | null
  prompt?: string | null
  imageDataA?: string | null
  imageDataB?: string | null
  width?: number | null
  height?: number | null
  steps?: number | null
  cfg?: number | null
  guidance?: number | null
  seed?: number | null
  sampler?: string | null
  scheduler?: string | null
  denoise?: number | null
  stitchDirection?: 'right' | 'left' | 'up' | 'down' | null
  matchImageSize?: boolean | null
  spacingWidth?: number | null
  spacingColor?: string | null
  filenamePrefix?: string | null
  timeoutMs?: number | null
}

type ComfyWorkflow = Record<string, ComfyWorkflowNode>

type ComfyWorkflowNode = {
  class_type?: string
  inputs?: Record<string, unknown>
  _meta?: Record<string, unknown>
}

const defaultTimeoutMs = 180_000

const DEFAULT_KOMBINE_WIDTH = 768
const DEFAULT_KOMBINE_HEIGHT = 768
const DEFAULT_KOMBINE_STEPS = 20
const DEFAULT_KOMBINE_CFG = 1
const DEFAULT_KOMBINE_GUIDANCE = 2.5
const DEFAULT_KOMBINE_SAMPLER = 'euler'
const DEFAULT_KOMBINE_SCHEDULER = 'simple'
const DEFAULT_KOMBINE_DENOISE = 1

const defaultPrompt =
  'Combine these two source images into one coherent cinematic image, high quality style, elaborate design, gorgeous lighting, maximal detail'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<KombineGenerateRequest>(event)

    const gate = await authAndGate(event, {
      engine: 'kontext',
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

    if (!body.imageDataA?.trim()) {
      throw createError({
        statusCode: 400,
        message: 'Missing required field: imageDataA.',
      })
    }

    if (!body.imageDataB?.trim()) {
      throw createError({
        statusCode: 400,
        message: 'Missing required field: imageDataB.',
      })
    }

    // SSRF hardening (audit P6 HIGH): never honor a client-supplied apiUrl.
    // The outbound request carries ART_SERVER_PROXY_TOKEN in the
    // X-Kindrobots-Server-Token header, so an attacker-controlled baseUrl would
    // both reach arbitrary hosts and exfiltrate that token. Always use the
    // access-checked server resolved from serverId/serverName.
    const baseUrl = getComfyBaseUrl(server)
    const sendProxyToken = canSendSiteProxyToken(server)

    const [uploadedA, uploadedB] = await Promise.all([
      uploadImageToComfy({
        baseUrl,
        imageData: body.imageDataA,
        prefix: 'kindrobots_kombine_a',
        sendProxyToken,
      }),
      uploadImageToComfy({
        baseUrl,
        imageData: body.imageDataB,
        prefix: 'kindrobots_kombine_b',
        sendProxyToken,
      }),
    ])

    const workflow = buildKombineWorkflow({
      prompt: body.prompt?.trim() || defaultPrompt,
      imageNameA: uploadedA.name || '',
      imageNameB: uploadedB.name || '',
      width: body.width ?? DEFAULT_KOMBINE_WIDTH,
      height: body.height ?? DEFAULT_KOMBINE_HEIGHT,
      steps: body.steps ?? DEFAULT_KOMBINE_STEPS,
      cfg: body.cfg ?? DEFAULT_KOMBINE_CFG,
      guidance: body.guidance ?? DEFAULT_KOMBINE_GUIDANCE,
      seed: body.seed ?? -1,
      sampler: body.sampler ?? DEFAULT_KOMBINE_SAMPLER,
      scheduler: body.scheduler ?? DEFAULT_KOMBINE_SCHEDULER,
      denoise: body.denoise ?? DEFAULT_KOMBINE_DENOISE,
      stitchDirection: body.stitchDirection ?? 'right',
      matchImageSize: body.matchImageSize ?? true,
      spacingWidth: body.spacingWidth ?? 0,
      spacingColor: body.spacingColor ?? 'white',
      filenamePrefix: body.filenamePrefix || 'kindrobots_kombine',
    })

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
    const { balance } = await gate.commit(`kombine:${promptResponse.prompt_id}`)

    return {
      success: true,
      message: 'Kombine image generated successfully.',
      promptId: promptResponse.prompt_id,
      queuePosition: promptResponse.number ?? null,
      imageData,
      filename: imageOutput.filename,
      subfolder: imageOutput.subfolder ?? '',
      type: imageOutput.type ?? 'output',
      uploadedImages: {
        imageA: uploadedA,
        imageB: uploadedB,
      },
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
      message: handledError.message || 'Failed to generate Kombine image.',
    }
  }
})

function buildKombineWorkflow(input: {
  prompt: string
  imageNameA: string
  imageNameB: string
  width: number
  height: number
  steps: number
  cfg: number
  guidance: number
  seed: number
  sampler: string
  scheduler: string
  denoise: number
  stitchDirection: 'right' | 'left' | 'up' | 'down'
  matchImageSize: boolean
  spacingWidth: number
  spacingColor: string
  filenamePrefix: string
}): ComfyWorkflow {
  const seed = resolveSeed(input.seed)

  return {
    '6': {
      inputs: {
        text: input.prompt,
        clip: ['196', 0],
      },
      class_type: 'CLIPTextEncode',
      _meta: {
        title: 'CLIP Text Encode (Positive Prompt)',
      },
    },
    '8': {
      inputs: {
        samples: ['31', 0],
        vae: ['39', 0],
      },
      class_type: 'VAEDecode',
      _meta: {
        title: 'VAE Decode',
      },
    },
    '31': {
      inputs: {
        seed,
        steps: input.steps,
        cfg: input.cfg,
        sampler_name: input.sampler,
        scheduler: input.scheduler,
        denoise: input.denoise,
        model: ['197', 0],
        positive: ['35', 0],
        negative: ['135', 0],
        latent_image: ['124', 0],
      },
      class_type: 'KSampler',
      _meta: {
        title: 'KSampler',
      },
    },
    '35': {
      inputs: {
        guidance: input.guidance,
        conditioning: ['177', 0],
      },
      class_type: 'FluxGuidance',
      _meta: {
        title: 'FluxGuidance',
      },
    },
    '39': {
      inputs: {
        vae_name: 'ae.safetensors',
      },
      class_type: 'VAELoader',
      _meta: {
        title: 'Load VAE',
      },
    },
    '42': {
      inputs: {
        image: ['146', 0],
      },
      class_type: 'FluxKontextImageScale',
      _meta: {
        title: 'FluxKontextImageScale',
      },
    },
    '124': {
      inputs: {
        pixels: ['42', 0],
        vae: ['39', 0],
      },
      class_type: 'VAEEncode',
      _meta: {
        title: 'VAE Encode',
      },
    },
    '135': {
      inputs: {
        conditioning: ['6', 0],
      },
      class_type: 'ConditioningZeroOut',
      _meta: {
        title: 'ConditioningZeroOut',
      },
    },
    '136': {
      inputs: {
        filename_prefix: input.filenamePrefix,
        images: ['8', 0],
      },
      class_type: 'SaveImage',
      _meta: {
        title: 'Save Image',
      },
    },
    '146': {
      inputs: {
        direction: input.stitchDirection,
        match_image_size: input.matchImageSize,
        spacing_width: input.spacingWidth,
        spacing_color: input.spacingColor,
        image1: ['198', 0],
        image2: ['199', 0],
      },
      class_type: 'ImageStitch',
      _meta: {
        title: 'Image Stitch',
      },
    },
    '177': {
      inputs: {
        conditioning: ['6', 0],
        latent: ['124', 0],
      },
      class_type: 'ReferenceLatent',
      _meta: {
        title: 'ReferenceLatent',
      },
    },
    '196': kontextDualClipLoaderNode(),
    // coloring-book/t-039: the prior GGUF checkpoint renders pure corrupted
    // static, confirmed by Silas's direct A/B, 2026-09-22. See
    // kontext/utils/workflow.ts's DEFAULT_KONTEXT_UNET for the same fix.
    '197': {
      inputs: {
        unet_name: 'flux1-dev-kontext_fp8_scaled.safetensors',
        weight_dtype: 'fp8_e4m3fn',
      },
      class_type: 'UNETLoader',
      _meta: {
        title: 'Load Diffusion Model',
      },
    },
    '198': {
      inputs: {
        image: input.imageNameA,
      },
      class_type: 'LoadImage',
      _meta: {
        title: 'Load Image A',
      },
    },
    '199': {
      inputs: {
        image: input.imageNameB,
      },
      class_type: 'LoadImage',
      _meta: {
        title: 'Load Image B',
      },
    },
  }
}
