/** Reactions a Family member can leave on a text pitch. Social feedback only:
 * a reaction never chooses a pitch or moves the owner's queue. */
export const DREAM_PITCH_REACTIONS = [
  'LOVED',
  'CLAPPED',
  'NEUTRAL',
  'BOOED',
] as const
export type DreamPitchReaction = (typeof DREAM_PITCH_REACTIONS)[number]

export const DREAM_PITCH_REACTION_EMOJI: Record<DreamPitchReaction, string> = {
  LOVED: '❤️',
  CLAPPED: '👏',
  NEUTRAL: '🤔',
  BOOED: '👎',
}

export type DreamPitchReactionSummary = {
  counts: Record<DreamPitchReaction, number>
  mine: DreamPitchReaction | null
}

export function emptyDreamPitchReactionCounts(): Record<
  DreamPitchReaction,
  number
> {
  return { LOVED: 0, CLAPPED: 0, NEUTRAL: 0, BOOED: 0 }
}

export function parseDreamPitchReaction(
  raw: unknown,
): DreamPitchReaction | null {
  const value =
    raw && typeof raw === 'object' && 'reaction' in raw
      ? (raw as { reaction: unknown }).reaction
      : undefined
  if (value === null) return null
  const reaction = DREAM_PITCH_REACTIONS.find((entry) => entry === value)
  if (!reaction) throw new Error('Invalid pitch reaction.')
  return reaction
}
