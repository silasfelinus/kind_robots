// utils/serendipityMediaRequest.ts
//
// Asking for a film, show or audiobook in a text (serendipity/t-072). This is
// the part that only reads words: whether a text asks for one, whether the
// next text says yes to exactly what was shown, and how each step is said. A
// text never requests anything by itself; it only gets an offer back.
import { tidy } from './serendipityLibraryTopic'
import { SERVICE_DETAIL_MARK } from './serendipityServiceDetail'
import type { ChatChoices } from './chatChoices'

export type MediaKind = 'film' | 'show' | 'audiobook'
export type MediaAsk = {
  title: string
  /** Null when the text named a title and not what it is. */
  kind: MediaKind | null
  season: number | null
}

/** One exact thing she can request, as shown to the person. */
export type MediaChoice = {
  kind: MediaKind
  /** The id the request app knows it by. */
  id: string
  title: string
  year: string
  by: string
  /** Which seasons of a show. */
  seasons: number[]
}

export type MediaAnswer = { pick: number } | 'yes' | 'no'

const KINDS: [RegExp, MediaKind][] = [
  [/\baudio ?books?\b/, 'audiobook'],
  [/\b(?:tv|shows?|series|seasons?)\b/, 'show'],
  [/\b(?:movies?|films?)\b/, 'film'],
]
const LEAD =
  /^(?:(?:hey|hi|hello|ok|okay|so|um|oh|please|pls|babe|serendipity|sabrina|can (?:you|u)|could (?:you|u)|would (?:you|u)|will (?:you|u)|i want (?:you )?to|id like (?:you )?to|lets|go ahead and|also|and|just)\b[\s,]*)+/
/** Said outright, so the title alone is enough. */
const OUTRIGHT = /^(?:request|(?:put in|make) (?:a |another )?request for)\s+/
/** Ordinary words that count only when they say what the thing is. */
const LOOSE =
  /^(?:ask for|download|add|get (?:us|me|the kids)|grab (?:us|me)?)\s+/
/** Not a title: something wanted from her, or from anyone. */
const OTHER =
  /^(?:(?:a|an|some|more|another|any|your|my|that|this|it|permission|time|help)\b(?! (?:movie|film|show|series|audio ?book)))/
const VAGUE =
  /\b(?:to watch|to listen to|recommend|suggest|something|anything|good (?:movie|film|show|one)|to my (?:list|calendar)|file|folder|recipe|song|album|comic|podcast)\b/

const NOISE =
  /^(?:(?:the )?(?:audio ?book|tv show|tv series|movie|film|show|series)(?: (?:of|called|named|version of))?|(?:a|an) (?:audio ?book|movie|film|show|series)(?: (?:of|called|named))?)\s+/
const TAIL =
  /[\s,]+(?:please|pls|thanks|thank you|for (?:us|me|the kids|the family|my \w+)|(?:on|to|in|from|via|with) (?:plex|overseerr|radarr|sonarr|audiobookshelf|the (?:server|library|list|queue))|audio ?book|on audio(?: ?book)?|movie|film|tv show|show|series|if we dont have it(?: yet)?|when you can|today|tonight|now)$/

/** What a text asks to have requested, or null when it asks nothing here. */
export function mediaAsk(input: string): MediaAsk | null {
  if (input.length > 200) return null
  const said = tidy(input)
    .toLowerCase()
    .replace(/[’‘']/g, '')
    .replace(/[?.!]+$/, '')
    .replace(LEAD, '')
  const outright = OUTRIGHT.test(said)
  if (!outright && !LOOSE.test(said)) return null
  let title = said.replace(outright ? OUTRIGHT : LOOSE, '').trim()
  const kind = KINDS.find(([words]) => words.test(title))?.[1] ?? null
  if (!kind && !outright) return null
  if (VAGUE.test(title) || (OTHER.test(title) && !kind)) return null
  const season = Number(/\bseason (\d{1,2})\b/.exec(title)?.[1]) || null
  title = title
    .replace(
      /\b(?:the )?(?:season \d{1,2}|all (?:the )?seasons)(?: of)?\b/,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim()
  for (let before = ''; before !== title;) {
    before = title
    title = title.replace(TAIL, '').trim()
  }
  title = title
    .replace(NOISE, '')
    .replace(/^["“]|["”]$/g, '')
    .trim()
  title = title.replace(/^the new (?=\S)/, '')
  if (
    /^(?:a|an|the|one|)$/.test(title) ||
    (!kind && /^(?:it|that|this|them)$/.test(title))
  )
    return null
  return { title: title.slice(0, 100), kind, season }
}

const YES =
  /^(?:yes|yep|yeah|yup|ya|sure|ok|okay|do it|please do|go ahead|go for it|yes please|yes do it|request it|yes request it|that one|👍|✅)$/
const NO =
  /^(?:no|nope|nah|cancel|never ?mind|dont|no thanks|no thank you|stop|forget it|none|neither|👎)$/

/** Whether a text answers an offer. Only a plain yes, a number from the list
 * or a plain no counts. Anything longer is a new text, not an answer. */
export function mediaAnswer(input: string): MediaAnswer | null {
  const said = tidy(input)
    .toLowerCase()
    .replace(/[’‘',.!]/g, '')
    .trim()
  if (YES.test(said)) return 'yes'
  if (NO.test(said)) return 'no'
  const number = /^(?:number |#|option )?([1-9])$/.exec(said)?.[1]
  return number ? { pick: Number(number) } : null
}

const seasonsLabel = (seasons: readonly number[]) =>
  seasons.length === 1
    ? `season ${seasons[0]}`
    : `all ${seasons.length} seasons`

export const mediaLabel = (choice: MediaChoice) =>
  [
    `${choice.title}${choice.year ? ` (${choice.year})` : ''}${choice.by ? ` by ${choice.by}` : ''}`,
    choice.kind === 'show'
      ? `show, ${seasonsLabel(choice.seasons)}`
      : choice.kind,
  ].join(', ')

/** A line people see and models don’t. */
export const mediaLine = (text: string) =>
  SERVICE_DETAIL_MARK + tidy(text).slice(0, 200)

/** The offer. Titles go on lines of their own, which no model reads. */
export function mediaOfferText(choices: readonly MediaChoice[]): string {
  const only = choices.length === 1 ? choices[0]! : null
  return [
    only
      ? `Should I request this ${only.kind}? Reply yes and I’ll do it.`
      : 'Which of these should I request? Reply with its number and I’ll do it.',
    ...choices.map((choice, index) =>
      mediaLine(`${only ? '' : `${index + 1}. `}${mediaLabel(choice)}`),
    ),
    only?.kind === 'show' && only.seasons.length > 1
      ? 'For one season, ask again and say which.'
      : '',
  ]
    .filter(Boolean)
    .join('\n')
}

/** The same offer as answers to tap. A tap sends the yes, number or no that
 * mediaAnswer reads, and no title, because a chat model reads that text. */
export function mediaOfferChoices(
  choices: readonly MediaChoice[],
  here: readonly string[] = [],
): ChatChoices | null {
  if (!choices.length || choices.length > 9) return null
  const only = choices.length === 1 ? choices[0]! : null
  return only
    ? {
        question: [
          `Should I request this ${only.kind}?`,
          tidy(mediaLabel(only)),
          only.kind === 'show' && only.seasons.length > 1
            ? 'For one season, ask again and say which.'
            : '',
          ...here.map(tidy),
        ]
          .filter(Boolean)
          .join('\n'),
        options: [
          { label: 'Yes, request it', say: 'Yes' },
          { label: 'No, leave it', say: 'No' },
        ],
        from: 'tool',
      }
    : {
        question: ['Which of these should I request?', ...here.map(tidy)].join(
          '\n',
        ),
        options: [
          ...choices.map((choice, index) => ({
            label: tidy(mediaLabel(choice)),
            say: `Number ${index + 1}`,
          })),
          { label: 'None of these', say: 'None' },
        ],
        from: 'tool',
      }
}

export function parseMediaChoices(value: string): MediaChoice[] {
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) ? (parsed as MediaChoice[]) : []
  } catch {
    return []
  }
}
