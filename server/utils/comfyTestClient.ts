// /server/utils/comfyTestClient.ts
//
// Direct ComfyUI client for the automated smoke test (server/api/comfy/test/*).
//
// Why this exists separately from flux/generate.post.ts: the smoke test must be
// safe to run repeatedly (CI) WITHOUT charging mana and WITHOUT double-auth over
// an internal HTTP hop. So instead of forwarding to /api/comfy/flux/generate
// (which runs authAndGate -> manaGate and costs currency), the smoke endpoint
// talks to the Comfy server directly with a minimal, known-good flux-schnell
// workflow. The call sequence (POST /prompt -> poll /history -> GET /view)
// comes from the shared ./comfyClient, the same one flux/generate.post.ts uses.
import { createError } from 'h3'
import type { Server } from '~/prisma/generated/prisma/client'
import { fluxDualClipLoaderNode } from './fluxTextEncoders'
import { safeFetch } from './safeFetch'
import { canSendSiteProxyToken } from './siteProviderKeyPolicy'
import {
  createComfyClient,
  getComfyBaseUrl,
  getFirstComfyImage,
  readResponseDetails,
  resolveSeed,
  stringifyServerError,
} from './comfyClient'

const {
  getComfyHeaders,
  postComfyPrompt,
  waitForComfyHistory,
  fetchComfyImageAsDataUrl,
} = createComfyClient()

export type ComfyWorkflow = Record<string, ComfyWorkflowNode>

type ComfyWorkflowNode = {
  class_type?: string
  inputs?: Record<string, unknown>
  _meta?: Record<string, unknown>
}

export type ComfySmokeResult = {
  promptId: string
  queuePosition: number | null
  imageData: string
  filename: string
  subfolder: string
  type: string
  baseUrl: string
}

// flux schnell: fast (8 steps), no checkpoint — it loads a GGUF unet, not an
// SDXL checkpoint. This is the smoke default and keeps runs cheap.
const SMOKE_UNET_NAME = 'flux1-schnell-Q8_0.gguf'
const SMOKE_FILENAME_PREFIX = 'kindrobots_comfy_smoke'
const DEFAULT_TIMEOUT_MS = 180_000

/**
 * Fetch a Comfy info endpoint (system_stats or queue) and return parsed JSON.
 * Shared by the smoke info route.
 */
export async function fetchComfyInfo(
  baseUrl: string,
  target: 'system' | 'queue',
  sendProxyToken = false,
): Promise<unknown> {
  const path = target === 'system' ? 'system_stats' : 'queue'
  const response = await safeFetch(
    `${baseUrl}/${path}`,
    {
      method: 'GET',
      headers: getComfyHeaders(false, true, sendProxyToken),
    },
    { connectTimeoutMs: 30_000 },
  )

  if (!response.ok) {
    const details = await readResponseDetails(response)
    throw createError({
      statusCode: 502,
      message: `Comfy ${target} info failed: ${response.status} ${response.statusText}${
        details ? ` - ${details}` : ''
      }`,
    })
  }

  return await response.json()
}

/**
 * Run one flux-schnell generation directly against the Comfy server. No mana,
 * no internal HTTP hop. Returns the image as a data URL plus metadata.
 */
export async function runComfySmokeGeneration(input: {
  server: Server
  prompt: string
  negativePrompt?: string
  width?: number
  height?: number
  steps?: number
  cfg?: number
  guidance?: number
  seed?: number
  sampler?: string
  scheduler?: string
  denoise?: number
  timeoutMs?: number
}): Promise<ComfySmokeResult> {
  const baseUrl = getComfyBaseUrl(input.server)
  const sendProxyToken = canSendSiteProxyToken(input.server)
  const workflow = buildSchnellSmokeWorkflow({
    prompt: input.prompt,
    negativePrompt: input.negativePrompt ?? '',
    width: input.width ?? 512,
    height: input.height ?? 512,
    steps: input.steps ?? 8,
    cfg: input.cfg ?? 1,
    guidance: input.guidance ?? 4,
    seed: input.seed ?? -1,
    sampler: input.sampler ?? 'euler',
    scheduler: input.scheduler ?? 'normal',
    denoise: input.denoise ?? 1,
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
    timeoutMs: input.timeoutMs ?? DEFAULT_TIMEOUT_MS,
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

  return {
    promptId: promptResponse.prompt_id,
    queuePosition: promptResponse.number ?? null,
    imageData,
    filename: imageOutput.filename,
    subfolder: imageOutput.subfolder ?? '',
    type: imageOutput.type ?? 'output',
    baseUrl,
  }
}

function buildSchnellSmokeWorkflow(input: {
  prompt: string
  negativePrompt: string
  width: number
  height: number
  steps: number
  cfg: number
  guidance: number
  seed: number
  sampler: string
  scheduler: string
  denoise: number
}): ComfyWorkflow {
  const samplerSeed = resolveSeed(input.seed)
  const wildcardSeed = resolveSeed(-1)
  const prompt =
    input.prompt.trim() || 'a friendly test robot, clean concept art'

  return {
    '4': fluxDualClipLoaderNode(),
    '6': {
      inputs: { width: input.width, height: input.height, batch_size: 1 },
      class_type: 'EmptyLatentImage',
      _meta: { title: 'Empty Latent Image' },
    },
    '7': {
      inputs: { samples: ['52', 0], vae: ['8', 0] },
      class_type: 'VAEDecode',
      _meta: { title: 'VAE Decode' },
    },
    '8': {
      inputs: { vae_name: 'ae.safetensors' },
      class_type: 'VAELoader',
      _meta: { title: 'Load VAE' },
    },
    '24': {
      inputs: { unet_name: SMOKE_UNET_NAME },
      class_type: 'UnetLoaderGGUF',
      _meta: { title: 'Unet Loader (GGUF)' },
    },
    '46': {
      inputs: { guidance: input.guidance, conditioning: ['59', 2] },
      class_type: 'FluxGuidance',
      _meta: { title: 'FluxGuidance' },
    },
    '52': {
      inputs: {
        seed: samplerSeed,
        steps: input.steps,
        cfg: input.cfg,
        sampler_name: input.sampler,
        scheduler: input.scheduler,
        denoise: input.denoise,
        model: ['59', 0],
        positive: ['46', 0],
        negative: ['46', 0],
        latent_image: ['6', 0],
      },
      class_type: 'KSampler',
      _meta: { title: 'KSampler' },
    },
    '57': {
      inputs: { filename_prefix: SMOKE_FILENAME_PREFIX, images: ['7', 0] },
      class_type: 'SaveImage',
      _meta: { title: 'Save Image' },
    },
    '59': {
      inputs: {
        wildcard_text: prompt,
        populated_text: prompt,
        mode: 'populate',
        'Select to add LoRA': 'Select the LoRA to add to the text',
        'Select to add Wildcard': 'Select the Wildcard to add to the text',
        seed: wildcardSeed,
        model: ['24', 0],
        clip: ['4', 0],
      },
      class_type: 'ImpactWildcardEncode',
      _meta: { title: 'ImpactWildcardEncode' },
    },
  }
}
