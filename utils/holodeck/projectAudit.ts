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
