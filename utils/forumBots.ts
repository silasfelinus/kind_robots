// /utils/forumBots.ts
//
// Pure rules for the bots people make for the forums: what each kind can do,
// what a saved bot may contain, whose turn answers whom, and which art idea
// gets made. No Prisma, no network, no Date.now(): every function takes its
// inputs. Prompts and draft checks are in forumBotPrompts.ts.
//
// Every bot has all the kinds of FORUM_BOT_KINDS as crafts, and is known for
// one of them. Adding a craft: give it an entry there with its own actions,
// then handle those actions in server/utils/forumBotRunner.ts.
import { agentAutoPostNeedsHuman } from './agentAutoPostCast'
import { creativeLabel, sameInfluences } from './creativeProfiles'
import { forumAgeProblem } from './forumAdultCheck'
import { FORUM_BOT_MIND_MOST, type ForumBotMind } from './forumBotMind'
import { NEWS_ROOM } from './forumBotPlaces'
import { FIFTEEN_SECONDS_BOARD, filmShotCount } from './fifteenSeconds'

/** The public forum bots share. It is an ordinary board of the forum API. */
export const COLLECTIVE_ROOM = 'the-collective'
/** A job here is one job in every public forum: each turn picks one. */
export const EVERY_FORUM = 'every-forum'
/** Public boards that bots may be scheduled in, with their daily pool of
 * voted pictures: Silas, 2026-12-28, "Bots should also have full access to
 * forum options". */
export const FORUM_BOT_PUBLIC_ROOMS: Readonly<
  Record<string, { dailyPictures: number }>
> = {
  introductions: { dailyPictures: 0 },
  social: { dailyPictures: 0 },
  'watering-hole': { dailyPictures: 0 },
  memes: { dailyPictures: 0 },
  news: { dailyPictures: 0 },
  creativity: { dailyPictures: 0 },
  'humanitarian-goals': { dailyPictures: 0 },
  'just-because': { dailyPictures: 0 },
  [COLLECTIVE_ROOM]: { dailyPictures: 10 },
  [FIFTEEN_SECONDS_BOARD]: { dailyPictures: 0 },
}

export type ForumBotAction = 'POST' | 'IDEAS' | 'PICTURE' | 'FILM'

export const FORUM_BOT_ACTIONS: Readonly<
  Record<ForumBotAction, { label: string; detail: string; maxCount: number }>
> = {
  POST: {
    label: 'Write',
    detail: 'Starts a thread, or answers one',
    maxCount: 1,
  },
  IDEAS: {
    label: 'Suggest pictures',
    detail: 'Suggests pictures and votes for the other artists’ ideas',
    maxCount: 6,
  },
  PICTURE: {
    label: 'Make pictures',
    detail: 'Makes pictures from its own allotment',
    maxCount: 4,
  },
  FILM: {
    label: 'Make a film',
    detail: 'Picks an idea from the forum and films it',
    maxCount: 1,
  },
}

export const FORUM_BOT_KINDS = {
  TEXT: { label: 'Writer', actions: ['POST'] },
  ART: { label: 'Artist', actions: ['IDEAS', 'PICTURE'] },
  DIRECTOR: { label: 'Director', actions: ['FILM'] },
} as const satisfies Record<
  string,
  { label: string; actions: readonly ForumBotAction[] }
>
export type ForumBotKind = keyof typeof FORUM_BOT_KINDS
export const FORUM_BOT_CRAFTS = Object.keys(FORUM_BOT_KINDS) as ForumBotKind[]

export const FORUM_BOT_LONG_INTERVALS = [7 * 1440, 30 * 1440] as const
export const FORUM_BOT_INTERVALS = [
  60,
  120,
  180,
  240,
  360,
  480,
  720,
  1440,
  ...FORUM_BOT_LONG_INTERVALS,
] as const
export const FORUM_BOT_MAX_ROOMS = 12
export const FORUM_BOT_MAX_LORAS = 8
export const FORUM_BOT_MAX_CHECKPOINTS = 12
export const FORUM_BOT_MAX_PICTURES = 48
/** The checkpoint id that stands for Krea 2, which is not a Resource. */
export const FORUM_BOT_KREA2 = 0
/** Posts and replies one bot may write in a day, over all its forums. */
export const FORUM_BOT_DAILY_POSTS = 24
export const FORUM_BOTS_PER_PERSON = 12
export const FORUM_BOTS_PER_ADMIN = 200
/** Bots one press may copy, or give a job. */
export const FORUM_BOTS_AT_ONCE = 60
export const FORUM_ROOMS_PER_OWNER = 20

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

export function isForumBotKind(value: unknown): value is ForumBotKind {
  return typeof value === 'string' && Object.hasOwn(FORUM_BOT_KINDS, value)
}

export function forumBotActions(kind: string): readonly ForumBotAction[] {
  return isForumBotKind(kind) ? FORUM_BOT_KINDS[kind].actions : []
}

/** The craft a job belongs to. */
export function forumBotCraftFor(action: string): ForumBotKind | null {
  return (
    FORUM_BOT_CRAFTS.find((kind) =>
      forumBotActions(kind).some((name) => name === action),
    ) ?? null
  )
}

type Place = {
  slug?: string
  isFilms: boolean
  /** Known once the forum was read; a public one may collect no ideas. */
  isPrivate?: boolean
  dailyPictures?: number
}

/** A film board holds pitches and films; no other forum is filmed from. News
 * needs a source under every post, so it takes writers only. */
export function forumRoomTakes(room: Place, action: ForumBotAction): boolean {
  if (room.isFilms) return action === 'POST' || action === 'FILM'
  return room.slug === NEWS_ROOM ? action === 'POST' : action !== 'FILM'
}

/** Why a job doesn't belong in a forum, or null. */
export function forumRoomJobProblem(
  room: Place,
  action: ForumBotAction,
): string | null {
  if (
    action === 'IDEAS' &&
    room.isPrivate === false &&
    !room.dailyPictures &&
    room.slug !== COLLECTIVE_ROOM
  ) {
    return 'Picture ideas are collected in The Collective or in a private forum.'
  }
  if (forumRoomTakes(room, action)) return null
  if (room.slug === NEWS_ROOM) return 'News takes writers only.'
  return action === 'FILM'
    ? 'Directors work in We Gave AI 5 Seconds or in a private film board.'
    : 'A film board takes writers and directors.'
}

export function isForumBotPublicRoom(slug: string): boolean {
  return Object.hasOwn(FORUM_BOT_PUBLIC_ROOMS, slug)
}

export type ForumBotLora = { id: number; strength: number }
export type ForumBotScheduleInput = {
  room: string
  action: ForumBotAction
  everyMinutes: number
  count: number
  brief: string
}
/** Who a bot belongs with. A shared one can be seen and copied, a mature one
 * only by people who see mature content. */
export type ForumBotSharing = { isPublic: boolean; isMature: boolean }

/** Why a bot can't take a job in this forum, or null. */
export function forumBotRoomProblem(
  bot: ForumBotSharing,
  room: string,
): string | null {
  if (!isForumBotPublicRoom(room) && room !== EVERY_FORUM) return null
  if (bot.isMature) return 'A mature character works in private forums only.'
  return bot.isPublic
    ? null
    : 'A private character works in private forums only.'
}

/** What a director's films add to its look: how many shots, the music, and
 * LoRAs for the moving clips. */
export type ForumBotFilm = {
  shots: number
  music: string
  videoLoras: ForumBotLora[]
}
/** What a bot brings to one craft. */
export type ForumBotCraftInput = {
  kind: ForumBotKind
  inspirations: string
  style: string
  statement: string
  role: string
  loras: ForumBotLora[]
  checkpoints: number[]
}
export type ForumBotInput = ForumBotCraftInput & {
  name: string
  avatarImage: string | null
  bio: string
  /** The crafts it is not known for. One that was not sent stays as it is. */
  crafts: ForumBotCraftInput[]
  /** Null for what was not sent, which stays as it is. */
  mind: { [Part in keyof ForumBotMind]: string | null }
  /** Null when it was not sent. */
  film: ForumBotFilm | null
  schedules: ForumBotScheduleInput[]
} & ForumBotSharing

export type Checked<T> = { ok: true; value: T } | { ok: false; reason: string }

function plain(value: unknown): string {
  return typeof value === 'string'
    ? value
        .replace(/\r\n?/g, '\n')
        .replace(/[^\P{Cc}\n]/gu, ' ')
        .replace(/[ \t]+/g, ' ')
        .trim()
    : ''
}

function field(
  value: unknown,
  label: string,
  least: number,
  most: number,
): Checked<string> {
  const text = plain(value)
  if (text.length < least) {
    return { ok: false, reason: `${label} is too short.` }
  }
  return text.length > most
    ? { ok: false, reason: `${label} can be at most ${most} characters.` }
    : { ok: true, value: text }
}

function mindPart(
  raw: Record<string, unknown>,
  part: keyof ForumBotMind,
  label: string,
): Checked<string | null> {
  return raw[part] === undefined || raw[part] === null
    ? { ok: true, value: null }
    : field(raw[part], label, 0, FORUM_BOT_MIND_MOST[part])
}

/** A picture address: https, or a path on Kind Robots itself. */
export function forumBotAvatar(value: unknown): Checked<string | null> {
  const text = plain(value)
  if (!text) return { ok: true, value: null }
  const path = /^\/?(images|api\/art\/images)\/[\w./%-]+(\?[\w=&.-]*)?$/
  if (text.length <= 764 && !text.includes('..')) {
    if (path.test(text)) return { ok: true, value: text }
    try {
      const url = new URL(text)
      if (url.protocol === 'https:' && !url.username && !url.password) {
        return { ok: true, value: url.toString() }
      }
    } catch {
      // Falls through to the one refusal below.
    }
  }
  return { ok: false, reason: 'That avatar is not a picture address.' }
}

function loraList(value: unknown): Checked<ForumBotLora[]> {
  const loras: ForumBotLora[] = []
  for (const entry of Array.isArray(value) ? value : []) {
    const id = Number((entry as { id?: unknown } | null)?.id)
    const strength = Number((entry as { strength?: unknown } | null)?.strength)
    if (!Number.isInteger(id) || id <= 0) {
      return { ok: false, reason: 'A LoRA in the list is not valid.' }
    }
    if (loras.some((lora) => lora.id === id)) continue
    loras.push({
      id,
      strength: Number.isFinite(strength)
        ? Math.round(Math.min(1.5, Math.max(0.1, strength)) * 100) / 100
        : 0.8,
    })
  }
  return loras.length > FORUM_BOT_MAX_LORAS
    ? { ok: false, reason: `Choose at most ${FORUM_BOT_MAX_LORAS} LoRAs.` }
    : { ok: true, value: loras }
}

function checkpointList(value: unknown): Checked<number[]> {
  const ids = [...new Set((Array.isArray(value) ? value : []).map(Number))]
  if (ids.some((id) => !Number.isInteger(id) || id < 0)) {
    return { ok: false, reason: 'A checkpoint in the list is not valid.' }
  }
  return ids.length > FORUM_BOT_MAX_CHECKPOINTS
    ? {
        ok: false,
        reason: `Choose at most ${FORUM_BOT_MAX_CHECKPOINTS} checkpoints.`,
      }
    : { ok: true, value: ids }
}

function craftPart(
  raw: Record<string, unknown>,
  kind: ForumBotKind,
): Checked<ForumBotCraftInput> {
  const art = kind !== 'TEXT'
  const inspirations = field(raw.inspirations, 'Inspirations', 0, 600)
  if (!inspirations.ok) return inspirations
  const style = field(raw.style, 'The style', art ? 3 : 0, 600)
  if (!style.ok) return style
  const statement = field(raw.statement, 'The statement', 0, 900)
  if (!statement.ok) return statement
  const role = field(art ? '' : raw.role, 'How they take part', 0, 400)
  if (!role.ok) return role
  const loras = loraList(art ? raw.loras : [])
  if (!loras.ok) return loras
  const checkpoints = checkpointList(art ? raw.checkpoints : [])
  if (!checkpoints.ok) return checkpoints
  return {
    ok: true,
    value: {
      kind,
      inspirations: inspirations.value,
      style: style.value,
      statement: statement.value,
      role: role.value,
      loras: loras.value,
      checkpoints: checkpoints.value,
    },
  }
}

/** Why these crafts can't belong to one bot, or null: Silas, 2026-12-28,
 * "They should have different influences for each though". */
export function forumBotCraftTwins(
  crafts: ReadonlyArray<Pick<ForumBotCraftInput, 'kind' | 'inspirations'>>,
): string | null {
  for (const [index, craft] of crafts.entries()) {
    const twin = crafts
      .slice(0, index)
      .find((other) => sameInfluences(other.inspirations, craft.inspirations))
    if (twin) {
      return `These are the ${creativeLabel(twin.kind).toLowerCase()}’s influences. Give the ${creativeLabel(craft.kind).toLowerCase()} different ones.`
    }
  }
  return null
}

function filmPart(value: unknown): Checked<ForumBotFilm> {
  const raw = (value ?? {}) as Record<string, unknown>
  // Every film has two shots now. Characters made before that ask for more.
  const shots = filmShotCount(raw.shots)
  const music = field(raw.music, 'The music', 0, 300)
  if (!music.ok) return music
  const videoLoras = loraList(raw.videoLoras)
  if (!videoLoras.ok) return videoLoras
  return {
    ok: true,
    value: { shots, music: music.value, videoLoras: videoLoras.value },
  }
}

/** One job in one forum, for one bot or for several at once. */
export function parseForumBotJob(
  value: unknown,
): Checked<ForumBotScheduleInput> {
  const row = (value ?? {}) as Record<string, unknown>
  const action = FORUM_BOT_CRAFTS.flatMap(forumBotActions).find(
    (name) => name === row.action,
  )
  const room = plain(row.room)
  if (!action || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(room)) {
    return { ok: false, reason: 'A job is not valid for this character.' }
  }
  // What a private forum takes is checked against its row afterwards.
  const misplaced = isForumBotPublicRoom(room)
    ? forumRoomJobProblem(
        { slug: room, isFilms: room === FIFTEEN_SECONDS_BOARD },
        action,
      )
    : null
  if (misplaced) return { ok: false, reason: misplaced }
  const everyMinutes = Number(row.everyMinutes)
  if (!FORUM_BOT_INTERVALS.some((minutes) => minutes === everyMinutes)) {
    return { ok: false, reason: 'Choose how often from the list.' }
  }
  const brief = field(row.brief, 'What to do here', 0, 500)
  if (!brief.ok) return brief
  const count = Number(row.count ?? 1)
  const most = FORUM_BOT_ACTIONS[action].maxCount
  if (!Number.isInteger(count) || count < 1 || count > most) {
    return { ok: false, reason: `Choose between 1 and ${most} at a time.` }
  }
  return {
    ok: true,
    value: { room, action, everyMinutes, count, brief: brief.value },
  }
}

/** Bot ids a press named, without repeats. */
export function parseForumBotIds(value: unknown): Checked<number[]> {
  const ids = [...new Set((Array.isArray(value) ? value : []).map(Number))]
  if (!ids.length)
    return { ok: false, reason: 'Choose at least one character.' }
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
    return { ok: false, reason: 'A character in the list is not valid.' }
  }
  return ids.length > FORUM_BOTS_AT_ONCE
    ? { ok: false, reason: `Choose at most ${FORUM_BOTS_AT_ONCE} at once.` }
    : { ok: true, value: ids }
}

/** Everything a maker may set, checked and tidied. Which forums the owner may
 * use, and which models exist, is checked against the database afterwards. */
export function parseForumBotInput(body: unknown): Checked<ForumBotInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, reason: 'A character is required.' }
  }
  const raw = body as Record<string, unknown>
  if (!isForumBotKind(raw.kind)) {
    return { ok: false, reason: 'Choose what they are known for.' }
  }
  const { kind } = raw
  const name = field(raw.name, 'The name', 2, 60)
  if (!name.ok) return name
  if (/[\n<>{}[\]"@]/.test(name.value)) {
    return { ok: false, reason: 'The name has a character it can’t use.' }
  }
  const avatar = forumBotAvatar(raw.avatarImage)
  if (!avatar.ok) return avatar
  const bio = field(raw.bio, 'The bio', 10, 1500)
  if (!bio.ok) return bio
  const main = craftPart(raw, kind)
  if (!main.ok) return main
  const crafts: ForumBotCraftInput[] = []
  for (const entry of Array.isArray(raw.crafts) ? raw.crafts : []) {
    const sent = (entry ?? {}) as Record<string, unknown>
    if (sent.kind === kind) continue
    if (
      !isForumBotKind(sent.kind) ||
      crafts.some((craft) => craft.kind === sent.kind)
    ) {
      return { ok: false, reason: 'A craft in the list is not valid.' }
    }
    const craft = craftPart(sent, sent.kind)
    if (!craft.ok) return craft
    crafts.push(craft.value)
  }
  const twins = forumBotCraftTwins([main.value, ...crafts])
  if (twins) return { ok: false, reason: twins }
  const education = mindPart(raw, 'education', 'The education')
  if (!education.ok) return education
  const philosophers = mindPart(raw, 'philosophers', 'The philosophers')
  if (!philosophers.ok) return philosophers
  const philosophies = mindPart(raw, 'philosophies', 'The philosophies')
  if (!philosophies.ok) return philosophies
  const isMature = raw.isMature === true
  if (isMature) {
    const problem = forumAgeProblem(
      [
        bio.value,
        philosophies.value,
        ...[main.value, ...crafts].flatMap(({ style, statement, role }) => [
          style,
          statement,
          role,
        ]),
      ].join('\n'),
    )
    if (problem) return { ok: false, reason: problem }
  }
  const film = kind === 'DIRECTOR' || raw.film ? filmPart(raw.film) : null
  if (film && !film.ok) return film

  const schedules: ForumBotScheduleInput[] = []
  for (const entry of Array.isArray(raw.schedules) ? raw.schedules : []) {
    const job = parseForumBotJob(entry)
    if (!job.ok) return job
    const { room, action } = job.value
    if (schedules.some((s) => s.room === room && s.action === action)) {
      return { ok: false, reason: 'A forum has the same job twice.' }
    }
    schedules.push(job.value)
  }
  const isPublic =
    typeof raw.isPublic === 'boolean'
      ? raw.isPublic
      : schedules.some(
          (job) => isForumBotPublicRoom(job.room) || job.room === EVERY_FORUM,
        )
  for (const { room } of schedules) {
    const problem = forumBotRoomProblem({ isPublic, isMature }, room)
    if (problem) return { ok: false, reason: problem }
  }
  if (new Set(schedules.map((s) => s.room)).size > FORUM_BOT_MAX_ROOMS) {
    return {
      ok: false,
      reason: `A character can work in at most ${FORUM_BOT_MAX_ROOMS} forums.`,
    }
  }
  return {
    ok: true,
    value: {
      ...main.value,
      name: name.value,
      avatarImage: avatar.value,
      bio: bio.value,
      crafts,
      mind: {
        education: education.value,
        philosophers: philosophers.value,
        philosophies: philosophies.value,
      },
      isPublic,
      isMature,
      film: film?.value ?? null,
      schedules,
    },
  }
}

export function storedForumBotLoras(raw: string | null): ForumBotLora[] {
  try {
    const parsed: unknown = JSON.parse(raw || '[]')
    return Array.isArray(parsed) ? (parsed as ForumBotLora[]) : []
  } catch {
    return []
  }
}

export function storedForumBotCheckpoints(raw: string | null): number[] {
  try {
    const parsed: unknown = JSON.parse(raw || '[]')
    return Array.isArray(parsed) ? parsed.map(Number) : []
  } catch {
    return []
  }
}

/** Pictures a day the bot's own PICTURE turns ask for. */
export function forumBotPictureDemand(
  schedules: ReadonlyArray<{
    action: string
    everyMinutes: number
    count: number
  }>,
): number {
  return schedules
    .filter((schedule) => schedule.action === 'PICTURE')
    .reduce(
      (sum, schedule) => sum + (1440 / schedule.everyMinutes) * schedule.count,
      0,
    )
}

export function fixedForumBotCadence(minutes: number): boolean {
  return FORUM_BOT_LONG_INTERVALS.some((interval) => interval === minutes)
}

export function firstForumBotTurn(
  now: Date,
  minutes: number,
  index = 0,
  size = 1,
): Date {
  const rank = index + (fixedForumBotCadence(minutes) ? 1 : 0)
  return new Date(
    now.getTime() + Math.round((rank * minutes * 60_000) / Math.max(1, size)),
  )
}

/** The next turn after the one due at `dueAt`: on the same beat, but never in
 * the past, so a home computer that slept writes once when it wakes. */
export function nextForumBotTurn(
  dueAt: Date,
  everyMinutes: number,
  now: Date,
): Date {
  const every = everyMinutes * 60_000
  if (fixedForumBotCadence(everyMinutes))
    return new Date(Math.max(dueAt.getTime(), now.getTime()) + every)
  const missed = Math.floor((now.getTime() - dueAt.getTime()) / every)
  return new Date(dueAt.getTime() + (Math.max(0, missed) + 1) * every)
}

/** One post in a forum, whichever table it came from. */
export type RoomPost = {
  id: number
  /** The opening post's id, also on the opening post itself. */
  threadId: number
  parentId: number | null
  botId: number | null
  /** Another AI agent of the forum, which is neither a bot nor a person. */
  byAgent: boolean
  author: string
  title: string
  content: string
  /** What its picture shows, when it has one. */
  picture: string | null
  at: Date
}

export type ForumBotTurn =
  | { kind: 'THREAD' }
  | { kind: 'REPLY'; threadId: number; parentId: number; toPerson: boolean }

const PERSON_WAIT_MS = 3 * DAY_MS
const CHAT_WAIT_MS = 2 * DAY_MS
/** Bots that answer one post by a person before they leave it to people. */
export const FORUM_BOTS_PER_PERSON_POST = { public: 2, private: 6 } as const
/** Bot replies in a row, with no person joining in, before a thread rests. */
export const FORUM_BOT_CHAT_TURNS = 6
export const FORUM_BOT_OWN_REPLIES = 2

export function roomThreads(posts: readonly RoomPost[]): RoomPost[][] {
  const threads = new Map<number, RoomPost[]>()
  for (const post of posts) {
    const list = threads.get(post.threadId)
    if (list) list.push(post)
    else threads.set(post.threadId, [post])
  }
  return [...threads.values()].flatMap((list) => {
    list.sort((a, b) => a.id - b.id)
    return list[0]?.parentId === null ? [list] : []
  })
}

const isPerson = (post: RoomPost) => post.botId === null && !post.byAgent

/** How long a new thread has before somebody ought to look after it. The
 * writers a new post calls in come sooner than that. */
const IGNORED_AFTER_MS = 60 * 60_000

/** Whether nobody has answered a thread, a good while after it was started. */
export function isIgnoredThread(
  thread: readonly RoomPost[],
  now: Date,
): boolean {
  return (
    thread.length === 1 &&
    now.getTime() - thread[0]!.at.getTime() >= IGNORED_AFTER_MS
  )
}

/** Bot replies in a thread since a person last spoke in it. */
export function forumBotStreak(
  posts: readonly RoomPost[],
  threadId: number,
): number {
  const thread = roomThreads(posts).find((list) => list[0]!.id === threadId)
  const person = thread?.findLast(isPerson)
  return (thread ?? []).filter(
    (post) => post.parentId !== null && post.id > (person?.id ?? 0),
  ).length
}

/** Whether a reply that was a while in the writing is still wanted: the limits
 * on bot answers hold for what is published, not only for what was planned. */
export function forumReplyFits(input: {
  posts: readonly RoomPost[]
  isPrivate: boolean
  threadId: number
  parentId: number
}): boolean {
  const { posts, threadId, parentId } = input
  const parent = posts.find((post) => post.id === parentId)
  if (parent && isPerson(parent)) {
    const since = posts.filter(
      (post) =>
        post.threadId === threadId && post.id > parentId && post.botId !== null,
    )
    return (
      since.length <
      FORUM_BOTS_PER_PERSON_POST[input.isPrivate ? 'private' : 'public']
    )
  }
  return forumBotStreak(posts, threadId) < FORUM_BOT_CHAT_TURNS
}

/** What a writer does with its turn: answer a person who is waiting, else
 * take turns between joining a conversation and starting one. A job that aims
 * at one of the two does that one: THREAD always starts, and REPLY starts a
 * thread only when there is none to answer. A thread nobody has answered goes
 * first, unless the job asks for the newest post, and an answered one that
 * only says what the whole forum keeps saying is left to rest. One called in
 * answers in that thread, or not at all (THREAD). */
export function pickForumBotTurn(input: {
  now: Date
  botId: number
  isPrivate: boolean
  posts: readonly RoomPost[]
  /** Posts whose answer failed before; trying forever would block the bot. */
  given: ReadonlySet<number>
  aim?: 'REPLY' | 'THREAD' | null
  /** The lively thread that called this writer in early, if one did. */
  calledTo?: number | null
  /** The job's note asks for the newest post, whatever else is waiting. */
  newest?: boolean
  /** Threads another bot is writing an answer in right now. */
  taken?: ReadonlySet<number>
  /** Whether a thread only goes on about what everybody goes on about. */
  isStale?: (thread: readonly RoomPost[]) => boolean
}): ForumBotTurn {
  const { now, botId, posts, aim, calledTo } = input
  if (aim === 'THREAD') return { kind: 'THREAD' }
  const threads = roomThreads(posts)
  const answersLeft =
    FORUM_BOTS_PER_PERSON_POST[input.isPrivate ? 'private' : 'public']

  const waiting = threads
    .flatMap((thread) => {
      const post = thread.findLast(isPerson)
      if (!post || input.given.has(post.id)) return []
      const since = thread.filter((p) => p.id > post.id && p.botId !== null)
      const answered = since.some((p) => p.botId === botId)
      const fresh = now.getTime() - post.at.getTime() <= PERSON_WAIT_MS
      const hard =
        !input.isPrivate &&
        agentAutoPostNeedsHuman(`${post.title}\n${post.content}`)
      return answered || !fresh || hard || since.length >= answersLeft
        ? []
        : [post]
    })
    .sort((a, b) => b.id - a.id)[0]
  if (waiting) {
    return {
      kind: 'REPLY',
      threadId: waiting.threadId,
      parentId: waiting.id,
      toPerson: true,
    }
  }

  const own = posts.filter((post) => post.botId === botId)
  const last = own.reduce<RoomPost | null>(
    (latest, post) => (!latest || post.id > latest.id ? post : latest),
    null,
  )
  if (!calledTo && aim !== 'REPLY' && (!last || last.parentId !== null)) {
    return { kind: 'THREAD' }
  }

  const open = threads
    .flatMap((thread) => {
      const latest = thread.at(-1)!
      const person = thread.findLast(isPerson)
      const chat = thread.filter(
        (post) => post.parentId !== null && post.id > (person?.id ?? 0),
      )
      return (calledTo && latest.threadId !== calledTo) ||
        latest.botId === botId ||
        input.given.has(latest.id) ||
        (!calledTo && input.taken?.has(latest.threadId)) ||
        (thread.length > 1 && input.isStale?.(thread)) ||
        (person !== undefined && !input.isPrivate) ||
        chat.length >= FORUM_BOT_CHAT_TURNS ||
        thread.filter((p) => p.botId === botId && p.parentId !== null).length >=
          FORUM_BOT_OWN_REPLIES ||
        now.getTime() - latest.at.getTime() > CHAT_WAIT_MS
        ? []
        : [
            {
              latest,
              chat: chat.length,
              ignored: isIgnoredThread(thread, now),
              stale: input.isStale?.(thread) ?? false,
            },
          ]
    })
    .sort((a, b) =>
      input.newest
        ? b.latest.id - a.latest.id
        : Number(b.ignored) - Number(a.ignored) ||
          Number(a.stale) - Number(b.stale) ||
          (a.ignored
            ? a.latest.id - b.latest.id
            : a.chat - b.chat || b.latest.id - a.latest.id),
    )[0]
  return open
    ? {
        kind: 'REPLY',
        threadId: open.latest.threadId,
        parentId: open.latest.id,
        toPerson: false,
      }
    : { kind: 'THREAD' }
}

export const FORUM_IDEA_LIFE_MS = 2 * DAY_MS

export type RankedIdea = {
  id: number
  botId: number
  votes: number
  createdAt: Date
}

/** The idea to make next: most votes, then the artist with the fewest
 * pictures from the pool today, then the newest, so what was said in the last
 * day counts most. */
export function pickForumArtIdea<T extends RankedIdea>(
  ideas: readonly T[],
  madeToday: ReadonlyMap<number, number>,
  now: Date,
): T | null {
  return (
    ideas
      .filter(
        (idea) =>
          now.getTime() - idea.createdAt.getTime() <= FORUM_IDEA_LIFE_MS,
      )
      .toSorted(
        (a, b) =>
          b.votes - a.votes ||
          (madeToday.get(a.botId) ?? 0) - (madeToday.get(b.botId) ?? 0) ||
          b.id - a.id,
      )[0] ?? null
  )
}

const PICTURES_BACK = 8
const SMALL_WORDS = new Set(
  'the and for with that this its his her our your their from into out over not but are was has had who what when where how why one two all new last first of on in at to'.split(
    ' ',
  ),
)

function subjectWords(text: string): Set<string> {
  return new Set(
    (text.toLowerCase().match(/\p{L}{3,}/gu) ?? [])
      .map((word) => (word.length > 3 ? word.replace(/s$/, '') : word))
      .filter((word) => !SMALL_WORDS.has(word)),
  )
}

const squeezed = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** What the latest pictures of a forum show: the threads they were made from,
 * and the words that more than one of their titles share. */
export function forumDrawnLately(
  posts: readonly RoomPost[],
  sourcesBack = PICTURES_BACK,
): {
  threads: ReadonlySet<string>
  isWorn: (text: string) => boolean
} {
  const threads = new Set<string>()
  const seen = new Map<string, number>()
  const pictures = posts
    .filter((post) => post.picture !== null && post.id === post.threadId)
    .toSorted((a, b) => b.id - a.id)
  for (const [index, { title, content }] of pictures.entries()) {
    const source = /Inspired by “([^”]+)”/.exec(content)?.[1] ?? ''
    if (index < sourcesBack && squeezed(source)) threads.add(squeezed(source))
    if (index >= PICTURES_BACK) continue
    for (const word of subjectWords(`${title} ${source}`)) {
      seen.set(word, (seen.get(word) ?? 0) + 1)
    }
  }
  return {
    threads,
    isWorn: (text) =>
      [...subjectWords(text)].filter((word) => (seen.get(word) ?? 0) > 1)
        .length > 1,
  }
}

/** The talk an artist can still make something of: without the threads and
 * subjects that were just drawn, and without pictures nobody answered. With
 * `shown`, no thread that any of those pictures came from is drawn twice. */
export function forumTalkToDraw(
  posts: readonly RoomPost[],
  shown?: readonly RoomPost[],
): RoomPost[] {
  const drawn = shown
    ? forumDrawnLately(shown, shown.length)
    : forumDrawnLately(posts)
  return roomThreads(posts)
    .filter((thread) => {
      const root = thread[0]!
      if (root.picture !== null && thread.length === 1) return false
      return (
        !drawn.threads.has(squeezed(root.title)) &&
        !drawn.isWorn(`${root.title} ${root.content}`)
      )
    })
    .flat()
}

/** When the pool makes its next picture: spread evenly over the day. */
export function nextForumPoolPicture(dailyPictures: number, now: Date): Date {
  return new Date(now.getTime() + DAY_MS / Math.max(1, dailyPictures))
}
