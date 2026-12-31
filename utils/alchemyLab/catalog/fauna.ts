import type { ElementSeed } from '../types'

export const FAUNA: ElementSeed[] = [
  {
    id: 'fish',
    name: 'Fish',
    from: [
      ['life', 'ocean'],
      ['life', 'river'],
    ],
    riddle:
      'The first heartbeat was offered legs and said no thank you, the deep suits me.',
    note: 'Has forgotten you already. Is delighted to meet you.',
    globe: 'A copper fish circling a sunken castle with an air of ownership.',
    tags: ['animal'],
  },
  {
    id: 'insect',
    name: 'Insect',
    from: [
      ['life', 'grass'],
      ['life', 'dust'],
      ['life', 'air'],
    ],
    riddle: 'A heartbeat so small that a meadow is its cathedral.',
    note: 'There are ten quintillion of these. This one is Gerald.',
    globe:
      'A jewel-green beetle marching around the inside of the glass on a grass stem.',
    tags: ['animal'],
  },
  {
    id: 'bee',
    name: 'Bee',
    from: [
      ['insect', 'flower'],
      ['insect', 'garden'],
      ['insect', 'sunflower'],
    ],
    riddle:
      'Six legs, two jobs. The bloom thinks it is being visited. It is being robbed.',
    note: 'Aerodynamically fine, whatever you have heard.',
    globe: 'A plump striped bee dusted in gold, humming between two blossoms.',
    tags: ['animal'],
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    from: [
      ['insect', 'rainbow'],
      ['insect', 'dance'],
      ['insect', 'wind'],
    ],
    riddle: 'Six legs walked through all seven colors and refused to wash.',
    note: 'Went into a cupboard as soup and came out as this. Nobody has a better story.',
    globe:
      'A swirl of rainbow-winged butterflies that settle into the shape of a heart, then scatter.',
    tags: ['animal'],
  },
  {
    id: 'ant',
    name: 'Ant',
    from: [
      ['insect', 'earth'],
      ['insect', 'sand'],
      ['insect', 'insect'],
      ['insect', 'family'],
    ],
    riddle: 'Six legs went underground and founded a government.',
    note: 'Can lift fifty times its own weight, and will not stop bringing it up.',
    globe:
      'A cutaway hill of tiny tunnels, busy with lines of workers carrying crumbs.',
    tags: ['animal'],
  },
  {
    id: 'spider',
    name: 'Spider',
    from: [
      ['insect', 'shadow'],
      ['insect', 'house'],
      ['insect', 'cave'],
      ['insect', 'night'],
      ['insect', 'yarn'],
    ],
    riddle:
      'Send a six-legged thing into a dark corner. It comes out with two more and a hobby.',
    note: 'It was here first. It did the curtains.',
    globe:
      'A velvet-black spider finishing a dew-hung web shaped like a stained glass window.',
    tags: ['animal'],
  },
  {
    id: 'frog',
    name: 'Frog',
    from: [
      ['fish', 'bog'],
      ['fish', 'mud'],
      ['fish', 'rain'],
      ['fish', 'grass'],
      ['fish', 'time'],
    ],
    riddle:
      'A swimmer moved into the black soft water and came out with elbows.',
    note: 'Kiss at your own discretion.',
    globe: 'A gold-eyed green frog on a lily pad, throat swelling to sing.',
    tags: ['animal'],
  },
  {
    id: 'lizard',
    name: 'Lizard',
    from: [
      ['frog', 'desert'],
      ['frog', 'sand'],
      ['frog', 'sun'],
      ['frog', 'stone'],
      ['life', 'desert'],
      ['life', 'sand'],
      ['fish', 'earth'],
    ],
    riddle:
      'The green jumper crossed the kingdom with no water, and dried out into something wiser.',
    note: 'Will leave you its tail in the will.',
    globe:
      'A blue-tongued lizard basking on a hot rock, one foot lifted, then the other.',
    tags: ['animal'],
  },
  {
    id: 'snake',
    name: 'Snake',
    from: [
      ['lizard', 'grass'],
      ['lizard', 'river'],
      ['lizard', 'jungle'],
      ['lizard', 'earth'],
    ],
    riddle:
      'The dry old basker went wading through the meadow and lost every one of its legs.',
    note: 'All neck.',
    globe: 'An emerald snake looped in an endless figure of eight.',
    tags: ['animal'],
  },
  {
    id: 'turtle',
    name: 'Turtle',
    from: [
      ['lizard', 'house'],
      ['lizard', 'stone'],
      ['lizard', 'ocean'],
      ['lizard', 'beach'],
      ['life', 'beach'],
    ],
    riddle:
      'A cold-blooded creature solved the housing shortage by wearing the solution.',
    note: 'Never late. Never early. Never outside, technically.',
    globe: 'A mossy old turtle with a tiny chimney smoking on its shell.',
    tags: ['animal'],
  },
  {
    id: 'dinosaur',
    name: 'Dinosaur',
    from: [
      ['lizard', 'earthquake'],
      ['lizard', 'mountain'],
      ['lizard', 'lizard'],
      ['lizard', 'giant'],
      ['lizard', 'time'],
    ],
    riddle:
      'A cold-blooded creature so very large that the ground complained at every step.',
    note: 'Ruled for a hundred and sixty million years without inventing the meeting.',
    globe:
      'A long-necked sauropod and a small tyrannosaur sharing one fern-filled valley.',
    tags: ['animal'],
  },
  {
    id: 'bird',
    name: 'Bird',
    from: [
      ['lizard', 'sky'],
      ['lizard', 'air'],
      ['lizard', 'wind'],
      ['dinosaur', 'meteor'],
      ['dinosaur', 'sky'],
      ['life', 'sky'],
      ['egg', 'sky'],
      ['dinosaur', 'time'],
    ],
    riddle:
      'A cold-blooded creature looked at the great blue ceiling and took it personally.',
    note: 'What the dinosaurs did next.',
    globe:
      'A small blue songbird landing, singing one note and taking off again.',
    tags: ['animal'],
  },
  {
    id: 'egg',
    name: 'Egg',
    from: [
      ['bird', 'life'],
      ['bird', 'bird'],
      ['bird', 'house'],
      ['life', 'stone'],
      ['life', 'life'],
      ['lizard', 'life'],
      ['chicken', 'chicken'],
      ['dinosaur', 'dinosaur'],
      ['bird', 'tree'],
    ],
    riddle:
      'A feathered thing put a second heartbeat in a very small room with no door.',
    note: 'It moved. Did it move? It moved.',
    globe: 'A speckled egg in a nest, rocking slightly when you look away.',
    tags: ['animal'],
  },
  {
    id: 'chicken',
    name: 'Chicken',
    from: [
      ['bird', 'farmer'],
      ['bird', 'farm'],
      ['bird', 'village'],
      ['egg', 'farm'],
      ['egg', 'time'],
    ],
    riddle:
      'A feathered thing gave up the sky for regular meals and somebody in a straw hat.',
    note: "The tyrannosaur's closest living relative. You can see it thinking about it.",
    globe: 'A stern red hen patrolling a tiny yard with prehistoric footsteps.',
    tags: ['animal'],
  },
  {
    id: 'duck',
    name: 'Duck',
    from: [
      ['bird', 'rain'],
      ['bird', 'water'],
      ['bird', 'river'],
      ['bird', 'bog'],
    ],
    riddle: 'A feathered thing that hears a downpour and thinks: finally.',
    note: 'Calm above. Absolute bicycle below.',
    globe: 'A glossy mallard paddling in a shower with visible satisfaction.',
    tags: ['animal'],
  },
  {
    id: 'bat',
    name: 'Bat',
    from: [
      ['bird', 'cave'],
      ['bird', 'night'],
      ['bird', 'shadow'],
      ['life', 'cave'],
      ['life', 'night'],
      ['life', 'shadow'],
    ],
    riddle:
      "It wanted wings but preferred the mountain's dark mouth to a nest, and sleeps on the ceiling to be different.",
    note: 'Mostly ears and good intentions.',
    globe: 'Velvet bats hanging in a row, one peeking, one the wrong way up.',
    tags: ['animal'],
  },
  {
    id: 'wolf',
    name: 'Wolf',
    from: [
      ['life', 'forest'],
      ['dog', 'forest'],
      ['dog', 'moon'],
    ],
    riddle:
      'A heartbeat with the whispering woods for walls and the pack for a door.',
    note: 'Not big. Not bad. Terrible press.',
    globe: 'A silver wolf on a snowy ridge among black pines, breath steaming.',
    tags: ['animal'],
  },
  {
    id: 'dog',
    name: 'Dog',
    from: [
      ['wolf', 'human'],
      ['wolf', 'family'],
      ['wolf', 'house'],
      ['wolf', 'campfire'],
      ['wolf', 'time'],
    ],
    riddle:
      'A howler of the woods met somebody on two legs, and they agreed on snacks.',
    note: 'Best decision either species ever made.',
    globe:
      'A scruffy brown dog that wags harder the closer you hold the globe.',
    tags: ['animal'],
  },
  {
    id: 'tiger',
    name: 'Tiger',
    from: [
      ['life', 'jungle'],
      ['cat', 'jungle'],
      ['cat', 'fire'],
      ['cat', 'forest'],
    ],
    riddle:
      'A heartbeat in the dripping green dark, wearing the stripes of sunlight between the leaves.',
    note: 'Would also like to be told it is a good kitty. From a distance.',
    globe: 'An orange tiger lying across a mossy branch, tail tip twitching.',
    tags: ['animal', 'feline'],
  },
  {
    id: 'cat',
    name: 'Cat',
    from: [
      ['tiger', 'house'],
      ['tiger', 'human'],
      ['tiger', 'family'],
      ['tiger', 'village'],
      ['tiger', 'yarn'],
    ],
    riddle:
      "Bring the jungle's stripes indoors. Within a week it will behave as though it paid for the place.",
    note: 'You have not discovered it. It has permitted you.',
    globe:
      'A gray tabby asleep in the only patch of sun, one ear turned toward you.',
    tags: ['animal', 'feline'],
  },
  {
    id: 'horse',
    name: 'Horse',
    from: [
      ['life', 'wind'],
      ['life', 'valley'],
    ],
    riddle: 'Breathe a heartbeat into a gale and it will grow hooves.',
    note: 'Can sleep standing up. Can be startled by a bag.',
    globe: 'A chestnut horse galloping in place across an endless green plain.',
    tags: ['animal'],
  },
  {
    id: 'cow',
    name: 'Cow',
    from: [
      ['life', 'farm'],
      ['life', 'farmer'],
      ['horse', 'farm'],
      ['horse', 'grass'],
    ],
    riddle:
      'A heartbeat behind a wooden fence, turning meadow into breakfast with great concentration.',
    note: 'Has a best friend. This is scientifically established.',
    globe: 'A brown and white cow chewing thoughtfully beside a red barn.',
    tags: ['animal'],
  },
  {
    id: 'sheep',
    name: 'Sheep',
    from: [
      ['life', 'cloud'],
      ['cow', 'cloud'],
      ['life', 'snow'],
    ],
    riddle:
      'Give one of those white pillows in the sky a heartbeat. It will come down for the grass.',
    note: 'Told you.',
    globe:
      'A very round sheep, drifting an inch above the hill when it thinks nobody can see.',
    tags: ['animal'],
  },
  {
    id: 'pig',
    name: 'Pig',
    from: [
      ['life', 'bog'],
      ['cow', 'mud'],
      ['horse', 'mud'],
    ],
    riddle: 'A heartbeat fell in the black soft water and declared it a spa.',
    note: 'Cleverer than the dog. Knows better than to say so.',
    globe: 'A pink pig reclining in a mud bath with a lily on its head.',
    tags: ['animal'],
  },
  {
    id: 'monkey',
    name: 'Monkey',
    from: [
      ['life', 'tree'],
      ['life', 'fruit'],
    ],
    riddle:
      'A heartbeat that climbed the tall wooden one and has been throwing things down ever since.',
    note: 'Four hands, no homework.',
    globe:
      'A small golden monkey swinging from branch to branch and stealing the plaque.',
    tags: ['animal'],
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    from: [
      ['life', 'moon'],
      ['life', 'clover'],
      ['life', 'garden'],
    ],
    riddle:
      'Look at the silver lantern long enough and you will see a heartbeat up there, with ears.',
    note: 'One rabbit. For now.',
    globe:
      'A white rabbit under a full moon, pounding something in a tiny mortar.',
    tags: ['animal'],
  },
  {
    id: 'elephant',
    name: 'Elephant',
    from: [
      ['life', 'mountain'],
      ['pig', 'mountain'],
      ['horse', 'mountain'],
    ],
    riddle:
      'Ask the tallest, greyest, most patient peak you know if it would like a heartbeat and a nose.',
    note: 'Remembers everything. Forgives most of it.',
    globe: 'A gray elephant at a waterhole, spraying the inside of the glass.',
    tags: ['animal'],
  },
  {
    id: 'octopus',
    name: 'Octopus',
    from: [
      ['spider', 'ocean'],
      ['spider', 'water'],
      ['spider', 'fish'],
    ],
    riddle:
      'Eight legs left the dark corner for the deep, dropped the web, and gained two extra hearts.',
    note: 'Nine brains and it still cannot find its keys. It has yours.',
    globe:
      'A color-shifting octopus calmly unscrewing the base of its own globe.',
    tags: ['animal'],
  },
  {
    id: 'jellyfish',
    name: 'Jellyfish',
    from: [
      ['fish', 'cloud'],
      ['fish', 'plasma'],
      ['fish', 'electricity'],
      ['fish', 'glass'],
    ],
    riddle:
      'A swimmer envied the floating white pillows so much that it gave up its bones.',
    note: 'No brain, no heart, no worries, five hundred million years.',
    globe:
      'Translucent pink bells pulsing upward through black water, trailing light.',
    tags: ['animal'],
  },
  {
    id: 'tardigrade',
    name: 'Tardigrade',
    from: [
      ['life', 'space'],
      ['life', 'glacier'],
      ['life', 'volcano'],
      ['insect', 'space'],
      ['life', 'ice'],
      ['life', 'lava'],
    ],
    riddle:
      'Throw a heartbeat into the great empty with no coat. This one says it has had worse Tuesdays.',
    note: 'Smaller than a period. Cannot be killed. Is adorable about it.',
    globe:
      'A chubby eight-legged water bear drifting serenely among the stars.',
    tags: ['animal'],
  },
]
