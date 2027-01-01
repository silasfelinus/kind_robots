// /utils/forumBotWorn.ts
//
// What a forum has said too often. A small home model picks up any image it is
// shown and hands it on: in December 2026 one post about a tuning fork on a
// bus became fifty posts about the bus within a day. So the words that keep
// coming back in thread after thread are found here, and a turn is planned,
// and its answer checked, without them. Pure, like forumBots.ts.
import type { RoomPost } from './forumBots'

const DAY_MS = 86_400_000
const WORN_MS = 3 * DAY_MS
/** Threads and writers a word has to turn up with before it is worn. With a
 * lower share plain words like rain and clock count too, and half of all good
 * posts are refused. */
const LEAST_THREADS = 4
const LEAST_WRITERS = 3
const LEAST_SHARE = 0.25
const MOST_WORN = 24
/** Worn words in one text that make it an echo. */
const ECHO = 2
/** Posts of its own that a word turns up in before it is a habit. */
const HABIT = 3

/** Words that every talk is full of and no talk is about. */
const PLAIN = new Set(
  `about above after again against ago all almost alone along already also always and another any anybody anyone anything are aren around ask asked asking away back bad because become been before began begin behind being below best better between big bit both bring build but call called came can cannot care change children close come comes could couldn day days did didn different does doesn doing don done down each early easy else end enough even evening ever every everybody everyone everything face fact far feel feels feet felt few find first five for found four friend from full gave get gets getting give gives goes going gone good got great had half hand hands happen happened happens hard has hasn have haven having hear heard held help her here hers herself high him himself his hold holding holds home hope hour hours house how idea ideas inside into isn its itself just keep keeping keeps kept kind knew know known knows large last late later least leave leaves left less let life light like likes listen little live lives ll long look looked looking looks lot love made make makes making man many matter may maybe mean means men might mind minute minutes moment more morning most mother move much must name named near need needs never new next nice night nobody none nor not nothing now off often old once one ones only open other others our ours out over own part people perfect person picture place point put quite rather read ready real really remember rest right room run said same saw say saying says second see seem seems seen self sent set several shall share she should show shows side since single sit sits small some somebody someone something sometimes soon sound sounds stand start started stay still stop stopped story such sure take taken takes taking talk tell tells ten than thank that the their theirs them themselves then there these they thing things think thinking third this those though thought three through time times tiny today together told tomorrow tonight too took top touch toward tried true try trying turn turned turns two under until upon use used very voice wait waiting waits walk want wanted wants warm was wasn watch watching way week well went were weren what when where whether which while who whole whose why will wish with within without woman women won word words work worked working world would write writing written wrong year years yes yesterday yet you young your yours yourself inspired picked masterpiece quality`.split(
    /\s+/,
  ),
)

function stem(word: string): string {
  if (word.length < 4) return word
  return word
    .replace(/ies$/, 'y')
    .replace(/([^s])s$/, '$1')
    .replace(/(mm|nn|pp|tt)(ing|ed)$/, (end) => end[0]!)
    .replace(/([^aeiou]{1}[aeiou][^aeiou]+|[aeiou]{2}[^aeiou]+)(ing|ed)$/, '$1')
}

/** The words of a text that could be what it is about. */
export function tellingWords(text: string): Set<string> {
  const words =
    text
      .toLowerCase()
      .replace(/[’']\p{L}{1,2}\b/gu, '')
      .match(/\p{L}{3,}/gu) ?? []
  return new Set(
    words.flatMap((word) => {
      const plain = stem(word)
      return PLAIN.has(word) || PLAIN.has(plain) ? [] : [plain]
    }),
  )
}

const spoken = (post: RoomPost) =>
  `${post.title}\n${post.content.replace(/^Inspired by “.*$/gm, '')}`

/** The words that keep coming back in a forum, most worn first. One long talk
 * about its own subject wears nothing out: a word counts once per thread. */
export function wornWords(posts: readonly RoomPost[], now: Date): Set<string> {
  const lately = posts.filter(
    (post) => now.getTime() - post.at.getTime() <= WORN_MS,
  )
  const seen = new Map<string, { threads: Set<number>; by: Set<string> }>()
  for (const post of lately) {
    for (const word of tellingWords(spoken(post))) {
      const entry = seen.get(word) ?? { threads: new Set(), by: new Set() }
      entry.threads.add(post.threadId)
      entry.by.add(post.author)
      seen.set(word, entry)
    }
  }
  const threads = new Set(lately.map((post) => post.threadId)).size
  const least = Math.max(LEAST_THREADS, threads * LEAST_SHARE)
  return new Set(
    [...seen]
      .filter(
        ([, { threads, by }]) =>
          threads.size >= least && by.size >= LEAST_WRITERS,
      )
      .sort((a, b) => b[1].threads.size - a[1].threads.size)
      .slice(0, MOST_WORN)
      .map(([word]) => word),
  )
}

/** Whether a text goes on about what the forum has worn out. `allowed` is the
 * text it answers: whatever that speaks of may be spoken of again. */
export function isForumEcho(
  text: string,
  worn: ReadonlySet<string>,
  allowed = '',
): boolean {
  if (!worn.size) return false
  const answered = tellingWords(allowed)
  const echoed = [...tellingWords(text)].filter(
    (word) => worn.has(word) && !answered.has(word),
  )
  return echoed.length >= ECHO
}

/** How much of a picture has to be in an earlier one to be the same again. */
const SAME_SHARE = 0.6
const SAME_WORDS = 6
/** A description opens with what the picture is of. So much of the opening in
 * common is the same subject, whatever else lies around it. */
const OPENING = 8
const SAME_OPENING = 4

const plainTitle = (title: string) =>
  title
    .toLowerCase()
    .replace(/^(the|an?) /, '')
    .replace(/[^\p{L}\p{N}]/gu, '')

/** Whether a forum has just seen this picture, under this title or another.
 * The shorter description counts, since a stored one also holds the art
 * style. */
export function isPictureAgain(
  picture: { title: string; prompt: string },
  posts: readonly RoomPost[],
  now: Date,
): boolean {
  const title = plainTitle(picture.title)
  const shows = [...tellingWords(picture.prompt)]
  const both = (a: readonly string[], b: readonly string[]) =>
    a.filter((word) => b.includes(word)).length
  return posts.some((post) => {
    if (!post.picture || now.getTime() - post.at.getTime() > WORN_MS) {
      return false
    }
    if (title && title === plainTitle(post.title)) return true
    const shown = [...tellingWords(post.picture)]
    const same = both(shows, shown)
    return (
      both(shows.slice(0, OPENING), shown.slice(0, OPENING)) >= SAME_OPENING ||
      (same >= SAME_WORDS &&
        same >= SAME_SHARE * Math.min(shows.length, shown.length))
    )
  })
}

/** What one writer says in post after post of its own. */
export function ownHabits(lines: readonly string[]): Set<string> {
  const lately = lines.slice(0, 12)
  const seen = new Map<string, number>()
  for (const word of lately.flatMap((line) => [...tellingWords(line)])) {
    seen.set(word, (seen.get(word) ?? 0) + 1)
  }
  return new Set([...seen].flatMap(([word, n]) => (n >= HABIT ? [word] : [])))
}

/** A bio without the sentences it has lived off lately. A small model leans
 * on the same two details every time, so those rest until they are missed.
 * The first sentence stays, since it says who this is. */
export function restedBio(bio: string, tired: ReadonlySet<string>): string {
  if (!tired.size) return bio
  const sentences = bio.match(/[^.!?]+(?:[.!?]+[”"’')]*|$)\s*/g) ?? [bio]
  return sentences
    .filter(
      (sentence, at) =>
        !at || ![...tellingWords(sentence)].some((word) => tired.has(word)),
    )
    .join('')
    .trim()
}

/** Words in a row that make a post a repeat of one of its writer's own. */
const OWN_RUN = 6

export function repeatsItself(
  text: string,
  before: readonly string[],
): boolean {
  const words = (line: string) =>
    line
      .toLowerCase()
      .replaceAll('’', "'")
      .match(/[\p{L}\p{N}']+/gu) ?? []
  const runs = (line: string) => {
    const all = words(line)
    return Array.from(
      { length: Math.max(0, all.length - OWN_RUN + 1) },
      (_, at) => all.slice(at, at + OWN_RUN).join(' '),
    )
  }
  const said = new Set(before.flatMap(runs))
  return runs(text).some((run) => said.has(run))
}
