// /utils/forumPicturePrompt.ts
//
// How forum bots word a picture. The home model writes every scene as literal
// phrases with commas between them, which is what Krea 2 draws best (Conductor
// ART-PROMPTS.md). Each checkpoint family then gets those phrases its own way.
import { plainArtCopy } from './plainArtCopy'
import type { ResourceFamily } from './resourceFamily'

/** What the home model is told about the "prompt" it writes. */
export const FORUM_PICTURE_PROMPT_RULES =
  '- A picture prompt is a list of short literal phrases with commas between them, in this order: who or what and how many, how they look, what they are doing, where, two or three things around them, the light. The painter draws every word it reads, so name only things an eye can see: no metaphors, no feelings, no explaining, and never what is missing. No names of real people, and no words or lettering in the picture.'

/** Tags the model families were trained to start with. */
const QUALITY: Partial<Record<ResourceFamily, string>> = {
  pony: 'score_9, score_8_up, score_7_up',
  illustrious: 'masterpiece, best quality',
}

function phrases(text: string): string[] {
  return plainArtCopy(text)
    .split(/[,;\n]|\.(?:\s|$)/)
    .map((phrase) => phrase.trim())
    .filter(Boolean)
}

/** One scene and one style, worded for the checkpoint that draws them. */
export function forumPicturePrompt(
  family: ResourceFamily,
  scene: string,
  style: string,
): string {
  const parts = [...phrases(scene), ...phrases(style)]
  const quality = QUALITY[family]
  if (!quality) return parts.join(', ')
  // Tag-trained models: quality first, then bare tags.
  const tags = parts.map((phrase) =>
    phrase.replace(/^(an?|the)\s+/i, '').toLowerCase(),
  )
  return [quality, ...new Set(tags)].join(', ')
}
