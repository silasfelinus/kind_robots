// /server/api/comfy/kontext/generate.post.ts
//
// Direct/relay-only synchronous Flux Kontext render. Dials the Comfy server
// inline, so it only works from a caller on the home tailnet. The browser
// enqueues via /api/art/enqueue (engine "kontext"), which reuses the shared
// Kontext workflow builder (./utils/workflow.ts).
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

type KontextGenerateRequest = {
  serverId?: number | null
  serverName?: string | null
  prompt?: string | null
  imageData?: string | null
  width?: number | null
  height?: number | null
  steps?: number | null
  guidance?: number | null
  seed?: number | null
  sampler?: string | null
  scheduler?: string | null
  denoise?: number | null
  detailAmount?: number | null
  detailStart?: number | null
  detailEnd?: number | null
  detailBias?: number | null
  detailExponent?: number | null
  detailStartOffset?: number | null
  detailEndOffset?: number | null
  detailFade?: number | null
  detailSmooth?: boolean | null
  cfgScaleOverride?: number | null
  maxShift?: number | null
  baseShift?: number | null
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

const DEFAULT_KONTEXT_WIDTH = 1024
const DEFAULT_KONTEXT_HEIGHT = 1024
const DEFAULT_KONTEXT_STEPS = 20
const DEFAULT_KONTEXT_GUIDANCE = 2.5
const DEFAULT_KONTEXT_SAMPLER = 'res_multistep'
const DEFAULT_KONTEXT_SCHEDULER = 'sgm_uniform'
const DEFAULT_KONTEXT_DENOISE = 1

const defaultPrompt =
  'The girl wearing blue cargo pants is sitting on a mossy rock in a sun-dappled forest, carefully sketching a detailed leaf in her notebook.'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<KontextGenerateRequest>(event)

    const gate = await authAndGate(event, {
      engine: 'kontext',
      steps: body.steps,
      width: body.width,
      height: body.height,
      serverId: body.serverId ?? null,
    })

    if (!body.imageData?.trim()) {
      throw createError({
        statusCode: 400,
        message: 'Missing required field: imageData.',
      })
    }

    const server = await resolveServer({
      userId: gate.user.id,
      serverId: body.serverId ?? null,
      serverName: body.serverName ?? null,
      capability: 'comfy',
    })

    assertComfyServer(server)

    // SSRF hardening (audit P6 HIGH): never honor a client-supplied apiUrl.
    // The outbound request carries ART_SERVER_PROXY_TOKEN in the
    // X-Kindrobots-Server-Token header, so an attacker-controlled baseUrl would
    // both reach arbitrary hosts and exfiltrate that token. Always use the
    // access-checked server resolved from serverId/serverName.
    const baseUrl = getComfyBaseUrl(server)
    const sendProxyToken = canSendSiteProxyToken(server)

    const prompt = body.prompt?.trim() || defaultPrompt
    const uploadedImage = await uploadImageToComfy({
      baseUrl,
      imageData: body.imageData,
      prefix: 'kindrobots_kontext',
      sendProxyToken,
    })

    const workflow = buildKontextWorkflow({
      prompt,
      imageName: uploadedImage.name || '',
      width: body.width ?? DEFAULT_KONTEXT_WIDTH,
      height: body.height ?? DEFAULT_KONTEXT_HEIGHT,
      steps: body.steps ?? DEFAULT_KONTEXT_STEPS,
      guidance: body.guidance ?? DEFAULT_KONTEXT_GUIDANCE,
      seed: body.seed ?? -1,
      sampler: body.sampler ?? DEFAULT_KONTEXT_SAMPLER,
      scheduler: body.scheduler ?? DEFAULT_KONTEXT_SCHEDULER,
      denoise: body.denoise ?? DEFAULT_KONTEXT_DENOISE,
      detailAmount: body.detailAmount ?? 0.06,
      detailStart: body.detailStart ?? 0.3,
      detailEnd: body.detailEnd ?? 0.7,
      detailBias: body.detailBias ?? 0.5,
      detailExponent: body.detailExponent ?? 1,
      detailStartOffset: body.detailStartOffset ?? 0,
      detailEndOffset: body.detailEndOffset ?? 0,
      detailFade: body.detailFade ?? 0,
      detailSmooth: body.detailSmooth ?? true,
      cfgScaleOverride: body.cfgScaleOverride ?? 0,
      maxShift: body.maxShift ?? 1.15,
      baseShift: body.baseShift ?? 0.5,
      filenamePrefix: body.filenamePrefix || 'kindrobots_kontext',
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
    const { balance } = await gate.commit(`kontext:${promptResponse.prompt_id}`)

    return {
      success: true,
      message: 'Flux Kontext image generated successfully.',
      data: {
        promptId: promptResponse.prompt_id,
        queuePosition: promptResponse.number ?? null,
        imageData,
        filename: imageOutput.filename,
        subfolder: imageOutput.subfolder ?? '',
        type: imageOutput.type ?? 'output',
        uploadedImage,
        serverId: server.id,
        serverName: server.title,
        baseUrl,
        mana: {
          balance,
          charged: gate.cost,
        },
      },
    }
  } catch (error: unknown) {
    const handledError = errorHandler(error)
    event.node.res.statusCode = handledError.statusCode || 500

    return {
      success: false,
      statusCode: handledError.statusCode || 500,
      message: handledError.message || 'Failed to generate Flux Kontext image.',
    }
  }
})

function buildKontextWorkflow(input: {
  prompt: string
  imageName: string
  width: number
  height: number
  steps: number
  guidance: number
  seed: number
  sampler: string
  scheduler: string
  denoise: number
  detailAmount: number
  detailStart: number
  detailEnd: number
  detailBias: number
  detailExponent: number
  detailStartOffset: number
  detailEndOffset: number
  detailFade: number
  detailSmooth: boolean
  cfgScaleOverride: number
  maxShift: number
  baseShift: number
  filenamePrefix: string
}): ComfyWorkflow {
  const seed = resolveSeed(input.seed)

  return {
    '6': {
      inputs: {
        text: input.prompt,
        clip: ['11', 0],
      },
      class_type: 'CLIPTextEncode',
      _meta: {
        title: 'CLIP Text Encode (Positive Prompt)',
      },
    },
    '8': {
      inputs: {
        samples: ['13', 0],
        vae: ['10', 0],
      },
      class_type: 'VAEDecode',
      _meta: {
        title: 'VAE Decode',
      },
    },
    '9': {
      inputs: {
        filename_prefix: input.filenamePrefix,
        images: ['8', 0],
      },
      class_type: 'SaveImage',
      _meta: {
        title: 'Save Image',
      },
    },
    '10': {
      inputs: {
        vae_name: 'ae.safetensors',
      },
      class_type: 'VAELoader',
      _meta: {
        title: 'Load VAE',
      },
    },
    '11': kontextDualClipLoaderNode(),
    '13': {
      inputs: {
        noise: ['25', 0],
        guider: ['22', 0],
        sampler: ['60', 0],
        sigmas: ['17', 0],
        latent_image: ['27', 0],
      },
      class_type: 'SamplerCustomAdvanced',
      _meta: {
        title: 'SamplerCustomAdvanced',
      },
    },
    '16': {
      inputs: {
        sampler_name: input.sampler,
      },
      class_type: 'KSamplerSelect',
      _meta: {
        title: 'KSamplerSelect',
      },
    },
    '17': {
      inputs: {
        scheduler: input.scheduler,
        steps: input.steps,
        denoise: input.denoise,
        model: ['30', 0],
      },
      class_type: 'BasicScheduler',
      _meta: {
        title: 'BasicScheduler',
      },
    },
    '22': {
      inputs: {
        model: ['30', 0],
        conditioning: ['42', 0],
      },
      class_type: 'BasicGuider',
      _meta: {
        title: 'BasicGuider',
      },
    },
    '25': {
      inputs: {
        noise_seed: seed,
      },
      class_type: 'RandomNoise',
      _meta: {
        title: 'RandomNoise',
      },
    },
    '26': {
      inputs: {
        guidance: input.guidance,
        conditioning: ['6', 0],
      },
      class_type: 'FluxGuidance',
      _meta: {
        title: 'FluxGuidance',
      },
    },
    '27': {
      inputs: {
        width: input.width,
        height: input.height,
        batch_size: 1,
      },
      class_type: 'EmptySD3LatentImage',
      _meta: {
        title: 'EmptySD3LatentImage',
      },
    },
    '30': {
      inputs: {
        max_shift: input.maxShift,
        base_shift: input.baseShift,
        width: input.width,
        height: input.height,
        model: ['59', 0],
      },
      class_type: 'ModelSamplingFlux',
      _meta: {
        title: 'ModelSamplingFlux',
      },
    },
    '39': {
      inputs: {
        pixels: ['40', 0],
        vae: ['10', 0],
      },
      class_type: 'VAEEncode',
      _meta: {
        title: 'VAE Encode',
      },
    },
    '40': {
      inputs: {
        image: ['41', 0],
      },
      class_type: 'FluxKontextImageScale',
      _meta: {
        title: 'FluxKontextImageScale',
      },
    },
    '41': {
      inputs: {
        image: input.imageName,
      },
      class_type: 'LoadImage',
      _meta: {
        title: 'Load Image',
      },
    },
    '42': {
      inputs: {
        conditioning: ['26', 0],
        latent: ['39', 0],
      },
      class_type: 'ReferenceLatent',
      _meta: {
        title: 'ReferenceLatent',
      },
    },
    // coloring-book/t-039: the prior GGUF checkpoint renders pure corrupted
    // static, confirmed by Silas's direct A/B, 2026-09-22. See
    // kontext/utils/workflow.ts's DEFAULT_KONTEXT_UNET for the same fix.
    '59': {
      inputs: {
        unet_name: 'flux1-dev-kontext_fp8_scaled.safetensors',
        weight_dtype: 'fp8_e4m3fn',
      },
      class_type: 'UNETLoader',
      _meta: {
        title: 'Load Diffusion Model',
      },
    },
    '60': {
      inputs: {
        detail_amount: input.detailAmount,
        start: input.detailStart,
        end: input.detailEnd,
        bias: input.detailBias,
        exponent: input.detailExponent,
        start_offset: input.detailStartOffset,
        end_offset: input.detailEndOffset,
        fade: input.detailFade,
        smooth: input.detailSmooth,
        cfg_scale_override: input.cfgScaleOverride,
        sampler: ['16', 0],
      },
      class_type: 'DetailDaemonSamplerNode',
      _meta: {
        title: 'Detail Daemon Sampler',
      },
    },
  }
}
