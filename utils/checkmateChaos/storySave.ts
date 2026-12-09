import { CAMPAIGN_VERSION, PUZZLES } from './campaigns'
import {
  advanceStory,
  endStory,
  playStoryTurn,
  replayChallenge,
  startStory,
  type ChallengeState,
  type StoryRun,
} from './challengePlay'
import type { VariantTurn } from './variantTurns'

export const STORY_SAVE_KEY = 'kr-checkmate-story-v1'
const MAX_BYTES = 128 * 1024

export function storyDeviceKey(account: number | null | undefined) {
  return STORY_SAVE_KEY + ':' + (account && account !== 10 ? account : 'guest')
}

export type StoryCheckpoint = {
  story: StoryRun | null
  puzzle: ChallengeState | null
}

export function encodeStoryCheckpoint(checkpoint: StoryCheckpoint) {
  const { story, puzzle } = checkpoint
  const text = JSON.stringify({
    version: CAMPAIGN_VERSION,
    story: story
      ? {
          world: story.world,
          pact: story.pact,
          completed: story.completedTurns.slice(0, story.chapter),
          turns: story.encounter.history,
          ending: story.ending,
        }
      : null,
    puzzle: puzzle
      ? {
          kind: puzzle.challenge.kind,
          id:
            puzzle.challenge.kind === 'story'
              ? puzzle.challenge.encounter.id
              : puzzle.challenge.puzzle.id,
          turns: puzzle.history,
        }
      : null,
  })
  if (text.length > MAX_BYTES) throw Error('Story checkpoint too large')
  return text
}

function turns(value: unknown): VariantTurn[] {
  if (!Array.isArray(value) || value.length > 160)
    throw Error('Invalid challenge journal')
  return value as VariantTurn[]
}

export function decodeStoryCheckpoint(text: string): StoryCheckpoint {
  if (text.length > MAX_BYTES) throw Error('Story checkpoint too large')
  const raw = JSON.parse(text)
  if (!raw || raw.version !== CAMPAIGN_VERSION)
    throw Error('Unsupported story checkpoint')
  let story: StoryRun | null = null
  let puzzle: ChallengeState | null = null
  if (raw.story !== null) {
    const saved = raw.story
    if (
      !saved ||
      typeof saved.world !== 'string' ||
      typeof saved.pact !== 'string' ||
      !Array.isArray(saved.completed) ||
      saved.completed.length > 3
    )
      throw Error('Invalid campaign journal')
    story = startStory(saved.world, saved.pact)
    for (const chapter of saved.completed) {
      for (const turn of turns(chapter)) story = playStoryTurn(story, turn)
      story = advanceStory(story)
    }
    for (const turn of turns(saved.turns)) story = playStoryTurn(story, turn)
    if (saved.ending === 'victory') story = advanceStory(story)
    else if (saved.ending === 'defeat' || saved.ending === 'objective')
      story = endStory(story)
    if (story.ending !== saved.ending) throw Error('Invalid campaign ending')
  }
  if (raw.puzzle !== null) {
    const saved = raw.puzzle
    if (
      !saved ||
      typeof saved.id !== 'string' ||
      (saved.kind !== 'card-puzzle' &&
        (saved.kind !== 'story' ||
          !PUZZLES.some((entry) => entry.id === saved.id)))
    )
      throw Error('Invalid puzzle journal')
    puzzle = replayChallenge(saved.kind, saved.id, turns(saved.turns))
  }
  return { story, puzzle }
}
