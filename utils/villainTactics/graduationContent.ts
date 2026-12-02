import { promArt } from '../cometAcademy/artManifest'
import { VT_MUMMY_ID, VT_PAPERWORK_ID } from './cards'
import type { VtMods } from './types'

export type VtRunEffect =
  | { do: 'life'; n: number }
  | { do: 'maxLife'; n: number }
  | { do: 'credits'; n: number }
  | { do: 'card'; id: string }
  | { do: 'gift' }
  | { do: 'upgradeRandom'; n: number }
  | { do: 'choose'; mode: 'remove' | 'upgrade'; count: number }
  | { do: 'gadget' }
  | { do: 'bond'; n: number }
  | {
      do: 'gamble'
      odds: number
      win: VtRunEffect[]
      lose: VtRunEffect[]
      winText: string
      loseText: string
    }

export interface VtRunOption {
  id: string
  label: string
  text: string
  effects: VtRunEffect[]
  cost?: number
  art?: string | null
}

export type VtGadgetId =
  | 'shrink-ray'
  | 'auto-evolver'
  | 'power-cell'
  | 'lab-coat'
  | 'spare-battery'
  | 'pocket-protector'
  | 'cheat-sheet'
  | 'grant-proposal'
  | 'hall-pass'

export interface VtGadget {
  id: VtGadgetId
  name: string
  text: string
  mods?: Partial<VtMods>
  onGain?: VtRunEffect[]
}

/** Owner examples (2026-12-02 PT): shrink the deck, auto-upgrade cards,
 * power up. Every gadget below changes a real rule the engine applies. */
export const VT_GADGETS: VtGadget[] = [
  {
    id: 'shrink-ray',
    name: 'Shrink Ray',
    text: 'Shrink your deck: on pickup, remove up to three cards.',
    onGain: [{ do: 'choose', mode: 'remove', count: 3 }],
  },
  {
    id: 'auto-evolver',
    name: 'Auto-Evolver',
    text: 'Auto-upgrade: every fight, two random cards in your deck start one level higher.',
  },
  {
    id: 'power-cell',
    name: 'Power Cell',
    text: 'Power up: your raids hit 1 harder.',
    mods: { raidPower: 1 },
  },
  {
    id: 'lab-coat',
    name: 'Reinforced Lab Coat',
    text: 'Your maximum grit rises by 6.',
    onGain: [
      { do: 'maxLife', n: 6 },
      { do: 'life', n: 6 },
    ],
  },
  {
    id: 'spare-battery',
    name: 'Spare Battery',
    text: 'One extra action in the first round of every fight.',
    mods: { openingActions: 1 },
  },
  {
    id: 'pocket-protector',
    name: 'Pocket Protector',
    text: 'Your guards block 1 more.',
    mods: { guardPower: 1 },
  },
  {
    id: 'cheat-sheet',
    name: 'Cheat Sheet',
    text: 'Hold one more card in your hand, so you have more to play.',
    mods: { handSize: 1 },
  },
  {
    id: 'grant-proposal',
    name: 'Grant Proposal',
    text: 'Your schemes count 1 more toward quests.',
    mods: { schemePower: 1 },
  },
  {
    id: 'hall-pass',
    name: 'Hall Pass',
    text: 'Earn 5 extra credits after every won fight.',
  },
]

export function vtGadget(id: string): VtGadget | undefined {
  return VT_GADGETS.find((gadget) => gadget.id === id)
}

export interface VtMystery {
  id: string
  title: string
  art: string | null
  text: string
  options: VtRunOption[]
}

const art = (key: string) => promArt(key)

export const VT_MYSTERIES: VtMystery[] = [
  {
    id: 'fire-drill',
    title: "The Fire Drill That Wasn't",
    art: art('encounters/the-fire-drill-that-wasnt'),
    text: 'The alarm is a cover. Someone is wheeling the chemistry storeroom out the loading dock while the whole school stands on the lawn.',
    options: [
      {
        id: 'chase',
        label: 'Chase the cart',
        text: 'Catch them and keep what they dropped. It will sting.',
        effects: [{ do: 'life', n: -6 }, { do: 'gift' }],
      },
      {
        id: 'dorms',
        label: 'Clear the dorms',
        text: 'Somebody is still asleep on the fourth floor.',
        effects: [
          { do: 'bond', n: 1 },
          { do: 'life', n: 6 },
        ],
      },
      {
        id: 'fence',
        label: 'Buy the stolen goods',
        text: 'Half price. No questions. Some paperwork.',
        effects: [
          { do: 'credits', n: 12 },
          { do: 'card', id: VT_PAPERWORK_ID },
        ],
      },
    ],
  },
  {
    id: 'visitor',
    title: 'A Visitor from the Stars',
    art: art('encounters/a-visitor-from-the-stars'),
    text: 'An exchange student from three galaxies over is lost between the cafeteria and the Science Wing, holding a map upside down.',
    options: [
      {
        id: 'guide',
        label: 'Walk them to class',
        text: 'They teach you a trick from home on the way.',
        effects: [{ do: 'upgradeRandom', n: 2 }],
      },
      {
        id: 'trade',
        label: 'Trade lunch for a star chart',
        text: 'The chart might be a gadget. It might be a menu.',
        effects: [
          {
            do: 'gamble',
            odds: 0.5,
            win: [{ do: 'gadget' }],
            lose: [{ do: 'card', id: VT_PAPERWORK_ID }],
            winText: 'It is a gadget, and it hums.',
            loseText: 'It is a menu. In triplicate.',
          },
        ],
      },
      {
        id: 'tour',
        label: 'Charge for the tour',
        text: 'Interstellar tourism is a growth market.',
        effects: [{ do: 'credits', n: 14 }],
      },
    ],
  },
  {
    id: 'principals-favor',
    title: "The Principal's Favor",
    art: art('encounters/the-principals-favor'),
    text: 'The principal slides a manila folder across the desk. It needs to be lost. Permanently. Nobody will ask questions.',
    options: [
      {
        id: 'lose-it',
        label: 'Lose the folder',
        text: 'Easy credit, and a favor owed.',
        effects: [
          { do: 'credits', n: 18 },
          { do: 'maxLife', n: -3 },
        ],
      },
      {
        id: 'read-it',
        label: 'Read it first',
        text: 'Knowledge is power, and also a liability.',
        effects: [
          { do: 'upgradeRandom', n: 1 },
          { do: 'card', id: VT_PAPERWORK_ID },
        ],
      },
      {
        id: 'refuse',
        label: 'Refuse',
        text: 'A clear conscience is restful.',
        effects: [{ do: 'life', n: 10 }],
      },
    ],
  },
  {
    id: 'scholarship',
    title: 'The Unclaimed Scholarship',
    art: art('encounters/the-unclaimed-scholarship'),
    text: 'A full-ride scholarship nobody has claimed for nine years. The name on it has been scratched out with what looks like a claw.',
    options: [
      {
        id: 'claim',
        label: 'Claim it',
        text: 'Finders keepers.',
        effects: [{ do: 'credits', n: 20 }],
      },
      {
        id: 'give',
        label: 'Give it to a classmate',
        text: 'They will remember this, and so will your partner.',
        effects: [{ do: 'bond', n: 1 }, { do: 'gift' }],
      },
      {
        id: 'investigate',
        label: 'Find out whose it was',
        text: 'The archive stacks have answers and old grudges.',
        effects: [{ do: 'choose', mode: 'upgrade', count: 1 }],
      },
    ],
  },
  {
    id: 'stray-blade',
    title: 'The Stray Blade Arrives',
    art: art('encounters/the-stray-blade-arrives'),
    text: 'A sword is embedded in the quad fountain. The fencing club is pretending not to want it.',
    options: [
      {
        id: 'pull',
        label: 'Pull the sword',
        text: 'Worthy, or wet?',
        effects: [
          {
            do: 'gamble',
            odds: 0.5,
            win: [{ do: 'gadget' }],
            lose: [{ do: 'life', n: -8 }],
            winText: 'It slides free with a choir sound.',
            loseText: 'The fountain disagrees, forcefully.',
          },
        ],
      },
      {
        id: 'club',
        label: 'Let the fencers have it',
        text: 'They offer you a recruit in thanks.',
        effects: [{ do: 'gift' }],
      },
      {
        id: 'leave',
        label: 'Walk away',
        text: 'Some swords are somebody else’s plot.',
        effects: [{ do: 'life', n: 4 }],
      },
    ],
  },
  {
    id: 'roof',
    title: 'A Promise on the Roof',
    art: art('encounters/a-promise-on-the-roof'),
    text: 'Your partner is on the roof again, watching the city lights and not saying what is on their mind.',
    options: [
      {
        id: 'talk',
        label: 'Sit and talk',
        text: 'No fixing anything. Just listening.',
        effects: [
          { do: 'bond', n: 1 },
          { do: 'life', n: 6 },
        ],
      },
      {
        id: 'train',
        label: 'Train until sunrise',
        text: 'Work it out the other way.',
        effects: [{ do: 'choose', mode: 'upgrade', count: 1 }],
      },
      {
        id: 'space',
        label: 'Give them space',
        text: 'They nod. Tomorrow, maybe.',
        effects: [{ do: 'life', n: 3 }],
      },
    ],
  },
  {
    id: 'flood',
    title: 'The Natatorium Floods',
    art: art('incidents/flood'),
    text: 'Somebody fed the pool filter a growth serum. The water is rising toward the library.',
    options: [
      {
        id: 'hold',
        label: 'Hold back the water',
        text: 'It is heavy. You get stronger holding it.',
        effects: [
          { do: 'life', n: -5 },
          { do: 'maxLife', n: 4 },
        ],
      },
      {
        id: 'redirect',
        label: "Redirect it into a rival's dorm",
        text: 'Petty. Effective. Paperwork follows.',
        effects: [
          { do: 'credits', n: 12 },
          { do: 'card', id: VT_PAPERWORK_ID },
        ],
      },
      {
        id: 'books',
        label: 'Save the library',
        text: 'The librarians teach you to file.',
        effects: [{ do: 'choose', mode: 'remove', count: 1 }],
      },
    ],
  },
  {
    id: 'monorail',
    title: 'Runaway Monorail',
    art: art('incidents/monorail'),
    text: 'The campus monorail has decided it is a rollercoaster. It has passengers.',
    options: [
      {
        id: 'stop',
        label: 'Stop it bare-handed',
        text: 'Painful, legendary.',
        effects: [
          { do: 'life', n: -8 },
          { do: 'upgradeRandom', n: 3 },
        ],
      },
      {
        id: 'reroute',
        label: 'Throw the switch',
        text: 'Clean and clever. A grateful passenger joins up.',
        effects: [{ do: 'gift' }],
      },
      {
        id: 'ride',
        label: 'Ride it into the city',
        text: 'Sell the footage.',
        effects: [{ do: 'credits', n: 14 }],
      },
    ],
  },
  {
    id: 'museum',
    title: 'The Mummy Was a Robot',
    art: art('incidents/museum'),
    text: 'The campus museum mummy is unwrapping itself to reveal servo motors and a deep longing for purpose.',
    options: [
      {
        id: 'adopt',
        label: 'Recruit it',
        text: 'It wants a hobby. Fighting is a hobby.',
        effects: [{ do: 'card', id: VT_MUMMY_ID }],
      },
      {
        id: 'scrap',
        label: 'Strip it for parts',
        text: 'There is a gadget in there somewhere.',
        effects: [{ do: 'gadget' }, { do: 'bond', n: -1 }],
      },
      {
        id: 'return',
        label: 'Return it to the exhibit',
        text: 'The curator pays a finder’s fee.',
        effects: [{ do: 'credits', n: 12 }],
      },
    ],
  },
  {
    id: 'garden',
    title: 'The Singing Conservatory',
    art: art('incidents/garden'),
    text: 'Every plant in the botanical conservatory is singing in four-part harmony, and the ficus is flat.',
    options: [
      {
        id: 'prune',
        label: 'Prune the ficus',
        text: 'Cut what is holding you back.',
        effects: [{ do: 'choose', mode: 'remove', count: 1 }],
      },
      {
        id: 'listen',
        label: 'Sit and listen',
        text: 'It is surprisingly restful.',
        effects: [{ do: 'life', n: 10 }],
      },
      {
        id: 'record',
        label: 'Record an album',
        text: 'Botanical lo-fi sells.',
        effects: [{ do: 'credits', n: 10 }],
      },
    ],
  },
  {
    id: 'broadcast',
    title: 'Pirate Broadcast',
    art: art('incidents/broadcast'),
    text: 'Someone hijacked campus radio to read villain manifestos between smooth-jazz tracks.',
    options: [
      {
        id: 'trace',
        label: 'Trace the signal',
        text: 'Learn their tricks on the way.',
        effects: [
          { do: 'choose', mode: 'upgrade', count: 1 },
          { do: 'credits', n: 6 },
        ],
      },
      {
        id: 'cohost',
        label: 'Co-host the show',
        text: 'Ratings are up. So is the paperwork.',
        effects: [
          { do: 'credits', n: 16 },
          { do: 'card', id: VT_PAPERWORK_ID },
        ],
      },
      {
        id: 'dance',
        label: 'Dance with your partner',
        text: 'It is a really good saxophone solo.',
        effects: [
          { do: 'bond', n: 1 },
          { do: 'life', n: 4 },
        ],
      },
    ],
  },
  {
    id: 'skybridge',
    title: 'The Skybridge Sags',
    art: art('incidents/skybridge'),
    text: 'The skybridge between the dorms and the lab is bending like a hammock. People are on it.',
    options: [
      {
        id: 'hold',
        label: 'Hold it up',
        text: 'Your back will remember this. So will your legs.',
        effects: [
          { do: 'life', n: -6 },
          { do: 'maxLife', n: 5 },
        ],
      },
      {
        id: 'evacuate',
        label: 'Evacuate it',
        text: 'Your partner takes one end, you take the other.',
        effects: [{ do: 'bond', n: 1 }],
      },
      {
        id: 'tickets',
        label: 'Sell tickets',
        text: 'Thrill ride. Waivers required.',
        effects: [
          { do: 'credits', n: 18 },
          { do: 'card', id: VT_PAPERWORK_ID },
        ],
      },
    ],
  },
]

export const VT_NODE_ART = {
  bout: art('districts/training-arena'),
  monster: art('districts/industrial-foundry'),
  lab: art('districts/engineering-workshop'),
  store: art('districts/night-bazaar'),
  infirmary: art('districts/infirmary'),
  club: art('districts/student-commons'),
  detention: art('districts/ethics-hall'),
  date: art('districts/botanical-conservatory'),
} as const
