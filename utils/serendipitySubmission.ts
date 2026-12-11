export type AgentDraft = {
  title: string
  description: string
  priority: 'HIGH' | 'NORMAL' | 'LOW'
}

export type AgentBatch = {
  requestId: string
  confirmed: true
  orders: AgentDraft[]
}

export type AgentReceipt = {
  userId: number
  requestId: string
  todos: Array<{ id: number; status: 'OPEN' | 'DONE' | 'ARCHIVED' }>
  deduplicated: boolean
}

export function createAgentBatch(
  requestId: string,
  drafts: AgentDraft[],
): AgentBatch {
  if (drafts.length < 1 || drafts.length > 5)
    throw new Error('Prepare one to five work orders.')
  const orders = drafts.map((draft) => {
    const title = draft.title.trim()
    const description = draft.description.trim()
    if (
      !title ||
      title.length > 512 ||
      !description ||
      description.length > 4000 ||
      !['HIGH', 'NORMAL', 'LOW'].includes(draft.priority)
    )
      throw new Error('Every order needs a title and actionable instructions.')
    return { title, description, priority: draft.priority }
  })
  return { requestId, confirmed: true, orders }
}

export function validateAgentReceipt(
  value: unknown,
  accountId: number,
  batch: AgentBatch,
): AgentReceipt | null {
  if (!value || typeof value !== 'object') return null
  const data = value as AgentReceipt
  if (
    data.userId !== accountId ||
    data.requestId !== batch.requestId ||
    typeof data.deduplicated !== 'boolean' ||
    !Array.isArray(data.todos) ||
    data.todos.length !== batch.orders.length ||
    data.todos.some(
      (todo) =>
        !todo ||
        !Number.isSafeInteger(todo.id) ||
        todo.id <= 0 ||
        !['OPEN', 'DONE', 'ARCHIVED'].includes(todo.status),
    ) ||
    new Set(data.todos.map((todo) => todo.id)).size !== data.todos.length
  )
    return null
  return data
}
