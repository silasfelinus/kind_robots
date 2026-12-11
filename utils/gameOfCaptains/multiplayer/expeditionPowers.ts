/**
 * Grand Tour (expedition-3 and expedition-4) card powers.
 *
 * Every captain, crew member, attachment and hidden alien gets one typed
 * effect. The engine reads these tables; the card faces print the same rules
 * text, so what a player reads is exactly what the engine does. Keep effects
 * distinct: two cards may share a kind only when they differ in skill or
 * strength, never as the same effect under a different name.
 */
import type { Skill } from './expeditionRules'

export type CaptainPower =
  | 'nudge' // once per voyage, a miss by one succeeds
  | 'receipt' // +1 credit on every successful planet
  | 'solo' // +2 credits on a success with no crew
  | 'cheap-seats' // seat expansions cost 2 less
  | 'no-fatigue' // crew never tire on a success
  | 'manners' // Aid also earns 1 credit
  | 'escape' // your redshirts are never stranded
  | 'four-arms' // attachments cost 1 less; one extra attachment slot

export const CAPTAIN_POWERS: Record<
  string,
  { power: CaptainPower; credits: number; text: string }
> = {
  'captain-fluke': {
    credits: 4,
    power: 'nudge',
    text: 'Improbable: once per voyage, a die that misses by one succeeds anyway.',
  },
  'captain-vale': {
    credits: 6,
    power: 'receipt',
    text: 'Keeps the receipt: +1 credit on every successful planet.',
  },
  'captain-solace': {
    credits: 5,
    power: 'solo',
    text: 'Investigates alone: +2 credits on a success with no crew.',
  },
  'captain-rex': {
    credits: 8,
    power: 'cheap-seats',
    text: 'Cheap seats: starts with a third seat; adding seats costs 1 less.',
  },
  'captain-quill': {
    credits: 6,
    power: 'no-fatigue',
    text: 'Nothing unnecessary: crew never tire on a success.',
  },
  'captain-ro': {
    credits: 7,
    power: 'manners',
    text: 'Excellent manners: Aid also earns 1 credit in tips.',
  },
  'captain-sable': {
    credits: 7,
    power: 'escape',
    text: 'Escape artist: your redshirts are never stranded and cost 1 less.',
  },
  'captain-pip': {
    credits: 9,
    power: 'four-arms',
    text: 'Four arms: attachments cost 1 less, and the backrest holds one more.',
  },
}

export type CrewPower =
  | 'steady' // never tires on a success
  | 'medic' // a failed hazard costs this away team nothing
  | 'finder' // +1 credit on any success
  | 'showboat' // +1 prestige on a success in their own skill
  | 'hustler' // casino hustle pays +2 credits
  | 'daredevil' // +1 more on hazardous destinations
  | 'pathfinder' // +1 more on other encounters
  | 'stargazer' // +1 more on planets
  | 'haggler' // recruits and attachments cost 1 less while seated
  | 'gardener' // at round end, every crew member recovers 1 fatigue
  | 'mentor' // redshirts on the same away team get +1
  | 'guard' // redshirts on the same away team are never stranded
  | 'tinker' // matching attachments give +1 more on this away team
  | 'rescuer' // rescues cost nothing while seated

export const CREW_POWERS: Record<string, { power: CrewPower; text: string }> = {
  'crew-pell': {
    power: 'steady',
    text: 'Union hours: never tires on a success.',
  },
  'crew-vela': {
    power: 'medic',
    text: 'Field medic: a failed hazard costs this away team nothing.',
  },
  'crew-tess': {
    power: 'finder',
    text: 'Unmapped stars: +1 credit on any success.',
  },
  'crew-rue': {
    power: 'showboat',
    text: 'Closing argument: +1 prestige on a diplomacy success.',
  },
  'crew-mox': {
    power: 'showboat',
    text: 'Birthday paper: +1 prestige on a science success.',
  },
  'crew-jex': {
    power: 'hustler',
    text: 'Banned anthem: a casino hustle pays +2 credits.',
  },
  'crew-sora': {
    power: 'daredevil',
    text: 'Reactor whisperer: +1 more on hazardous destinations.',
  },
  'crew-kivo': {
    power: 'pathfinder',
    text: 'Courier routes: +1 more on other encounters.',
  },
  'crew-taal': {
    power: 'haggler',
    text: 'Three degrees cooler: recruits and attachments cost 1 less.',
  },
  'crew-brin': {
    power: 'gardener',
    text: 'Oxygen garden: at round end, every crew member recovers 1 fatigue.',
  },
  'crew-omi': {
    power: 'mentor',
    text: 'The cheerful bell: redshirts on this away team get +1.',
  },
  'crew-fen': {
    power: 'guard',
    text: 'Retired border boots: redshirts on this away team are never stranded.',
  },
  'crew-echo': {
    power: 'stargazer',
    text: 'Star recipes: +1 more on planets.',
  },
  'crew-mirth': {
    power: 'finder',
    text: 'Tight five: +1 credit on any success.',
  },
  'crew-lumen': {
    power: 'tinker',
    text: 'Extra Tuesday: matching attachments give +1 more on this away team.',
  },
  'crew-brave': {
    power: 'rescuer',
    text: 'Embarrassing rescues: rescuing a stranded redshirt costs nothing.',
  },
}

export type ModulePower =
  | 'bonus' // plain skill bonus only
  | 'recovery' // at round end, one tired crew member recovers fully
  | 'hazard-shield' // a failed hazard never exhausts or strands
  | 'reroll' // reroll a failed die; recharges on rest
  | 'extra-seat-slot' // counts as one more seat for redshirts only
  | 'aid-bonus' // +1 prestige when you choose Aid
  | 'income' // +1 credit at the start of each of your encounters
  | 'odds' // +1 to casino wagers
  | 'upkeep' // pays the upkeep of one extra seat each round

export const MODULE_POWERS: Record<
  string,
  { power: ModulePower; text: string }
> = {
  'module-pocket-theater': {
    power: 'aid-bonus',
    text: 'Rehearsed sincerity: +1 prestige when you choose Aid.',
  },
  'module-war-room': { power: 'bonus', text: 'A very dramatic table.' },
  'module-infirmary': {
    power: 'recovery',
    text: 'At round end, your most tired crew member recovers fully.',
  },
  'module-shield-booster': {
    power: 'hazard-shield',
    text: 'A failed hazard never exhausts or strands anyone.',
  },
  'module-probability-cupholder': {
    power: 'reroll',
    text: 'Reroll a failed die; recharges when your couch rests.',
  },
  'module-diplomatic-ottoman': {
    power: 'extra-seat-slot',
    text: 'Holds one extra redshirt beyond your seats.',
  },
  'module-emergency-blanket': {
    power: 'upkeep',
    text: 'Pays the upkeep of one large-couch seat each round.',
  },
  'module-toolbox': { power: 'bonus', text: 'Files its own paperwork.' },
  'module-star-chart': {
    power: 'income',
    text: 'Shortcuts: +1 credit before each of your encounters.',
  },
  'module-broadcast-aerial': {
    power: 'aid-bonus',
    text: 'Standing ovation: +1 prestige when you choose Aid.',
  },
  'module-spectral-kettle': {
    power: 'recovery',
    text: 'At round end, your most tired crew member recovers fully.',
  },
  'module-translation-doily': {
    power: 'income',
    text: 'Small talk pays: +1 credit before each of your encounters.',
  },
  'module-gravity-casters': {
    power: 'bonus',
    text: 'Rolls in three dimensions.',
  },
  'module-panic-pillow': {
    power: 'odds',
    text: 'Launch cushion: casino wagers win on 3–6.',
  },
}

export type AlienBehavior =
  | 'planet'
  | 'casino'
  | 'other'
  | 'wager-win'
  | 'hazard-win'
  | 'aid'
  | 'solo-win'
  | 'redshirt-win'
  | 'rescue'
  | 'full-couch'

export const ALIEN_BEHAVIORS: Record<
  string,
  { behavior: AlienBehavior; hint: string }
> = {
  'alien-antimatter-minnow': {
    behavior: 'solo-win',
    hint: 'It only surfaces for a captain who succeeds with no crew watching.',
  },
  'alien-blackhole-alpaca': {
    behavior: 'planet',
    hint: 'It follows a crew that succeeds on a planet.',
  },
  'alien-cricket-otter': {
    behavior: 'wager-win',
    hint: 'It applauds anyone who wins a casino wager.',
  },
  'alien-gravity-heron': {
    behavior: 'aid',
    hint: 'It lands near a couch that chooses Aid over profit.',
  },
  'alien-moth-moose': {
    behavior: 'other',
    hint: 'It follows the lamps of a successful other encounter.',
  },
  'alien-nine-mouthed-minnow': {
    behavior: 'casino',
    hint: 'It swims up to any couch that leaves a casino ahead.',
  },
  'alien-quasar-shrimp': {
    behavior: 'hazard-win',
    hint: 'It broadcasts for crews that survive a hazard and win.',
  },
  'alien-red-eclipse-calf': {
    behavior: 'rescue',
    hint: 'It appears when somebody goes back for a stranded redshirt.',
  },
  'alien-cobra-seahorse': {
    behavior: 'redshirt-win',
    hint: 'It admires a redshirt who comes home with a success.',
  },
  'alien-crocodile-butterfly': {
    behavior: 'hazard-win',
    hint: 'It ambushes crews brave enough to win a hazard.',
  },
  'alien-deadpan-peacock': {
    behavior: 'wager-win',
    hint: 'It refuses to react, except to a winning wager.',
  },
  'alien-magnetosphere-newt': {
    behavior: 'full-couch',
    hint: 'It is attracted to a couch with four or more full seats.',
  },
  'alien-pika-orca': {
    behavior: 'redshirt-win',
    hint: 'It sings for redshirts who succeed in the field.',
  },
  'alien-swan-weevil': {
    behavior: 'aid',
    hint: 'It nibbles the ribbons of anyone who chooses Aid.',
  },
}

export const SKILL_LABEL: Record<Skill, string> = {
  science: 'Science',
  diplomacy: 'Diplomacy',
  engineering: 'Engineering',
  nerve: 'Nerve',
}
