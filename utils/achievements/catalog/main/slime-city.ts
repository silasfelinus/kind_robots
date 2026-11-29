// /utils/achievements/catalog/main/slime-city.ts
//
// Slime City (conductor slime-city t-060). Awarded at the deed by
// plugins/slime-city-achievements.client.ts, which watches the game and VS
// stores; the rules are in utils/slimeCity/achievementAwards.ts.

import type { GameAchievementDef } from '../../gameAchievements'

const STYLE =
  'Slime City palette: toxic slime green, neon magenta and chrome on wet midnight asphalt, gritty punk comic-book illustration, bold ink linework, rich controlled colour, dramatic rim lighting, centered emblem composition, every surface bare and unmarked.'

const ALL_SLIME_CITY_ACHIEVEMENTS: GameAchievementDef[] = [
  {
    game: 'slime-city',
    key: 'first-clash-win',
    tier: 1,
    label: 'Street Cred',
    message: 'Your crew took the street. Slime City noticed.',
    tooltip: 'In Slime City, win any Clash.',
    subtleHint: 'Twenty cards, one arena, and the last fighter standing.',
    icon: 'kind-icon:boxing-glove',
    rule: { kind: 'event' },
    artPrompt: `A scrappy street crew of mutant brawlers raises a dented trophy belt under a flickering arena floodlight, slime dripping from the ropes of a makeshift pit while a crowd of punks, lizards and catgirls roars from the shadows. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'chapter-won',
    tier: 1,
    label: 'Turf Claimed',
    message:
      'A Journey chapter falls your way. The next crew is already waiting.',
    tooltip: 'In Slime City, win a Journey chapter battle.',
    subtleHint: 'Pick Conviction or Cunning, then make it stick in the Clash.',
    icon: 'kind-icon:flag',
    rule: { kind: 'event' },
    artPrompt: `A tattered crew banner is planted on a rooftop water tower above a rain-slick neon district, a victorious mutant fighter silhouetted beside it as the defeated rival crew slinks away down a fire escape below. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'third-form',
    tier: 1,
    label: "It's Evolving",
    message: 'A card came back at its third form. The city flinched.',
    tooltip:
      'In Slime City, play a card enough times in one Clash to reach level 3.',
    subtleHint: 'Every card you play comes back a little stronger.',
    icon: 'kind-icon:dna',
    rule: { kind: 'event' },
    artPrompt: `A glowing playing card floats above a cracked arena floor as the creature painted on it bursts out in three overlapping stages of growth, a small slime pup, a snarling brute and a towering chrome-scaled beast, wrapped in spiralling green energy. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'first-pack',
    tier: 1,
    label: 'Fresh Meat',
    message: 'You cracked a Meat pack. New cards for the collection.',
    tooltip: 'In Slime City, buy a card pack with Meat you earned.',
    subtleHint: 'Win reward battles until the Meat adds up.',
    icon: 'kind-icon:cards',
    rule: { kind: 'event' },
    artPrompt: `A butcher-paper card pack tied with red string tears open on a candlelit market counter, a fan of shining trading cards spilling out in a burst of green sparks while a hooded Meat Exchange broker watches from behind brass scales. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'alliance-builder',
    tier: 1,
    label: 'Two Crews, One Deck',
    message: 'A legal Alliance deck: two crews, one plan.',
    tooltip:
      'In Slime City, save a legal 20-card Alliance deck in the Collection.',
    subtleHint: 'A general, an ally, and exactly twenty unique cards.',
    icon: 'kind-icon:handshake',
    rule: { kind: 'event' },
    artPrompt: `Two rival crew leaders, a chrome-jawed lizard welder and a tiny punk fairy with amplifier wings, clasp hands over a workbench covered in sorted trading cards, their crew colours mixing into one deck in a swirl of neon light. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'district-champion',
    tier: 1,
    label: 'District Champion',
    message: 'A district champion fell, and the street is yours.',
    tooltip: 'In Slime City, beat a district champion in the city.',
    subtleHint: 'Every district has a rival who thinks the street is theirs.',
    icon: 'kind-icon:trophy',
    rule: { kind: 'event' },
    artPrompt: `A defeated district champion kneels in a glowing slime puddle under a neon overpass as the player's crew lifts a heavy chrome championship belt high, the whole street of tenement windows lighting up one by one in celebration. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'campaign-catgirls',
    tier: 2,
    label: 'The Ninth Life Protocol',
    message:
      'The Gene Riot Catgirls stole back their names. Chimera Heights will never be patented again.',
    tooltip: 'In Slime City, finish the Gene Riot Catgirls Journey.',
    subtleHint: 'Nine lives. Zero patents. Five chapters.',
    icon: 'kind-icon:cat',
    rule: { kind: 'event' },
    artPrompt: `Escaped genetically engineered catgirls in lab-coat rags tear open a wall of filing cabinets inside a shattered laboratory, original birth certificates fluttering through the air like confetti as Chimera Heights glows blue beyond the broken windows. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'campaign-bloodfairies',
    tier: 2,
    label: 'Moshpit Republic',
    message:
      'Queen Pin and the Bloodfairies played their last encore. Needle Alley belongs to the pit now.',
    tooltip: 'In Slime City, finish the Queen Pin & the Bloodfairies Journey.',
    subtleHint: 'Small wings. Big amps. Five chapters.',
    icon: 'kind-icon:music',
    rule: { kind: 'event' },
    artPrompt: `A swarm of tiny punk fairies with purple amplifier wings crowd-surf above a rooftop concert in Needle Alley, their queen standing on a stack of speakers with a microphone raised as the whole neighbourhood dances under a violet storm sky. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'campaign-ironjaw',
    tier: 2,
    label: 'The Last Shift',
    message:
      'The Ironjaw Chrome Lizards clocked out on their own terms. The Foundry answers to the union.',
    tooltip: 'In Slime City, finish the Ironjaw Chrome Lizards Journey.',
    subtleHint: 'Escaped. Mutated. Unionized. Five chapters.',
    icon: 'kind-icon:lizard',
    rule: { kind: 'event' },
    artPrompt: `Armoured chrome-jawed mutant lizards in welding aprons march out of a roaring foundry gate arm in arm, sparks raining around them, as the furnaces behind them bank down to a warm green glow under their own control. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'campaign-riot',
    tier: 2,
    label: 'The Beautiful Catastrophe',
    message:
      'Anarkiss staged their finale and the whole city was the audience. Nobody was insured.',
    tooltip: 'In Slime City, finish the Anarkiss Journey.',
    subtleHint: 'Get Anarkissed. Five chapters.',
    icon: 'kind-icon:party',
    rule: { kind: 'event' },
    artPrompt: `A glam anarchy circus troupe in glittering corsets and fishnets takes a bow on a ruined stage as confetti cannons and harmless fireworks burst overhead, a human cannonball sailing across a red midnight sky above the Redline Riot. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'campaign-undertow',
    tier: 2,
    label: 'The City That Listens',
    message:
      'Undertow Intelligence finished its last operation. Every drain in the city is listening for you now.',
    tooltip: 'In Slime City, finish the Undertow Intelligence Journey.',
    subtleHint: 'We already saw you. Five chapters.',
    icon: 'kind-icon:eye',
    rule: { kind: 'event' },
    artPrompt: `Amphibious sewer spies in dripping trench coats and sonar goggles gather around a glowing map table deep in the Undertow tunnels, a frog trooper and an eel oracle studying the whole city traced in green light on the water above them. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'campaign-exchange',
    tier: 2,
    label: 'Hostile Takeover of Heaven',
    message:
      'The Meat Exchange wrote its last bill. Crown Market will never read the fine print the same way.',
    tooltip: 'In Slime City, finish the Meat Exchange Journey.',
    subtleHint: 'The contract is older than the city. Five chapters.',
    icon: 'kind-icon:scroll',
    rule: { kind: 'event' },
    artPrompt: `A drowned butcher-priest in gold-trimmed robes tears a towering candlelit contract in half inside a flooded stock-exchange hall, golden seals scattering into the water as the vast shadow of the Thing That Hungers recedes beneath Crown Market. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'conviction-triumph',
    tier: 2,
    label: 'True to the Code',
    message: 'You won a Journey on Conviction and kept your crew honest.',
    tooltip:
      'In Slime City, finish any crew Journey with Conviction chosen in at least three chapters.',
    subtleHint: 'The honest order is harder, and it changes the ending.',
    icon: 'kind-icon:shield',
    rule: { kind: 'event' },
    artPrompt: `A lone crew leader stands firm in the rain at the centre of a neon crossroads, a battered shield raised as dawn breaks over the rooftops, while the citizens of Slime City step out of doorways to stand beside them. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'cunning-compromise',
    tier: 2,
    label: 'Dirty Deal',
    message:
      'You won a Journey by Cunning. The city got its ending, and a bill.',
    tooltip:
      'In Slime City, finish any crew Journey with Cunning chosen in at least three chapters.',
    subtleHint: 'Some wins come with a handshake in a dark alley.',
    icon: 'kind-icon:key',
    rule: { kind: 'event' },
    artPrompt: `Two shadowy crew bosses shake hands in a dim back alley lit by a single green sign, a ring of keys passing between them while neon-eyed lookouts watch from the fire escapes above a puddle reflecting the bargain. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'power-play',
    tier: 1,
    label: 'Crew Power',
    message: 'You fired your crew power and won. The whole street felt it.',
    tooltip:
      "In Slime City, win a Clash after firing your crew's faction power.",
    subtleHint: 'Every crew has one big move per match. Use it.',
    icon: 'kind-icon:bolt',
    rule: { kind: 'event' },
    artPrompt: `A crew boss slams a glowing fist into a cracked arena floor, a shockwave of neon slime energy rippling outward through five lit alleys while rival fighters are blown off their feet and the crowd behind the chain-link fence goes wild. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'last-breath',
    tier: 1,
    label: 'By a Thread',
    message: 'Your boss was nearly out and still took the win.',
    tooltip: 'In Slime City, win a Clash with your boss on 5 life or less.',
    subtleHint: 'It is not over until the bell, or the last hit.',
    icon: 'kind-icon:heart-pulse',
    rule: { kind: 'event' },
    artPrompt: `A battered crew boss, one knee down and bleeding green slime, raises a shaking fist in victory over a fallen rival champion as a single flickering health light glows above the ring and the stunned crowd erupts. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'untouchable',
    tier: 2,
    label: 'Not a Scratch',
    message: 'A whole Clash won and your boss never took a hit.',
    tooltip: 'In Slime City, win a Clash with your boss still at full life.',
    subtleHint: 'Keep a fighter in every alley the rival can reach.',
    icon: 'kind-icon:shield',
    rule: { kind: 'event' },
    artPrompt: `An immaculate crew boss lounges on an untouched throne at the end of the arena, not a drop of slime on their chrome armour, while a wall of loyal fighters holds all five alleys against a rival crew collapsing in exhaustion. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'triple-threat',
    tier: 2,
    label: 'Evolution Lab',
    message: 'Three different cards hit their third form in one Clash.',
    tooltip:
      'In Slime City, evolve three different cards to level 3 in one Clash.',
    subtleHint: 'Replay your best cards; every play levels them up.',
    icon: 'kind-icon:flask',
    rule: { kind: 'event' },
    artPrompt: `Three glowing playing cards hover over a bubbling mad-science workbench, each creature bursting out in its towering third form, a chrome lizard, a punk fairy and a catgirl brawler, wrapped in spiralling green and magenta mutation light. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'pack-rat',
    tier: 2,
    label: 'Pack Rat',
    message: 'Ten Meat packs opened. The butchers know your name.',
    tooltip: 'In Slime City, open 10 card packs with Meat you earned.',
    subtleHint: 'The Slime Board pays Meat; the market takes it.',
    icon: 'kind-icon:box',
    rule: { kind: 'event' },
    artPrompt: `A grinning scavenger crouches on a mountain of torn butcher-paper card packs in a candlelit meat market, trading cards spilling from every pocket while hooded Meat Exchange brokers count glowing coins on brass scales behind them. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'pvp-win',
    tier: 2,
    label: 'Real Rival',
    message: 'You beat another player. That one will want a rematch.',
    tooltip: 'In Slime City, win a VS duel against another player.',
    subtleHint: 'Challenge a friend from the VS screen.',
    icon: 'kind-icon:swords',
    rule: { kind: 'event' },
    artPrompt: `Two mutant crew champions face off across a glowing card table in a packed underground arena, one fighter leaping in triumph as the other's cards scatter in a burst of slime, a cheering crowd pressed against the cage around them. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'tower-floor-6',
    tier: 2,
    label: 'Halfway Up',
    message: 'Six floors of the Alliance Tower behind you. Six to go.',
    tooltip: 'In Slime City, clear floor 6 of the Alliance Tower in one run.',
    subtleHint: 'Pick your routes carefully: hazards stack as you climb.',
    icon: 'kind-icon:castle',
    rule: { kind: 'event' },
    artPrompt: `An alliance of two mutant crews climbs a crumbling spiral stairwell inside a towering neon skyscraper, a glowing number six painted in slime light on the landing as storm clouds churn beyond the shattered windows. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'tower-summit',
    tier: 3,
    label: 'Top of the Tower',
    message: 'All twelve floors cleared. Slime City spreads out below you.',
    tooltip:
      'In Slime City, clear all 12 floors of the Alliance Tower in one run.',
    subtleHint: 'Twelve floors, one deck, and no reloading a lost fight.',
    icon: 'kind-icon:crown',
    rule: { kind: 'event' },
    artPrompt: `Two allied crew leaders stand on the windswept roof of the Alliance Tower at sunrise, a cracked crown resting between them on the ledge, the whole neon sprawl of Slime City and its glowing green canals spread out far below. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'all-crews',
    tier: 3,
    label: 'Whole City',
    message: 'All six crews have told their stories. You know Slime City now.',
    tooltip: 'In Slime City, finish the Journey of all six crews.',
    subtleHint:
      'Catgirls, fairies, lizards, Anarkiss, the Undertow and the Exchange.',
    icon: 'kind-icon:people',
    rule: { kind: 'event' },
    artPrompt: `All six crews of Slime City gather on the steps of the Grand Pit at dawn, catgirls, punk fairies, chrome lizards, glam circus rioters, amphibious spies and gold-robed butcher-priests, sharing one long table under strings of neon lights. ${STYLE}`,
  },
  {
    game: 'slime-city',
    key: 'city-finale',
    tier: 3,
    label: 'Slime City Decides',
    message: 'The Grand Pit fell and you made the city’s final call.',
    tooltip:
      'In Slime City, beat the Grand Pit’s keeper and decide who owns the Pit.',
    subtleHint: 'Beat the district champions and the Grand Pit opens.',
    icon: 'kind-icon:scale',
    rule: { kind: 'event' },
    artPrompt: `A victorious fighter stands before the empty throne of the Grand Pit coliseum holding a bundle of glowing title deeds, one hand reaching toward the throne and the other toward a crowd of neighbourhood delegates waiting in the arena light. ${STYLE}`,
  },
]

/**
 * JOURNEY's achievements, shelved while JOURNEY is closed
 * (utils/slimeCity/journeyGate.ts, Silas 2026-11-29 PT). They stay written so
 * JOURNEY can bring them back; scripts/seed_achievements.ts deactivates their
 * rows and keeps everyone's earned records.
 */
export const SLIME_CITY_JOURNEY_ACHIEVEMENT_KEYS: readonly string[] = [
  'chapter-won',
  'district-champion',
  'campaign-catgirls',
  'campaign-bloodfairies',
  'campaign-ironjaw',
  'campaign-riot',
  'campaign-undertow',
  'campaign-exchange',
  'conviction-triumph',
  'cunning-compromise',
  'all-crews',
  'city-finale',
]

export const SLIME_CITY_JOURNEY_ACHIEVEMENTS: GameAchievementDef[] =
  ALL_SLIME_CITY_ACHIEVEMENTS.filter((def) =>
    SLIME_CITY_JOURNEY_ACHIEVEMENT_KEYS.includes(def.key),
  )

export const SLIME_CITY_ACHIEVEMENTS: GameAchievementDef[] =
  ALL_SLIME_CITY_ACHIEVEMENTS.filter(
    (def) => !SLIME_CITY_JOURNEY_ACHIEVEMENT_KEYS.includes(def.key),
  )
