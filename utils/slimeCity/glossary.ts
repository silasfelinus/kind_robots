export interface ClashGlossaryEntry {
  term: string
  definition: string
  aliases: string[]
  icon?: string
}

export const CLASH_GLOSSARY: ClashGlossaryEntry[] = [
  {
    term: 'Alley',
    definition: 'One of the five fighting lanes.',
    aliases: ['alley', 'alleys'],
  },
  {
    term: 'Ambush',
    icon: 'ϟ',
    definition:
      'A new fighter can strike immediately and gains 1 attack on its first strike.',
    aliases: ['ambush'],
  },
  { term: 'Armor', definition: 'Reduces incoming damage.', aliases: ['armor'] },
  {
    term: 'Arrive',
    icon: '↘',
    definition:
      'An effect that happens when the fighter enters the battlefield.',
    aliases: ['arrive', 'arrival'],
  },
  {
    term: 'Attack / power',
    definition: 'How much damage a fighter deals.',
    aliases: ['attack', 'power'],
  },
  {
    term: 'Boss',
    definition: 'Your crew leader. Lose when your boss runs out of life.',
    aliases: ['boss', 'bosses'],
  },
  {
    term: 'Bulldoze',
    icon: '»',
    definition:
      'Extra damage after defeating a fighter hits the rival boss. A 5-damage hit on an unarmored fighter with 2 life deals 3 damage to the boss.',
    aliases: ['bulldoze'],
  },
  {
    term: 'Cast',
    icon: '✦',
    definition: 'Use a spell for its stated effect.',
    aliases: ['cast'],
  },
  {
    term: 'Collect',
    icon: '✚',
    definition: 'Gain 1 attack when defeating a fighter.',
    aliases: ['collect'],
  },
  {
    term: 'Evolution',
    definition:
      'Playing a card unlocks its next level for the match, up to level 3.',
    aliases: ['evolution', 'evolve', 'evolves'],
  },
  {
    term: 'Faction power',
    definition: "A crew's special ability, usable once per match.",
    aliases: ['faction power', 'faction powers'],
  },
  {
    term: 'Leech',
    icon: '♥',
    definition: 'Heal 1 life when this fighter hits.',
    aliases: ['leech'],
  },
  {
    term: 'New',
    definition:
      'A fighter that just entered play; normally it can block but cannot strike yet.',
    aliases: ['new'],
  },
  {
    term: 'Overcharge',
    definition:
      'A stronger faction power when your boss is at half life or less, or you fill all five alleys.',
    aliases: ['overcharge', 'overcharged'],
  },
  {
    term: 'Overkill',
    definition:
      'Damage left over after a fighter runs out of life. Normally this extra damage is lost.',
    aliases: ['overkill', 'extra damage'],
  },
  {
    term: 'Pierce',
    icon: '➶',
    definition: 'Ignore 1 point of armor.',
    aliases: ['pierce'],
  },
  {
    term: 'Regen',
    icon: '✿',
    definition: 'Heal 1 life after each round.',
    aliases: ['regen'],
  },
  {
    term: 'Shield',
    icon: '⬟',
    definition: 'Temporary protection against damage.',
    aliases: ['shield', 'shielded'],
  },
  {
    term: 'Snare',
    icon: '⌗',
    definition: 'Stuns the rival it hits.',
    aliases: ['snare'],
  },
  {
    term: 'Stun',
    icon: '⊘',
    definition:
      'Root and stun mean the same thing in Clash. The fighter cannot attack, counterattack or use Tap until the end of its next turn; it still occupies its lane.',
    aliases: ['stun', 'stuns', 'stunned', 'root', 'roots', 'rooted', 'rooting'],
  },
  {
    term: 'Charm',
    icon: '♥',
    definition:
      'The charmed rival fighter crosses to an empty alley on your side, enamored: stunned and at 0 power until your next turn, then it fights for you. It keeps its life and level. If no alley on your side is empty, the charm fails. When it falls or leaves, its card goes back to its owner.',
    aliases: ['charm', 'charms', 'charmed', 'enamored'],
  },
  {
    term: 'Prowl',
    icon: '⇆',
    definition:
      'Once on each of your turns, before it strikes, a prowler may step into an empty adjacent alley on your side. Moving does not spend a card play or its strike. A stunned fighter cannot prowl, and a rival trap in the new alley still springs.',
    aliases: ['prowl', 'prowls', 'prowler'],
  },
  {
    term: 'Rig',
    icon: '⚙',
    definition:
      'Gear with a rig can be played into an empty alley on your side, where it stands as a small fighter wearing itself. On an ally it is ordinary gear. A rig that falls goes to your discard pile.',
    aliases: ['rig', 'rigs'],
  },
  {
    term: 'Relay',
    icon: '⇢',
    definition:
      'When the fighter wearing relay gear falls, the gear jumps to the ally beside it with the most life and gives that ally its own effect, so the play is not lost with its wearer.',
    aliases: ['relay', 'relays'],
  },
  {
    term: 'Push',
    icon: '⇥',
    definition:
      'Shoves a rival fighter into an empty adjacent alley on its own side, preferring one where your fighter waits across. A trap there springs.',
    aliases: ['push', 'pushes', 'herds', 'shoved'],
  },
  {
    term: 'Devour',
    icon: '☠',
    definition:
      'A fighter the trap knocks out is banished: no last breath, no discard, no revive.',
    aliases: ['devour', 'devours'],
  },
  {
    term: 'Swarm',
    icon: '✣',
    definition:
      'Gain 1 attack when beside an ally (Bloodsprite: 1, 2 or 3 by level).',
    aliases: ['swarm'],
  },
  {
    term: 'Foe across + sides',
    icon: '⇶',
    definition:
      'The rival fighter in the alley across from this one and the rival fighters in the two alleys beside that one: up to three foes.',
    aliases: ['foe across + sides', 'across + sides'],
  },
  {
    // Silas, card review #1403 (Madame Blast Radius): "What are adjacent
    // foes? Facing or those next to them as well?"
    term: 'Adjacent',
    definition:
      'The two alleys right beside this one. Adjacent foes are the rival fighters beside the one across, not the foe directly across; Foe across + sides covers all three. Adjacent allies are your fighters in the alleys beside this one.',
    aliases: ['adjacent foes', 'adjacent foe', 'adjacent allies', 'adjacent'],
  },
  {
    term: 'Skip strike',
    icon: '↷',
    definition:
      'Use the stated ability instead of this fighter’s strike for the turn.',
    aliases: ['tap', 'skip strike'],
  },
  {
    term: 'Toughness / life',
    definition: 'Damage a fighter can still take. At zero life it is defeated.',
    aliases: ['toughness', 'life', 'hp'],
  },
  {
    term: 'Trash',
    definition:
      'Remove cards from the top of a deck for the rest of the match. They are not drawn, played or shuffled back.',
    aliases: ['trash', 'trashes'],
  },
  {
    term: 'Trap',
    icon: '◇',
    definition:
      'A hidden card that springs on the next rival fighter to enter its alley or strike through it unblocked. Some also spring on a foe that strikes your fighter there, or on a rival arriving next door, and each does something of its own to its victim.',
    aliases: ['trap', 'traps'],
  },
  {
    term: 'Countdown',
    definition:
      'Ticks once at the start of each of your turns. When it reaches its number the effect fires, and the count starts over.',
    aliases: ['countdown'],
  },
  {
    term: 'Gain a level',
    definition:
      'The fighter jumps straight to its next evolution stage, stats and abilities included. Level 3 is the top.',
    aliases: ['gain a level', 'gains a level'],
  },
  {
    term: 'Top of the deck',
    definition:
      "The fighter leaves the battlefield and goes back on top of its owner's deck, so it is that side's next draw.",
    aliases: ["top of its owner's deck"],
  },
  {
    term: 'Kin',
    definition:
      'A set piece gets stronger for every other piece of its set its side has out.',
    aliases: ['kin'],
  },
  {
    term: 'Fusion',
    definition:
      'When every piece of a set stands side by side in neighboring alleys, they fuse into one giant fighter that strikes from all of those alleys and shares one life pool. It falls as one, and charm, push and swap effects cannot split it.',
    aliases: ['fusion', 'fused', 'fuse into'],
  },
  {
    term: 'Volatile',
    icon: '✹',
    definition:
      "When it falls, the fighter deals its Volatile number to the rival fighter across its alley, or to the rival boss if that alley is empty. The card shows the number: 1, or 2 on a few cards. An Anarkiss fighter's number grows by 1 at each level, up to 3; power boosts never change it. Removing Volatile prevents the explosion.",
    aliases: ['volatile'],
  },
]

const byAlias = new Map(
  CLASH_GLOSSARY.flatMap((entry) =>
    entry.aliases.map((alias) => [alias, entry] as const),
  ),
)
const pattern = Array.from(byAlias.keys())
  .sort((a, b) => b.length - a.length)
  .join('|')

export function clashGlossaryEntry(term: string) {
  return byAlias.get(term.toLowerCase())
}

export function clashGlossaryParts(text: string) {
  return text
    .split(new RegExp('\\b(' + pattern + ')\\b', 'gi'))
    .filter(Boolean)
    .map((text) => ({ text, entry: byAlias.get(text.toLowerCase()) }))
}
