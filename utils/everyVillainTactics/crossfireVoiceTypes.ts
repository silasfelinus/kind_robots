import type { SignaturePowerId } from '../cometAcademy/specialPowers'

export type StorytellerView = 'hero' | 'villain'
export type StorytellerBeat =
  | 'opening'
  | 'pressure'
  | 'rescue'
  | 'evidence'
  | 'command'
  | 'defeat'
export type StorytellerVoice = Readonly<Record<StorytellerBeat, string>>
export type ChapterVoices = readonly StorytellerVoice[]

export type StorytellerRelationship =
  | 'unmet'
  | 'platonic'
  | 'interested'
  | 'reciprocated'
  | 'partnered'
  | 'declined'
  | 'separated'
  | 'non-monogamous'

export type StorytellerRelationshipContext = {
  partner: SignaturePowerId
  relationship: StorytellerRelationship
  source?: 'player-conversation' | 'partner-refusal' | 'agreement-ended'
}

export type StorytellerProfile = {
  chapters: Readonly<Record<StorytellerView, ChapterVoices>>
  opposingDefeat: string
  relationships: Readonly<Record<StorytellerRelationship, string>>
  relationshipSources?: Partial<
    Record<
      NonNullable<StorytellerRelationshipContext['source']>,
      { relationship: StorytellerRelationship; text: string }
    >
  >
  finale: Readonly<Record<'sidekick' | 'henchman', readonly string[]>>
}

export type StorytellerRoute = {
  profiles: Partial<Record<SignaturePowerId, StorytellerProfile>>
  opposingPrimary?: readonly {
    perspective: StorytellerView
    signature: SignaturePowerId
  }[]
}
