import { SF_QUEST_DECK } from './quests'
import type { SfDraftStat } from './locations'

export interface SfEncounterEffect {
  armor?: number
  credits?: number
  renown?: number
  morality?: number
  stat?: SfDraftStat
  followup?: 'gear' | 'signature'
  fallback?: 'armor' | 'credit'
}

export interface SfEncounterChoice {
  text: string
  effect: SfEncounterEffect
}

export interface SfEncounter {
  id: string
  title: string
  text: string
  art: string | null
  choices: readonly [SfEncounterChoice, SfEncounterChoice]
}

function unknown(
  id: string,
  title: string,
  text: string,
  first: SfEncounterChoice,
  second: SfEncounterChoice,
): SfEncounter {
  return {
    id: 'unknown-' + id,
    title,
    text,
    art: null,
    choices: [first, second],
  }
}

const choice = (
  text: string,
  effect: SfEncounterEffect,
): SfEncounterChoice => ({
  text,
  effect,
})

export const SF_UNKNOWN_DECK: readonly SfEncounter[] = [
  unknown(
    'fallen-star',
    'The Fallen Star',
    'A luminous fragment falls into the bay. At night it imitates the heartbeat of anyone who holds it.',
    choice('Study it', { followup: 'signature', fallback: 'credit' }),
    choice('Leave it where it fell', { armor: 1 }),
  ),
  unknown(
    'door-in-rain',
    'A Door in the Rain',
    'A locked door stands in an empty street. Rain passes through it, but a hand reaches out from the other side.',
    choice('Help the stranded traveler', { morality: 1, renown: 1 }),
    choice('Sell access to the shadows', { morality: -1, credits: 2 }),
  ),
  unknown(
    'reflection',
    'The Other Reflection',
    'Your reflection moves a moment before you do. It is older, exhausted, and seems to recognize a mistake you have not made.',
    // The prototype uses lane threats rather than a scheduled threat deck.
    // When there is no next threat card, the authored fallback is one Armor.
    choice('Listen', { armor: 1 }),
    choice('Turn away', { credits: 1 }),
  ),
  unknown(
    'house-without-doors',
    'The House Without Doors',
    'An abandoned house has appeared in several neighborhoods overnight. Its occupants insist it has always been there.',
    choice('Find them a stable home', { morality: 1, renown: 1 }),
    choice('Take their impossible key', { morality: -1, armor: 1 }),
  ),
  unknown(
    'memory-market',
    'The Memory Market',
    'An unfamiliar woman offers memories in glass vials. One contains a childhood in a city that never existed.',
    choice('Take the borrowed childhood', { stat: 'mind' }),
    choice('Trade away a treasured memory', { credits: 2 }),
  ),
  unknown(
    'signal',
    'The Signal Under the Ocean',
    'A transmission from the seabed contains your name and a set of coordinates older than the city.',
    choice('Follow the signal', { followup: 'signature', fallback: 'armor' }),
    choice('Publicize the coordinates', { renown: 1 }),
  ),
  unknown(
    'quiet-god',
    'The Quiet God',
    'Something vast and wounded sleeps beneath a ruined shrine. Its breathing makes the surrounding streets move.',
    choice('Bring it food and conceal it', { morality: 1, armor: 1 }),
    choice('Exploit it for a spectacular broadcast', {
      morality: -1,
      renown: 2,
    }),
  ),
  unknown(
    'city-of-tomorrow',
    'City of Tomorrow',
    'For eleven minutes, a city from a possible future overlaps the present. People recognize you, but nobody agrees whether that is good news.',
    choice('Search its archive', { followup: 'gear' }),
    choice('Visit the monument bearing your name', { renown: 2 }),
  ),
  unknown(
    'unfinished-body',
    'An Unfinished Body',
    "A laboratory specimen has no shape of its own. It reacts to a nearby heartbeat and begins taking on that person's characteristics.",
    choice('Offer a safe place to develop', { morality: 1, renown: 1 }),
    choice('Coerce it into showing its abilities', {
      morality: -1,
      followup: 'signature',
      fallback: 'credit',
    }),
  ),
  unknown(
    'orbit',
    'The Second Moon',
    'For a night, the moon has a smaller companion. Instruments disagree on whether it is a living thing.',
    choice('Observe in silence', { stat: 'occult' }),
    choice('Broadcast the anomaly', { renown: 1, credits: 1 }),
  ),
  unknown(
    'debt',
    'An Inherited Debt',
    'A figure arrives with a contract signed by someone who looks exactly like you. It asks for a favor rather than money.',
    choice('Pay one Credit to settle the debt', {
      credits: -1,
      armor: 1,
      renown: 1,
    }),
    choice('Refuse', {}),
  ),
  unknown(
    'echo',
    'The Echo of a Dead World',
    "A brief rupture lets you hear a city's last moments before its destruction. The voice on the other side asks you to remember its name.",
    choice('Preserve its testimony', { morality: 1, renown: 1 }),
    choice('Extract its remaining energy', { morality: -1, armor: 2 }),
  ),
]

const patrolIds = [
  'stray-blade',
  'museum',
  'foundry',
  'docks',
  'arena',
  'roof',
  'broadcast',
  'garden',
  'hospital',
  'dormitory',
  'scholarship',
  'flood',
  'bloom',
  'statue',
  'chandelier',
  'workshop',
  'arcade',
  'ethics',
  'infirmary',
  'monorail',
  'skybridge',
  'skyport',
  'tram',
  'bazaar',
]

export const SF_PATROL_DECK: readonly SfEncounter[] = patrolIds.map((id) => {
  const card = SF_QUEST_DECK.find((entry) => entry.id === id)
  if (!card) throw new Error('Missing patrol source: ' + id)
  return {
    id: card.id,
    title: card.title,
    text: card.text,
    art: card.art,
    choices: [
      choice(card.heroic, { morality: 1, renown: card.renown }),
      choice(card.ruthless, { morality: -1, renown: card.renown, credits: 2 }),
    ],
  }
})

export interface SfGadget {
  id: string
  title: string
  text: string
  ability: string
  redemption: 1 | 2
}

function gadget(
  id: string,
  title: string,
  text: string,
  ability: string,
  redemption: 1 | 2 = 1,
): SfGadget {
  return { id: 'gadget-' + id, title, text, ability, redemption }
}

// Ability text is the workshop proposal, not an executable ability promise.
// This slice implements acquisition and once-only Armor redemption.
export const SF_GADGET_DECK: readonly SfGadget[] = [
  gadget(
    'rescue-harness',
    'Rescue Harness',
    'A battered aerial rescue harness.',
    'Win a declared Night Patrol to gain Armor.',
  ),
  gadget(
    'telemetry-visor',
    'Telemetry Visor',
    'An experimental visor that plots moving bodies.',
    'Privately inspect the next Night Patrol encounter.',
  ),
  gadget(
    'emergency-battery',
    'Emergency Battery',
    'A reserve cell with one extraordinary burst.',
    'Boost showdown strength at a declared activity.',
  ),
  gadget(
    'dead-drop',
    'Dead Drop',
    'A concealed cache whose first owner is unknown.',
    'Recover an Action Token after a lost contest.',
  ),
  gadget(
    'field-medic',
    'Field Medic Drone',
    'An old rescue drone still following people.',
    'Refund spent Armor after a lost contest.',
  ),
  gadget(
    'dummy-camera',
    'Decoy Broadcast',
    'A rig that fabricates a second public appearance.',
    'Gain extra Renown for a declared successful activity.',
  ),
  gadget(
    'impact-recorder',
    'Impact Recorder',
    'A black box that preserves what happened.',
    'Gain extra Renown for actually clearing a villain threat.',
  ),
  gadget(
    'climbing-line',
    'Magnetic Climbing Line',
    'A retracting rescue line that anchors to steel.',
    'Reroll a low Clash die in Night Patrol.',
  ),
  gadget(
    'press-pass',
    'Press Credential',
    'Legitimate access behind the press conference.',
    'Reveal an additional eligible networking NPC.',
  ),
  gadget(
    'locked-case',
    'Locked Evidence Case',
    'A portable safe with an audit trail.',
    'Protect an applicable power modifier from cancellation.',
    2,
  ),
  gadget(
    'spare-parts',
    'Spare Parts',
    'Components from a machine that never quite worked.',
    'Draw two gadgets on a successful research reward and keep one.',
    2,
  ),
  gadget(
    'backup-suit',
    'Backup Suit',
    'A costume remade with mismatched armor.',
    'Recover Armor after spending it in contests.',
    2,
  ),
]

export type SfRewardFamily = 'unknown' | 'patrol' | 'gear'
export interface SfRewardOffer {
  family: SfRewardFamily
  card: string
}
export interface SfRewardPile {
  draw: string[]
  discard: string[]
}
export type SfPreviewFamily = 'unknown' | 'patrol' | 'lastCall'

export interface SfContentState {
  piles: Record<SfRewardFamily, SfRewardPile>
  offers: Record<string, SfRewardOffer>
  inventory: string[][]
  previews: Partial<Record<SfPreviewFamily, string>>[]
}

export function sfShuffleContent(ids: readonly string[], random: () => number) {
  const next = [...ids]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    const held = next[i]!
    next[i] = next[j]!
    next[j] = held
  }
  return next
}

export function sfNewContentState(
  seats: number,
  random: () => number,
): SfContentState {
  const pile = (cards: readonly { id: string }[]): SfRewardPile => ({
    draw: sfShuffleContent(
      cards.map((card) => card.id),
      random,
    ),
    discard: [],
  })
  return {
    piles: {
      unknown: pile(SF_UNKNOWN_DECK),
      patrol: pile(SF_PATROL_DECK),
      gear: pile(SF_GADGET_DECK),
    },
    offers: {},
    inventory: Array.from({ length: seats }, () => []),
    previews: Array.from({ length: seats }, () => ({})),
  }
}

export function sfPeekContent(
  pile: SfRewardPile,
  random: () => number,
): string | null {
  if (!pile.draw.length && pile.discard.length) {
    pile.draw = sfShuffleContent(pile.discard, random)
    pile.discard = []
  }
  return pile.draw[0] ?? null
}

export function sfOfferContent(
  state: SfContentState,
  rewardId: string,
  family: SfRewardFamily,
  random: () => number,
): SfRewardOffer | null {
  if (state.offers[rewardId]) return state.offers[rewardId]!
  const pile = state.piles[family]
  if (!sfPeekContent(pile, random)) return null
  const offer = { family, card: pile.draw.shift()! }
  state.offers[rewardId] = offer
  if (family !== 'gear')
    for (const preview of state.previews)
      Reflect.deleteProperty(preview, family)
  return offer
}

export function sfReleaseContent(
  state: SfContentState,
  rewardId: string,
  keepFor?: number,
) {
  const offer = state.offers[rewardId]
  if (!offer) return
  if (keepFor !== undefined && offer.family === 'gear')
    state.inventory[keepFor]!.push(offer.card)
  else state.piles[offer.family].discard.push(offer.card)
  Reflect.deleteProperty(state.offers, rewardId)
}

export function sfEncounterCard(family: 'unknown' | 'patrol', id: string) {
  return (family === 'unknown' ? SF_UNKNOWN_DECK : SF_PATROL_DECK).find(
    (card) => card.id === id,
  )
}
