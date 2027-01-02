// /server/api/comfy/hunyuan3d.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '../../utils/error'
import { resolveServer } from '../../utils/serverResolver'
import { authAndGate } from '../../utils/comfyGate'
import { canSendSiteProxyToken } from '../../utils/siteProviderKeyPolicy'
import {
  assertComfyServer,
  createComfyClient,
  getComfyBaseUrl,
  resolveSeed,
  stringifyServerError,
} from '../../utils/comfyClient'

const {
  uploadImageToComfy,
  postComfyPrompt,
  waitForComfyHistory,
  fetchComfyFileAsDataUrl,
} = createComfyClient({
  accept: 'model/gltf-binary',
  pollIntervalMs: 2_000,
  timeoutLabel: 'Hunyuan3D generation',
})

type Hunyuan3dRequest = {
  serverId?: number | null
  serverName?: string | null
  imageData?: string | null
  seed?: number | null
  steps?: number | null
  cfg?: number | null
  sampler?: string | null
  scheduler?: string | null
  denoise?: number | null
  resolution?: number | null
  shift?: number | null
  numChunks?: number | null
  octreeResolution?: number | null
  algorithm?: string | null
  threshold?: number | null
  filenamePrefix?: string | null
  timeoutMs?: number | null
  height?: number | null
  width?: number | null
}

type ComfyWorkflow = Record<string, ComfyWorkflowNode>

type ComfyWorkflowNode = {
  class_type?: string
  inputs?: Record<string, unknown>
  _meta?: Record<string, unknown>
}

type ComfyHistoryEntry = {
  outputs?: Record<string, ComfyOutputNode>
  status?: {
    status_str?: string
    completed?: boolean
    messages?: unknown[]
  }
}

type ComfyOutputNode = Record<string, unknown>

type ComfyFileOutput = {
  filename?: string
  subfolder?: string
  type?: string
}

const defaultTimeoutMs = 300_000

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<Hunyuan3dRequest>(event)

    const gate = await authAndGate(event, {
      engine: 'hunyuan',
      steps: body.steps,
      width: body.width,
      height: body.height,
      serverId: body.serverId ?? null,
    })

    // t-015: the former inline apiKey-only lookup here was redundant - this
    // route authenticates via authAndGate (comfyGate) below, which accepts
    // machine auth (JWT, user apiKey, or beta admin token) since t-011.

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

    const uploadedImage = await uploadImageToComfy({
      baseUrl,
      imageData: body.imageData,
      prefix: 'kindrobots_hunyuan3d_input',
      sendProxyToken,
    })

    const workflow = buildHunyuan3dWorkflow({
      imageName: uploadedImage.name || '',
      seed: body.seed ?? -1,
      steps: body.steps ?? 20,
      cfg: body.cfg ?? 8,
      sampler: body.sampler ?? 'euler',
      scheduler: body.scheduler ?? 'normal',
      denoise: body.denoise ?? 1,
      resolution: body.resolution ?? 3072,
      shift: body.shift ?? 1,
      numChunks: body.numChunks ?? 8000,
      octreeResolution: body.octreeResolution ?? 256,
      algorithm: body.algorithm ?? 'surface net',
      threshold: body.threshold ?? 0.6,
      filenamePrefix: body.filenamePrefix ?? 'mesh/kindrobots_hunyuan3d',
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

    const modelOutput = getFirstModelFile(historyEntry)

    if (!modelOutput?.filename) {
      throw createError({
        statusCode: 502,
        message:
          'Comfy completed but returned no 3D model file. Check SaveGLB output keys in history.',
      })
    }

    const modelData = await fetchComfyFileAsDataUrl(
      baseUrl,
      modelOutput,
      'model',
      getModelMimeType(modelOutput.filename || ''),
      sendProxyToken,
    )
    const { balance } = await gate.commit(`hunyuan:${promptResponse.prompt_id}`)

    return {
      success: true,
      message: 'Hunyuan3D model generated successfully.',
      promptId: promptResponse.prompt_id,
      queuePosition: promptResponse.number ?? null,
      modelData,
      filename: modelOutput.filename,
      subfolder: modelOutput.subfolder ?? '',
      type: modelOutput.type ?? 'output',
      mimeType: getModelMimeType(modelOutput.filename),
      uploadedImage,
      serverId: server.id,
      serverName: server.title,
      baseUrl,
      mana: { balance, charged: gate.cost },
    }
  } catch (error: unknown) {
    const handledError = errorHandler(error)
    event.node.res.statusCode = handledError.statusCode || 500

    return {
      success: false,
      statusCode: handledError.statusCode || 500,
      message: handledError.message || 'Failed to generate Hunyuan3D model.',
    }
  }
})

function buildHunyuan3dWorkflow(input: {
  imageName: string
  seed: number
  steps: number
  cfg: number
  sampler: string
  scheduler: string
  denoise: number
  resolution: number
  shift: number
  numChunks: number
  octreeResolution: number
  algorithm: string
  threshold: number
  filenamePrefix: string
}): ComfyWorkflow {
  const seed = resolveSeed(input.seed)

  return {
    '3': {
      inputs: {
        seed,
        steps: input.steps,
        cfg: input.cfg,
        sampler_name: input.sampler,
        scheduler: input.scheduler,
        denoise: input.denoise,
        model: ['70', 0],
        positive: ['80', 0],
        negative: ['80', 1],
        latent_image: ['66', 0],
      },
      class_type: 'KSampler',
      _meta: {
        title: 'KSampler',
      },
    },
    '51': {
      inputs: {
        crop: 'none',
        clip_vision: ['54', 1],
        image: ['56', 0],
      },
      class_type: 'CLIPVisionEncode',
      _meta: {
        title: 'CLIP Vision Encode',
      },
    },
    '54': {
      inputs: {
        ckpt_name: '3d/hunyuan_3d_v2.1.safetensors',
      },
      class_type: 'ImageOnlyCheckpointLoader',
      _meta: {
        title: 'Image Only Checkpoint Loader',
      },
    },
    '56': {
      inputs: {
        image: input.imageName,
      },
      class_type: 'LoadImage',
      _meta: {
        title: 'Load Image',
      },
    },
    '61': {
      inputs: {
        num_chunks: input.numChunks,
        octree_resolution: input.octreeResolution,
        samples: ['3', 0],
        vae: ['54', 2],
      },
      class_type: 'VAEDecodeHunyuan3D',
      _meta: {
        title: 'VAEDecodeHunyuan3D',
      },
    },
    '66': {
      inputs: {
        resolution: input.resolution,
        batch_size: 1,
      },
      class_type: 'EmptyLatentHunyuan3Dv2',
      _meta: {
        title: 'EmptyLatentHunyuan3Dv2',
      },
    },
    '70': {
      inputs: {
        shift: input.shift,
        model: ['54', 0],
      },
      class_type: 'ModelSamplingAuraFlow',
      _meta: {
        title: 'ModelSamplingAuraFlow',
      },
    },
    '80': {
      inputs: {
        clip_vision_output: ['51', 0],
      },
      class_type: 'Hunyuan3Dv2Conditioning',
      _meta: {
        title: 'Hunyuan3Dv2Conditioning',
      },
    },
    '81': {
      inputs: {
        algorithm: input.algorithm,
        threshold: input.threshold,
        voxel: ['61', 0],
      },
      class_type: 'VoxelToMesh',
      _meta: {
        title: 'VoxelToMesh',
      },
    },
    '82': {
      inputs: {
        filename_prefix: input.filenamePrefix,
        image: '',
        mesh: ['81', 0],
      },
      class_type: 'SaveGLB',
      _meta: {
        title: 'Save 3D Model',
      },
    },
  }
}

function getFirstModelFile(
  historyEntry: ComfyHistoryEntry,
): ComfyFileOutput | null {
  const outputs = Object.values(historyEntry.outputs || {})

  for (const output of outputs) {
    const found = findModelFileInValue(output)
    if (found) return found
  }

  return null
}

function findModelFileInValue(value: unknown): ComfyFileOutput | null {
  if (!value) return null

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findModelFileInValue(item)
      if (found) return found
    }

    return null
  }

  if (typeof value !== 'object') return null

  const record = value as Record<string, unknown>
  const filename = record.filename

  if (typeof filename === 'string' && isModelFile(filename)) {
    return {
      filename,
      subfolder: typeof record.subfolder === 'string' ? record.subfolder : '',
      type: typeof record.type === 'string' ? record.type : 'output',
    }
  }

  for (const child of Object.values(record)) {
    const found = findModelFileInValue(child)
    if (found) return found
  }

  return null
}

function isModelFile(filename: string): boolean {
  const normalized = filename.toLowerCase()

  return (
    normalized.endsWith('.glb') ||
    normalized.endsWith('.gltf') ||
    normalized.endsWith('.obj') ||
    normalized.endsWith('.stl')
  )
}

function getModelMimeType(filename = ''): string {
  const normalized = filename.toLowerCase()

  if (normalized.endsWith('.glb')) return 'model/gltf-binary'
  if (normalized.endsWith('.gltf')) return 'model/gltf+json'
  if (normalized.endsWith('.obj')) return 'model/obj'
  if (normalized.endsWith('.stl')) return 'model/stl'

  return 'application/octet-stream'
}
