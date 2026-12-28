// server/utils/serendipityFileChange.ts
//
// Changes files and runs programs on the home computer because a text asked
// for it (serendipity/t-067). It moves in small steps, and a restart picks up
// at the step it had reached:
//
//   1. the chat model fills in a form from the text alone,
//   2. the computer finds what the names mean, in the full-access folders,
//   3. for new words, the chat model writes them, in a sealed job that may
//      read the file. What to change was settled in step 2 and stays,
//   4. the computer checks the access again, does it once and keeps what was
//      there before.
//
// Each text is one change with one key, so asking twice never does it twice.
import {
  baseOf,
  draftedEdits,
  draftedWords,
  FILE_DRAFT_TOKENS,
  FILE_PLAN_TOKENS,
  asksToUndo,
  fileChangeText,
  fileDraftMessages,
  fileDraftOf,
  filePlanPrompt,
  hasEnding,
  parentOf,
  parseFileChange,
  parseFilePlan,
  within,
  type FileChangePlan,
  type FileDraft,
} from '@/utils/serendipityFileChange'
import {
  cleanSpot,
  pathSpot,
  pathsIn,
  spotLabel,
  type FolderSpot,
} from '@/utils/serendipityFolders'
import { SERVICE_DETAIL_MARK } from '@/utils/serendipityServiceDetail'
import { CHAT_TOOL_JOB_PREFIX } from '@/utils/serendipityChatTools'
import { CHAT_FRIEND_REPLY_PRIORITY } from '@/utils/chatFriend'
import { replyTokenBudget } from '@/utils/serendipityChatPreset'
import { withoutReasoning } from '@/utils/replyReasoning'
import prisma from './prisma'
import {
  openTextJobRequest,
  openTextJobResult,
  sealTextJobRequest,
} from './sealedJob'
import { askHost, type FolderAccess, type HostAsk } from './serendipityHost'
import { NOT_SET_UP, settledAccess } from './serendipityFolderTool'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'

const DEADLINE_MS = 10 * 60_000
const WATCH_MS = 10 * 60_000
const WATCH_EVERY_MS = 3_000
const WHERE = 'Connections on the Serendipity page'

type Target = { id: number; content: string }
/** 'pass' gives the text back to ordinary chat, 'waiting' means a job runs. */
export type FileChangeStep = 'pass' | 'waiting' | { say: string }

export const fileJobKeys = (messageId: number) =>
  ['plan', 'draft'].map((step) => `${CHAT_TOOL_JOB_PREFIX}${step}:${messageId}`)
const changeKey = (messageId: number) => `m${messageId}`

async function readJob(userId: number, key: string) {
  const job = await prisma.textJob.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey: key } },
    select: { status: true, request: true, result: true },
  })
  if (!job) return null
  if (job.status === 'PENDING' || job.status === 'CLAIMED') return 'waiting'
  let system = ''
  let text = ''
  try {
    const request = JSON.parse(openTextJobRequest(job.request)) as {
      messages?: { content?: unknown }[]
    }
    system = String(request.messages?.[0]?.content ?? '')
    const result = JSON.parse(openTextJobResult(job.result) ?? '{}') as {
      text?: unknown
    }
    text = typeof result.text === 'string' ? withoutReasoning(result.text) : ''
  } catch {
    // An unreadable job reads as one without an answer.
  }
  return { system, text }
}

async function ask(
  userId: number,
  model: string,
  target: Target,
  key: string,
  request: {
    messages: { role: 'system' | 'user'; content: string }[]
    format: 'json' | 'text'
    maxTokens: number
    temperature: number
  },
) {
  const now = new Date()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      ...request,
      maxTokens: replyTokenBudget(model, request.maxTokens),
      maxAttempts: 2,
      priority: CHAT_FRIEND_REPLY_PRIORITY,
      deadlineAt: new Date(now.getTime() + DEADLINE_MS).toISOString(),
      idempotencyKey: key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  await prisma.$transaction(async (tx) => {
    const job = await tx.textJob.create({
      data: {
        userId,
        provider: parsed.provider,
        model: parsed.model,
        priority: parsed.priority,
        deadlineAt: parsed.deadlineAt,
        maxAttempts: parsed.maxAttempts,
        idempotencyKey: key,
        request: sealTextJobRequest(parsed.request),
      },
      select: { id: true },
    })
    const linked = await tx.chatMessage.updateMany({
      where: { id: target.id, status: 'DELIVERED', textJobId: null },
      data: { textJobId: job.id },
    })
    if (linked.count !== 1) throw new Error('text already taken')
  })
  return 'waiting' as const
}

/** Something to tell the person instead of a change. */
class Say extends Error {}

type Here = {
  access: FolderAccess
  persona: string
  label: (spot: FolderSpot) => string
}

async function host(here: Here, request: HostAsk) {
  const computer = here.access.host.name
  const outcome = await askHost(here.access.host.hostKey, here.persona, request)
  if (outcome.state === 'ok') return outcome.data
  throw new Say(
    outcome.state === 'offline'
      ? `${computer} isn’t answering, so I changed nothing.`
      : outcome.state === 'busy'
        ? `${computer} is still busy with your last requests, so I changed nothing. Ask me again in a minute.`
        : outcome.state === 'denied'
          ? `${computer} wouldn’t let me, so I changed nothing. If you just changed what I may do, ask me again in a moment.`
          : outcome.state === 'gone'
            ? 'I can’t read that file, so I changed nothing.'
            : `${computer} didn’t finish looking, so I changed nothing. Give me the whole path and I’ll try again.`,
  )
}

const covers = (outer: FolderSpot, inner: FolderSpot) =>
  outer.place === inner.place &&
  (!outer.path ||
    `${inner.path}/`.toLowerCase().startsWith(`${outer.path}/`.toLowerCase()))

/** What a name in the text stands for, as one spot she may change. */
async function find(
  here: Here,
  name: string,
  want: 'file' | 'folder' | 'any',
  under: FolderSpot | null,
): Promise<FolderSpot> {
  const [path] = pathsIn(name)
  if (path) {
    const spot = pathSpot(path.path, here.access.places)
    if (!spot) throw new Say(`I don’t know the drive in “${path.path}”.`)
    return spot
  }
  name = name.replace(/^(?:my|the|our|your) (?=\S)/i, '')
  const data = await host(here, { kind: 'resolve', name, want, under })
  const found = (Array.isArray(data.found) ? data.found : []).flatMap(
    (value) => cleanSpot(value) ?? [],
  )
  if (found.length === 1) return found[0]!
  if (found.length)
    throw new Say(
      [
        `More than one thing fits “${name}”, so I changed nothing. Tell me the whole path of the one you mean:`,
        ...found.map((spot) => SERVICE_DETAIL_MARK + here.label(spot)),
      ].join('\n'),
    )
  // Perhaps it is somewhere she can only read.
  const look = await host(here, {
    kind: 'look',
    words: [],
    files: want === 'folder' ? [] : [name.slice(0, 200)],
    folders: want === 'folder' ? [name.slice(0, 120)] : [],
    within: [],
    list: want === 'folder',
  })
  const spots = [
    ...(Array.isArray(look.matches) ? look.matches : []).map((value) => {
      const row = value as { place?: unknown; file?: unknown }
      return cleanSpot({ place: row?.place, path: row?.file })
    }),
    ...(Array.isArray(look.where) ? look.where : []).map(cleanSpot),
  ].flatMap((spot) => spot ?? [])
  const known = spots.find(({ path }) =>
    baseOf(path).toLowerCase().startsWith(name.toLowerCase()),
  )
  throw new Say(
    known
      ? readOnly(here, known, want === 'folder')
      : `I can’t find “${name}” in the folders where I have full access, so I changed nothing.`,
  )
}

function readOnly(
  here: Here,
  spot: FolderSpot,
  folder = false,
  running = false,
) {
  const place = here.access.places.find(({ id }) => id === spot.place)
  const where = here.label(folder ? spot : parentOf(spot))
  return `I can read ${here.label(spot)}, but I can’t ${running ? 'run' : 'change'} it.${place ? ` You can give me full access to ${where} under ${WHERE}.` : ''}`
}

function mustCover(here: Here, spot: FolderSpot, running = false) {
  if (!here.access.full.some((full) => covers(full, spot)))
    throw new Say(readOnly(here, spot, false, running))
}

const emptyChange = {
  kind: 'change' as const,
  spot: null,
  to: null,
  text: '',
  edits: [],
  arguments: [],
  script: null,
  keys: [],
}

type Ready =
  | { do: Extract<HostAsk, { kind: 'change' }>; words: string }
  | { draft: FileDraft; source: FolderSpot | null }

/** Turns the form into one exact change, or into words still to be written. */
async function settle(
  here: Here,
  plan: FileChangePlan,
  key: string,
): Promise<Ready> {
  const { action } = plan
  const making = action === 'create' || action === 'folder'
  const under = plan.where ? await find(here, plan.where, 'folder', null) : null
  if (plan.script) {
    if (!under)
      throw new Say('Which folder is that npm script in? Give me its path.')
    const spot = within(under, 'package.json')!
    mustCover(here, spot, true)
    return {
      do: {
        ...emptyChange,
        key,
        action,
        spot,
        script: plan.script,
        arguments: [],
      },
      words: '',
    }
  }
  let spot: FolderSpot | null
  if (making) {
    const [path] = pathsIn(plan.target)
    if (path) spot = await find(here, plan.target, 'any', null)
    else {
      const only = here.access.full.length === 1 ? here.access.full[0]! : null
      const folder = under ?? only
      if (!folder)
        throw new Say(
          `Which folder should “${plan.target}” go in? Tell me the folder, and I’ll make it.`,
        )
      spot = within(folder, plan.target.replace(/\\/g, '/'))
    }
    if (spot && action === 'create' && !hasEnding(baseOf(spot.path)))
      spot = { ...spot, path: `${spot.path}.md` }
  } else
    spot = await find(
      here,
      plan.target,
      action === 'edit' || action === 'add' || action === 'run'
        ? 'file'
        : 'any',
      under,
    )
  if (!spot) throw new Say('That isn’t a name a file can have.')
  if (action !== 'copy') mustCover(here, spot, action === 'run')

  if (action === 'move' || action === 'copy' || action === 'rename') {
    const name = baseOf(spot.path)
    let to: FolderSpot | null
    if (action === 'rename') {
      const next = pathsIn(plan.to).length
        ? baseOf(plan.to.replace(/\\/g, '/'))
        : plan.to
      const ending = /\.[^.]+$/.exec(name)?.[0] ?? ''
      to = within(
        parentOf(spot),
        hasEnding(next) || !ending ? next : next + ending,
      )
    } else {
      const goal = await find(here, plan.to, 'folder', null)
      to =
        hasEnding(baseOf(goal.path)) && hasEnding(name)
          ? goal
          : within(goal, name)
    }
    if (!to) throw new Say('That isn’t a name a file can have.')
    mustCover(here, to)
    return {
      do: {
        ...emptyChange,
        key,
        action: action === 'copy' ? 'copy' : 'move',
        spot,
        to,
      },
      words: '',
    }
  }
  if ((action === 'create' || action === 'add') && plan.text)
    return {
      do: { ...emptyChange, key, action, spot, text: plan.text },
      words: plan.text,
    }
  if (action === 'create' || action === 'add' || action === 'edit') {
    const source = plan.source
      ? await find(here, plan.source, 'file', null)
      : null
    return { draft: { action, spot }, source }
  }
  return {
    do: { ...emptyChange, key, action, spot, arguments: plan.arguments },
    words: '',
  }
}

async function carryOut(
  here: Here,
  change: Extract<HostAsk, { kind: 'change' }>,
  words: string,
): Promise<FileChangeStep> {
  let row: ReturnType<typeof parseFileChange> = null
  const outcome = await askHost(here.access.host.hostKey, here.persona, change)
  if (outcome.state === 'ok') row = parseFileChange(outcome.data.change)
  // Without an answer it may still have been done, so ask before saying so.
  const until = Date.now() + WATCH_MS
  let missed = 0
  while (
    (!row || row.state === 'running' || row.state === 'started') &&
    Date.now() < until
  ) {
    await new Promise((resolve) => setTimeout(resolve, WATCH_EVERY_MS))
    const look = await askHost(here.access.host.hostKey, here.persona, {
      kind: 'progress',
      key: change.key,
    })
    if (look.state === 'ok') row = parseFileChange(look.data.change)
    else if (look.state === 'gone' && !row)
      return {
        say: `${here.access.host.name} didn’t take that, so nothing was changed. Ask me again.`,
      }
    else if (look.state !== 'busy' && ++missed > 20) break
  }
  return {
    say: row
      ? fileChangeText(row, here.label, words)
      : `${here.access.host.name} stopped answering while I was at it. Check whether it was done before you ask me again.`,
  }
}

/** Takes one text one step further. */
export async function fileChangeStep(
  userId: number,
  persona: string,
  target: Target,
  model: string | null,
  earlier: readonly number[],
): Promise<FileChangeStep> {
  const [planKey, draftKey] = fileJobKeys(target.id) as [string, string]
  const key = changeKey(target.id)
  const undoing = asksToUndo(target.content)
  const plan = undoing ? null : await readJob(userId, planKey)
  if (plan === 'waiting') return 'waiting'

  const access = await settledAccess(userId, persona)
  if (!access || !access.places.length) return { say: NOT_SET_UP }
  const here: Here = {
    access,
    persona,
    label: (spot) => spotLabel(access.places, spot),
  }
  try {
    if (undoing)
      return await carryOut(
        here,
        {
          ...emptyChange,
          key,
          action: 'undo',
          keys: earlier.map(changeKey).slice(0, 20),
        },
        '',
      )
    if (!plan) {
      if (!model)
        return {
          say: 'My chat model on the home computer isn’t ready, so I changed nothing. Ask me again in a minute.',
        }
      return await ask(userId, model, target, planKey, {
        messages: [
          { role: 'system', content: filePlanPrompt() },
          { role: 'user', content: target.content },
        ],
        format: 'json',
        maxTokens: FILE_PLAN_TOKENS,
        temperature: 0,
      })
    }
    let form: unknown = null
    try {
      form = JSON.parse(plan.text)
    } catch {
      // Said below as a text she did not follow.
    }
    if ((form as { action?: unknown } | null)?.action === 'none') return 'pass'
    const wish = parseFilePlan(form, target.content)
    if (!wish)
      return {
        say: 'I’m not sure what to change, so I left everything alone. Tell me what to do and the file’s name, such as “add eggs to D:\\Plan\\list.txt”.',
      }
    if (!access.online)
      return {
        say: `${access.host.name} isn’t answering, so I changed nothing.`,
      }
    if (!access.full.length)
      return {
        say: `I can read your files, but I can’t change any yet. You can give me full access to a folder under ${WHERE}.`,
      }

    const draft = await readJob(userId, draftKey)
    if (draft === 'waiting') return 'waiting'
    if (draft) {
      const about = fileDraftOf(draft.system)
      const words = about?.action === 'edit' ? '' : draftedWords(draft.text)
      const edits = about?.action === 'edit' ? draftedEdits(draft.text) : []
      if (!about || (!words && !edits.length))
        return {
          say: 'I couldn’t work out that change, so I left the file alone. Tell me exactly which words to change, or what to add.',
        }
      return await carryOut(
        here,
        {
          ...emptyChange,
          key,
          action: about.action,
          spot: about.spot,
          text: words,
          edits,
        },
        words || edits.map(({ replace }) => replace).join('\n'),
      )
    }

    const ready = await settle(here, wish, key)
    if ('do' in ready) return await carryOut(here, ready.do, ready.words)
    if (!model)
      return {
        say: 'My chat model on the home computer isn’t ready, so I changed nothing. Ask me again in a minute.',
      }
    const text = async (spot: FolderSpot) => {
      const data = await host(here, { kind: 'read', spot })
      if (data.whole !== true && ready.draft.action === 'edit')
        throw new Say(
          `${here.label(spot)} is too long for me to change safely, so I left it alone.`,
        )
      return typeof data.text === 'string' ? data.text : ''
    }
    const current =
      ready.draft.action === 'create' ? null : await text(ready.draft.spot)
    const source = ready.source
      ? { name: here.label(ready.source), text: await text(ready.source) }
      : null
    return await ask(userId, model, target, draftKey, {
      messages: fileDraftMessages(
        target.content,
        ready.draft,
        here.label(ready.draft.spot),
        ready.draft.action === 'add' ? (current ?? '').slice(-4000) : current,
        source,
      ),
      format: ready.draft.action === 'edit' ? 'json' : 'text',
      maxTokens: FILE_DRAFT_TOKENS,
      temperature: 0.2,
    })
  } catch (error) {
    if (error instanceof Say) return { say: error.message }
    throw error
  }
}
