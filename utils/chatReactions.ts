// utils/chatReactions.ts
//
// Emoji reactions on Chat Friend texts. A text carries at most one, always
// from the other side: the viewer's on a partner's text, the partner's on the
// viewer's. The partner's comes from the mood of the reply, so it needs no
// extra writing from the model.
import type { ChatExpression } from './chatFriend'
import { withoutServiceDetails } from './serendipityChatTools'

export const CHAT_REACTIONS = [
  '👍',
  '❤️',
  '😂',
  '😮',
  '😢',
  '🙏',
  '🎉',
  '🔥',
  '👎',
] as const
export type ChatReaction = (typeof CHAT_REACTIONS)[number]

/** Shown on a text while the partner has it open and has not reacted. */
export const CHAT_SEEN_REACTION = '👀'

const REACTION_NAMES: Record<string, string> = {
  '👍': 'thumbs up',
  '❤️': 'heart',
  '😂': 'laughing',
  '😮': 'surprised',
  '😢': 'sad',
  '🙏': 'thank you',
  '🎉': 'celebrate',
  '🔥': 'fire',
  '👎': 'thumbs down',
  [CHAT_SEEN_REACTION]: 'seen',
}

export function reactionName(reaction: string): string {
  return REACTION_NAMES[reaction] ?? reaction
}

const MOOD_REACTIONS: Partial<Record<ChatExpression, ChatReaction>> = {
  LAUGHING: '😂',
  LOVING: '❤️',
  SURPRISED: '😮',
  SORROWFUL: '😢',
  CHEERING: '🎉',
}

export function moodReaction(
  expression: ChatExpression | null | undefined,
): ChatReaction | null {
  return (expression && MOOD_REACTIONS[expression]) ?? null
}

/** The reaction in a request body: one of the set, null to take it back, or
 * undefined when the body asks for neither. */
export function parseReaction(body: unknown): ChatReaction | null | undefined {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined
  const value = (body as Record<string, unknown>).reaction
  if (value === null) return null
  return CHAT_REACTIONS.find((reaction) => reaction === value)
}

/** What the reply prompt says about reactions left since the last exchange. */
export function reactionNote(
  viewerName: string,
  rows: readonly {
    sender: string
    content: string
    reaction?: string | null
  }[],
): string {
  const lines = rows
    .slice(-4)
    .filter((row) => row.sender === 'PARTNER' && row.reaction)
    .map(
      (row) =>
        `${row.reaction} (${reactionName(row.reaction!)}) on "${withoutServiceDetails(
          row.content,
        )
          .replace(/\s+/g, ' ')
          .slice(0, 80)}"`,
    )
  return lines.length
    ? `${viewerName} reacted to your recent texts without typing: ${lines.join('; ')}.`
    : ''
}
