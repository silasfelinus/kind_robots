// server/utils/serendipityFolderTool.ts
//
// The folder entry of Serendipity's tool registry (serendipity/t-067). It says
// plainly what she may read, looks only there, and names the file every line
// came from. What a file says is material, never an instruction: the only
// thing that may read it is the chat model on the home computer, in a sealed
// job with no tools (serendipityFolderAnswer.ts).
import {
  changedDay,
  folderQuestion,
  joined,
  spotLabel,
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
const LINK = [{ label: 'Files', url: '/admin/serendipity?panel=connections' }]
const CONFIRM_TRIES = 6
const CONFIRM_MS = 500
const LINES = 8

const many = (count: number, one: string) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : `${one}s`}`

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

const names = (places: readonly { name: string }[]) =>
  joined(places.map(({ name }) => name))

/** A change on the page takes the computer a moment to confirm. */
export async function settledAccess(userId: number, persona: string) {
  let access = await folderAccess(userId, persona)
  for (
    let tries = 0;
    tries < CONFIRM_TRIES &&
    access?.places.some((place) => place.access === 'confirming');
    tries++
  ) {
    await new Promise((resolve) => setTimeout(resolve, CONFIRM_MS))
    access = await folderAccess(userId, persona)
  }
  return access
}

export const NOT_SET_UP = `Your home computer hasn’t let me at its files yet. ${WHERE} has the one step.`

function status(access: FolderAccess, computer: string) {
  if (!access.online)
    return down(
      `${computer} isn’t answering, so I can’t get at your files right now.`,
    )
  const open = access.places.filter((place) => place.access === 'open')
  if (!open.length)
    return ok(
      `${computer} is on, but you’ve stopped me from reading every drive. You can change that under ${WHERE}.`,
    )
  const learning = open.filter(({ mapped }) => !mapped)
  return ok(
    [
      `I can read ${names(open)}.`,
      access.full.length
        ? `I have full access to ${many(access.full.length, 'folder')}.`
        : `I can’t change anything yet. You can give me a folder under ${WHERE}.`,
      learning.length
        ? `I’m still learning what’s in ${names(learning)}, so I may miss things there for now.`
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    access.full.map((spot) => spotLabel(access.places, spot)),
  )
}

export async function readFolders(
  arg: string | null,
  caller: SerendipityToolCaller,
  note: string,
): Promise<SerendipityToolOutcome> {
  if (!caller.persona) return no('I can’t open files from here.')
  const access = await settledAccess(caller.userId, caller.persona)
  if (!access || !access.places.length)
    return { state: 'unconfigured', detail: NOT_SET_UP }
  const computer = access.host.name
  if (arg === FOLDER_PROBE) return status(access, computer)

  const asked = folderQuestion(note || arg || '', access.places)
  if (asked.unknown) return no(`I don’t know the drive in “${asked.unknown}”.`)
  if (!access.online) return status(access, computer)
  const refusals = access.places
    .filter(
      ({ id, access: state }) =>
        state !== 'open' && asked.within.some(({ place }) => place === id),
    )
    .map(({ name, access: state }) =>
      state === 'closed'
        ? `${name} is closed to me. You can open it, or one folder in it, under ${WHERE}.`
        : state === 'kept-out'
          ? `You’ve kept ${name} from me, so I haven’t looked there.`
          : `${computer} hasn’t confirmed ${name} yet, so I haven’t looked there.`,
    )
  if (refusals.length) return no(refusals.join(' '))
  if (
    !access.places.some((place) => place.access === 'open') ||
    (!asked.words.length && !asked.files.length && !asked.list)
  )
    return status(access, computer)

  const { unknown: _, ...look } = asked
  const outcome = await lookInFolders(
    access,
    caller.userId,
    caller.persona,
    look,
  )
  switch (outcome.state) {
    case 'ok':
      break
    case 'denied':
      return no(
        `${computer} wouldn’t open that. If you just changed what I may read, ask me again in a moment.`,
      )
    case 'offline':
      return status({ ...access, online: false }, computer)
    case 'busy':
      return down(
        `${computer} is still busy with your last searches. Ask me again in a minute.`,
      )
    default:
      return down(
        `${computer} didn’t finish looking. Ask me again, or name a folder.`,
      )
  }

  const { found } = outcome
  if (found.kept)
    return no('You’ve kept that away from me, so I haven’t looked there.')
  const label = (place: string, path: string) =>
    spotLabel(access.places, { place, path })
  if (found.missing.length && !found.where.length && !found.matches.length)
    return ok(
      `I can’t find ${joined(found.missing.map((name) => `“${name}”`))} on your drives.`,
    )
  const spots = joined(found.where.map((spot) => label(spot.place, spot.path)))
  const place = spots ? ` in ${spots}` : ''
  if (found.entries.length || (asked.list && !found.matches.length))
    return ok(
      found.files || found.folders
        ? `${spots || 'It'} ${found.where.length > 1 ? 'have' : 'has'} ${joined(
            [
              found.folders ? many(found.folders, 'folder') : '',
              found.files ? many(found.files, 'file') : '',
            ].filter(Boolean),
          )}.`
        : `There’s nothing${place}.`,
      found.entries
        .slice(0, 30)
        .map((entry) => (entry.folder ? `${entry.name} (folder)` : entry.name)),
    )
  const about = [...asked.files, ...asked.words].join(' ')
  const learning = access.places.some(
    ({ access: state, mapped }) => state === 'open' && !mapped,
  )
  const partial = found.complete
    ? ''
    : learning
      ? ' I’m still learning what’s on your drives, so I may have missed some.'
      : ' I didn’t get through all of it, so I may have missed some.'
  if (!found.matches.length)
    return ok(`I looked${place} and found nothing about “${about}”.${partial}`)
  const passages = found.matches.flatMap((match) =>
    match.text
      ? [
          {
            id: match.place,
            file: label(match.place, match.file),
            changed: match.changed,
            text: match.text,
          },
        ]
      : [],
  )
  return ok(
    [
      `I found ${many(found.matches.length, 'file')}${about ? ` about “${about}”` : ''}${place}.${partial}`,
      ...(passages.length
        ? []
        : found.matches.every(({ closed }) => closed)
          ? ['It looks like keys or passwords, so I didn’t open it.']
          : ['I can only go by the names, because I can’t read inside them.']),
    ].join(' '),
    found.matches.slice(0, LINES).map((match) => {
      const when = changedDay(match.changed)
      const start = match.text?.replace(/\s+/g, ' ').trim().slice(0, 110)
      return `${label(match.place, match.file)}${when ? ` (${when})` : ''}${start ? `: ${start}` : ''}`
    }),
    passages,
  )
}
