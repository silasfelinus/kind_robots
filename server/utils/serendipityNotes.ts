// server/utils/serendipityNotes.ts
//
// What the notebook routes read and write (serendipity/t-068). Every query is
// scoped to the signed-in owner; the runner does the work itself.
import { createError } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import type {
  NoteActionCommand,
  NoteActionResult,
} from '@/utils/serendipityNotebook'
import { NOTE_ANSWER_LIMIT } from '@/utils/serendipityNotebook'
import { chatProblemLine } from '@/utils/serendipityChatReceipt'
import prisma from './prisma'
import { getTextLaneControl } from './queueControl'
import { chatWorkerProblem } from './serendipityChatTurn'
import { agentDispatchEnabled } from './serendipityNotebookRunner'

const NOTES_SHOWN = 20
const OPEN_NOTES = 200

const actionSelect = {
  id: true,
  kind: true,
  tool: true,
  title: true,
  sourceText: true,
  status: true,
  question: true,
  detail: true,
  result: true,
  nextAttemptAt: true,
  todoId: true,
  finishedAt: true,
} satisfies Prisma.SerendipityNoteActionSelect

const noteSelect = {
  id: true,
  createdAt: true,
  body: true,
  status: true,
  allowDelegate: true,
  planError: true,
  Actions: { select: actionSelect, orderBy: { position: 'asc' } },
} satisfies Prisma.SerendipityNoteSelect

type NoteRow = Prisma.SerendipityNoteGetPayload<{ select: typeof noteSelect }>

function storedResult(value: string | null): NoteActionResult | null {
  if (!value) return null
  try {
    return JSON.parse(value) as NoteActionResult
  } catch {
    return null
  }
}

export function publicNote({ Actions, ...note }: NoteRow) {
  return {
    ...note,
    actions: Actions.map((action) => ({
      ...action,
      result: storedResult(action.result),
    })),
  }
}

export type PublicNote = ReturnType<typeof publicNote>

/** Why no note can be sorted or written up right now, in one plain line. */
async function modelProblem() {
  if ((await getTextLaneControl()).paused)
    return 'Text work is paused, so new notes wait until it is resumed.'
  const wait = chatWorkerProblem(0, null)
  return wait ? chatProblemLine(wait, 'Serendipity') : null
}

export async function readNotebook(userId: number, before: number | null) {
  const [rows, problem] = await Promise.all([
    prisma.serendipityNote.findMany({
      where: {
        userId,
        status: { not: 'ARCHIVED' },
        ...(before ? { id: { lt: before } } : {}),
      },
      orderBy: { id: 'desc' },
      take: NOTES_SHOWN + 1,
      select: noteSelect,
    }),
    modelProblem(),
  ])
  return {
    userId,
    notes: rows.slice(0, NOTES_SHOWN).map(publicNote),
    more: rows.length > NOTES_SHOWN,
    agentDispatch: agentDispatchEnabled(),
    problem,
  }
}

async function ownNote(userId: number, id: number) {
  const note = await prisma.serendipityNote.findFirst({
    where: { id, userId },
    select: noteSelect,
  })
  if (!note) throw createError({ statusCode: 404, message: 'Note not found.' })
  return publicNote(note)
}

/** Saves a note once per request ID, so a retried save never doubles it. */
export async function createNote(
  userId: number,
  input: { requestId: string; body: string; allowDelegate: boolean },
) {
  const where = { userId_requestId: { userId, requestId: input.requestId } }
  const existing = await prisma.serendipityNote.findUnique({ where })
  if (!existing) {
    const open = await prisma.serendipityNote.count({
      where: { userId, status: { in: ['PLANNING', 'ACTIVE', 'STUCK'] } },
    })
    if (open >= OPEN_NOTES)
      throw createError({
        statusCode: 429,
        message: 'Your notebook is full. Clear some finished notes first.',
      })
    await prisma.serendipityNote.createMany({
      data: [{ userId, ...input }],
      skipDuplicates: true,
    })
  }
  const saved = existing ?? (await prisma.serendipityNote.findUnique({ where }))
  if (
    !saved ||
    saved.body !== input.body ||
    saved.allowDelegate !== input.allowDelegate
  )
    throw createError({
      statusCode: 409,
      message: 'That request already saved a different note.',
    })
  return { note: await ownNote(userId, saved.id), created: !existing }
}

export async function changeNote(
  userId: number,
  id: number,
  action: 'archive' | 'retry',
) {
  if (action === 'archive')
    await prisma.serendipityNote.updateMany({
      where: { id, userId },
      data: { status: 'ARCHIVED' },
    })
  else
    await prisma.serendipityNote.updateMany({
      where: { id, userId, status: 'STUCK' },
      data: { status: 'PLANNING', planError: null },
    })
  return ownNote(userId, id)
}

const FROM: Record<NoteActionCommand['action'], string[]> = {
  approve: ['NEEDS_OK'],
  answer: ['NEEDS_ANSWER', 'BLOCKED'],
  retry: ['BLOCKED', 'FAILED'],
  skip: ['NEEDS_OK', 'NEEDS_ANSWER', 'BLOCKED', 'FAILED', 'QUEUED'],
}

/** The owner's own press on one action. A state it no longer has is refused
 * rather than guessed at. */
export async function changeNoteAction(
  userId: number,
  id: number,
  command: NoteActionCommand,
) {
  const action = await prisma.serendipityNoteAction.findFirst({
    where: { id, Note: { userId } },
  })
  if (!action)
    throw createError({ statusCode: 404, message: 'Action not found.' })
  const conflict = () =>
    createError({
      statusCode: 409,
      message: 'This changed a moment ago. Look again before you choose.',
    })
  if (!FROM[command.action].includes(action.status)) throw conflict()
  const again = {
    status: 'QUEUED',
    nextAttemptAt: null,
    detail: null,
    textJobId: null,
  }
  if (command.action === 'retry' && action.kind === 'ACCESS') throw conflict()
  const data: Prisma.SerendipityNoteActionUpdateManyMutationInput =
    command.action === 'approve'
      ? { ...again, approvedAt: new Date() }
      : command.action === 'skip'
        ? {
            status: 'SKIPPED',
            detail: 'You set this aside.',
            nextAttemptAt: null,
            finishedAt: new Date(),
          }
        : command.action === 'answer'
          ? {
              ...again,
              kind: 'ASK',
              tool: null,
              args: null,
              question: null,
              sourceText: `${action.sourceText}\n${command.answer.slice(0, NOTE_ANSWER_LIMIT)}`,
            }
          : again
  const [won] = await prisma.$transaction([
    prisma.serendipityNoteAction.updateMany({
      where: { id, status: action.status, attempts: action.attempts },
      data,
    }),
    // A note whose last open item was just reopened is active again.
    prisma.serendipityNote.updateMany({
      where: { id: action.noteId, userId, status: 'SETTLED' },
      data: { status: 'ACTIVE', settledAt: null },
    }),
  ])
  if (won.count !== 1) throw conflict()
  return ownNote(userId, action.noteId)
}
