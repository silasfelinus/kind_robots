import type { ElementSeed } from '../types'

export const MAGIC: ElementSeed[] = [
  {
    id: 'magic',
    name: 'Magic',
    from: [
      ['fairy-ring', 'moon'],
      ['fairy-ring', 'night'],
      ['fairy-ring', 'human'],
      ['crystal', 'moon'],
      ['crystal', 'dream'],
      ['crystal', 'imagination'],
      ['imagination', 'energy'],
      ['smoke', 'mirror'],
    ],
    riddle:
      'Wait beside the circle of small round hats until the silver lantern is directly overhead. Bring nothing made of iron.',
    note: 'The room was rather hoping you would find that one.',
    globe:
      'Violet and gold sparks braiding themselves into knots nobody has a name for.',
  },
  {
    id: 'witch',
    name: 'Witch',
    from: [
      ['human', 'magic'],
      ['human', 'cauldron'],
      ['human', 'potion'],
      ['human', 'broomstick'],
      ['human', 'bog'],
    ],
    riddle:
      'Somebody on two legs found out what happens inside the ring at midnight, and bought a hat for it.',
    note: 'Knows every plant by its first name. Do not touch her spoon.',
    globe:
      'A figure in a crooked hat at a tiny cauldron, looking up as if you are late.',
  },
  {
    id: 'wizard',
    name: 'Wizard',
    from: [
      ['human', 'grimoire'],
      ['human', 'wand'],
      ['magic', 'philosophy'],
      ['witch', 'book'],
    ],
    riddle:
      'Lend somebody the book that bites, and they will not come out of the tower until they have grown a beard about it.',
    note: 'Can turn you into a newt. Cannot find his glasses. They are on his hat.',
    globe:
      'A star-robed figure on a tottering pile of books, reading while the sleeve is on fire.',
  },
  {
    id: 'grimoire',
    name: 'Grimoire',
    from: [
      ['magic', 'book'],
      ['magic', 'paper'],
      ['magic', 'library'],
      ['witch', 'paper'],
    ],
    riddle:
      'Pages that ought to have stayed quiet, left overnight inside the ring of small round hats.',
    note: 'Yours is on the desk by the window. It has started writing about you.',
    globe:
      'A chained black book with one eye on the cover, which opens, sees you, and pretends to sleep.',
  },
  {
    id: 'wand',
    name: 'Wand',
    from: [
      ['magic', 'tree'],
      ['magic', 'bamboo'],
      ['magic', 'redwood'],
      ['magic', 'tool'],
      ['witch', 'tree'],
    ],
    riddle:
      'The tall wooden one lost a twig at midnight inside the ring, and the twig came back with ideas.',
    note: 'Do not point it at the cat. The cat has filed a complaint.',
    globe:
      'A knotted wooden wand trailing sparks, turning like a compass toward the nearest mischief.',
  },
  {
    id: 'cauldron',
    name: 'Cauldron',
    from: [
      ['witch', 'metal'],
      ['witch', 'tool'],
      ['witch', 'fire'],
      ['witch', 'campfire'],
      ['magic', 'metal'],
    ],
    riddle:
      'She in the crooked hat asked for something in shiny ore, large, round-bellied, with three feet.',
    note: 'There is now a cauldron on the shelf beside the cauldron. Neither will discuss it.',
    globe:
      'A tiny black cauldron, inside which, if you look closely, a smaller globe is floating.',
  },
  {
    id: 'potion',
    name: 'Potion',
    from: [
      ['magic', 'water'],
      ['magic', 'wine'],
      ['magic', 'honey'],
      ['cauldron', 'water'],
      ['cauldron', 'rain'],
      ['cauldron', 'plant'],
      ['cauldron', 'mushroom'],
      ['cauldron', 'frog'],
    ],
    riddle:
      'What the first and plainest drink of all becomes when it spends midnight in the wrong circle.',
    note: 'Shake well. Do not drink. You drank it, did you not?',
    globe:
      'A corked bottle of swirling pink and teal liquid that hiccups small stars.',
  },
  {
    id: 'broomstick',
    name: 'Broomstick',
    from: [
      ['witch', 'wind'],
      ['witch', 'air'],
      ['witch', 'sky'],
      ['witch', 'grass'],
      ['witch', 'airplane'],
    ],
    riddle:
      'She in the crooked hat was told by a passing gale that she could never keep up.',
    note: 'Good for corners, in both senses.',
    globe:
      'A birch broom doing lazy figures of eight, sweeping up after itself.',
  },
  {
    id: 'familiar',
    name: "Witch's Familiar",
    from: [
      ['cat', 'witch'],
      ['cat', 'magic'],
      ['cat', 'cauldron'],
      ['cat', 'broomstick'],
      ['cat', 'shadow'],
    ],
    riddle:
      'The one who behaves as though it paid for the place moved in with the one in the crooked hat. It is now in charge of both.',
    note: 'It has been in the laboratory since before you arrived. It is judging your shelving.',
    globe:
      'A sleek black cat with lamplight eyes, sitting on a spell book it has no intention of leaving.',
    tags: ['animal', 'feline'],
  },
  {
    id: 'crystal-ball',
    name: 'Crystal Ball',
    from: [
      ['glass', 'magic'],
      ['glass', 'witch'],
      ['crystal', 'witch'],
      ['crystal', 'wizard'],
      ['snow-globe', 'witch'],
    ],
    riddle:
      'See-through stone, blown perfectly round, and left out overnight in the ring. It saw this riddle coming.',
    note: 'It says you will discover something soon. It says that to everybody here.',
    globe:
      'A misty sphere inside the sphere, showing your own hand just before it moves.',
  },
  {
    id: 'dragon',
    name: 'Dragon',
    from: [
      ['lizard', 'fire'],
      ['lizard', 'lava'],
      ['lizard', 'magic'],
      ['dinosaur', 'fire'],
      ['snake', 'fire'],
    ],
    riddle:
      'Give a reptile the hunger of a furnace, and kingdoms shall fear its wings.',
    note: 'The plaque is warm. Do not let it see the gold.',
    globe:
      'A tiny crimson dragon curled around the inside of the glass, breathing a lick of flame when woken.',
  },
  {
    id: 'unicorn',
    name: 'Unicorn',
    from: [
      ['horse', 'rainbow'],
      ['horse', 'magic'],
      ['horse', 'moon'],
    ],
    riddle:
      'The one with hooves galloped straight through all seven colors, and came out with something to point with.',
    note: 'Real, but shy. The narwhal is its cousin in the navy.',
    globe:
      'A white unicorn with a pastel mane, stamping up a small spray of stars.',
  },
  {
    id: 'phoenix',
    name: 'Phoenix',
    from: [
      ['bird', 'fire'],
      ['bird', 'ash'],
      ['bird', 'sun'],
      ['egg', 'fire'],
      ['chicken', 'fire'],
      ['life', 'ash'],
    ],
    riddle:
      'A feathered thing walked into the flames on purpose. It does this every few hundred years to keep its skin nice.',
    note: 'The only creature here that enjoys the cauldron.',
    globe:
      'A scarlet and gold bird bursting into flame, falling as cinders, and hatching again.',
  },
  {
    id: 'mermaid',
    name: 'Mermaid',
    from: [
      ['human', 'fish'],
      ['human', 'kelp'],
      ['fish', 'love'],
      ['fish', 'magic'],
      ['ocean', 'love'],
    ],
    riddle:
      'Half somebody who asks questions, half somebody who suits the deep. She has kept the better half of both.',
    note: 'Last seen in Venice, where the streets are finally sensible.',
    globe:
      'A green-tailed mermaid combing her hair on the steps of a flooded palace.',
  },
  {
    id: 'fairy',
    name: 'Fairy',
    from: [
      ['butterfly', 'magic'],
      ['butterfly', 'fairy-ring'],
      ['butterfly', 'human'],
      ['flower', 'magic'],
      ['flower', 'fairy-ring'],
      ['life', 'magic'],
    ],
    riddle:
      'The rainbow-winged one that went into a cupboard as soup, invited to dance inside the ring.',
    note: 'Tiny, glittering and has already stolen a button.',
    globe:
      'A darting light that, held very still, turns out to have wings and a rude expression.',
  },
  {
    id: 'gnome',
    name: 'Gnome',
    from: [
      ['garden', 'magic'],
      ['garden', 'stone'],
      ['garden', 'mushroom'],
      ['garden', 'fairy-ring'],
      ['mushroom', 'house'],
    ],
    riddle:
      'The ring appeared one night among the foxgloves, and in the morning somebody short was criticizing the compost.',
    note: 'It was not facing that way yesterday.',
    globe:
      'A red-hatted figure fishing in a very small pond, frozen the instant you look at it.',
  },
  {
    id: 'giant',
    name: 'Giant',
    from: [
      ['human', 'mountain'],
      ['human', 'redwood'],
      ['human', 'dinosaur'],
      ['mountain', 'magic'],
    ],
    riddle:
      'Somebody on two legs, if somebody on two legs had been designed by a peak.',
    note: 'Gentle, as a rule. The rule has a height limit.',
    globe:
      'One enormous bare foot and part of an ankle. The rest would not fit.',
  },
  {
    id: 'golem',
    name: 'Golem',
    from: [
      ['brick', 'magic'],
      ['brick', 'life'],
      ['mud', 'magic'],
      ['stone', 'magic'],
      ['magic', 'robot'],
    ],
    riddle:
      'Whisper one word from inside the ring to a square of baked earth, and it will stand up and wait for orders.',
    note: 'Takes instructions literally. Choose them as if your house depended on it.',
    globe:
      'A broad clay figure with a glowing word on its brow, holding a small flower extremely carefully.',
  },
  {
    id: 'kraken',
    name: 'Kraken',
    from: [
      ['octopus', 'boat'],
      ['octopus', 'storm'],
      ['octopus', 'mountain'],
      ['octopus', 'giant'],
      ['octopus', 'magic'],
      ['octopus', 'tsunami'],
    ],
    riddle:
      'The eight-armed genius of the deep has noticed the little wooden thing on its ceiling. It only wants to see how it opens.',
    note: 'It just wants a hug. It is a very large hug.',
    globe:
      'Huge arms rising from black waves around a tiny ship, one of them politely waving.',
  },
  {
    id: 'medusa',
    name: 'Medusa',
    from: [
      ['human', 'snake'],
      ['snake', 'rainbow-hair'],
      ['snake', 'mirror'],
    ],
    riddle:
      "Somebody's hairdresser had only one idea, and it was all neck, and it hissed.",
    note: 'Do not make eye contact with the globe. She has had quite enough of being stared at.',
    globe:
      'A proud woman turned away from you, her hair of small green snakes looking back over her shoulder.',
  },
  {
    id: 'sphinx',
    name: 'Sphinx',
    from: [
      ['cat', 'pyramid'],
      ['cat', 'desert'],
      ['tiger', 'pyramid'],
    ],
    riddle:
      'The one who thinks it paid for the place found a golden stack of triangles in the desert, and simply sat in front of it for four thousand years.',
    note: 'Asks one riddle. You have solved rather more than that by now.',
    globe:
      'A great stone cat with a human face, sand running off its paws, one eyebrow slightly raised.',
    tags: ['feline'],
  },
  {
    id: 'troll',
    name: 'Troll',
    from: [
      ['bridge', 'shadow'],
      ['bridge', 'night'],
      ['bridge', 'giant'],
      ['bridge', 'magic'],
      ['bridge', 'internet'],
      ['internet', 'shadow'],
      ['human', 'internet'],
    ],
    riddle:
      'Where the flat way walks over the water, look in the dark bit beneath. Do not feed me. Do not reply to me.',
    note: 'Turns to stone in daylight, or whenever anybody asks for a source.',
    globe:
      'Two yellow eyes and a very large nose under a mossy arch, holding a hand out for coins.',
  },
  {
    id: 'leprechaun',
    name: 'Leprechaun',
    from: [
      ['rainbow', 'gold'],
      ['clover', 'human'],
      ['clover', 'magic'],
      ['clover', 'gold'],
      ['gold', 'magic'],
    ],
    riddle:
      'Follow the seven colors down to where they touch the ground. Somebody small is sitting on the color of noon, and he has seen you.',
    note: 'You looked away, did you not? That is how he does it.',
    globe:
      'A tiny cobbler in green beside a pot of coins, gone the moment you blink.',
  },
  {
    id: 'ghost',
    name: 'Ghost',
    from: [
      ['graveyard', 'memory'],
      ['graveyard', 'night'],
      ['graveyard', 'human'],
      ['graveyard', 'wind'],
      ['graveyard', 'magic'],
      ['grief', 'night'],
      ['ruins', 'night'],
    ],
    riddle:
      "In the quiet place with the stones, somebody's photographs got up and went for a walk.",
    note: 'Mostly just wants to know whether you have moved the furniture.',
    globe:
      'A pale sheet-like figure drifting through the plaque and back, holding a teacup.',
  },
  {
    id: 'zombie',
    name: 'Zombie',
    from: [
      ['graveyard', 'life'],
      ['graveyard', 'energy'],
      ['graveyard', 'lightning'],
      ['graveyard', 'potion'],
      ['human', 'spore'],
      ['human', 'puppeteer-fungus'],
      ['ghost', 'life'],
    ],
    riddle:
      'A heartbeat was returned to the quiet place with the stones, by somebody who had not read the instructions.',
    note: 'Slow, polite and only after one thing. You do have a nice one.',
    globe:
      'A shambling gentleman in a good suit, tipping his hat, and then having to pick it up. And his hand.',
  },
  {
    id: 'vampire',
    name: 'Vampire',
    from: [
      ['human', 'bat'],
      ['bat', 'castle'],
      ['bat', 'graveyard'],
      ['bat', 'monarch'],
      ['bat', 'magic'],
      ['wine', 'night'],
    ],
    riddle:
      'Somebody swapped sleeping habits with the leather-winged one on the ceiling, and has not enjoyed a sunrise since.',
    note: 'Must be invited in. Please check that nobody has invited him in.',
    globe:
      'A caped silhouette at a tall window, frowning at a mirror with nobody in it.',
  },
  {
    id: 'werewolf',
    name: 'Werewolf',
    from: [
      ['wolf', 'moon'],
      ['wolf', 'night'],
      ['wolf', 'magic'],
      ['dog', 'magic'],
      ['human', 'moon'],
    ],
    riddle:
      'The howler of the woods and the silver lantern have an arrangement. It runs monthly, and it is very hard on pants.',
    note: 'The rest of the time he is an accountant.',
    globe: 'A figure on a hill whose shadow changes shape before he does.',
  },
  {
    id: 'bigfoot',
    name: 'Bigfoot',
    from: [
      ['monkey', 'redwood'],
      ['monkey', 'mountain'],
      ['monkey', 'snow'],
      ['giant', 'forest'],
      ['giant', 'redwood'],
      ['forest', 'story'],
      ['camera', 'forest'],
    ],
    riddle:
      'The one with four hands and no homework moved in under the great russet trunks, grew nine feet tall, and stopped returning calls.',
    note: "Humboldt County's most private resident. The photograph is always blurry because he is always blurry.",
    globe:
      'A shaggy shape striding between enormous trunks, out of focus from every angle.',
  },
  {
    id: 'philosophers-stone',
    name: "Philosopher's Stone",
    from: [
      ['stone', 'philosophy'],
      ['gold', 'philosophy'],
      ['crystal', 'philosophy'],
      ['stone', 'wizard'],
      ['stone', 'alchemy'],
    ],
    riddle:
      'They searched four hundred years and burned down several universities. All it took was a rock, and a good long talk about chairs.',
    note: 'Turns lead to gold, cures all ills and makes an excellent doorstop.',
    globe:
      'A plain red stone, very faintly warm, around which everything briefly turns golden.',
  },
  {
    id: 'mandrake',
    name: 'Mandrake',
    from: [
      ['plant', 'fear'],
      ['plant', 'nightmare'],
      ['plant', 'magic'],
      ['seed', 'magic'],
      ['seed', 'witch'],
      ['garden', 'witch'],
    ],
    riddle:
      'A green thing so frightened of being pulled out of bed that its scream could stop a clock.',
    note: 'Earplugs are in the second drawer. The second drawer is screaming.',
    globe:
      'A leafy pot from which a small, furious root face peers, taking a deep breath.',
  },
]
