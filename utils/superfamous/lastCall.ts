import type { SfActivityOutcome } from './locations'

export type SfLastCallEffect =
  | 'flavor'
  | 'renown'
  | 'morality'
  | 'credit'
  | 'armor'
  | 'gear'
  | 'recruit'
  | 'lastCallPreview'
  | 'unknownPreview'
  | 'patrolPreview'
  | 'buyArmor'
  | 'donate'

export interface SfLastCallCard {
  id: string
  title: string
  text: string
  result: string
  effect: SfLastCallEffect
  optional: boolean
}

export const SF_LAST_CALL_DECK: readonly SfLastCallCard[] = [
  {
    id: 'last-call-ordinary-night',
    title: 'An Ordinary Night',
    text:
      'For once, the lights stay on, nobody crashes through a wall, and the person beside you wants to talk about their garden.',
    result: 'No extra mechanical effect. Enjoy the base armor recovery.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-empty-stool',
    title: 'The Empty Stool',
    text:
      "A regular who hasn't been seen in years has a reserved stool. The bartender refuses to clear it. Tonight, someone is sitting there.",
    result:
      'Listen to their story: gain 1 Renown for the tale they choose to share publicly; or simply leave them in peace. Neutral.',
    effect: 'renown',
    optional: true,
  },
  {
    id: 'last-call-pool-table',
    title: 'The Pool Table',
    text:
      'The table is perfectly level. The balls keep rolling uphill anyway. A patron bets they can make sense of it.',
    result:
      'Accept a friendly wager: spend 1 Credit for 1 additional Plot Armor, or decline. No extra check.',
    effect: 'buyArmor',
    optional: true,
  },
  {
    id: 'last-call-unmasked',
    title: 'Off the Clock',
    text:
      "You recognize a regular from a recent news report. Without the costume, they're just trying to have a quiet evening.",
    result:
      'Respect their anonymity: no extra reward; or ask permission to exchange contact details, reveal one eligible NPC and optionally recruit to an open compatible personal role. If none, no extra effect.',
    effect: 'recruit',
    optional: true,
  },
  {
    id: 'last-call-tab',
    title: 'Someone Paid Your Tab',
    text:
      'The bartender slides over a receipt with a familiar symbol drawn on it. Whoever paid left before you arrived.',
    result: 'Gain 1 Credit. No morality change or automatic relationship.',
    effect: 'credit',
    optional: false,
  },
  {
    id: 'last-call-confession',
    title: 'A Bad Night',
    text:
      "A stranger admits they are afraid of using their power again. They're not looking for advice so much as someone who understands.",
    result:
      'Stay and listen: +1 morality for offering support without exploiting them; or give them space: neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-broken-jukebox',
    title: 'The Jukebox',
    text:
      "An unfamiliar song plays. Half the room remembers hearing it at a funeral. The other half insists it hasn't been written.",
    result:
      'Peek at the next Last Call event privately; or leave the song alone. No hidden opposing bid information.',
    effect: 'lastCallPreview',
    optional: true,
  },
  {
    id: 'last-call-truce',
    title: 'House Rules',
    text:
      'Two patrons recognize each other as enemies. One takes a long breath, and they shake hands. Nobody here wants another fight tonight.',
    result: 'Gain 1 additional Plot Armor. No automatic hero/villain change.',
    effect: 'armor',
    optional: false,
  },
  {
    id: 'last-call-lost-property',
    title: 'Lost Property',
    text:
      'Behind the bar is a box of things left behind by people with impossible jobs. An unclaimed device hums when you touch it.',
    result:
      'Draw 1 gadget; if inventory full, apply ordinary gear overflow/redemption rule. No further draw from this event.',
    effect: 'gear',
    optional: false,
  },
  {
    id: 'last-call-autograph',
    title: 'A Quiet Fan',
    text:
      "A patron recognizes you and asks you to sign a napkin for someone who couldn't come tonight.",
    result: 'Sign: gain 1 Renown; decline: no extra effect, neutral.',
    effect: 'renown',
    optional: true,
  },
  {
    id: 'last-call-door',
    title: 'The Wrong Door',
    text:
      'The bathroom door opens onto a silent stretch of desert under an unfamiliar sky. The bartender tells you to use the other one.',
    result:
      'Take a look from the threshold: privately inspect next Explore the Unknown card; or close the door. No extra activity reward.',
    effect: 'unknownPreview',
    optional: true,
  },
  {
    id: 'last-call-argument',
    title: 'A Point of Principle',
    text:
      'Two regulars are arguing about whether a villain can do something good without becoming a hero. One of them asks what you think.',
    result:
      'Choose an answer for flavor only; no morality change for a declared opinion. Actual deeds determine alignment.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-retired',
    title: 'The Retired Villain',
    text:
      'A woman with enormous hands brings photographs of her grandchildren. In the corner of one photograph is a ruined city.',
    result: 'Listen to her story; flavor.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-coat',
    title: "Someone Else's Coat",
    text:
      'A coat on the rack whispers a warning when you reach for it. Its owner is asleep beneath the table.',
    result:
      'Wake its owner and return it: +1 morality; leave it alone: neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-anniversary',
    title: 'Anniversary',
    text:
      'A regular raises a glass to the day the world was supposed to end. Three people silently join in.',
    result: 'Join or sit quietly; flavor.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-small-hours',
    title: 'The Small Hours',
    text:
      "A patron has shrunk to the size of a house key and is having trouble getting the bartender's attention.",
    result: 'Help them order: +1 morality; otherwise neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-old-costume',
    title: 'The Old Costume',
    text:
      'A retired hero brings in old photographs. Their first costume is almost unrecognizable beside the person across from you.',
    result: 'Share their story with consent: +1 Renown; otherwise listen.',
    effect: 'renown',
    optional: true,
  },
  {
    id: 'last-call-unwanted-gift',
    title: 'An Unwanted Gift',
    text:
      'Someone received elaborate equipment from an admirer and has no idea what it does.',
    result: 'Accept if offered: draw one gadget; decline: neutral.',
    effect: 'gear',
    optional: true,
  },
  {
    id: 'last-call-no-reflection',
    title: 'No Reflection',
    text:
      'A regular studies the mirror. Everyone is visible except the person they came with.',
    result: 'Ask if they want company or respect their privacy; flavor.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-bad-review',
    title: 'The Bad Review',
    text:
      'A patron has spent the evening rereading a newspaper article about themselves. They cannot stop looking at the photograph.',
    result:
      'Help write a public response with consent: +1 Renown; otherwise listen.',
    effect: 'renown',
    optional: true,
  },
  {
    id: 'last-call-night-shift',
    title: 'The Night Shift',
    text:
      'An exhausted paramedic recognizes you and asks for help moving medical supplies out back.',
    result: 'Help: +1 morality; decline: neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-coins',
    title: 'Foreign Currency',
    text:
      'The bartender is sorting coins from countries that no longer exist. One is accepted by the till despite having no face.',
    result: 'Accept the offered change: +1 Credit.',
    effect: 'credit',
    optional: false,
  },
  {
    id: 'last-call-glass',
    title: 'A Glass of Water',
    text:
      'A patron whose skin is burning asks for ordinary water. They are embarrassed that something so simple has become difficult.',
    result: 'Bring it: +1 morality; or ask the bartender to help, neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-names',
    title: 'First Names',
    text:
      'Two people who used to fight in costume are introducing themselves by first names for the first time.',
    result:
      'Meet one eligible NPC; optional compatible recruitment; otherwise flavor.',
    effect: 'recruit',
    optional: true,
  },
  {
    id: 'last-call-pigeon',
    title: 'A Familiar Pigeon',
    text:
      'The same pigeon has sat outside the window for forty years. Tonight it brings a folded note.',
    result:
      'Read it: privately preview next Night Patrol card; decline: neutral.',
    effect: 'patrolPreview',
    optional: true,
  },
  {
    id: 'last-call-hands',
    title: 'Hands That Shake',
    text:
      'A regular whose power once leveled buildings struggles to assemble a tiny model ship.',
    result: 'Help: +1 Armor; otherwise neutral.',
    effect: 'armor',
    optional: true,
  },
  {
    id: 'last-call-birthday',
    title: 'The Birthday',
    text:
      'Someone made a cake for a patron uncertain how old they are. The candles keep changing in number.',
    result: 'Join the celebration: +1 Armor.',
    effect: 'armor',
    optional: false,
  },
  {
    id: 'last-call-empty-pockets',
    title: 'Empty Pockets',
    text:
      'A regular left their wallet in a universe that no longer exists. The bartender already has their tab written down.',
    result: 'Offer 1 Credit if affordable: +1 morality; decline: neutral.',
    effect: 'donate',
    optional: true,
  },
  {
    id: 'last-call-weather',
    title: 'Weather Inside',
    text:
      'A small rainstorm follows a woman through the door. The bartender hands her a towel without looking up.',
    result: 'Offer a seat or keep yours; flavor.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-unfinished-letter',
    title: 'The Unfinished Letter',
    text:
      'A regular tries to write an apology to somebody they hurt. They have crossed out every version.',
    result: 'Help find the words: +1 morality; otherwise neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-ghost-tip',
    title: 'A Tip from the Dead',
    text:
      'A transparent man leaves a tip. The bartender waits until he has gone before picking up the coins.',
    result: 'Accept offered extra change: +1 Credit.',
    effect: 'credit',
    optional: false,
  },
  {
    id: 'last-call-old-argument',
    title: 'An Old Argument',
    text:
      'Two patrons have argued for twenty years about who saved the city that night. Both remember it differently.',
    result: 'Hear both accounts: privately preview next Last Call card.',
    effect: 'lastCallPreview',
    optional: true,
  },
  {
    id: 'last-call-borrowed-face',
    title: 'A Borrowed Face',
    text:
      'Someone wearing a familiar face explains that they sometimes need to remember what it feels like to be somebody else.',
    result: 'Talk if invited or respect privacy; flavor.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-frozen-clock',
    title: 'The Stopped Clock',
    text:
      'The wall clock stopped at a terrible moment years ago. Tonight the second hand moves once.',
    result: 'Listen: privately preview next Last Call card.',
    effect: 'lastCallPreview',
    optional: true,
  },
  {
    id: 'last-call-good-luck',
    title: 'Good Luck Tomorrow',
    text:
      "A stranger recognizes that you have been having a difficult time. They don't know why, and they don't ask.",
    result: 'Accept encouragement: +1 Armor.',
    effect: 'armor',
    optional: false,
  },
  {
    id: 'last-call-wrong-number',
    title: 'Wrong Number',
    text:
      'A payphone rings although its cable has been cut. Someone asks whether the bar still exists.',
    result: 'Answer: privately preview next Unknown card.',
    effect: 'unknownPreview',
    optional: true,
  },
  {
    id: 'last-call-rain-check',
    title: 'Rain Check',
    text:
      'An acquaintance asks to meet another evening, somewhere ordinary, where nobody knows either of you.',
    result:
      'Reveal one eligible NPC for optional compatible recruitment; otherwise flavor.',
    effect: 'recruit',
    optional: true,
  },
  {
    id: 'last-call-broken-stool',
    title: 'The Broken Stool',
    text:
      'A regular accidentally breaks their stool. They stare at the wreckage, mortified. The bartender sighs.',
    result: 'Help clean up: +1 morality; otherwise neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-unclaimed',
    title: 'Unclaimed Winnings',
    text:
      'An old game machine pays out tokens nobody recognizes. The bartender offers to exchange them.',
    result: 'Exchange for +1 Credit or keep as souvenir.',
    effect: 'credit',
    optional: true,
  },
  {
    id: 'last-call-night-window',
    title: 'The Night Window',
    text:
      'Through the back window the city looks as it did before the first superpowered person appeared. The street beyond is deserted.',
    result: 'Watch or return to the room; flavor.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-photo',
    title: 'The Photograph',
    text:
      'A photographer offers to publish a wonderful candid picture of you. Someone else is visible in the background.',
    result: "Publish only with everyone's consent: +1 Renown; decline: neutral.",
    effect: 'renown',
    optional: true,
  },
  {
    id: 'last-call-regular',
    title: 'The Regular Who Knows',
    text:
      'A regular greets you by a name you have never used here. They apologize when they realize their mistake.',
    result: 'Ask what they remember: privately preview next Night Patrol card.',
    effect: 'patrolPreview',
    optional: true,
  },
  {
    id: 'last-call-spare-key',
    title: 'The Spare Key',
    text:
      'The bartender offers a key to a locker containing ordinary things people need after a hard night.',
    result: 'Accept supplies: +1 Armor.',
    effect: 'armor',
    optional: false,
  },
  {
    id: 'last-call-goodbye',
    title: 'Saying Goodbye',
    text:
      'A regular is leaving the city and has come to say goodbye to the few people who know what they really look like.',
    result: 'See them off; flavor, no forced role change.',
    effect: 'flavor',
    optional: false,
  },
  {
    id: 'last-call-open-mic',
    title: 'Open Mic',
    text:
      'Someone who can alter the atmosphere with their voice reads a poem so quietly everyone leans in.',
    result: 'Participate if invited: +1 Renown; otherwise listen.',
    effect: 'renown',
    optional: true,
  },
  {
    id: 'last-call-second-chance',
    title: 'A Second Chance',
    text:
      'A patron is ashamed of a recent choice. Another person offers them a chance to make it right.',
    result: 'Assist without claiming credit: +1 morality; decline: neutral.',
    effect: 'morality',
    optional: true,
  },
  {
    id: 'last-call-last-train',
    title: 'The Last Train',
    text:
      'A regular needs to catch the last train home, but their boots are floating several feet above the floor.',
    result: 'Help them get their bearings: +1 Armor; otherwise neutral.',
    effect: 'armor',
    optional: true,
  },
  {
    id: 'last-call-closing',
    title: 'After Closing',
    text:
      'The chairs are upside down. A few regulars remain because the bartender knows none of them is quite ready to go home.',
    result: 'Stay or leave; flavor.',
    effect: 'flavor',
    optional: false,
  },
]

export interface SfLastCallSeat {
  armor: number
  credits: number
  renown: number
  morality: number
}

export interface SfLastCallVisit {
  seat: number
  card: string
}

export interface SfLastCallState {
  deck: string[]
  discard: string[]
  pending: SfLastCallVisit[]
  round: number
}

export type SfLastCallRequest =
  | 'gear'
  | 'recruit'
  | 'lastCallPreview'
  | 'unknownPreview'
  | 'patrolPreview'

export interface SfLastCallResolution {
  card: string
  accepted: boolean
  request: SfLastCallRequest | null
}

export function sfLastCallCard(id: string): SfLastCallCard {
  const card = SF_LAST_CALL_DECK.find((entry) => entry.id === id)
  if (!card) throw new Error('Unknown Last Call event')
  return card
}

function shuffle(ids: readonly string[], random: () => number): string[] {
  const next = [...ids]
  for (let index = next.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1))
    const held = next[index]!
    next[index] = next[other]!
    next[other] = held
  }
  return next
}

export function sfNewLastCall(random: () => number): SfLastCallState {
  return {
    deck: shuffle(
      SF_LAST_CALL_DECK.map((card) => card.id),
      random,
    ),
    discard: [],
    pending: [],
    round: 0,
  }
}

export function sfLastCallVisits(
  state: SfLastCallState,
  round: number,
  outcome: Readonly<SfActivityOutcome>,
  seats: SfLastCallSeat[],
  random: () => number,
): SfLastCallVisit[] {
  if (
    outcome.id !== 'last-call' ||
    !Number.isInteger(round) ||
    round <= state.round ||
    state.pending.length
  )
    throw new Error('Invalid Last Call round')
  const grants = outcome.grants.filter(
    (grant) => grant.ordinary && grant.draw === 'last-call',
  )
  if (
    new Set(grants.map((grant) => grant.seat)).size !== grants.length ||
    grants.some((grant) => !seats[grant.seat]) ||
    state.deck.length + state.discard.length < grants.length
  )
    throw new Error('Invalid Last Call grants')
  const visits: SfLastCallVisit[] = []
  for (const grant of grants) {
    if (!state.deck.length) {
      state.deck = shuffle(state.discard, random)
      state.discard = []
    }
    const card = state.deck.shift()!
    seats[grant.seat]!.armor += grant.armor
    visits.push({ seat: grant.seat, card })
  }
  state.round = round
  state.pending = visits
  return visits.map((visit) => ({ ...visit }))
}

export function sfResolveLastCall(
  state: SfLastCallState,
  seats: SfLastCallSeat[],
  seatIndex: number,
  id: string,
  accepted: boolean,
): SfLastCallResolution | null {
  const index = state.pending.findIndex(
    (visit) => visit.seat === seatIndex && visit.card === id,
  )
  const seat = seats[seatIndex]
  if (index < 0 || !seat) return null
  const card = sfLastCallCard(id)
  if (!accepted && !card.optional) return null
  let request: SfLastCallRequest | null = null
  if (accepted) {
    switch (card.effect) {
      case 'buyArmor':
      case 'donate':
        if (seat.credits < 1) return null
        seat.credits -= 1
        if (card.effect === 'buyArmor') seat.armor += 1
        else seat.morality = Math.min(5, seat.morality + 1)
        break
      case 'renown':
        seat.renown += 1
        break
      case 'morality':
        seat.morality = Math.min(5, seat.morality + 1)
        break
      case 'credit':
        seat.credits += 1
        break
      case 'armor':
        seat.armor += 1
        break
      case 'gear':
      case 'recruit':
      case 'lastCallPreview':
      case 'unknownPreview':
      case 'patrolPreview':
        request = card.effect
        break
      case 'flavor':
        break
    }
  }
  state.pending.splice(index, 1)
  state.discard.push(id)
  return { card: id, accepted, request }
}
