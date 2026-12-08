// /utils/kindRadio/stations.ts
//
// Kind Radio (conductor kind-radio): the site-wide radio dial. Each major game
// family owns a few stations; a page's family decides which station the dial
// starts on. Generated stations play finished entries from the radio studio
// (SlimeRadioEntry rows keyed by station id); embed stations play a web
// service's own player. Slime City's six stations keep their original ids.

export type KindRadioSource = 'generated' | 'spotify'

export type KindRadioFamily = {
  id: string
  name: string
  defaultStation: string
  routes: string[]
  blurb: string
}

export type KindRadioStation = {
  id: string
  family: string
  dial: string
  name: string
  host: string
  tagline: string
  sound: string
  source: KindRadioSource
  spotifyPlaylist?: string
}

export const KIND_RADIO_SPOTIFY_PLAYLIST = '4Y6iPSlNSUcaDG9sTOXyhJ'

export const KIND_RADIO_FAMILIES: KindRadioFamily[] = [
  {
    id: 'house',
    name: 'Kind Robots',
    defaultStation: 'kind-fm',
    routes: [],
    blurb: 'The house stations, for every page without a radio of its own.',
  },
  {
    id: 'slime-city',
    name: 'Slime City',
    defaultStation: 'kslm',
    routes: ['/play/slime-city', '/admin/slime-city'],
    blurb: 'Six crew stations broadcasting from the gutter up.',
  },
  {
    id: 'monstrique',
    name: 'MONSTRIQUE',
    defaultStation: 'monstrique-decades',
    routes: ['/play/monstrique', '/admin/monstrique', '/admin/monstress'],
    blurb:
      'Seven decades of a monster-girl pop empire, and everyone it erased.',
  },
  {
    id: 'zuzu',
    name: 'Zuzu Frontier',
    defaultStation: 'kdst-dust-devil',
    routes: [
      '/play/zuzu',
      '/admin/zuzu',
      '/admin/worlds/zuzu',
      '/play/arcade?game=zuzu-ghost-trail',
    ],
    blurb: 'Weird West wasteland radio for every Zuzu game.',
  },
  {
    id: 'arcade',
    name: 'Kind Arcade',
    defaultStation: 'quarter-pocket',
    routes: ['/play/arcade', '/admin/arcade'],
    blurb: 'A 1985 arcade and a roll of quarters.',
  },
  {
    id: 'save-the-plumber',
    name: 'Save the Plumber',
    defaultStation: 'clog-radio',
    routes: ['/play/save-the-plumber', '/admin/save-the-plumber'],
    blurb: 'Eight worlds, one kidnapped plumber, zero patience.',
  },
  {
    id: 'space-princess',
    name: 'Rainbow Space Princess',
    defaultStation: 'prism-barrage',
    routes: [
      '/play/rainbow-bullet-hell-space-princess',
      '/admin/rainbow-bullet-hell-space-princess',
    ],
    blurb: 'Pastel bullet-hell radio from the Motherland fleet.',
  },
  {
    id: 'space-couch',
    name: 'Space Couch',
    defaultStation: 'radio-free-couch',
    routes: ['/play/game-of-captains', '/admin/game-of-captains'],
    blurb: 'Intergalactic radio from the far end of the dial.',
  },
  {
    id: 'superfamous',
    name: 'Superfamous',
    defaultStation: 'fame-fm',
    routes: ['/play/superfamous', '/admin/superfamous'],
    blurb: 'Hero radio hosted by the Superfamous roster.',
  },
  {
    id: 'checkmate-chaos',
    name: 'Checkmate Chaos',
    defaultStation: 'chaos-classic',
    routes: ['/admin/checkmate-chaos', '/checkmate-chaos-invite'],
    blurb: 'One station for every way to play.',
  },
]

export const KIND_RADIO_STATIONS: KindRadioStation[] = [
  {
    id: 'kind-fm',
    family: 'house',
    dial: '88.8 FM',
    name: 'KIND FM',
    host: 'AMIbot',
    tagline: 'Weird, warm and mosquito-free.',
    sound:
      'The house station: robot soul, bedroom electro and lo-fi daydreams, hosted by AMIbot between bed-net PSAs, creativity weather and listener prompts.',
    source: 'generated',
  },
  {
    id: 'kind-spotify',
    family: 'house',
    dial: 'Spotify',
    name: 'Kind Robots on Spotify',
    host: 'The Kind Robots playlist',
    tagline: 'Our playlist, on the service you already use.',
    sound: 'The Kind Robots Spotify playlist in the Spotify player.',
    source: 'spotify',
    spotifyPlaylist: KIND_RADIO_SPOTIFY_PLAYLIST,
  },
  {
    id: 'kslm',
    family: 'slime-city',
    dial: '66.6 FM',
    name: 'KSLM The Ooze',
    host: 'Mother Static',
    tagline: 'Rock and roll from the bottom of the gutter.',
    sound:
      'The city-wide rock station: Bloodfairy singles, crew anthems, news at the top of the hour.',
    source: 'generated',
  },
  {
    id: 'big-top',
    family: 'slime-city',
    dial: '101.1 pirate',
    name: 'Big Top Pirate FM',
    host: 'Saint Kaboom',
    tagline: 'Unlicensed, uninsured, unforgettable.',
    sound:
      'ANARKISS broadcasting from inside the tent: the full soundtrack of the rock opera The Beautiful Catastrophe.',
    source: 'generated',
  },
  {
    id: 'the-ledger',
    family: 'slime-city',
    dial: '1313 AM',
    name: 'WMEAT The Ledger',
    host: 'Auditor Prime Gilt',
    tagline: 'The contract is older than the city. So is the playlist.',
    sound:
      'Industrial hymns, candlelit dirges, Meat futures and sponsored sermons.',
    source: 'generated',
  },
  {
    id: 'dead-air',
    family: 'slime-city',
    dial: '0.0',
    name: 'Undertow Frequency',
    host: 'Sister Sump',
    tagline: 'We already heard you.',
    sound:
      'A numbers station with feelings: emo, darkwave and public service announcements from the sewer.',
    source: 'generated',
  },
  {
    id: 'union-radio',
    family: 'slime-city',
    dial: '99 FM',
    name: 'Foundry Union Radio',
    host: 'Forewoman Rivet',
    tagline: 'Escaped. Mutated. On the air.',
    sound:
      'Shift-change rap rock and grunge, broadcast from the foundry floor.',
    source: 'generated',
  },
  {
    id: 'purr-fm',
    family: 'slime-city',
    dial: '9.9 FM',
    name: 'Purr FM',
    host: 'Calico Nine',
    tagline: 'Nine lives. Zero patents. All requests.',
    sound:
      'Chimera Heights pop punk, new wave and the Nine Lives Advice call-in hour.',
    source: 'generated',
  },
  {
    id: 'monstrique-decades',
    family: 'monstrique',
    dial: '1964 AM',
    name: 'WMON Seven Decades of Screams',
    host: 'The Night Archivist',
    tagline: 'Every era. Every line-up. Every lawsuit.',
    sound:
      'The franchise discography, one decade an hour: Beach Hex surf harmonies, Velvet Crypt glam, Night Creatures synth arena pop, Silver Bite grunge, Back From the Grave goth opera, Blood Moon idol pop and the Six Decades legacy tour.',
    source: 'generated',
  },
  {
    id: 'monstrique-losers-lounge',
    family: 'monstrique',
    dial: '13 FM',
    name: "The Losers' Lounge",
    host: 'Albina',
    tagline: 'Songs by the girls the sleeve forgot.',
    sound:
      'The erased catalog: torch songs from the 1963 roadshow, mad-science novelty records, bayou film scores, slime noise-pop and Pack garage demos, introduced from a hot tub that is never quite warm.',
    source: 'generated',
  },
  {
    id: 'monstrique-drive-in',
    family: 'monstrique',
    dial: '35mm',
    name: 'Drive-In Spook Show',
    host: 'The Projectionist',
    tagline: 'Honk if you are already dead.',
    sound:
      'Old-time radio horror serials starring the monster girls, trailers for franchise films that were never finished and concession-stand jingles.',
    source: 'generated',
  },
  {
    id: 'monstrique-con-floor',
    family: 'monstrique',
    dial: 'Hall C',
    name: 'Con Floor Live',
    host: 'The Badge Desk',
    tagline: 'Panels, line gossip and legal notices.',
    sound:
      'Convention talk radio: panel recordings, autograph-line gossip, cosplay contest play-by-play and fans phoning in to fight about which line-up is canon.',
    source: 'generated',
  },
  {
    id: 'kdst-dust-devil',
    family: 'zuzu',
    dial: '1180 AM',
    name: 'KDST Dust Devil',
    host: 'Padre Carrion',
    tagline: 'Water is scarce. Reverb is free.',
    sound:
      'Weird West wasteland radio: spaghetti-western trumpets, whistling, fuzz surf and desert doom, hosted by a one-eyed vulture preacher.',
    source: 'generated',
  },
  {
    id: 'bell-town-vs-storm-crows',
    family: 'zuzu',
    dial: 'Podcast',
    name: 'Bell Town vs. the Storm Crows',
    host: 'Deacon Clapper and Gale',
    tagline: 'Two towns, one microphone, no truce.',
    sound:
      'The frontier podcast: a Bell Town council bell-ringer and a Storm Crow spokes-raider argue water rights, stolen clappers, toll roads and apology tours, with sponsor reads for wasteland goods.',
    source: 'generated',
  },
  {
    id: 'ronin-hour',
    family: 'zuzu',
    dial: '7 Samurai AM',
    name: 'The Ronin Hour',
    host: 'The Wandering Narrator',
    tagline: 'Draw slowly. Listen longer.',
    sound:
      'Shakuhachi, taiko and koto against twangy baritone guitar and harmonica; stand-off radio plays, haiku weather and silences held as long as they need to be.',
    source: 'generated',
  },
  {
    id: 'swap-meet-salvage',
    family: 'zuzu',
    dial: '55 FM',
    name: 'Swap Meet Salvage Radio',
    host: 'Auctioneer Dillo',
    tagline: 'Everything must go. Most of it already went.',
    sound:
      'Crooner records from before the fall, cheerful apocalypse jingles, bounty board readings and the daily hazard forecast.',
    source: 'generated',
  },
  {
    id: 'quarter-pocket',
    family: 'arcade',
    dial: '1985 FM',
    name: 'WKRA Quarter Pocket',
    host: 'Initials AAA',
    tagline: 'Insert coin. Stay till close.',
    sound:
      'Mall arcade radio: synth-pop, new wave and cassette chiptune, high-score announcements, the change machine confessional and the mall security blotter.',
    source: 'generated',
  },
  {
    id: 'attract-mode',
    family: 'arcade',
    dial: 'Cabinet 1',
    name: 'Attract Mode',
    host: 'No host, just cabinets',
    tagline: 'Instrumental, blinking, waiting for you.',
    sound:
      'Pure chiptune and FM synth themes for every cabinet in the hall, with almost no talking.',
    source: 'generated',
  },
  {
    id: 'clog-radio',
    family: 'save-the-plumber',
    dial: '1-1 FM',
    name: 'WCLG Clog Radio',
    host: 'The Plumber (calling from captivity)',
    tagline: 'Your hero is in another castle of hold music.',
    sound:
      'Platformer pop for each of the eight worlds and the Rescue Hotline, where the kidnapped plumber phones in terrible advice.',
    source: 'generated',
  },
  {
    id: 'prism-barrage',
    family: 'space-princess',
    dial: '7 Colors',
    name: 'Prism Barrage FM',
    host: 'C.A.T.S. Co-pilot Radio Desk',
    tagline: 'Dodge everything. Feel amazing.',
    sound:
      'Eurobeat, happy hardcore and sparkle trance for pilots, with Motherland morale broadcasts that sound more suspicious every week.',
    source: 'generated',
  },
  {
    id: 'radio-free-couch',
    family: 'space-couch',
    dial: 'End of the dial',
    name: 'Radio Free Couch',
    host: 'The Couch Crew',
    tagline: 'Broadcasting from a sofa between galaxies.',
    sound:
      'Improbable weather, the Bureaucracy of Everything serial, Ask the Ship Computer and lost-sock call-ins, hosted by whichever crew member found the microphone.',
    source: 'generated',
  },
  {
    id: 'light-lag-40',
    family: 'space-couch',
    dial: '40 ly',
    name: 'Light-Lag Top 40',
    host: 'DJ Redshift',
    tagline: 'The hits of a planet forty light-years away.',
    sound:
      'An alien pop countdown that is always forty years out of date, from a civilization that may have become a gas since.',
    source: 'generated',
  },
  {
    id: 'fame-fm',
    family: 'superfamous',
    dial: '100 Fame',
    name: 'FAME FM',
    host: 'Fen',
    tagline: 'If you are not on the air, are you even a hero?',
    sound:
      'Hero anthems and fame rankings, hosted by Fen, who used to sing outside the broadcasting tower for a hot meal.',
    source: 'generated',
  },
  {
    id: 'juniper-after-dark',
    family: 'superfamous',
    dial: 'Psy 6',
    name: 'Juniper After Dark',
    host: 'Juniper',
    tagline: 'She already knows what you were going to say.',
    sound:
      'Gossip call-in radio: the roster phones in and Juniper reads the words floating over their heads.',
    source: 'generated',
  },
  {
    id: 'granny-mayhem',
    family: 'superfamous',
    dial: 'Safe AM',
    name: "Granny Mayhem's Risk-Free Hour",
    host: 'Agnes',
    tagline: 'Nothing will go wrong this time.',
    sound:
      'Easy listening and safety tips from a very careful grandmother, interrupted by catastrophes she is definitely not causing.',
    source: 'generated',
  },
  {
    id: 'empty-room-cabaret',
    family: 'superfamous',
    dial: 'Lounge',
    name: "Remy's Empty Room Cabaret",
    host: 'Remy',
    tagline: 'More staff than audience, every single night.',
    sound:
      'Torch songs, villain lounge and stage magic for a room with more staff than audience.',
    source: 'generated',
  },
  {
    id: 'chaos-classic',
    family: 'checkmate-chaos',
    dial: 'e4',
    name: 'Classic Radio',
    host: 'The Whispering Commentator',
    tagline: 'A game from 1791, still in progress.',
    sound:
      'Harpsichord and chamber music under hushed commentary on one very long game.',
    source: 'generated',
  },
  {
    id: 'chaos-960',
    family: 'checkmate-chaos',
    dial: '960',
    name: '960 Shuffle',
    host: 'The Shuffler',
    tagline: 'A different band every time you tune in.',
    sound:
      'Shuffle jazz with randomized instrumentation and starting positions read like horoscopes.',
    source: 'generated',
  },
  {
    id: 'chaos-constructed',
    family: 'checkmate-chaos',
    dial: '60 Cards',
    name: 'Constructed Beats',
    host: 'MC Decklist',
    tagline: 'Every verse is a decklist.',
    sound:
      'Boom-bap deckbuilding hip-hop and producers who rap their sixty cards.',
    source: 'generated',
  },
  {
    id: 'chaos-draft',
    family: 'checkmate-chaos',
    dial: 'Pick 1',
    name: 'Draft Day Radio',
    host: 'The Pick Desk',
    tagline: 'We are live from the draft table.',
    sound:
      'Sports-talk radio for card drafts: pick analysis, trade rumors and callers furious about pawns.',
    source: 'generated',
  },
  {
    id: 'chaos-adventures',
    family: 'checkmate-chaos',
    dial: 'Run 1',
    name: 'The Doomed Run',
    host: 'The Bard of Bad Odds',
    tagline: 'Your run, sung before it ends.',
    sound:
      'Power-metal and bardic saga for roguelite runs, narrating heroic defeats in advance.',
    source: 'generated',
  },
]

export const KIND_RADIO_STATION_IDS = new Set(
  KIND_RADIO_STATIONS.map((station) => station.id),
)

export function kindRadioStation(
  id: string | null | undefined,
): KindRadioStation | null {
  if (!id) return null
  return KIND_RADIO_STATIONS.find((station) => station.id === id) ?? null
}

export function kindRadioFamily(
  id: string | null | undefined,
): KindRadioFamily | null {
  if (!id) return null
  return KIND_RADIO_FAMILIES.find((family) => family.id === id) ?? null
}

export function kindRadioFamilyStations(familyId: string): KindRadioStation[] {
  return KIND_RADIO_STATIONS.filter((station) => station.family === familyId)
}
