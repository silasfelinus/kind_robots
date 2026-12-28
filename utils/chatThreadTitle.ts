// utils/chatThreadTitle.ts
//
// How a chat thread gets a name when nobody gave it one. The first reply may
// suggest a title on its last line (utils/chatThreadProject.ts). Small models
// often skip that line, so a short job of its own then asks for nothing but a
// title, and the viewer's own opening words are used if that fails too.
import { defaultThreadTitle } from './chatPartnerThreadHistory'
import {
  acceptGeneratedTitle,
  splitGeneratedThreadTitle,
} from './chatThreadProject'
import { stripThinkTags } from './replyReasoning'
import { withoutServiceDetails } from './serendipityChatTools'

export const CHAT_TITLE_JOB_PREFIX = 'chat-title:'
export const CHAT_TITLE_TOKENS = 48
/** Room for the title line on top of a first reply's own limit. */
export const CHAT_TITLE_LINE_TOKENS = 40
/** Under a reply, so texting goes first, and high enough to run while the
 * model that just answered is still loaded. */
export const CHAT_TITLE_PRIORITY = 82
export const CHAT_TITLE_DEADLINE_MS = 60 * 60_000

const MAX_TITLE_WORDS = 8
const FALLBACK_WORDS = 6

export function isUnnamedThread(thread: { id: number; title: string | null }) {
  return thread.title === null || thread.title === defaultThreadTitle(thread.id)
}

export function titleMessages(
  lines: readonly { sender: string; content: string }[],
): { role: 'system' | 'user'; content: string }[] {
  const talk = lines
    .slice(-8)
    .map(
      (line) =>
        (line.sender === 'USER' ? 'A: ' : 'B: ') +
        withoutServiceDetails(line.content).replace(/\s+/g, ' ').slice(0, 300),
    )
    .join('\n')
  return [
    {
      role: 'system',
      content:
        'You name conversations. Answer with the title only: 2 to 6 words about the subject. No names, no quotation marks, no explanation.',
    },
    { role: 'user', content: `Conversation:\n${talk}\n\nTitle:` },
  ]
}

/** The title in a naming job's answer, or null when it holds none. */
export function parseSuggestedTitle(raw: string): string | null {
  const text = stripThinkTags(raw).trim()
  const marked = splitGeneratedThreadTitle(text).title
  if (marked) return marked
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.endsWith(':'))
  const quoted = lines[0]?.match(/["“]([^"“”]{2,72})["”]/)?.[1]
  const title = (quoted ?? lines[0] ?? '')
    .replace(/\[[A-Za-z_]{3,16}\]/g, '')
    .replace(/^(?:thread |conversation )?title\s*[:-]\s*/i, '')
    .replace(/^[\s"'“”‘’*#_-]+|[\s"'“”‘’*_.,;:!-]+$/g, '')
    .replace(/\s+/g, ' ')
  if (!/\p{L}/u.test(title) || title.split(' ').length > MAX_TITLE_WORDS)
    return null
  return acceptGeneratedTitle(title)
}

const GREETING = /^(?:hi|hey|hello|yo|good (?:morning|afternoon|evening))\b/i

/** The first real words of a conversation, for when no title came back. */
export function titleFromWords(texts: readonly string[]): string | null {
  const sentences = texts.flatMap((text) =>
    text.split(/(?<=[.!?:])\s+|\n+/).map((part) => part.trim()),
  )
  const picked =
    sentences.find((part) => !GREETING.test(part) && /\S+\s+\S+/.test(part)) ??
    sentences.find((part) => /\p{L}/u.test(part))
  if (!picked) return null
  const words = picked.replace(/[\s.,;:!?]+$/, '').split(/\s+/)
  const short = words.slice(0, FALLBACK_WORDS).join(' ').slice(0, 68)
  const title = words.length > FALLBACK_WORDS ? short + '…' : short
  return acceptGeneratedTitle(title.charAt(0).toUpperCase() + title.slice(1))
}
