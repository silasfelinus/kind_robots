// /utils/slimeCity/radio/voices.ts
//
// Voice cards: the radio's answer to a character LoRA. Each recurring speaker
// pins one provider voice plus standing acting instructions, so every segment
// that casts them sounds like the same person. A script line may add its own
// direction on top of the card.

export const RADIO_TTS_VOICES = [
  'alloy',
  'ash',
  'ballad',
  'coral',
  'echo',
  'fable',
  'nova',
  'onyx',
  'sage',
  'shimmer',
  'verse',
  'marin',
  'cedar',
] as const
export type RadioTtsVoice = (typeof RADIO_TTS_VOICES)[number]

export type RadioVoiceCard = {
  id: string
  name: string
  role: string
  crew: string | null
  voice: RadioTtsVoice
  instructions: string
}

export const RADIO_VOICES: RadioVoiceCard[] = [
  {
    id: 'mother-static',
    name: 'Mother Static',
    role: 'KSLM overnight DJ, the voice between songs',
    crew: null,
    voice: 'sage',
    instructions:
      'A late-night pirate radio DJ in a neon megacity. Low, smoky, unhurried and intimate, as if leaning right into the microphone at 3 a.m. Calm about horrifying things. Dry humor, long pauses, a little conspiratorial.',
  },
  {
    id: 'rex-ransom',
    name: 'Rex Ransom',
    role: 'Anchor, Slime City News at the Top of the Hour',
    crew: null,
    voice: 'onyx',
    instructions:
      'A square-jawed 1950s newsreel anchor. Booming, crisp, authoritative cadence, every sentence delivered like breaking news. Never reacts emotionally to absurd or terrible facts.',
  },
  {
    id: 'dee-dee-dumpster',
    name: 'Dee Dee Dumpster',
    role: 'Field reporter, always live, always in danger',
    crew: null,
    voice: 'nova',
    instructions:
      'An eager, breathless young field reporter shouting over chaos, slightly out of breath, trying very hard to stay professional while things go wrong around her.',
  },
  {
    id: 'saint-kaboom',
    name: 'Saint Kaboom',
    role: 'Ringmaster of ANARKISS and host of Big Top Pirate FM',
    crew: 'riot',
    voice: 'alloy',
    instructions:
      'A theatrical, gender-fluid glam ringmaster emcee (she/they). Grand, velvety, delighted by danger, rolling the R sounds, building every sentence toward a punchline or an explosion. Camp, warm and a little unhinged.',
  },
  {
    id: 'queen-pin',
    name: 'Queen Safety Pin',
    role: 'Frontwoman of Queen Pin & the Bloodfairies',
    crew: 'bloodfairies',
    voice: 'coral',
    instructions:
      'A punk rock frontwoman with a raspy, confident voice. Tough, funny, fast-talking, union-organizer energy. Sounds like she just finished a loud gig and loves her fans.',
  },
  {
    id: 'auditor-gilt',
    name: 'Auditor Prime Gilt',
    role: 'Collections chief of the Meat Exchange, voice of its sponsored hour',
    crew: 'exchange',
    voice: 'fable',
    instructions:
      'A cold, reverent high priest who is also a banker. Soft, precise, chilling politeness, every word weighed like a coin. Sounds like a sermon whispered in a candlelit vault.',
  },
  {
    id: 'drain-oracle',
    name: 'The Drain Oracle',
    role: 'Spymaster of Undertow Intelligence, public service voice',
    crew: 'undertow',
    voice: 'ballad',
    instructions:
      'A slow, damp, ancient frog seer. Deep, deliberate, slightly croaking, with long knowing pauses. Speaks as if already aware of everything the listener did today.',
  },
  {
    id: 'sister-sump',
    name: 'Sister Sump',
    role: 'Keeper of the Undertow microphones',
    crew: 'undertow',
    voice: 'shimmer',
    instructions:
      'A sweet, soft-spoken surveillance nun, gentle like a kindergarten teacher, which makes the creepy things she says creepier. Whispery and kind.',
  },
  {
    id: 'calico-nine',
    name: 'Calico Nine',
    role: 'Host of Nine Lives Advice, the call-in hour',
    crew: 'catgirls',
    voice: 'marin',
    instructions:
      'A scarred, warm, unbothered catgirl matriarch who has died eight times. Husky, wry, maternal, occasionally purring or hissing. Gives blunt advice with total confidence.',
  },
  {
    id: 'forewoman-rivet',
    name: 'Forewoman Rivet',
    role: 'Strike boss of the Ironjaw line, Foundry Union Radio',
    crew: 'ironjaw',
    voice: 'shimmer',
    instructions:
      'A huge, gravel-voiced lizard union boss on a bullhorn. Loud, blunt, working-class, proud, short sentences, occasionally hissing an S. Speaks like every sentence is a picket chant.',
  },
  {
    id: 'gutterball',
    name: 'Grandmaster Gutterball',
    role: 'Keeper of the Grand Pit, Pitworks color commentator',
    crew: null,
    voice: 'echo',
    instructions:
      'An old undefeated arena champion turned sports commentator. Gravelly, excitable, nostalgic, prone to yelling and bragging about past fights.',
  },
  {
    id: 'announcer',
    name: 'The Masked Announcer',
    role: 'Voiceover for commercials and stolen billboards',
    crew: null,
    voice: 'cedar',
    instructions:
      'A slick, hyper-enthusiastic commercial announcer. Fast, booming, salesy, smiling the whole time. Rattles disclaimers at top speed when asked.',
  },
  {
    id: 'man-in-the-drain',
    name: 'The Man in the Drain',
    role: 'Anonymous caller who phones in from below the street',
    crew: null,
    voice: 'verse',
    instructions:
      'A calm, eerie, polite caller speaking very slowly, as if from the bottom of a well. Childlike wonder about disturbing things. Dreamlike and unsettling, never loud.',
  },
  {
    id: 'clockwork-grandmother',
    name: 'Clockwork Grandmother',
    role: 'Regular caller and retired mercenary',
    crew: null,
    voice: 'fable',
    instructions:
      'A sweet, elderly grandmother who is secretly a clockwork assassin. Chatty and warm, a little hard of hearing, talks about knitting and violence in the same tone.',
  },
  {
    id: 'discount-archangel',
    name: 'Discount Archangel',
    role: 'Spokesangel with a halo on clearance',
    crew: null,
    voice: 'ash',
    instructions:
      'A tired, celestial salesman. Heavenly, reverberant tone undercut by weary used-car-dealer desperation. Sighs a lot.',
  },
  {
    id: 'brine',
    name: 'Brine the Janitor',
    role: 'Needle Alley janitor and late-night philosopher',
    crew: 'bloodfairies',
    voice: 'cedar',
    instructions:
      'A slow, gentle, mopping-at-midnight janitor with a thick working-class accent. Philosophical, kind, deadpan, mumbles a little.',
  },
]

export const RADIO_VOICE_BY_ID: Record<string, RadioVoiceCard> =
  Object.fromEntries(RADIO_VOICES.map((card) => [card.id, card]))

export function voiceCard(id: string): RadioVoiceCard | null {
  return RADIO_VOICE_BY_ID[id] ?? null
}

export function lineInstructions(
  card: RadioVoiceCard,
  direction?: string,
): string {
  const parts = [card.instructions]
  if (direction) parts.push(`For this line: ${direction}`)
  parts.push(
    'Perform only the supplied line, in English, as a radio performance.',
  )
  return parts.join(' ')
}
