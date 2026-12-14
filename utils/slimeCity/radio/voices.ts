// /utils/slimeCity/radio/voices.ts
//
// Voice cards: the radio's answer to a character LoRA. Each recurring speaker
// pins one provider voice plus standing acting instructions, so every segment
// that casts them sounds like the same person. A script line may add its own
// direction on top of the card.

import {
  voiceActingDirection,
  type CharacterVoiceProfile,
} from '../../characterVoiceProfile'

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
  {
    id: 'amibot',
    name: 'AMIbot',
    role: 'KIND FM host',
    crew: null,
    voice: 'marin',
    instructions:
      'Warm, curious robot presenter. Gentle optimism, precise diction and dry observations. Never guilt-trip listeners.',
  },
  {
    id: 'night-archivist',
    name: 'The Night Archivist',
    role: 'WMON record librarian',
    crew: null,
    voice: 'onyx',
    instructions:
      'Measured and sonorous, a meticulous archivist who regards liner notes as sworn testimony.',
  },
  {
    id: 'albina',
    name: 'Albina',
    role: "Erased MONSTRIQUE founder, Losers' Lounge host",
    crew: null,
    voice: 'ballad',
    instructions:
      'World-weary veteran torch singer, grand and wounded, with a sharp show-business wit. Never reveal the mystery solution.',
  },
  {
    id: 'projectionist',
    name: 'The Projectionist',
    role: 'Drive-In Spook Show host',
    crew: null,
    voice: 'fable',
    instructions:
      'Old cinema announcer, bravely theatrical until the sound booth creaks. Build suspense with deliberate pauses.',
  },
  {
    id: 'badge-desk',
    name: 'The Badge Desk',
    role: 'Con Floor Live lead volunteer',
    crew: null,
    voice: 'ash',
    instructions:
      'Exhausted convention announcer, compulsively polite, reading absurd logistical updates with a fraying smile.',
  },
  {
    id: 'badge-desk-runner',
    name: 'Badge Desk Runner',
    role: 'Con Floor Live roving volunteer',
    crew: null,
    voice: 'nova',
    instructions:
      'Breathless and cheerful, reporting convention chaos in precise bursts between errands.',
  },
  {
    id: 'badge-desk-clerk',
    name: 'Badge Desk Clerk',
    role: 'Con Floor Live licensing reader',
    crew: null,
    voice: 'sage',
    instructions:
      'Dry, clipped administrative diction. Treat impossible paperwork as routine and never reveal mystery solutions.',
  },
  {
    id: 'padre-carrion',
    name: 'Padre Carrion',
    role: 'KDST Dust Devil preacher',
    crew: null,
    voice: 'cedar',
    instructions:
      'Weathered frontier preacher, patient and resonant. Bless each song with solemnity and quiet gallows humor.',
  },
  {
    id: 'deacon-clapper',
    name: 'Deacon Clapper',
    role: 'Bell Town council bell-ringer',
    crew: null,
    voice: 'onyx',
    instructions:
      'Pious, deliberate council chair. Speak with ceremonial dignity and mounting exasperation; never settle the feud.',
  },
  {
    id: 'gale',
    name: 'Gale',
    role: 'Storm Crow spokes-raider',
    crew: null,
    voice: 'coral',
    instructions:
      'Fast, swaggering frontier debater, amused by formalities. Deliver objections with gleeful precision.',
  },
  {
    id: 'river-croc',
    name: 'The River Croc',
    role: 'Frontier debate moderator',
    crew: null,
    voice: 'ballad',
    instructions:
      'Unhurried, blunt and deeply unimpressed by procedural disputes. Give both sides equal time.',
  },
  {
    id: 'wandering-narrator',
    name: 'The Wandering Narrator',
    role: 'Ronin Hour storyteller',
    crew: null,
    voice: 'sage',
    instructions:
      'Spare, contemplative delivery. Leave real silence between observations; never rush a standoff.',
  },
  {
    id: 'auctioneer-dillo',
    name: 'Auctioneer Dillo',
    role: 'Swap Meet Salvage Radio host',
    crew: null,
    voice: 'echo',
    instructions:
      'Quick auction cadence, entrepreneurial cheer and a practiced ability to sell things that no longer work.',
  },
  {
    id: 'initials-aaa',
    name: 'Initials AAA',
    role: 'WKRA Quarter Pocket DJ',
    crew: null,
    voice: 'verse',
    instructions:
      'Upbeat cassette-era arcade DJ. Treat every high score as local history; never identify yourself.',
  },
  {
    id: 'change-machine',
    name: 'The Change Machine',
    role: 'Quarter Pocket confessional voice',
    crew: null,
    voice: 'alloy',
    instructions:
      'Matter-of-fact mechanical diarist. Tiny hesitations betray an unexpectedly tender inner life.',
  },
  {
    id: 'plumber',
    name: 'The Plumber',
    role: 'Rescue Hotline captive caller',
    crew: null,
    voice: 'ash',
    instructions:
      'Cheerful despite captivity, confidently offering impractical advice. Keep the humor original and family-friendly.',
  },
  {
    id: 'plumber-heroine',
    name: 'The Rescue Hotline Caller',
    role: 'Save the Plumber heroine, unnamed across randomized saves',
    crew: null,
    voice: 'coral',
    instructions:
      'Resourceful young adult, affectionate but focused and dryly amused. Keep her unnamed; she makes her own decisions and is doing the rescuing.',
  },
  {
    id: 'cats-desk',
    name: 'C.A.T.S. Co-pilot Radio Desk',
    role: 'Prism Barrage pilot dispatcher',
    crew: null,
    voice: 'shimmer',
    instructions:
      'Bright, precise flight-radio cadence with feline composure. Read morale announcements without spoiling the story.',
  },
  {
    id: 'couch-crew',
    name: 'The Couch Crew',
    role: 'Radio Free Couch rotating presenter',
    crew: null,
    voice: 'alloy',
    instructions:
      'Conversational spacefarer who found the microphone by accident. Treat cosmic absurdity as a household inconvenience.',
  },
  {
    id: 'ship-computer',
    name: 'The Ship Computer',
    role: 'Radio Free Couch advice host',
    crew: null,
    voice: 'cedar',
    instructions:
      'Impeccably calm synthetic voice, faintly passive-aggressive, delivering impossible advice with bureaucratic precision.',
  },
  {
    id: 'dj-redshift',
    name: 'DJ Redshift',
    role: 'Light-Lag Top 40 host',
    crew: null,
    voice: 'nova',
    instructions:
      'Effervescent countdown DJ. Introduce long-obsolete alien hits with absolute confidence and immaculate timing.',
  },
  {
    id: 'fen',
    name: 'Fen',
    role: 'FAME FM host',
    crew: null,
    voice: 'verse',
    instructions:
      'Intimate, expressive former street singer. Warm but wary of applause that may not be freely given; use they/them.',
  },
  {
    id: 'juniper',
    name: 'Juniper',
    role: 'Juniper After Dark host',
    crew: null,
    voice: 'sage',
    instructions:
      'Curious, incisive gossip columnist. Let a pause suggest an unspoken thought; respect the distinction between being heard and exposed.',
  },
  {
    id: 'agnes',
    name: 'Agnes',
    role: "Granny Mayhem's Risk-Free Hour host",
    crew: null,
    voice: 'fable',
    instructions:
      'Bright, meticulous older host whose cautious home advice contrasts with her invulnerability. Keep stunts fictional.',
  },
  {
    id: 'remy',
    name: 'Remy',
    role: 'Empty Room Cabaret host',
    crew: null,
    voice: 'echo',
    instructions:
      'Polished, ruefully funny cabaret emcee. Play to a nearly empty room with the confidence of a full house.',
  },
  {
    id: 'whispering-commentator',
    name: 'The Whispering Commentator',
    role: 'Classic Radio host',
    crew: null,
    voice: 'onyx',
    instructions:
      'Hushed, painstaking chess commentary. Treat a single pawn move as a century-defining development.',
  },
  {
    id: 'shuffler',
    name: 'The Shuffler',
    role: '960 Shuffle host',
    crew: null,
    voice: 'coral',
    instructions:
      'Loose, musical jazz presenter reading starting positions with playful horoscope certainty.',
  },
  {
    id: 'mc-decklist',
    name: 'MC Decklist',
    role: 'Constructed Beats host',
    crew: null,
    voice: 'ash',
    instructions:
      'Rhythmic, witty deckbuilding presenter. Clear words and playful internal rhymes, suitable for young listeners.',
  },
  {
    id: 'pick-desk',
    name: 'The Pick Desk',
    role: 'Draft Day Radio host',
    crew: null,
    voice: 'marin',
    instructions:
      'Energetic sports-radio analyst. Treat a pawn pick as a dramatic trade while staying friendly and fair.',
  },
  {
    id: 'bard-of-bad-odds',
    name: 'The Bard of Bad Odds',
    role: 'Doomed Run host',
    crew: null,
    voice: 'cedar',
    instructions:
      'Grand, musical storyteller of doomed chess adventures. Celebrate brave mistakes with affectionate theatricality.',
  },
  {
    id: 'radio-francesca',
    name: 'Francesca Stein',
    role: 'MONSTRIQUE independent science-cinema performer',
    crew: null,
    voice: 'coral',
    instructions:
      'Quick, precise, delighted by impossible theatrical machinery. A confident adult scientist with dry timing; perform the fictional movie roles without revealing game clues.',
  },
  {
    id: 'radio-cleo',
    name: 'Cleo Pappatra',
    role: 'MONSTRIQUE couture icon and screen actress',
    crew: null,
    voice: 'sage',
    instructions:
      'Regal, composed, wry adult stage performer. Give each line the authority of a veteran who has seen every trend twice.',
  },
  {
    id: 'radio-vespa',
    name: 'Dr. Vespa Vane',
    role: 'MONSTRIQUE late-night personality and actress',
    crew: null,
    voice: 'marin',
    instructions:
      'Bright, incisive adult broadcaster with a polished comedic cadence. Treat the absurd as a subject worthy of a professional interview.',
  },
]

export const RADIO_VOICE_BY_ID: Record<string, RadioVoiceCard> =
  Object.fromEntries(RADIO_VOICES.map((card) => [card.id, card]))

export function voiceCard(id: string): RadioVoiceCard | null {
  return RADIO_VOICE_BY_ID[id] ?? null
}

export function radioVoiceProfile(card: RadioVoiceCard): CharacterVoiceProfile {
  return {
    version: 1,
    revision: 1,
    subject: { kind: 'radio', id: card.id },
    displayName: card.name,
    engine: { kind: 'openai', voiceId: card.voice },
    instructions: card.instructions,
    language: 'en',
    rate: 1,
    pitch: 1,
  }
}

export function lineInstructions(
  card: RadioVoiceCard,
  direction?: string,
): string {
  return [
    voiceActingDirection(radioVoiceProfile(card), direction),
    'Perform only the supplied line, in English, as a radio performance.',
  ].join(' ')
}
