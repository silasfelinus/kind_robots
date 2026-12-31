import { createError } from 'h3'
import {
  MESH_RIG_MAX_BYTES,
  MESH_RIG_STATUSES,
  type MeshRigStatus,
  type MeshRigView,
} from '~/utils/meshRig'

const MESHY_RIGGING = 'https://api.meshy.ai/openapi/v1/rigging'
const TASK_ID = /^[A-Za-z0-9-]{8,80}$/
export const MESH_RIG_CLAIM_MS = 10 * 60 * 1000

export type MeshRigEntry = {
  schemaVersion: 1
  sha256: string
  taskId: string | null
  startedAt: string
  startedBy: number
}

export type MeshyTask = MeshRigView & { url: string | null }

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function apiKey(): string {
  const key = process.env.MESHY_API_KEY?.trim()
  if (!key)
    throw createError({
      statusCode: 503,
      message: 'Rigging needs MESHY_API_KEY on the server.',
    })
  return key
}

export function meshRigEntry(
  value: unknown,
  sha256: string,
): MeshRigEntry | null {
  const row = record(value)
  if (
    row.schemaVersion !== 1 ||
    row.sha256 !== sha256 ||
    typeof row.startedAt !== 'string' ||
    typeof row.startedBy !== 'number' ||
    (row.taskId !== null &&
      (typeof row.taskId !== 'string' || !TASK_ID.test(row.taskId)))
  )
    return null
  return {
    schemaVersion: 1,
    sha256,
    taskId: row.taskId as string | null,
    startedAt: row.startedAt,
    startedBy: row.startedBy,
  }
}

export function assertRiggableMesh(
  item: { isMature: boolean; bytes: number },
  allowMature = false,
) {
  if (item.isMature && !allowMature)
    throw createError({
      statusCode: 409,
      message:
        'Mature models can be rigged only when the adult preference is on.',
    })
  if (item.bytes > MESH_RIG_MAX_BYTES)
    throw createError({
      statusCode: 413,
      message: 'This model is too large to rig.',
    })
}

export function parseMeshyTask(value: unknown): MeshyTask {
  const task = record(value)
  const status = MESH_RIG_STATUSES.find((item) => item === task.status)
  if (!status)
    throw createError({
      statusCode: 502,
      message: 'The rigging service sent an unknown status.',
    })
  const link = record(task.result).rigged_character_glb_url
  let url: string | null = null
  if (typeof link === 'string' && link) {
    const parsed = new URL(link)
    if (
      parsed.protocol === 'https:' &&
      /(^|\.)meshy\.ai$/.test(parsed.hostname)
    )
      url = parsed.href
  }
  const reason = record(task.task_error).message
  return {
    status: status as MeshRigStatus,
    progress: typeof task.progress === 'number' ? task.progress : 0,
    message: typeof reason === 'string' && reason ? reason : null,
    url,
  }
}

export async function startMeshyRig(bytes: Uint8Array): Promise<string> {
  const response = await fetch(MESHY_RIGGING, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model_url: `data:model/gltf-binary;base64,${Buffer.from(bytes).toString('base64')}`,
      height_meters: 1.7,
    }),
    signal: AbortSignal.timeout(120_000),
  })
  const body = record(await response.json().catch(() => null))
  if (!response.ok)
    throw createError({
      statusCode: response.status === 402 ? 402 : 422,
      message:
        typeof body.message === 'string'
          ? `Meshy: ${body.message}`
          : `Meshy refused the model (${response.status}).`,
    })
  if (typeof body.result !== 'string' || !TASK_ID.test(body.result))
    throw new Error('Meshy did not return a task.')
  return body.result
}

export async function readMeshyRig(taskId: string): Promise<MeshyTask> {
  const response = await fetch(`${MESHY_RIGGING}/${taskId}`, {
    headers: { Authorization: `Bearer ${apiKey()}` },
    signal: AbortSignal.timeout(20_000),
  })
  if (response.status === 404)
    return {
      status: 'EXPIRED',
      progress: 0,
      message: 'Meshy no longer keeps this rig.',
      url: null,
    }
  if (!response.ok)
    throw createError({
      statusCode: 502,
      message: `Meshy did not answer (${response.status}).`,
    })
  return parseMeshyTask(await response.json())
}

export function assertMeshyKey() {
  apiKey()
}
