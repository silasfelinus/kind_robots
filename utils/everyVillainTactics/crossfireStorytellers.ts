import { identityFor } from '../cometAcademy/identityArcs'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { personalPartnerCast } from './personalCasts'
import type { SceneNode } from './sceneGraph'
import { MONOLITH_STORYTELLERS } from './crossfireMonolithVoices'
import type {
  StorytellerBeat,
  StorytellerRelationshipContext,
  StorytellerRoute,
  StorytellerView,
} from './crossfireVoiceTypes'

export type {
  StorytellerBeat,
  StorytellerRelationship,
  StorytellerRelationshipContext,
} from './crossfireVoiceTypes'

const STORYTELLER_ROUTES: Readonly<
  Partial<Record<SignaturePowerId, StorytellerRoute>>
> = {
  'alien-earth': MONOLITH_STORYTELLERS,
}

export function storytellerRouteFor(
  lead: string,
): StorytellerRoute | undefined {
  return Object.hasOwn(STORYTELLER_ROUTES, lead)
    ? STORYTELLER_ROUTES[lead as SignaturePowerId]
    : undefined
}

export function storytellerRelationshipTestimony(
  lead: string,
  chosen: unknown,
  context?: StorytellerRelationshipContext,
): string {
  if (!context || context.partner !== chosen) return ''
  const cast = personalPartnerCast(lead, chosen)
  if (!cast || cast.allies[0] !== context.partner) return ''
  const profile = storytellerRouteFor(lead)?.profiles[context.partner]
  if (!profile) return ''
  const override =
    context.source && profile.relationshipSources?.[context.source]
  if (override && override.relationship === context.relationship)
    return override.text
  return Object.hasOwn(profile.relationships, context.relationship)
    ? profile.relationships[context.relationship]
    : ''
}

export type StorytellerLine = {
  signature: SignaturePowerId
  speaker: string
  role: 'sidekick' | 'henchman'
  text: string
}

export function crossfireStorytellers(
  lead: string,
  partner: unknown,
  perspective: string,
  chapter: number,
  beat: StorytellerBeat,
  context?: StorytellerRelationshipContext,
): StorytellerLine[] {
  const route = storytellerRouteFor(lead)
  if (
    !route ||
    (perspective !== 'hero' && perspective !== 'villain') ||
    !Number.isInteger(chapter) ||
    chapter < 0 ||
    chapter > 5
  )
    return []
  const cast = personalPartnerCast(lead, partner)
  if (!cast) return []
  const opposite: StorytellerView = perspective === 'hero' ? 'villain' : 'hero'
  const line = (
    signature: SignaturePowerId,
    view: StorytellerView,
    allied: boolean,
  ): StorytellerLine | null => {
    const profile = route.profiles[signature]
    const authored = profile?.chapters[view][chapter]?.[beat]
    if (!profile || !authored) return null
    const text =
      beat === 'defeat' && !allied ? profile.opposingDefeat : authored
    return {
      signature,
      speaker: identityFor(signature).hero.alias,
      role: view === 'hero' ? 'sidekick' : 'henchman',
      text:
        allied && beat === 'opening'
          ? [text, storytellerRelationshipTestimony(lead, partner, context)]
              .filter(Boolean)
              .join(' ')
          : text,
    }
  }
  const ally = line(cast.allies[0], perspective, true)
  const rival = line(cast.rivals[1], opposite, false)
  if (!ally || !rival) return []
  return route.opposingPrimary?.some(
    (entry) =>
      entry.perspective === perspective && entry.signature === rival.signature,
  )
    ? [rival, ally]
    : [ally, rival]
}

export function storytellerSceneNodes(
  lines: readonly StorytellerLine[],
): SceneNode[] {
  return lines.map((line, index) => ({
    id: 'storyteller-' + index,
    speaker: line.signature,
    role: line.role,
    emotion: 'neutral',
    camera: 'close',
    text: line.text,
    next: null,
  }))
}

export function storytellerAccount(lines: readonly StorytellerLine[]): string {
  return lines.map((line) => line.speaker + ': “' + line.text + '”').join(' ')
}

export function crossfireStorytellerFinale(
  lead: string,
  partner: unknown,
  perspective: string,
  ending: number,
  context?: StorytellerRelationshipContext,
): StorytellerLine[] {
  if (!Number.isInteger(ending) || ending < 0 || ending > 3) return []
  const route = storytellerRouteFor(lead)
  if (!route) return []
  const lines = crossfireStorytellers(lead, partner, perspective, 5, 'opening')
  const result = lines.flatMap((line) => {
    const text = route.profiles[line.signature]?.finale[line.role][ending]
    const bond =
      line.signature === partner
        ? storytellerRelationshipTestimony(lead, partner, context)
        : ''
    return text
      ? [{ ...line, text: [text, bond].filter(Boolean).join(' ') }]
      : []
  })
  return result.length === 2 ? result : []
}
