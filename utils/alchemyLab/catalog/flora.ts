import type { ElementSeed } from '../types'

export const FLORA: ElementSeed[] = [
  {
    id: 'algae',
    name: 'Algae',
    from: [
      ['life', 'water'],
      ['life', 'rain'],
      ['plant', 'water'],
    ],
    riddle:
      'The first beating heart went for a swim and turned the bath green.',
    note: 'Made the air you are breathing. Never mentions it.',
    globe: 'Emerald threads swaying in sunlit water, giving off slow bubbles.',
  },
  {
    id: 'moss',
    name: 'Moss',
    from: [
      ['algae', 'stone'],
      ['plant', 'stone'],
    ],
    riddle:
      'Green pond-slime crept ashore and gave a cold rock its first blanket.',
    note: 'The oldest carpet. Nobody has ever vacuumed it.',
    globe: 'A boulder wearing a deep velvet green coat beaded with dew.',
  },
  {
    id: 'seed',
    name: 'Seed',
    from: [['life', 'earth']],
    riddle:
      'Bury a heartbeat in the ground and pretend you have forgotten about it.',
    note: 'Contains a whole forest and some assembly instructions.',
    globe:
      'A striped seed in dark soil, one pale root just beginning to look around.',
  },
  {
    id: 'plant',
    name: 'Plant',
    from: [
      ['seed', 'rain'],
      ['seed', 'water'],
      ['seed', 'earth'],
      ['algae', 'earth'],
      ['seed', 'time'],
      ['algae', 'time'],
      ['mud', 'seed'],
    ],
    riddle:
      'The small sleeper in the soil heard drumming on the roof, and stood up.',
    note: 'Eats sunshine. Has never been late to breakfast.',
    globe:
      'A bright two-leafed sprout that turns to follow whoever is holding it.',
  },
  {
    id: 'grass',
    name: 'Grass',
    from: [
      ['plant', 'earth'],
      ['plant', 'wind'],
      ['plant', 'valley'],
    ],
    riddle:
      'One green thing decided to share itself with all the ground at once.',
    note: 'Has a rule about being walked on, and signs to prove it.',
    globe: 'A tiny hillside meadow with waves of wind running through it.',
  },
  {
    id: 'flower',
    name: 'Flower',
    from: [
      ['plant', 'sun'],
      ['plant', 'light'],
      ['plant', 'rainbow'],
      ['seed', 'sun'],
      ['grass', 'sun'],
    ],
    riddle:
      "A green thing stared into the daytime's great lantern until its whole face lit up.",
    note: 'Advertising, but we let it off because of the smell.',
    globe: 'A scarlet bloom opening and closing in one long breath.',
  },
  {
    id: 'tree',
    name: 'Tree',
    from: [
      ['plant', 'life'],
      ['plant', 'plant'],
      ['plant', 'mountain'],
      ['plant', 'time'],
    ],
    riddle:
      'Give a green thing more heartbeat than its stem can hold. Come back in a century with a swing.',
    note: 'The slowest possible way to say hello to the sky.',
    globe: 'A broad old oak passing through all four seasons in a minute.',
  },
  {
    id: 'forest',
    name: 'Forest',
    from: [
      ['tree', 'tree'],
      ['tree', 'earth'],
      ['tree', 'valley'],
      ['tree', 'mountain'],
    ],
    riddle:
      'One tall wooden thing whispered to another. I am the whole conversation.',
    note: 'Bigger on the inside. Bring breadcrumbs.',
    globe:
      'Layered dark trunks fading into green mist, with one lantern far within.',
  },
  {
    id: 'jungle',
    name: 'Jungle',
    from: [
      ['forest', 'rain'],
      ['forest', 'sun'],
      ['forest', 'water'],
      ['tree', 'rain'],
    ],
    riddle:
      'The whispering woods were given a warm shower that never switched off, and lost all restraint.',
    note: 'Everything in here is either lovely, hungry, or both.',
    globe: 'Dripping giant leaves, hanging vines and one pair of golden eyes.',
  },
  {
    id: 'bog',
    name: 'Bog',
    from: [
      ['moss', 'mud'],
      ['moss', 'water'],
      ['forest', 'mud'],
      ['grass', 'mud'],
      ['mud', 'plant'],
      ['mud', 'tree'],
      ['mud', 'river'],
      ['water', 'grass'],
    ],
    riddle:
      'Lay the velvet green blanket over something that wants to keep your boots.',
    note: 'It says it is not haunted. It was not asked.',
    globe:
      'Black water, cotton grass and a small green light that wants you to come closer.',
  },
  {
    id: 'mushroom',
    name: 'Mushroom',
    from: [
      ['tree', 'shadow'],
      ['plant', 'shadow'],
      ['plant', 'cave'],
      ['forest', 'shadow'],
      ['moss', 'shadow'],
      ['earth', 'forest'],
    ],
    riddle:
      'Under the tall wooden one, where brightness never bothers to go, a small round hat appears overnight.',
    note: 'Neither plant nor animal. Prefers not to discuss it.',
    globe: 'A red-capped toadstool with a tiny lit window in its stem.',
  },
  {
    id: 'spore',
    name: 'Spore',
    from: [
      ['mushroom', 'wind'],
      ['mushroom', 'air'],
      ['mushroom', 'dust'],
      ['bread', 'time'],
    ],
    riddle:
      "The small round hat sneezed into a gust. I am now everybody's problem.",
    note: 'Too small to see, too many to count, already in the bread.',
    globe:
      'Golden powder puffing from a gray puffball and hanging in the air like stars.',
  },
  {
    id: 'fairy-ring',
    name: 'Fairy Ring',
    from: [
      ['mushroom', 'mushroom'],
      ['mushroom', 'grass'],
    ],
    riddle: 'Small round hats, holding hands. Do not step inside the dance.',
    note: 'If you hear a fiddle, put the globe down and count your buttons.',
    globe:
      'A perfect circle of pale toadstools in wet grass with one blade in the middle swaying alone.',
  },
  {
    id: 'glowcap',
    name: 'Glowcap',
    from: [
      ['mushroom', 'light'],
      ['mushroom', 'star'],
    ],
    riddle: 'The little hat that loves the dark was given a lamp of its own.',
    note: 'Reads after bedtime.',
    globe:
      'Clusters of blue-green glowing caps lighting the underside of a fallen log.',
  },
  {
    id: 'puppeteer-fungus',
    name: 'Puppeteer Fungus',
    from: [
      ['mushroom', 'ant'],
      ['spore', 'ant'],
      ['spore', 'insect'],
      ['mushroom', 'insect'],
    ],
    riddle:
      'A small round hat met a tiny six-legged worker and suggested, very quietly, that it climb.',
    note: 'Completely real. We checked twice and slept badly.',
    globe:
      'An ant at the tip of a leaf, wearing an elegant and unwelcome antler.',
  },
  {
    id: 'cactus',
    name: 'Cactus',
    from: [
      ['plant', 'desert'],
      ['plant', 'sand'],
      ['tree', 'desert'],
    ],
    riddle:
      'A green thing moved to the thirstiest kingdom on earth and stopped accepting hugs.',
    note: 'Has flowers. Has boundaries.',
    globe: 'A many-armed saguaro at sunset, politely waving.',
  },
  {
    id: 'kelp',
    name: 'Kelp',
    from: [
      ['plant', 'ocean'],
      ['algae', 'ocean'],
      ['forest', 'ocean'],
    ],
    riddle:
      'A green thing ran away to sea and grew as tall as a church by never standing up straight.',
    note: 'Sea otters wrap themselves in it to sleep. That is all you need to know today.',
    globe:
      'Golden-brown ribbons rising through shafts of green light, with one otter napping.',
  },
  {
    id: 'bamboo',
    name: 'Bamboo',
    from: [
      ['grass', 'tree'],
      ['grass', 'forest'],
    ],
    riddle:
      'A blade of the meadow looked up at the tall wooden one and said: how hard can it be?',
    note: 'Grows while you are reading this. And this.',
    globe:
      'Slim green canes creaking together, visibly taller each time you look.',
  },
  {
    id: 'ivy',
    name: 'Ivy',
    from: [
      ['plant', 'house'],
      ['plant', 'castle'],
      ['plant', 'brick'],
    ],
    riddle:
      "A green thing leaned on somebody's front wall for just a moment, two hundred years ago.",
    note: 'Never pays rent. Is holding up the east side.',
    globe: 'Dark glossy leaves swallowing a little cottage, window by window.',
  },
  {
    id: 'rose',
    name: 'Rose',
    from: [['flower', 'love']],
    riddle:
      'The bright-faced bloom lost its heart to somebody, and grew thorns just in case.',
    note: 'Says a great deal for something that cannot speak.',
    globe:
      'One deep crimson rose under its own smaller glass dome, dropping a petal now and then.',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    from: [
      ['flower', 'sun'],
      ['flower', 'light'],
    ],
    riddle:
      'The bright-faced bloom saw a golden face in the sky and has copied it ever since.',
    note: 'The tallest optimist in the garden.',
    globe:
      'A huge golden head turning steadily from one side of the glass to the other.',
  },
  {
    id: 'flytrap',
    name: 'Flytrap',
    from: [
      ['plant', 'insect'],
      ['plant', 'spider'],
      ['bog', 'insect'],
    ],
    riddle:
      'A green thing got tired of eating sunlight and invited something with six legs to lunch.',
    note: 'Patient, tidy and a terrible hostess.',
    globe: 'A row of pink toothed mouths, one closed and looking innocent.',
  },
  {
    id: 'moonflower',
    name: 'Moonflower',
    from: [
      ['flower', 'moon'],
      ['flower', 'night'],
      ['plant', 'moon'],
      ['plant', 'night'],
    ],
    riddle:
      'The bloom that waits for the silver lantern before it will get out of bed.',
    note: 'One night only. Every night.',
    globe:
      'A white trumpet bloom unfurling in silver light while moths queue politely.',
  },
  {
    id: 'dandelion',
    name: 'Dandelion',
    from: [
      ['flower', 'wind'],
      ['flower', 'air'],
      ['flower', 'cloud'],
    ],
    riddle:
      'Tell a bloom a secret, give it a gust, and the whole meadow will know by morning.',
    note: 'A weed is only a flower with better logistics.',
    globe:
      'A silver seed-clock losing its parachutes one by one and quietly growing them back.',
  },
  {
    id: 'clover',
    name: 'Four-Leaf Clover',
    from: [
      ['grass', 'rainbow'],
      ['grass', 'leprechaun'],
      ['grass', 'gold'],
    ],
    riddle:
      'Search the meadow where the seven colors touch down. One in ten thousand of us has a spare.',
    note: 'Lucky for you. Statistically awkward for the clover.',
    globe: 'A dewy four-leafed clover standing proudly in a crowd of threes.',
  },
  {
    id: 'fruit',
    name: 'Fruit',
    from: [
      ['tree', 'flower'],
      ['tree', 'sun'],
      ['flower', 'bee'],
      ['tree', 'garden'],
    ],
    riddle:
      'What the tall wooden one makes out of its blossom once the bees have finished gossiping.',
    note: 'A bribe with seeds in it.',
    globe: 'A heavy branch of red apples, one with a neat bite missing.',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    from: [
      ['fruit', 'earth'],
      ['fruit', 'candle'],
      ['fruit', 'ghost'],
    ],
    riddle:
      'Something sweet and round that refused to climb, stayed on the ground, and got enormous out of spite.',
    note: 'Eleven months a vegetable, one month a celebrity.',
    globe:
      'A fat orange pumpkin whose carved grin is lit from inside and changes slightly.',
  },
  {
    id: 'wheat',
    name: 'Wheat',
    from: [
      ['grass', 'farmer'],
      ['grass', 'human'],
      ['grass', 'farm'],
      ['seed', 'farmer'],
      ['farm', 'plant'],
    ],
    riddle: 'Common meadow, but somebody in a straw hat believed in it.',
    note: 'Arguably it domesticated us.',
    globe:
      'A golden field rolling under a warm wind with one crooked scarecrow.',
  },
  {
    id: 'coffee',
    name: 'Coffee',
    from: [
      ['seed', 'fire'],
      ['seed', 'energy'],
    ],
    riddle:
      'Hold the small sleeper over a flame. Now neither of you will ever sleep again.',
    note: 'This laboratory runs on it. Do not smash this one.',
    globe: 'Dark roasted beans tumbling around a tiny steaming cup.',
  },
  {
    id: 'redwood',
    name: 'Redwood',
    from: [
      ['tree', 'cloud'],
      ['tree', 'sky'],
      ['tree', 'giant'],
      ['forest', 'cloud'],
      ['tree', 'time'],
    ],
    riddle:
      'The tall wooden one that kept growing until it could drink the fog straight from the sky.',
    note: 'Was already old when the oldest thing you can name was new.',
    globe:
      'A colossal russet trunk rising out of sight into coastal fog, with a person at the base for scale.',
  },
]
