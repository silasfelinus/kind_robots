import { seededHash } from './prototypes'

export interface TowerStoryAction {
  label: string
  chip: string
  result: string
  cost: number
  gain?: number
  scars?: number
  guard?: number
}

interface TowerStory {
  key: string
  title: string
  scene: string
  art: number
  actions: readonly TowerStoryAction[]
}

export const TOWER_STORIES: readonly TowerStory[] = [
  {
    key: 'runaway-experiment',
    title: 'The Runaway Experiment',
    scene:
      'A lab escapee with a cracked tracking collar begs you to hide them beneath your coat. The retrieval squad is one landing behind.',
    art: 284097,
    actions: [
      {
        label: 'Smash the collar',
        chip: '+2 guard · +2 scars',
        result:
          'The collar bursts. Your new friend welds a shield to your jacket.',
        cost: 0,
        scars: 2,
        guard: 2,
      },
      {
        label: 'Sell the tracking code',
        chip: '+4 Scrap · +1 scar',
        result:
          'The bounty terminal pays out. The escapee claws you and vanishes.',
        cost: 0,
        gain: 4,
        scars: 1,
      },
      {
        label: 'Buy a clean exit',
        chip: '2 Scrap · heal 3 scars',
        result: 'A smuggler hides you both and patches your wounds.',
        cost: 2,
        scars: -3,
      },
    ],
  },
  {
    key: 'bootleg-encore',
    title: 'Bootleg Encore',
    scene:
      'A Bloodfairy bootlegger offers a forbidden encore on a cassette that hums through its plastic shell.',
    art: 284098,
    actions: [
      {
        label: 'Crank it to eleven',
        chip: '+3 guard · +2 scars',
        result:
          'The feedback welds a protective shell around you and burns your ears.',
        cost: 0,
        guard: 3,
        scars: 2,
      },
      {
        label: 'Pay the band',
        chip: '2 Scrap · heal 4 scars',
        result: 'The band plays an acoustic set while you recuperate.',
        cost: 2,
        scars: -4,
      },
      {
        label: 'Busk together',
        chip: '+2 Scrap',
        result: 'The crowd tips a surprisingly competent duet.',
        cost: 0,
        gain: 2,
      },
    ],
  },
  {
    key: 'scrap-surgeon',
    title: 'Scrap Surgeon',
    scene:
      'An Ironjaw surgeon offers a replacement rib cage. The previous owner is still arguing over the warranty.',
    art: 284099,
    actions: [
      {
        label: 'Take the experimental graft',
        chip: '+3 guard · +3 scars',
        result: 'The new ribs lock into place. The procedure is not gentle.',
        cost: 0,
        guard: 3,
        scars: 3,
      },
      {
        label: 'Ask for ordinary stitches',
        chip: '1 Scrap · heal 4 scars',
        result: 'The surgeon grudgingly performs a sensible procedure.',
        cost: 1,
        scars: -4,
      },
      {
        label: 'Donate spare hardware',
        chip: '2 Scrap · +2 guard',
        result: 'The waiting patients fashion you a makeshift breastplate.',
        cost: 2,
        guard: 2,
      },
    ],
  },
  {
    key: 'drowned-mailbag',
    title: 'The Drowned Mailbag',
    scene:
      'An Undertow courier has lost a bag of love letters in the flooded stairwell. Something in the water is opening them.',
    art: 284100,
    actions: [
      {
        label: 'Dive for the letters',
        chip: '+3 Scrap · +2 scars',
        result:
          'The courier pays you. The water leaves tooth-shaped souvenirs.',
        cost: 0,
        gain: 3,
        scars: 2,
      },
      {
        label: 'Fish them out with a hook',
        chip: '1 Scrap · +2 guard',
        result: 'The grateful courier gifts you a reinforced diving vest.',
        cost: 1,
        guard: 2,
      },
      {
        label: 'Help rewrite the letters',
        chip: 'Heal 2 scars',
        result:
          'You rest at the post office while the courier reconstructs every message.',
        cost: 0,
        scars: -2,
      },
    ],
  },
  {
    key: 'velvet-toll',
    title: 'The Velvet Toll',
    scene:
      'An Anarkiss usher blocks a secret stair with a velvet rope. Admission requires a confession or something shiny.',
    art: 284101,
    actions: [
      {
        label: 'Confess your worst encore',
        chip: '+2 guard · +1 scar',
        result:
          'The usher applauds your honesty and pins a steel rose through your lapel.',
        cost: 0,
        guard: 2,
        scars: 1,
      },
      {
        label: 'Buy a backstage pass',
        chip: '2 Scrap · heal 5 scars',
        result:
          'You spend the intermission in the dressing room with a first-aid kit.',
        cost: 2,
        scars: -5,
      },
      {
        label: 'Work the coat check',
        chip: '+2 Scrap',
        result: 'The usher lets you keep the tips, but not the coats.',
        cost: 0,
        gain: 2,
      },
    ],
  },
  {
    key: 'meat-tithe',
    title: 'The Meat Tithe',
    scene:
      'A Meat Exchange priest counts offerings beside a hungry altar. Its collection plate has several rows of teeth.',
    art: 284102,
    actions: [
      {
        label: 'Pay someone else’s tithe',
        chip: '3 Scrap · +3 guard',
        result: 'The freed debtor hands you their protective contract seal.',
        cost: 3,
        guard: 3,
      },
      {
        label: 'Steal the offerings',
        chip: '+5 Scrap · +4 scars',
        result: 'The plate bites hard before you wrestle the offerings away.',
        cost: 0,
        gain: 5,
        scars: 4,
      },
      {
        label: 'Offer a little blood',
        chip: '+2 Scrap · +1 scar',
        result: 'The altar accepts a tiny donation and refunds the excess.',
        cost: 0,
        gain: 2,
        scars: 1,
      },
    ],
  },
  {
    key: 'last-elevator',
    title: 'The Last Elevator',
    scene:
      'The last functioning elevator can carry you or a trapped maintenance crew. Its motor is smoking.',
    art: 284103,
    actions: [
      {
        label: 'Send the crew up first',
        chip: '+3 guard · +2 scars',
        result:
          'You climb the shaft. The crew lowers a plate of protective steel.',
        cost: 0,
        guard: 3,
        scars: 2,
      },
      {
        label: 'Take the ride alone',
        chip: 'Heal 4 scars',
        result:
          'You catch your breath in the lift as the crew heads for the stairs.',
        cost: 0,
        scars: -4,
      },
      {
        label: 'Repair the motor',
        chip: '2 Scrap · +2 guard · heal 2 scars',
        result:
          'Everyone rides safely, and the crew reinforces your equipment.',
        cost: 2,
        guard: 2,
        scars: -2,
      },
    ],
  },
  {
    key: 'stray-signal',
    title: 'Stray Signal',
    scene:
      'A broken radio repeats a rival crew’s distress signal. A second voice offers payment for silence.',
    art: 284104,
    actions: [
      {
        label: 'Relay the distress call',
        chip: '+2 guard · +1 scar',
        result:
          'A rescue crew repays you with armor; the jammer singes your hand.',
        cost: 0,
        guard: 2,
        scars: 1,
      },
      {
        label: 'Take the hush money',
        chip: '+4 Scrap',
        result:
          'The station goes quiet. The promised payment appears in the chute.',
        cost: 0,
        gain: 4,
      },
      {
        label: 'Jam both frequencies',
        chip: '1 Scrap · heal 3 scars',
        result:
          'The quiet lets you sleep without the tower shouting in your ear.',
        cost: 1,
        scars: -3,
      },
    ],
  },
  {
    key: 'union-picket',
    title: 'Union Picket',
    scene:
      'Foundry workers block a staircase with broken machinery. Their strike kitchen is running out of fuel.',
    art: 284105,
    actions: [
      {
        label: 'Fund the strike kitchen',
        chip: '2 Scrap · +2 guard',
        result: 'The workers share their lunch and a plate of slag armor.',
        cost: 2,
        guard: 2,
      },
      {
        label: 'Help hold the line',
        chip: '+3 Scrap · +2 scars',
        result:
          'You earn a shift’s pay and a few bruises when the overseer arrives.',
        cost: 0,
        gain: 3,
        scars: 2,
      },
      {
        label: 'Take a quiet break',
        chip: 'Heal 3 scars',
        result:
          'Nobody objects when you sit down with the exhausted night shift.',
        cost: 0,
        scars: -3,
      },
    ],
  },
  {
    key: 'mirror-tax',
    title: 'Mirror Tax',
    scene:
      'An occult mirror demands payment from every reflection. Yours is carrying considerably more Scrap than you are.',
    art: 284106,
    actions: [
      {
        label: 'Trade reflections',
        chip: '+4 Scrap · +2 scars',
        result:
          'Your reflection hands over its purse and takes two bites in return.',
        cost: 0,
        gain: 4,
        scars: 2,
      },
      {
        label: 'Pay the reflection',
        chip: '2 Scrap · +3 guard',
        result: 'It gives you a shining double of its armor.',
        cost: 2,
        guard: 3,
      },
      {
        label: 'Turn the mirror around',
        chip: 'Heal 2 scars',
        result: 'You enjoy an unusually peaceful moment without your double.',
        cost: 0,
        scars: -2,
      },
    ],
  },
  {
    key: 'gutter-feast',
    title: 'Gutter Feast',
    scene:
      'A Catgirl cook has laid out a banquet beneath a leaking pipe. The guests are arguing about who deserves seconds.',
    art: 284107,
    actions: [
      {
        label: 'Feed the hungry guests',
        chip: '1 Scrap · +2 guard',
        result: 'The cook lends you a formidable cast-iron apron.',
        cost: 1,
        guard: 2,
      },
      {
        label: 'Eat the glowing stew',
        chip: 'Heal 5 scars · lose 1 guard',
        result: 'The stew knits wounds but melts a little of your armor.',
        cost: 0,
        scars: -5,
        guard: -1,
      },
      {
        label: 'Wash the dishes',
        chip: '+2 Scrap',
        result: 'You leave with clean paws and a modest wage.',
        cost: 0,
        gain: 2,
      },
    ],
  },
  {
    key: 'false-summit',
    title: 'False Summit',
    scene:
      'A fraudulent summit announcer sells medals to exhausted climbers. A real staircase is hidden behind the podium.',
    art: 284108,
    actions: [
      {
        label: 'Expose the scam',
        chip: '+3 guard · +2 scars',
        result:
          'The crowd tears down the podium and gives you its reinforced panels.',
        cost: 0,
        guard: 3,
        scars: 2,
      },
      {
        label: 'Buy the souvenir',
        chip: '2 Scrap · heal 4 scars',
        result:
          'The overpriced medal comes with a surprisingly comfortable bench.',
        cost: 2,
        scars: -4,
      },
      {
        label: 'Run the ticket booth',
        chip: '+3 Scrap · +1 scar',
        result:
          'You earn a commission before an angry climber punches the booth.',
        cost: 0,
        gain: 3,
        scars: 1,
      },
    ],
  },
]

interface TowerDeckScene {
  key: string
  title: string
  scene: string
  art: number
  reward: string
  cost: number
  count: number
}

const DECK_SCENES: Record<string, readonly TowerDeckScene[]> = {
  clinic: [
    {
      key: 'rest-clinic',
      title: 'Patchwork Clinic',
      scene:
        'A tired backstreet medic waves you toward a reinforced examination table.',
      art: 284117,
      reward: 'Recover scars or spend Scrap for guard',
      cost: 0,
      count: 0,
    },
  ],
  modifier: [
    {
      key: 'modifier-vault',
      title: 'Modifier Vault',
      scene:
        'A sealed vault contains a protective graft with a very personal price tag.',
      art: 284118,
      reward: 'Trade scars for guard or leave',
      cost: 0,
      count: 0,
    },
  ],
  merchant: [
    {
      key: 'merchant-scrap',
      title: 'Scrap Merchant',
      scene: 'A wheeled stall of salvaged fighters rattles beside the stairs.',
      art: 284109,
      reward: 'Buy one run card for 3 Scrap or decline',
      cost: 3,
      count: 3,
    },
    {
      key: 'merchant-velvet',
      title: 'Velvet Merchant',
      scene: 'An usher flips open a velvet case of illicit collectibles.',
      art: 284110,
      reward: 'Buy one run card for 2 Scrap or decline',
      cost: 2,
      count: 3,
    },
  ],
  destroyer: [
    {
      key: 'destroyer-shredder',
      title: 'Card Shredder',
      scene: 'A rusted machine chews through a stack of unwanted cards.',
      art: 284111,
      reward: 'Remove one run card for 1 Scrap or decline',
      cost: 1,
      count: 3,
    },
    {
      key: 'destroyer-furnace',
      title: 'Card Furnace',
      scene: 'A furnace operator offers to incinerate your excess baggage.',
      art: 284112,
      reward: 'Remove one run card for free or decline',
      cost: 0,
      count: 3,
    },
  ],
  gift: [
    {
      key: 'gift-cache',
      title: 'Hidden Cache',
      scene: 'Two intact cards glint inside a forgotten wall safe.',
      art: 284113,
      reward: 'Choose one of two free run cards or decline',
      cost: 0,
      count: 2,
    },
    {
      key: 'gift-stranger',
      title: 'Stranger’s Gift',
      scene: 'A stranger in a raincoat fans three cards and refuses payment.',
      art: 284114,
      reward: 'Choose one of three free run cards or decline',
      cost: 0,
      count: 3,
    },
  ],
  upgrade: [
    {
      key: 'upgrade-clinic',
      title: 'Evolution Clinic',
      scene:
        'A medic with a portable mutagen kit offers a permanent run treatment.',
      art: 284115,
      reward: 'Evolve one run card to level 2 for 2 Scrap or decline',
      cost: 2,
      count: 3,
    },
    {
      key: 'upgrade-forge',
      title: 'Evolution Forge',
      scene:
        'An Ironjaw smith stokes a furnace that transforms cards instead of destroying them.',
      art: 284116,
      reward: 'Evolve one run card to level 2 for 3 Scrap or decline',
      cost: 3,
      count: 3,
    },
  ],
}

export function towerStory(key: string | undefined) {
  return TOWER_STORIES.find((entry) => entry.key === key)
}

export function towerDeckScene(key: string | undefined) {
  return Object.values(DECK_SCENES)
    .flat()
    .find((entry) => entry.key === key)
}

export function towerAuthoredScene(
  seed: number,
  floor: number,
  index: number,
  kind: string,
) {
  if (kind === 'narrative') {
    const pool = [...TOWER_STORIES]
    const order = []
    while (pool.length)
      order.push(
        pool.splice(seededHash(seed, 2101, pool.length) % pool.length, 1)[0]!,
      )
    const slot = [2, 5, 8].indexOf(floor) * 2 + index
    const scene = order[slot]
    return (
      scene && {
        ...scene,
        reward: 'Choose an action with lasting run consequences',
      }
    )
  }
  const variants = DECK_SCENES[kind]
  return variants?.[(seededHash(seed, floor, 2201) + index) % variants.length]
}

export function towerEncounterArtId(key: string | undefined): number | null {
  return towerStory(key)?.art ?? towerDeckScene(key)?.art ?? null
}
