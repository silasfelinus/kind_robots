// utils/replyReasoning.ts
//
// Keeps a local model's private reasoning out of what a person sees or hears.
// Tagged reasoning is removed. Some models reason in plain text and never open
// a tag, and their answer can't be told apart from the notes around it, so a
// reply that opens that way counts as no answer at all.

const OPENING_CHARS = 280

const ABOUT_THE_USER =
  /\bthe user(?:'s|’s)?\s+(?:just\s+)?(?:says?|said|is|was|wants?|asks?|asked|sent|greeted|wrote|has|might|may|seems?|message|greeting|question|input|prompt)\b/i
const PLANNING_A_REPLY =
  /\b(?:i|we)\s+(?:need|have|should|must|ought|want)\s+(?:to\s+)?(?:respond|reply|answer)\b/i
const PLANNING_ALOUD =
  /\b(?:let me think|let's think|in character|(?:respond|reply|answer) as\b|they (?:said|just said)|the (?:system )?prompt|the instructions?)\b/i

export function stripThinkTags(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^[\s\S]*<\/think>/i, '')
    .replace(/<think>[\s\S]*$/i, '')
}

export function opensWithReasoning(text: string): boolean {
  const opening = text.trimStart().slice(0, OPENING_CHARS)
  return (
    ABOUT_THE_USER.test(opening) ||
    (PLANNING_A_REPLY.test(opening) && PLANNING_ALOUD.test(opening))
  )
}

export function withoutReasoning(raw: string): string {
  const text = stripThinkTags(raw)
  return opensWithReasoning(text) ? '' : text
}
