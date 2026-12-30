export const MESH_RIG_CREDITS = 5
export const MESH_RIG_MAX_BYTES = 100 * 1024 * 1024

export const MESH_RIG_STATUSES = [
  'STARTING',
  'PENDING',
  'IN_PROGRESS',
  'SUCCEEDED',
  'FAILED',
  'CANCELED',
  'EXPIRED',
] as const
export type MeshRigStatus = (typeof MESH_RIG_STATUSES)[number]

export type MeshRigView = {
  status: MeshRigStatus
  progress: number
  message: string | null
}
