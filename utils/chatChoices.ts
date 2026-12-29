// utils/chatChoices.ts
//
// Questions with preset answers in a companion chat (serendipity/t-075). A
// text can carry a few short answers to tap. Tapping one sends it as an
// ordinary text, so it goes through every check a typed text does. The text
// itself always spells the answers out, for the places that only show words.

export const CHAT_CHOICES_MIN = 2
export const CHAT_CHOICES_MAX = 5
export const CHAT_CHOICE_CHARS = 80

/** `say` is the text a tap sends, when it is not the label itself. */
export type ChatChoice = { label: string; say?: string }
export type ChatChoices = {
  question: string
  options: ChatChoice[]
  /** Who worded them: the chat model, or code that knows what they stand for. */
  from: 'model' | 'tool'
}

export const choiceSays = (option: ChatChoice) => option.say ?? option.label

export function choicesInstruction(viewerName: string): string {
  return [
    `When your text asks ${viewerName} to pick between a few things, or ${viewerName} asks for options, add one line right after your question, exactly like this:`,
    'CHOICES: first answer | second answer | third answer',
    `Give 2 to 4 real answers of a few words each, worded the way ${viewerName} would say them. ${viewerName} taps one or types something else, so never add "other". Do not repeat the answers in your question.`,
    'Leave the line out of everyday chat, such as asking how something went. Never use it to offer to do a job for them.',
  ].join('\n')
}

const MARK =
  /(^|\n|[.?!:)*]\s+)[*_#>\s]*(CHOICES|Choices|choices|OPTIONS)\s*[*_]*\s*:[*_]*/
const BULLET =
  /^\s*(?:[-*•◦▢○]|\(\s?\)|\[\s?\]|\(?[1-9][.)]|\(?[A-Ea-e][.)])\s+/
const CATCH_ALL =
  /^(?:others?|something else|anything else|none of (?:these|those|the above)|(?:type |write )?(?:my|your) own(?: answer)?|custom|other \(.*\))$/i

function cleanOption(raw: string): string {
  return raw
    .replace(BULLET, '')
    .replace(/[*_`]{1,3}(\S(?:.*?\S)?)[*_`]{1,3}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["“'‘]+(.*?)["”'’]+$/, '$1')
    .replace(/[.,;:]+$/, '')
    .trim()
}

/** The answers a list may become, or null when they can't be buttons. */
function cleanOptions(raw: readonly string[]): string[] | null {
  const options: string[] = []
  for (const row of raw) {
    const option = cleanOption(row)
    if (!option || CATCH_ALL.test(option)) continue
    if (option.length > CHAT_CHOICE_CHARS) return null
    if (!options.some((known) => known.toLowerCase() === option.toLowerCase()))
      options.push(option)
  }
  return options.length >= CHAT_CHOICES_MIN &&
    options.length <= CHAT_CHOICES_MAX
    ? options
    : null
}

function split(line: string): string[] {
  if (line.includes('|')) return line.split('|')
  if (line.includes(';')) return line.split(';')
  if (line.includes(' / ')) return line.split(' / ')
  return line.split(/,\s*(?:or\s+)?|\s+or\s+/)
}

/** The answers after the mark: on its own line, or one to a line below it. */
function marked(text: string): { raw: string[]; rest: string[] } {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const row = split(lines[0] ?? '')
  if (row.length > 1) return { raw: row, rest: lines.slice(1) }
  const below = lines.findIndex((line, at) => at > 0 && !BULLET.test(line))
  const end = below < 0 || !BULLET.test(lines[1] ?? '') ? lines.length : below
  return { raw: lines.slice(0, end), rest: lines.slice(end) }
}

const madeByModel = (question: string, options: string[]): ChatChoices => ({
  question: question || 'Which one?',
  options: options.map((label) => ({ label })),
  from: 'model',
})

/**
 * Takes the answers out of what a chat model wrote. Without usable ones the
 * text comes back as plain words, never with the CHOICES mark in it.
 */
export function readChoices(text: string): {
  content: string
  choices: ChatChoices | null
} {
  const mark = MARK.exec(text)
  if (mark) {
    const { raw, rest } = marked(text.slice(mark.index + mark[0].length))
    const question = [(text.slice(0, mark.index) + mark[1]).trim(), ...rest]
      .filter(Boolean)
      .join('\n')
    const options = cleanOptions(raw)
    if (options) return { content: '', choices: madeByModel(question, options) }
    const words = raw.map(cleanOption).filter(Boolean)
    return {
      content:
        (words.length > 1 || !question
          ? [question, words.join(', ')].filter(Boolean).join('\n')
          : question) || 'What do you think?',
      choices: null,
    }
  }
  return { content: text, choices: listedChoices(text) }
}

/** A question followed or led by a short list is the same thing in the
 * model's own layout. */
function listedChoices(text: string): ChatChoices | null {
  const rows = text.split('\n').filter((row) => row.trim())
  const first = rows.findIndex((row) => BULLET.test(row))
  if (first < 0) return null
  let end = first
  while (end < rows.length && BULLET.test(rows[end]!)) end++
  const lead = rows.slice(0, first)
  const tail = rows.slice(end)
  if (tail.some((row) => BULLET.test(row))) return null
  const asks = (row?: string) => /\?["”’)*]*$/.test(row?.trim() ?? '')
  if (!asks(tail.at(-1) ?? lead.at(-1))) return null
  const options = cleanOptions(rows.slice(first, end))
  return options
    ? madeByModel([...lead, ...tail].join('\n').trim(), options)
    : null
}

/** The whole text, answers included, as it is saved. */
export const choicesText = ({ question, options }: ChatChoices) =>
  [question, ...options.map(({ label }, at) => `${at + 1}. ${label}`)].join(
    '\n',
  )

/** What a chat model reads back later, in the form it was asked to write. */
export const choicesForModel = ({ question, options }: ChatChoices) =>
  `${question}\nCHOICES: ${options.map(({ label }) => label).join(' | ')}`

/** A reply still being written, without a half-finished CHOICES line. */
export function withoutOpenChoices(text: string): string {
  const mark = MARK.exec(text)
  const shown = mark ? text.slice(0, mark.index) + mark[1] : text
  return shown
    .replace(/(?<=[.?!\n])\s*\**(?:C|CH|CHO|CHOI|CHOIC|CHOICE|CHOICES)$/, '')
    .trim()
}

export const serializeChoices = (choices: ChatChoices | null | undefined) =>
  choices ? JSON.stringify(choices) : null

export function parseChoices(
  raw: string | null | undefined,
): ChatChoices | null {
  if (!raw) return null
  try {
    const row = JSON.parse(raw) as Partial<ChatChoices> | null
    if (
      typeof row?.question !== 'string' ||
      !['model', 'tool'].includes(String(row.from)) ||
      !Array.isArray(row.options) ||
      row.options.length < CHAT_CHOICES_MIN ||
      !row.options.every(
        (option) =>
          typeof option?.label === 'string' &&
          (option.say === undefined || typeof option.say === 'string'),
      )
    )
      return null
    return {
      question: row.question,
      options: row.options.map(({ label, say }) =>
        say === undefined ? { label } : { label, say },
      ),
      from: row.from!,
    }
  } catch {
    return null
  }
}

/** Whether a text is one of the answers a chat model worded. */
export const pickedModelChoice = (
  choices: ChatChoices | null,
  content: string,
) =>
  choices?.from === 'model' &&
  choices.options.some((option) => choiceSays(option) === content.trim())

type Line = { id: number; sender: string; content: string }

/**
 * Where a question stands. It is open until the next text from the person,
 * and that text is its answer: one of the options, or words of their own. A
 * question from code also closes once anything was said after it.
 */
export function choicesState(
  lines: readonly Line[],
  id: number,
  choices: ChatChoices,
): { open: boolean; picked: number | null } {
  const at = lines.findIndex((line) => line.id === id)
  const after = at < 0 ? [] : lines.slice(at + 1)
  const answer = after.find((line) => line.sender === 'USER')
  if (answer) {
    const picked = choices.options.findIndex(
      (option) => choiceSays(option) === answer.content.trim(),
    )
    return { open: false, picked: picked < 0 ? null : picked }
  }
  return {
    open: at >= 0 && (choices.from === 'model' || !after.length),
    picked: null,
  }
}
