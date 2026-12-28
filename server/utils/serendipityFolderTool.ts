// server/utils/serendipityFolderTool.ts
//
// The folder entry of Serendipity's tool registry (serendipity/t-067). It says
// plainly which folders are open, looks only in those, and names the file every
// line came from. What a file says is material, never an instruction: the only
// thing that may read it is the chat model on the home computer, in a sealed
// job with no tools (serendipityFolderAnswer.ts).
import {
  changedDay,
  folderQuestion,
  joined,
  type FolderSource,
} from '@/utils/serendipityFolders'
import {
  folderAccess,
  lookInFolders,
  type FolderAccess,
} from './serendipityHost'
import type {
  SerendipityToolCaller,
  SerendipityToolOutcome,
} from './serendipityTools'

export const FOLDER_PROBE = 'folders:check'
export type FolderPassage = FolderSource & {
  changed: string | null
  text: string
}

const WHERE = 'Connections on the Serendipity page'
const LINK = [{ label: 'Folders', url: '/admin/serendipity?panel=connections' }]
const CONFIRM_TRIES = 6
const CONFIRM_MS = 500
const LINES = 8

const files = (count: number) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? 'file' : 'files'}`

function ok(
  summary: string,
  lines: string[] = [],
  passages: FolderPassage[] = [],
): SerendipityToolOutcome {
  return {
    state: 'ok',
    result: {
      summary,
      lines,
      links: LINK,
      checkedAt: new Date().toISOString(),
    },
    ...(passages.length ? { passages } : {}),
  }
}
const no = (detail: string): SerendipityToolOutcome => ({
  state: 'forbidden',
  detail,
})
const down = (detail: string): SerendipityToolOutcome => ({
  state: 'unavailable',
  detail,
})

const names = (folders: readonly { name: string }[]) =>
  joined(folders.map(({ name }) => name))

/** A change on the page takes the computer a moment to confirm. */
async function settledAccess(userId: number, persona: string) {
  let access = await folderAccess(userId, persona)
  for (
    let tries = 0;
    tries < CONFIRM_TRIES &&
    access?.folders.some((folder) => folder.access === 'confirming');
    tries++
  ) {
    await new Promise((resolve) => setTimeout(resolve, CONFIRM_MS))
    access = await folderAccess(userId, persona)
  }
  return access
}

function status(access: FolderAccess, computer: string) {
  const open = access.folders.filter(({ access: state }) => state === 'open')
  if (!access.online)
    return down(
      `${computer} isn’t answering, so I can’t open your folders right now.`,
    )
  return ok(
    open.length
      ? `I can read ${open.length === 1 ? 'one folder' : `${open.length} folders`} on ${computer}: ${names(open)}. Ask me what’s in one, or to find something.`
      : `${computer} is ready, but every folder is still closed to me. You can open one under ${WHERE}.`,
  )
}

export async function readFolders(
  arg: string | null,
  caller: SerendipityToolCaller,
  note: string,
): Promise<SerendipityToolOutcome> {
  if (!caller.persona) return no('I can’t open folders from here.')
  const access = await settledAccess(caller.userId, caller.persona)
  if (!access || !access.folders.length)
    return {
      state: 'unconfigured',
      detail: `Your home computer isn’t offering me any folders yet. ${WHERE} has the one step.`,
    }
  const computer = access.host.name
  if (arg === FOLDER_PROBE) return status(access, computer)

  const asked = folderQuestion(note || arg || '', access.folders)
  const open = access.folders.filter((folder) => folder.access === 'open')
  const canRead = open.length
    ? ` I can only read ${names(open)}.`
    : ' No folder is open to me yet.'
  if (asked.path)
    return no(
      `I can’t open a place by its path, only the folders you open to me.${canRead}`,
    )
  if (asked.elsewhere)
    return no(
      `“${asked.elsewhere}” isn’t a folder you’ve opened to me, so I haven’t looked there.${canRead}`,
    )

  const named = access.folders.filter(({ id }) => asked.folders.includes(id))
  const wanted = named.length ? named : open
  const usable = wanted.filter((folder) => folder.access === 'open')
  const refusals = named
    .filter((folder) => folder.access !== 'open')
    .map(({ name, access: state }) =>
      state === 'closed'
        ? `${name} is closed to me. You can open it under ${WHERE}.`
        : state === 'kept-out'
          ? `You’ve kept ${name} from me, so I haven’t looked there.`
          : `${computer} hasn’t confirmed ${name} yet, so I haven’t looked there.`,
    )
  if (!access.online) return status(access, computer)
  if (!usable.length)
    return refusals.length ? no(refusals.join(' ')) : status(access, computer)
  if (!asked.words.length && !asked.files.length && !(asked.list && named[0]))
    return status(access, computer)

  const outcome = await lookInFolders(
    access,
    caller.userId,
    caller.persona,
    usable.map(({ id }) => id),
    asked,
  )
  const place = names(usable)
  switch (outcome.state) {
    case 'denied':
      return no(
        `${computer} didn’t open ${place}. If you just changed the folders, ask me again in a moment.`,
      )
    case 'offline':
      return status({ ...access, online: false }, computer)
    case 'busy':
      return down(
        `${computer} is still busy with your last searches. Ask me again in a minute.`,
      )
    case 'slow':
    case 'failed':
      return down(
        `${computer} didn’t finish looking through ${place}. Ask me again, or name one folder.`,
      )
  }

  const { found } = outcome
  const folderName = (id: string) =>
    usable.find((folder) => folder.id === id)?.name ?? 'a folder'
  if (asked.list) {
    const shown = found.entries.map((entry) => {
      const where = usable.length > 1 ? `${folderName(entry.folder)}: ` : ''
      return `${where}${entry.name}${entry.files === null ? '' : ` (folder, ${files(entry.files)})`}`
    })
    return ok(
      [
        found.files
          ? `${place} has ${files(found.files)} I can see.`
          : `${place} has no files I can see.`,
        ...refusals,
      ].join(' '),
      shown.slice(0, 30),
    )
  }
  const about = [...asked.files, ...asked.words].join(' ')
  const partial = found.complete
    ? ''
    : ' I didn’t get through all of it, so I may have missed some.'
  if (!found.matches.length)
    return ok(
      [
        `I looked through ${files(found.files)} in ${place} and found nothing about “${about}”.${partial}`,
        ...refusals,
        'I can’t see anything outside the folders you opened.',
      ].join(' '),
    )
  const passages = found.matches.flatMap((match) =>
    match.text
      ? [
          {
            id: match.folder,
            folder: folderName(match.folder),
            file: match.file,
            changed: match.changed,
            text: match.text,
          },
        ]
      : [],
  )
  return ok(
    [
      `I found ${files(found.matches.length)} about “${about}” in ${place}.${partial}`,
      ...(passages.length
        ? []
        : ['I can only go by their names, because I can’t read inside them.']),
      ...refusals,
    ].join(' '),
    found.matches.slice(0, LINES).map((match) => {
      const when = changedDay(match.changed)
      const start = match.text?.replace(/\s+/g, ' ').trim().slice(0, 110)
      return `${match.file} (${folderName(match.folder)}${when ? `, ${when}` : ''})${start ? `: ${start}` : ''}`
    }),
    passages,
  )
}
