import type { SpatialProject } from './spatialInventory'

export type ProjectAuditMeta = {
  actorId: number | null
  showMature: boolean
  take: number
  skip: number
}

type ExpectedPage = ProjectAuditMeta & { lastId: number }

// Never turn an anonymous fallback, malformed response, or out-of-order page
// into a successful inventory capture. This validates evidence, not permission.
export function readProjectAuditPage(
  response: {
    success: boolean
    data?: SpatialProject[]
    meta?: ProjectAuditMeta
  },
  expected: ExpectedPage,
): SpatialProject[] {
  const meta = response.meta
  if (
    !response.success ||
    !Array.isArray(response.data) ||
    !meta ||
    meta.actorId !== expected.actorId ||
    meta.showMature !== expected.showMature ||
    meta.take !== expected.take ||
    meta.skip !== expected.skip ||
    response.data.length > expected.take
  ) {
    throw new Error('Authenticated Project inventory receipt unavailable')
  }
  let lastId = expected.lastId
  for (const project of response.data) {
    if (
      !project ||
      !Number.isSafeInteger(project.id) ||
      project.id <= lastId ||
      project.isActive !== true ||
      typeof project.isMature !== 'boolean' ||
      (!expected.showMature && project.isMature)
    ) {
      throw new Error('Project inventory changed or returned invalid rows')
    }
    lastId = project.id
  }
  return response.data
}

export type ProjectAuditSnapshotMeta = {
  actorId: number | null
  showMature: boolean
  snapshot: true
  count: number
}

export function readProjectAuditSnapshot(
  response: {
    success: boolean
    data?: SpatialProject[]
    meta?: ProjectAuditSnapshotMeta
  },
  expected: { actorId: number; showMature: boolean },
): SpatialProject[] {
  const meta = response.meta
  if (
    !response.success ||
    !Array.isArray(response.data) ||
    !meta ||
    meta.snapshot !== true ||
    meta.actorId !== expected.actorId ||
    meta.showMature !== expected.showMature ||
    meta.count !== response.data.length ||
    meta.count > 10000
  ) {
    throw new Error('Authenticated Project inventory snapshot unavailable')
  }
  const rows = readProjectAuditPage(
    {
      success: true,
      data: response.data,
      meta: { ...expected, take: 10000, skip: 0 },
    },
    { ...expected, take: 10000, skip: 0, lastId: 0 },
  )
  for (const row of rows) {
    if (
      typeof row.title !== 'string' ||
      typeof row.status !== 'string' ||
      typeof row.isPublic !== 'boolean' ||
      [row.channelKey, row.tabKey, row.liveUrl].some(
        (value) => value !== null && typeof value !== 'string',
      )
    ) {
      throw new Error('Project inventory snapshot contains invalid placement')
    }
  }
  return rows
}
