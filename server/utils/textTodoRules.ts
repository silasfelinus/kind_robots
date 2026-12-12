// /server/utils/textTodoRules.ts
//
// Pure rules for the validated project Todo result handler
// (text-generation/t-020). A DONE json-format TextJob whose output matches a
// strict schema can be previewed, then applied once, as private OPEN AGENT
// Todos on one explicitly chosen project. No Prisma, no network: the contract
// test pins every rule. The handler only ever creates Todos; output can never
// name tools, URLs, credentials or any other destination.
import { createHash } from 'node:crypto'

export const TEXT_TODO_MAX_ITEMS = 10
export const TEXT_TODO_TITLE_MAX = 512
export const TEXT_TODO_DESCRIPTION_MAX = 4000
export const TEXT_TODO_PRIORITIES = ['LOW', 'NORMAL', 'HIGH'] as const

export type TextTodoPriority = (typeof TEXT_TODO_PRIORITIES)[number]
export type TextTodoMode = 'preview' | 'create'

export type TextTodoItem = {
  title: string
  description: string | null
  priority: TextTodoPriority
  /** YYYY-MM-DD, or null. */
  dueDate: string | null
}

export class TextTodoError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
  ) {
    super(message)
  }
}

function fail(message: string, statusCode = 400): never {
  throw new TextTodoError(message, statusCode)
}

const ITEM_KEYS = new Set(['title', 'description', 'priority', 'dueDate'])
// C0/C1 controls other than tab/newline are never valid Todo text.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

function cleanText(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string') fail(`${label} must be text.`)
  const text = value.trim()
  if (CONTROL.test(text)) fail(`${label} contains control characters.`)
  if (text.length > max) fail(`${label} is limited to ${max} characters.`)
  return text
}

function parseDueDate(value: unknown, index: number): string | null {
  if (value == null || value === '') return null
  if (typeof value !== 'string')
    fail(`todos[${index}].dueDate must be YYYY-MM-DD.`)
  const m = DATE.exec(value)
  if (!m) fail(`todos[${index}].dueDate must be YYYY-MM-DD.`)
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== mo - 1 ||
    date.getUTCDate() !== d
  ) {
    fail(`todos[${index}].dueDate is not a real date.`)
  }
  return value
}

/**
 * Validate a model's structured output: exactly `{ "todos": [...] }` with
 * 1-10 items of `{title, description?, priority?, dueDate?}`. Unknown keys
 * anywhere are rejected, never dropped, so a malformed or overreaching
 * output cannot partially apply.
 */
export function parseTextTodoOutput(text: unknown): TextTodoItem[] {
  if (typeof text !== 'string') fail('The job has no text output.', 409)
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    fail('The job output is not valid JSON.', 422)
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail('The job output must be an object with a "todos" array.', 422)
  }
  const keys = Object.keys(value)
  if (keys.length !== 1 || keys[0] !== 'todos') {
    fail('The job output must have exactly one key, "todos".', 422)
  }
  const todos = (value as { todos: unknown }).todos
  if (
    !Array.isArray(todos) ||
    todos.length < 1 ||
    todos.length > TEXT_TODO_MAX_ITEMS
  ) {
    fail(`"todos" must hold 1-${TEXT_TODO_MAX_ITEMS} items.`, 422)
  }
  return todos.map((raw, index) => {
    try {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        fail(`todos[${index}] must be an object.`)
      }
      const item = raw as Record<string, unknown>
      for (const key of Object.keys(item)) {
        if (!ITEM_KEYS.has(key))
          fail(`todos[${index}] has an unknown field "${key}".`)
      }
      const title = cleanText(
        item.title,
        `todos[${index}].title`,
        TEXT_TODO_TITLE_MAX,
      )
      if (!title) fail(`todos[${index}].title is required.`)
      const description =
        item.description == null
          ? null
          : cleanText(
              item.description,
              `todos[${index}].description`,
              TEXT_TODO_DESCRIPTION_MAX,
            ) || null
      const priority = item.priority ?? 'NORMAL'
      if (!TEXT_TODO_PRIORITIES.includes(priority as TextTodoPriority)) {
        fail(`todos[${index}].priority must be LOW, NORMAL or HIGH.`)
      }
      return {
        title,
        description,
        priority: priority as TextTodoPriority,
        dueDate: parseDueDate(item.dueDate, index),
      }
    } catch (error) {
      if (error instanceof TextTodoError)
        throw new TextTodoError(error.message, 422)
      throw error
    }
  })
}

/** Comparison form of a title: case, punctuation and spacing do not make a
 * Todo new. */
export function normalizeTodoTitle(title: string): string {
  return title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export type TextTodoPlanEntry = TextTodoItem & {
  duplicate: null | 'existing' | 'batch'
}

/** Mark items that repeat an existing open project Todo or an earlier item
 * of the same output. Only non-duplicates are ever created. */
export function planTextTodos(
  items: readonly TextTodoItem[],
  existingTitles: readonly string[],
): TextTodoPlanEntry[] {
  const existing = new Set(existingTitles.map(normalizeTodoTitle))
  const seen = new Set<string>()
  return items.map((item) => {
    const key = normalizeTodoTitle(item.title)
    let duplicate: TextTodoPlanEntry['duplicate'] = null
    if (existing.has(key)) duplicate = 'existing'
    else if (seen.has(key)) duplicate = 'batch'
    seen.add(key)
    return { ...item, duplicate }
  })
}

/** Stable hash of the validated items, stored on the receipt. */
export function textTodoPayloadHash(items: readonly TextTodoItem[]): string {
  return createHash('sha256').update(JSON.stringify(items)).digest('hex')
}

export type TextTodoRequest = { projectId: number; mode: TextTodoMode }

/** Body of POST /api/text-jobs/:id/todos. Preview is the default; creation
 * must be asked for explicitly. */
export function parseTextTodoRequest(body: unknown): TextTodoRequest {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    fail('Invalid request.')
  const raw = body as Record<string, unknown>
  for (const key of Object.keys(raw)) {
    if (key !== 'projectId' && key !== 'mode') fail(`Unknown field "${key}".`)
  }
  const projectId = raw.projectId
  if (
    typeof projectId !== 'number' ||
    !Number.isSafeInteger(projectId) ||
    projectId <= 0
  ) {
    fail('An explicit destination projectId is required.')
  }
  const mode = raw.mode ?? 'preview'
  if (mode !== 'preview' && mode !== 'create')
    fail('mode must be preview or create.')
  return { projectId, mode }
}

/** Only a finished json-format job can feed the handler. */
export function assertTextTodoSource(job: { status: string }, format: string) {
  if (job.status !== 'DONE') fail('Only a DONE TextJob can create Todos.', 409)
  if (format !== 'json')
    fail('Only a JSON-output TextJob can create Todos.', 409)
}

/** Due dates are stored at Pacific-agnostic noon UTC so the calendar day
 * never shifts in display. */
export function textTodoDueDate(value: string | null): Date | null {
  return value ? new Date(`${value}T12:00:00.000Z`) : null
}
