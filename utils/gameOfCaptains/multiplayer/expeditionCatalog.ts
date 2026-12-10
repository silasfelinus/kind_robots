import { ALIEN_SPECIES } from '../alienSpecies'
import { COUCH_ALIEN_ART_IDS } from '../alienPaintings'
import { warpArt } from '../artManifest'
import { COUCH_CASINO_EPISODE_ART_IDS } from '../casinoEpisodePaintings'
import { CAPTAIN_SELECTION_ART } from '../captainSelectionArt'
import { CREW_PROFILES, type Skill as ClassicSkill } from '../crewAssignments'
import { COUCH_EPISODE_ART_IDS } from '../episodePaintings'
import { PLANET_CARDS } from '../episodeConsole'
import { REDSHIRTS } from '../redshirts'
import { COUCH_EXPEDITION_ART_IDS } from './expeditionPaintings'
import { CAPTAINS } from '../rules'

type Skill = 'science' | 'diplomacy' | 'engineering' | 'nerve'
type DestinationKind = 'planet' | 'casino' | 'other'
type Rarity = 'common' | 'unusual' | 'rare' | 'legendary'
type Art =
  | { kind: 'shipped'; url: string }
  | { kind: 'existing-slot'; key: string; artImageId: number }
  | { kind: 'needed'; key: string; prompt: string }

interface Face {
  id: string
  name: string
  flavor: string
  rules: string
  rarity: Rarity
  provenance: string
  art: Art
}
type Captain = Face & { skill: Skill; credits: number }
type Recruit = Face & { skill: Skill; cost: number; strength: number }
type Destination = Face & {
  kind: DestinationKind
  skill: Skill
  difficulty: number
  credits: number
  prestige: number
  hazardous: boolean
}
type Alien = Face & { clue: string; trigger: DestinationKind; prestige: number }
type Module = Face & { skill: Skill; cost: number; bonus: number }

const skillMap: Record<ClassicSkill, Skill> = {
  rescue: 'nerve',
  science: 'science',
  diplomacy: 'diplomacy',
  tactics: 'engineering',
  luck: 'nerve',
  culture: 'diplomacy',
}
const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
function shipped(key: string): Art {
  const url = warpArt(key)
  if (!url) throw new Error('Missing shipped Space Couch art: ' + key)
  return { kind: 'shipped', url }
}
function slot(key: string, ids: Readonly<Record<string, number>>): Art {
  const artImageId = ids[key]
  if (!artImageId)
    throw new Error('Missing existing Space Couch art slot: ' + key)
  return { kind: 'existing-slot', key, artImageId }
}

const captainRules: Record<string, { skill: Skill; credits: number }> = {
  fluke: { skill: 'nerve', credits: 7 },
  vale: { skill: 'diplomacy', credits: 6 },
  solace: { skill: 'nerve', credits: 5 },
  rex: { skill: 'engineering', credits: 6 },
  quill: { skill: 'science', credits: 5 },
  ro: { skill: 'diplomacy', credits: 7 },
}
const captains: Captain[] = CAPTAINS.map((captain) => {
  const effect = captainRules[captain.id]!
  return {
    id: 'captain-' + captain.id,
    name: captain.name,
    flavor: captain.doctrine,
    rules:
      'Start with ' +
      effect.credits +
      ' credits; +1 ' +
      effect.skill +
      ' on matching encounters.',
    rarity: 'common',
    provenance: 'Classic captain ' + captain.id,
    art: { kind: 'shipped', url: CAPTAIN_SELECTION_ART[captain.id].src },
    ...effect,
  }
})

const crew: Recruit[] = CREW_PROFILES.map((member) => {
  const skill = skillMap[member.talent]
  const strength = ['pell', 'mox', 'rue', 'tess'].includes(member.id) ? 3 : 2
  const cost = strength === 3 ? 4 : 3
  return {
    id: 'crew-' + member.id,
    name: member.name,
    flavor: member.quote,
    rules:
      'Occupies one seat; +' +
      strength +
      ' ' +
      skill +
      '; rests after two uses.',
    rarity: strength === 3 ? 'unusual' : 'common',
    provenance: 'Classic crew ' + member.id,
    art: shipped('portraits/v2/' + member.portraitKey),
    skill,
    strength,
    cost,
  }
})

const redshirts: Recruit[] = REDSHIRTS.slice(0, 8).map((member, i) => {
  const skill = skillMap[member.talent]
  const strength = i % 3 === 0 ? 2 : 1
  const cost = strength
  return {
    id: 'redshirt-' + member.id,
    name: member.name,
    flavor: member.secretPower,
    rules:
      'Occupies one seat; +' +
      strength +
      ' ' +
      skill +
      '; low-cost specialist.',
    rarity: 'common',
    provenance: 'Classic redshirt ' + member.id,
    art: shipped('redshirts/portraits/' + member.id),
    skill,
    strength,
    cost,
  }
})

function destination(
  kind: DestinationKind,
  id: string,
  name: string,
  flavor: string,
  skill: Skill,
  difficulty: number,
  credits: number,
  prestige: number,
  art: Art,
  hazardous = false,
): Destination {
  return {
    id: kind + '-' + id,
    name,
    flavor,
    rules:
      kind === 'casino'
        ? 'Safe: gain ' +
          credits +
          ' credits. Wager 2: on 4–6 gain 4 credits and ' +
          prestige +
          ' prestige.'
        : 'Roll d6 + ' +
          skill +
          ' bonuses against ' +
          difficulty +
          '; success gains ' +
          credits +
          ' credits and ' +
          prestige +
          ' prestige.' +
          (hazardous ? ' Failure exhausts the assigned crew.' : ''),
    rarity: prestige >= 4 ? 'rare' : prestige >= 3 ? 'unusual' : 'common',
    provenance: 'Classic episode remix ' + id,
    art,
    kind,
    skill,
    difficulty,
    credits,
    prestige,
    hazardous,
  }
}

const planetNumbers: readonly (readonly [number, number, number, boolean])[] = [
  [4, 2, 3, false],
  [5, 4, 3, true],
  [5, 3, 4, false],
  [6, 4, 4, true],
  [3, 2, 2, false],
  [6, 5, 4, true],
  [5, 2, 4, false],
  [4, 3, 3, true],
  [3, 4, 1, false],
  [4, 5, 2, false],
]
// Grand Tour planets carry their own curated card painting; a planet whose
// card is still being rerolled keeps its Classic Solo reveal plate.
function planetArt(id: string): Art {
  const key = 'multiplayer/planets/' + id
  return COUCH_EXPEDITION_ART_IDS[key]
    ? slot(key, COUCH_EXPEDITION_ART_IDS)
    : slot('episode/planet-' + id + '-reveal', COUCH_EPISODE_ART_IDS)
}
const planets: Destination[] = PLANET_CARDS.slice(0, 10).map((card, i) => {
  const id = slug(card.title)
  const [difficulty, credits, prestige, hazardous] = planetNumbers[i]!
  return destination(
    'planet',
    id,
    card.title,
    card.setup,
    skillMap[card.skill as ClassicSkill],
    difficulty,
    credits,
    prestige,
    planetArt(id),
    hazardous,
  )
})
planets.push(
  destination(
    'planet',
    'lantern-beacon',
    'The Last Lantern',
    'A lighthouse is lighting the wrong universe. Its keeper refuses to leave.',
    'engineering',
    6,
    3,
    4,
    slot('episode/lantern-beacon-reveal', COUCH_EPISODE_ART_IDS),
    true,
  ),
  destination(
    'planet',
    'minnow-tide',
    'The Clockwork Tide',
    'An ocean arrives in precisely measured installments. The fish are demanding overtime.',
    'science',
    4,
    4,
    2,
    slot('episode/minnow-tide-reveal', COUCH_EPISODE_ART_IDS),
  ),
)

const casinoRows = [
  [
    'a-fair-agreement',
    'A Fair Agreement',
    'The dealer asks the house to put its own rules on the table.',
    3,
    2,
  ],
  [
    'a-question-of-consent',
    'A Question of Consent',
    'A machine offers a complimentary fortune. The terms are longer than a star chart.',
    2,
    4,
  ],
  [
    'complimentary-weather',
    'Complimentary Weather',
    'The resort has comped a thunderstorm. It expects a gratuity.',
    4,
    1,
  ],
  [
    'jackpot-evacuation',
    'Jackpot Evacuation',
    'The jackpot siren and emergency siren are inexplicably identical.',
    2,
    5,
  ],
  [
    'loyalty-programme',
    'Loyalty Programme',
    'Points expire at the end of this universe, or Tuesday.',
    3,
    3,
  ],
  [
    'lucky-mascot',
    'Lucky Mascot',
    'The mascot wants half the winnings and a union contract.',
    4,
    2,
  ],
  [
    'night-shift',
    'Night Shift',
    'The dealer has been working since the invention of probability.',
    2,
    3,
  ],
  [
    'the-dress-code',
    'The Dress Code',
    'Formal attire must include at least one impossible color.',
    5,
    1,
  ],
] as const
const casinos = casinoRows.map(([id, name, flavor, credits, prestige]) =>
  destination(
    'casino',
    id,
    name,
    flavor,
    'nerve',
    4,
    credits,
    prestige,
    slot('episode/casino-' + id + '-reveal', COUCH_CASINO_EPISODE_ART_IDS),
  ),
)

const otherRows = [
  [
    'serendipity-arcade-0',
    'The Last High Score',
    'A cabinet challenges you to beat the future champion.',
    'nerve',
    4,
    2,
    3,
    false,
  ],
  [
    'serendipity-arcade-1',
    'Cabinet of Unpaid Tokens',
    'The coin slot is requesting a living wage.',
    'engineering',
    3,
    4,
    2,
    false,
  ],
  [
    'serendipity-bowling-0',
    'Bowling with Singularities',
    'Please return the bowling ball before it becomes a black hole.',
    'science',
    5,
    4,
    3,
    true,
  ],
  [
    'serendipity-bowling-1',
    'The Tenth Frame Treaty',
    'Two rival alleys disagree over who owns the pins.',
    'diplomacy',
    4,
    3,
    2,
    false,
  ],
  [
    'serendipity-carnival-0',
    'The Carousel of Alternate Careers',
    'Every seat is a profession you nearly chose.',
    'nerve',
    5,
    2,
    4,
    false,
  ],
  [
    'serendipity-carnival-1',
    'The Prize That Won You',
    'An enormous stuffed creature wants to take the captain home.',
    'diplomacy',
    3,
    2,
    3,
    false,
  ],
  [
    'serendipity-chapel-0',
    'The Interstellar Wedding',
    'The officiant is six minutes in the future.',
    'diplomacy',
    4,
    4,
    2,
    false,
  ],
  [
    'serendipity-chapel-1',
    'Vows of the Vacuum',
    'A pair of stars needs witnesses before collapsing into one another.',
    'science',
    6,
    3,
    5,
    true,
  ],
  [
    'serendipity-cinema-0',
    'The Film That Watches Back',
    'The audience appears in the credits, then in the plot.',
    'nerve',
    5,
    3,
    4,
    true,
  ],
  [
    'serendipity-cinema-1',
    'Please Silence Your Spaceships',
    'The projector has jammed on a particularly expensive explosion.',
    'engineering',
    4,
    5,
    2,
    true,
  ],
  [
    'nemesis-auditor-2',
    'The Invoice for Breathing',
    'A cosmic collector charges interest on the shield bubble.',
    'diplomacy',
    6,
    5,
    4,
    true,
  ],
  [
    'nemesis-curdle-2',
    'The Municipal Lunch',
    'A food dispenser has elected itself mayor and outlawed snacks.',
    'engineering',
    5,
    4,
    3,
    true,
  ],
] as const
const encounters = otherRows.map(
  ([id, name, flavor, skill, difficulty, credits, prestige, hazardous]) =>
    destination(
      'other',
      id,
      name,
      flavor,
      skill,
      difficulty,
      credits,
      prestige,
      slot('episode/' + id + '-reveal', COUCH_EPISODE_ART_IDS),
      hazardous,
    ),
)

const alienRows = [
  ['antimatter-minnow', 'other', 3],
  ['blackhole-alpaca', 'planet', 3],
  ['cricket-otter', 'casino', 2],
  ['gravity-heron', 'planet', 2],
  ['moth-moose', 'other', 2],
  ['nine-mouthed-minnow', 'casino', 4],
  ['quasar-shrimp', 'other', 3],
  ['red-eclipse-calf', 'planet', 4],
] as const
const aliens: Alien[] = alienRows.map(([id, trigger, prestige]) => {
  const species = ALIEN_SPECIES.find((entry) => entry.id === id)
  if (!species) throw new Error('Missing classic alien: ' + id)
  return {
    id: 'alien-' + id,
    name: species.name,
    flavor: species.fieldNote,
    clue: species.fieldNote + ' Seek a successful ' + trigger + ' encounter.',
    rules:
      'Reveal on first successful ' +
      trigger +
      ' discovery; gain ' +
      prestige +
      ' prestige.',
    rarity: species.rarity,
    provenance: 'Classic alien ' + id,
    art: slot(species.artKey, COUCH_ALIEN_ART_IDS),
    trigger,
    prestige,
  }
})

const moduleRows = [
  [
    'pocket-theater',
    'Pocket Theater',
    'A rehearsal chamber folds out behind the backrest.',
    'science',
    3,
    1,
    'miniature theatrical stage with luminous scientific apparatus',
  ],
  [
    'war-room',
    'War Room',
    'Negotiations go better with a dramatic conference table.',
    'diplomacy',
    3,
    1,
    'miniature diplomatic chamber with a round brass conference table',
  ],
  [
    'infirmary',
    'Infirmary',
    'The first aid kit is larger on the inside.',
    'nerve',
    2,
    1,
    'compact futuristic medical alcove with a red-cushioned examination bed',
  ],
  [
    'shield-booster',
    'Shield Booster',
    'An invisible bubble, now with visible warning lights.',
    'engineering',
    4,
    2,
    'copper and glass force-field generator clipped to a red couch arm',
  ],
  [
    'probability-cupholder',
    'Probability Cupholder',
    'Holds beverages from six possible timelines.',
    'science',
    4,
    2,
    'retro-futurist cupholder containing six overlapping glowing cups',
  ],
  [
    'diplomatic-ottoman',
    'Diplomatic Ottoman',
    'A neutral territory with impeccable upholstery.',
    'diplomacy',
    5,
    2,
    'velvet ottoman with miniature alien diplomatic flags and treaty seals',
  ],
  [
    'emergency-blanket',
    'Emergency Blanket',
    'Covers the whole crew, including existential dread.',
    'nerve',
    4,
    2,
    'iridescent thermal blanket unfurling from a red couch into a protective canopy',
  ],
  [
    'toolbox',
    'Unionized Toolbox',
    'The screwdriver has filed for overtime.',
    'engineering',
    2,
    1,
    'animated brass toolbox bolted to an upholstered armrest, mechanical tools',
  ],
  [
    'star-chart',
    'Foldaway Star Chart',
    'The galaxy folds neatly into a side pocket.',
    'science',
    2,
    1,
    'folding holographic star atlas mounted beside a red couch',
  ],
  [
    'broadcast-aerial',
    'Applause Aerial',
    'Receives diplomatic channels and unsolicited standing ovations.',
    'diplomacy',
    2,
    1,
    'ornate retro antenna with a little theater microphone fixed to a couch backrest',
  ],
] as const
const modules: Module[] = moduleRows.map(
  ([id, name, flavor, skill, cost, bonus, prompt]) => ({
    id: 'module-' + id,
    name,
    flavor,
    rules:
      'Occupies one attachment slot; +' +
      bonus +
      ' ' +
      skill +
      ' on matching encounters.',
    rarity: bonus === 2 ? 'unusual' : 'common',
    provenance: ['pocket-theater', 'war-room', 'infirmary'].includes(id)
      ? 'Classic pocket room remix'
      : 'Original multiplayer attachment',
    art: needed(
      'multiplayer/modules/' + id,
      'Original hand-painted colorful retro science-fiction game item, ' +
        prompt +
        ', isolated on a deep space background, no lettering or logos.',
    ),
    skill,
    cost,
    bonus,
  }),
)

/** Frozen content contract: change version when gameplay data changes. */
export const LEGACY_EXPEDITION_CONTENT_VERSION = 'prototype-1'
export const EXPEDITION_CONTENT_VERSION = 'expedition-2'
export const LEGACY_EXPEDITION_CATALOG = {
  captains,
  crew,
  redshirts,
  planets,
  casinos,
  encounters,
  aliens,
  modules,
}
// A curated render in COUCH_EXPEDITION_ART_IDS fills the slot; otherwise the
// card stays an art gap with its commission prompt.
function needed(key: string, prompt: string): Art {
  const artImageId = COUCH_EXPEDITION_ART_IDS[key]
  return artImageId
    ? { kind: 'existing-slot', key, artImageId }
    : { kind: 'needed', key, prompt }
}

const newCaptains: Captain[] = [
  {
    id: 'captain-sable',
    name: 'Captain Sable',
    flavor: 'An escape artist who considers gravity a negotiable contract.',
    rules: 'Start with 6 credits; +1 nerve on matching encounters.',
    rarity: 'common',
    provenance: 'Original expedition captain',
    art: needed(
      'multiplayer/captains/sable',
      'Silver-haired escape artist in a plum naval coat, brass lockpick cuff, red velvet starship couch, daring grin',
    ),
    skill: 'nerve',
    credits: 6,
  },
  {
    id: 'captain-pip',
    name: 'Captain Pip',
    flavor:
      'A four-armed repair expert who has never met a warranty they respected.',
    rules: 'Start with 6 credits; +1 engineering on matching encounters.',
    rarity: 'common',
    provenance: 'Original expedition captain',
    art: needed(
      'multiplayer/captains/pip',
      'Four-armed copper-skinned alien mechanic captain, embroidered teal naval jacket, brass wrench insignia, red velvet starship couch',
    ),
    skill: 'engineering',
    credits: 6,
  },
]
const newCrewRows = [
  [
    'echo',
    'Echo Finch',
    'Translates the echoes of stars into recipes.',
    'science',
    'Androgynous navigator with a feathered metallic ear fan and luminous tuning fork',
  ],
  [
    'mirth',
    'Mirth Circuit',
    'An android comedian who repairs uncomfortable silences.',
    'diplomacy',
    'Bronze android with a smiling porcelain face and a pocket microphone',
  ],
  [
    'lumen',
    'Lumen Tock',
    'A clockmaker whose spare parts include an extra Tuesday.',
    'engineering',
    'Tiny clockmaker alien in a teal work jacket with three luminous eyes and a brass clock',
  ],
  [
    'brave',
    'Brave Nettle',
    'An emergency pilot who collects embarrassing rescue stories.',
    'nerve',
    'Tall green-skinned pilot in a scarlet flight jacket with a tiny rescue whistle',
  ],
] as const
const newCrew: Recruit[] = newCrewRows.map(
  ([id, name, flavor, skill, prompt]) => ({
    id: 'crew-' + id,
    name,
    flavor,
    skill,
    cost: 3,
    strength: 2,
    rules: 'Occupies one seat; +2 ' + skill + '; rests after two uses.',
    rarity: 'common',
    provenance: 'Original expedition crew',
    art: needed('multiplayer/crew/' + id, prompt),
  }),
)

const expandedRedshirts: Recruit[] = REDSHIRTS.slice(8, 24).map((member, i) => {
  const skill = skillMap[member.talent]
  const strength = i % 3 === 0 ? 2 : 1
  return {
    id: 'redshirt-' + member.id,
    name: member.name,
    flavor: member.secretPower,
    skill,
    cost: strength,
    strength,
    rules:
      'Occupies one seat; +' +
      strength +
      ' ' +
      skill +
      '; low-cost specialist.',
    rarity: 'common',
    provenance: 'Classic redshirt ' + member.id,
    art: shipped('redshirts/portraits/' + member.id),
  }
})

const morePlanets = [
  [
    'bunny-court',
    'The Rabbit Court',
    'The moon has elected a rabbit jury.',
    'diplomacy',
    4,
    3,
    3,
    false,
  ],
  [
    'bunny-heirloom',
    'A Crown of Carrots',
    'A royal heirloom is growing roots.',
    'science',
    5,
    3,
    4,
    false,
  ],
  [
    'comet-cape',
    'The Comet Cape',
    'A cape flutters in a wind that should not exist.',
    'nerve',
    5,
    4,
    4,
    true,
  ],
  [
    'leviathan-echo',
    'The Leviathan Echo',
    'A vast creature returns a borrowed signal.',
    'science',
    6,
    4,
    5,
    true,
  ],
  [
    'librarian-book',
    'The Borrowed Planet',
    'A librarian wants a world returned by closing time.',
    'engineering',
    4,
    4,
    2,
    false,
  ],
  [
    'lantern-wick',
    'The Lantern Wick',
    'A lighthouse needs a spark and an apology.',
    'engineering',
    5,
    3,
    4,
    true,
  ],
] as const
const moreCasinos = [
  [
    'colonial-settlement-day',
    'Settlement Day',
    'The chips are voting on who owns the table.',
    3,
    4,
  ],
  [
    'mandatory-fun',
    'Mandatory Fun',
    'The house insists every guest is delighted.',
    2,
    2,
  ],
  [
    'the-house-always-wins',
    'The House Always Wins',
    'The building itself is playing.',
    4,
    3,
  ],
  [
    'the-other-owners',
    'The Other Owners',
    'An unexpected shareholder appears at the cage.',
    3,
    5,
  ],
  [
    'the-unauthorized-itch',
    'The Unauthorized Itch',
    'A jackpot requires a very specific scratch.',
    2,
    4,
  ],
] as const
const moreOther = [
  [
    'serendipity-arcade-2',
    'Insert Another Universe',
    'A pinball machine has a multiverse jackpot.',
    'engineering',
    5,
    4,
    3,
    true,
  ],
  [
    'serendipity-bowling-2',
    'Spare Time',
    'The tenth pin is hiding in the future.',
    'science',
    4,
    3,
    3,
    false,
  ],
  [
    'serendipity-carnival-2',
    'The Unclaimed Prize',
    'A carnival prize refuses to be won.',
    'diplomacy',
    4,
    3,
    3,
    false,
  ],
  [
    'serendipity-chapel-2',
    'The Cosmic Reception',
    'Two wedding parties have booked the same nebula.',
    'diplomacy',
    5,
    4,
    4,
    false,
  ],
  [
    'serendipity-cinema-2',
    'The Missing Reel',
    'A film reel contains tomorrow morning.',
    'science',
    5,
    3,
    4,
    true,
  ],
  [
    'serendipity-diner-0',
    'Coffee at the End',
    'The diner refills cups faster than light.',
    'nerve',
    3,
    3,
    2,
    false,
  ],
  [
    'serendipity-farm-0',
    'The Harvest Orbit',
    'A farm is growing small moons.',
    'engineering',
    5,
    4,
    4,
    true,
  ],
  [
    'serendipity-karaoke-0',
    'Singularity Night',
    'The microphone is swallowing the chorus.',
    'nerve',
    5,
    3,
    5,
    true,
  ],
  [
    'nemesis-moth-2',
    'The Light Collector',
    'An insistent collector is buying up every lamp.',
    'diplomacy',
    6,
    4,
    5,
    true,
  ],
  [
    'nemesis-regent-2',
    'The Uninvited Regent',
    'A self-appointed monarch demands a seat.',
    'nerve',
    5,
    4,
    4,
    true,
  ],
] as const
const moreAliens = [
  ['cobra-seahorse', 'planet', 3],
  ['crocodile-butterfly', 'other', 3],
  ['deadpan-peacock', 'casino', 3],
  ['magnetosphere-newt', 'planet', 3],
  ['pika-orca', 'other', 3],
  ['swan-weevil', 'casino', 3],
] as const
const newAliens: Alien[] = moreAliens.map(([id, trigger, prestige]) => {
  const species = ALIEN_SPECIES.find((entry) => entry.id === id)
  if (!species) throw new Error('Missing expedition alien: ' + id)
  return {
    id: 'alien-' + id,
    name: species.name,
    flavor: species.fieldNote,
    clue: species.fieldNote + ' Seek a successful ' + trigger + ' encounter.',
    rules:
      'Reveal on first successful ' +
      trigger +
      ' discovery; gain ' +
      prestige +
      ' prestige.',
    rarity: species.rarity,
    provenance: 'Classic alien ' + id,
    art: slot(species.artKey, COUCH_ALIEN_ART_IDS),
    trigger,
    prestige,
  }
})
const newModuleRows = [
  [
    'spectral-kettle',
    'Spectral Kettle',
    'Boils water in another dimension.',
    'science',
    3,
    1,
    'A transparent brass kettle hovering above a scarlet couch arm, steam forming geometric constellations',
  ],
  [
    'translation-doily',
    'Translation Doily',
    'Makes uncomfortable small talk comprehensible.',
    'diplomacy',
    3,
    1,
    'A glowing crocheted doily laid over a velvet couch arm, miniature copper translation speakers',
  ],
  [
    'gravity-casters',
    'Gravity Casters',
    'Rolls in three dimensions, sometimes four.',
    'engineering',
    3,
    1,
    'Four gyroscopic brass wheels clamped beneath a crimson sofa, luminous blue gravity rings',
  ],
  [
    'panic-pillow',
    'Panic Pillow',
    'A comforting emergency launch mechanism.',
    'nerve',
    3,
    1,
    'A red velvet emergency cushion with a copper pull handle and folded silver parachute',
  ],
] as const
const newModules: Module[] = newModuleRows.map(
  ([id, name, flavor, skill, cost, bonus, prompt]) => ({
    id: 'module-' + id,
    name,
    flavor,
    skill,
    cost,
    bonus,
    rules:
      'Occupies one attachment slot; +' +
      bonus +
      ' ' +
      skill +
      ' on matching encounters.',
    rarity: 'common',
    provenance: 'Original expedition attachment',
    art: needed('multiplayer/modules/' + id, prompt),
  }),
)

/** Append-only expansion; legacy rows and their draw order remain intact. */
export const SPACE_COUCH_EXPEDITION_CATALOG = {
  captains: [...captains, ...newCaptains],
  crew: [...crew, ...newCrew],
  redshirts: [...redshirts, ...expandedRedshirts],
  planets: [
    ...planets,
    ...morePlanets.map(
      ([id, name, flavor, skill, difficulty, credits, prestige, hazardous]) =>
        destination(
          'planet',
          id,
          name,
          flavor,
          skill,
          difficulty,
          credits,
          prestige,
          slot('episode/' + id + '-reveal', COUCH_EPISODE_ART_IDS),
          hazardous,
        ),
    ),
  ],
  casinos: [
    ...casinos,
    ...moreCasinos.map(([id, name, flavor, credits, prestige]) =>
      destination(
        'casino',
        id,
        name,
        flavor,
        'nerve',
        4,
        credits,
        prestige,
        slot('episode/casino-' + id + '-reveal', COUCH_CASINO_EPISODE_ART_IDS),
      ),
    ),
  ],
  encounters: [
    ...encounters,
    ...moreOther.map(
      ([id, name, flavor, skill, difficulty, credits, prestige, hazardous]) =>
        destination(
          'other',
          id,
          name,
          flavor,
          skill,
          difficulty,
          credits,
          prestige,
          slot('episode/' + id + '-reveal', COUCH_EPISODE_ART_IDS),
          hazardous,
        ),
    ),
  ],
  aliens: [...aliens, ...newAliens],
  modules: [...modules, ...newModules],
}

export const EXPEDITION_CARD_FACES: readonly Face[] = Object.values(
  SPACE_COUCH_EXPEDITION_CATALOG,
).flat()
export const EXPEDITION_ART_GAPS = EXPEDITION_CARD_FACES.filter(
  (card) => card.art.kind === 'needed',
)
