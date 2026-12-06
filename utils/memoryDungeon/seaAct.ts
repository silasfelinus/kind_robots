import {
  worldEvent,
  worldEvents,
  type OverworldEventProgress,
} from './overworldEventCatalog'
import { EARTH_PHOTOS } from './chronicle'
import {
  earnedRoyalEscortAccord,
  earnedOrenManifestAccord,
} from './firstTwoConsequences'
import {
  MEMORY_PAIR_ENDINGS,
  MEMORY_SCYLLA_DEPARTURE_CHOICES,
  MEMORY_CHAR_AGENCY_CHOICES,
  memoryCharFate,
  scyllaOpeningForMemory,
  type MemoryCampaignProgress,
} from './reimaginerCampaign'

export type SeaReality = 'e05' | 'e06'
export const SEA_REALITIES = ['e05', 'e06'] as const
export const SEA_MIN_DECISIONS = 12

export function seaRealityPhotos(reality: SeaReality): string[] {
  return EARTH_PHOTOS.filter((photo) => photo.experience === reality).map(
    (photo) => photo.site,
  )
}

export function seaRealityReady(
  reality: SeaReality,
  progress: OverworldEventProgress,
): boolean {
  if (progress.experience !== reality) return false
  if (Object.keys(progress.choices).length < SEA_MIN_DECISIONS) return false
  if (!seaRealityPhotos(reality).every((site) => progress.choices[site]))
    return false
  if (
    reality === 'e06' &&
    !MEMORY_CHAR_AGENCY_CHOICES.some(
      (option) => option.id === progress.choices['7,7'],
    )
  )
    return false
  const ending = progress.choices['8,8']
  if (!ending) return false
  return reality === 'e05'
    ? MEMORY_SCYLLA_DEPARTURE_CHOICES.some((option) => option.id === ending)
    : MEMORY_PAIR_ENDINGS.e06.some((option) => option.id === ending)
}

export function seaNarrative(
  reality: SeaReality,
  site: string,
  campaign: MemoryCampaignProgress,
  choices: Readonly<Record<string, string>> = {},
): string {
  // Sites are hand-written; only campaign-dependent lines are added here.
  if (site === '1,1') return scyllaOpeningForMemory(campaign, reality)
  if (reality === 'e05' && site === '8,8') {
    const fate = memoryCharFate(campaign)
    const past =
      fate === 'lost'
        ? 'Scylla remembers the older Char dying at the crossing. The girl before her has not lived that future.'
        : fate === 'alive'
          ? 'Scylla left an older Char alive in the present, but the people harmed by the tide gate have not vanished.'
          : 'The original tide-gate outcome is unresolved; Scylla cannot claim a rescue or a death she has not witnessed.'
    return past
  }
  if (reality === 'e06' && (site === '2,2' || site === '8,8')) {
    const chosen = MEMORY_SCYLLA_DEPARTURE_CHOICES.find(
      (option) => option.id === campaign.scyllaDeparture,
    )
    return [
      chosen?.futureConsequence ?? '',
      site === '8,8'
        ? (MEMORY_CHAR_AGENCY_CHOICES.find(
            (option) => option.id === choices['7,7'],
          )?.futureConsequence ?? '')
        : '',
      memoryCharFate(campaign) === 'lost'
        ? 'The older Char died. A younger Char in this altered past has her own decisions to make; neither history is erased.'
        : '',
    ]
      .filter(Boolean)
      .join(' ')
  }
  return ''
}

/** Earlier adventures belong to the remembering traveller, not to the
 * younger versions of the twins or Oren. Never imply the past remembers
 * events that haven't happened in its own timeline. */
export function seaPartyEcho(
  reality: SeaReality,
  site: string,
  original: { sceneChoices: Record<string, string> },
  mirrored: { sceneChoices: Record<string, string> },
  campaign: MemoryCampaignProgress,
): string {
  const escort = earnedRoyalEscortAccord(original, mirrored)
  const manifest = earnedOrenManifestAccord(original, mirrored)
  if (reality === 'e05' && site === '7,1') {
    switch (manifest) {
      case 'route-counted':
        return 'Scylla remembers Oren separating phantom seats from real passengers. She studies the knots, wondering whether this younger manifest also mistakes a number for a person.'
      case 'route-rescued':
        return 'Scylla remembers Oren measuring a detour wide enough for evacuation carts. She studies the tide marks for the same practical reason: a route must carry the people who actually need it.'
      case 'supplies-counted':
        return 'Scylla remembers Oren feeding the people who were physically present rather than the phantom entries on his ledger. She checks whether the rations on this younger manifest will reach real mouths.'
      case 'supplies-rescued':
        return 'Scylla remembers the reserve Oren spent on stranded passengers, and the meal the House then owed the village. She counts the knots and wonders whose stores would pay for this escape.'
    }
  }
  if (reality === 'e05' && site === '5,4') {
    switch (escort) {
      case 'escort-scylla':
        return 'Scylla remembers giving up her carriage seat to the household her proclamation displaced. The memory makes her hesitate before treating Char’s list as something a princess can revise.'
      case 'escort-char':
        return 'Scylla remembers the skull Char turned into a warning marker for stranded travellers. She looks at the younger Char’s list and recognizes a planner, not a passenger.'
      case 'question-scylla':
        return 'Scylla remembers crossing the false signatures out of the royal registry. The two sisters have the same face, not the same handwriting or the same decisions.'
      case 'question-char':
        return 'Scylla remembers Char illuminating the duplicate royal seals. She looks at her sister’s own handwriting and keeps the pencil on Char’s side of the bench.'
    }
  }
  if (reality === 'e06' && site === '7,7') {
    switch (manifest) {
      case 'route-counted':
      case 'supplies-counted':
        return 'The traveller remembers the disputed places Oren refused to fill with invented passengers. Here too a corrected manifest is not enough: the families in the water need someone to choose a real course.'
      case 'route-rescued':
        return 'The traveller remembers the safe detour Oren planned and the night of shelter it cost. His corridor here is another practical offer, not a command to Char.'
      case 'supplies-rescued':
        return 'The traveller remembers the emergency stores Oren spent feeding stranded passengers. The rope in his hands will buy one crossing, not an unlimited rescue.'
    }
  }
  if (
    reality === 'e06' &&
    site === '8,8' &&
    campaign.completed.includes('e05')
  ) {
    const earlier =
      escort === 'escort-scylla' || escort === 'escort-char'
        ? 'The traveller remembers the family displaced by the first escort and the sisters’ different ways of making amends.'
        : escort === 'question-scylla' || escort === 'question-char'
          ? 'The traveller remembers the registry that treated two sisters as one witness, and how they demanded separate accounts.'
          : ''
    const present =
      campaign.scyllaDeparture === 'tell-char'
        ? 'Scylla can offer a memory; Char decides whether it belongs in her testimony.'
        : campaign.scyllaDeparture === 'stay'
          ? 'Scylla must hear Char’s objection to confinement without mistaking safety for consent.'
          : campaign.scyllaDeparture === 'run-again'
            ? 'Scylla can plan a route with Char, but cannot promise that choosing it will undo a death.'
            : ''
    return earlier ? [earlier, present].filter(Boolean).join(' ') : ''
  }
  return ''
}

export function seaActCoverage(): string[] {
  const issues: string[] = []
  for (const reality of SEA_REALITIES) {
    if (worldEvents(reality).length !== 64)
      issues.push(reality + ' needs 64 authored sites')
    const photos = seaRealityPhotos(reality)
    if (photos.length !== 2 || photos.some((key) => !worldEvent(reality, key)))
      issues.push(reality + ' needs two fixed photograph sites')
    const exit = worldEvent(reality, '8,8')
    const expected =
      reality === 'e05'
        ? MEMORY_SCYLLA_DEPARTURE_CHOICES.map((option) => option.id)
        : MEMORY_PAIR_ENDINGS.e06.map((option) => option.id)
    if (
      !exit ||
      exit.choices.length !== expected.length ||
      expected.some((id) => !exit.choices.some((option) => option.id === id))
    )
      issues.push(reality + ' must retain canonical irreversible decisions')
  }
  const charEncounter = worldEvent('e06', '7,7')
  if (
    !charEncounter ||
    charEncounter.choices.length !== MEMORY_CHAR_AGENCY_CHOICES.length ||
    MEMORY_CHAR_AGENCY_CHOICES.some(
      (choice) =>
        !charEncounter.choices.some((option) => option.id === choice.id),
    )
  )
    issues.push('e06 must offer Char three independent rescue choices')
  return issues
}
