import { createHash } from 'node:crypto'

export const MAX_ORDERS = 5
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const priorities = ['HIGH', 'NORMAL', 'LOW'] as const
type Priority = (typeof priorities)[number]

export type WorkOrder = {
  title: string
  description: string
  priority: Priority
  projectId: number | null
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected a JSON object.')
  return value as Record<string, unknown>
}

export function parseWorkOrders(body: unknown) {
  const value = object(body)
  if (
    Object.keys(value).some(
      (key) => !['requestId', 'orders', 'confirmed'].includes(key),
    ) ||
    typeof value.requestId !== 'string' ||
    !UUID.test(value.requestId) ||
    value.confirmed !== true ||
    !Array.isArray(value.orders) ||
    value.orders.length < 1 ||
    value.orders.length > MAX_ORDERS
  )
    throw new Error(
      'Review and confirm one to five agent work orders with a request ID.',
    )
  const orders = value.orders.map((raw): WorkOrder => {
    const order = object(raw)
    if (
      Object.keys(order).some(
        (key) =>
          !['title', 'description', 'priority', 'projectId'].includes(key),
      )
    )
      throw new Error('Unsupported work order field.')
    const title = typeof order.title === 'string' ? order.title.trim() : ''
    const description =
      typeof order.description === 'string' ? order.description.trim() : ''
    const priority = order.priority ?? 'NORMAL'
    const projectId = order.projectId ?? null
    if (
      !title ||
      title.length > 512 ||
      !description ||
      description.length > 4000 ||
      !priorities.includes(priority as Priority) ||
      (projectId !== null &&
        (typeof projectId !== 'number' ||
          !Number.isSafeInteger(projectId) ||
          projectId <= 0))
    )
      throw new Error(
        'Each work order needs a title, actionable description, valid priority and optional project.',
      )
    return {
      title,
      description,
      priority: priority as Priority,
      projectId: projectId as number | null,
    }
  })
  return { requestId: value.requestId.toLowerCase(), orders }
}

// Hash the entire normalized batch so a changed order, count or project under
// the same request ID is a conflict, even if the underlying Todo was edited.
export function workOrderHash(orders: WorkOrder[]) {
  return createHash('sha256').update(JSON.stringify(orders)).digest('hex')
}

export function workOrderKey(userId: number, requestId: string, index: number) {
  return 'serendipity:' + userId + ':' + requestId + ':' + index
}
