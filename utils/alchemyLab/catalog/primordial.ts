import type { ElementSeed } from '../types'

export const PRIMORDIAL: ElementSeed[] = [
  {
    id: 'earth',
    name: 'Earth',
    from: [],
    riddle: '',
    note: 'Heavy, patient and under everything. It was here first and it will not let you forget it.',
    globe:
      'A single round hill of dark soil with one boulder and visible roots beneath the surface.',
  },
  {
    id: 'air',
    name: 'Air',
    from: [],
    riddle: '',
    note: 'The globe looks empty. Shake it and it takes offense.',
    globe:
      'Pale ribbons of breeze circling a drifting feather in an otherwise empty sky.',
  },
  {
    id: 'fire',
    name: 'Fire',
    from: [],
    riddle: '',
    note: 'Warm, bright and a poor listener.',
    globe: 'One tall flame flickering on a small bed of glowing coals.',
  },
  {
    id: 'water',
    name: 'Water',
    from: [],
    riddle: '',
    note: 'It has already tried every wall of the globe for a way out.',
    globe:
      'A slow blue wave that rolls around the inside of the glass and never breaks.',
  },
  {
    id: 'steam',
    name: 'Steam',
    from: [['fire', 'water']],
    riddle:
      'I am born when the thirsty meet the burning, and rise where neither can follow.',
    note: "All of water's ambition with none of its weight.",
    globe:
      'White steam curling up from a copper kettle and fogging the top of the glass.',
  },
  {
    id: 'mud',
    name: 'Mud',
    from: [
      ['earth', 'water'],
      ['dust', 'rain'],
      ['dust', 'water'],
      ['earth', 'rain'],
    ],
    riddle:
      'Pour a drink for the ground. It will thank you by keeping your boots.',
    note: 'Half the living things on these shelves started out as this. Be polite to it.',
    globe: 'A glossy brown puddle with one abandoned boot sinking in it.',
  },
  {
    id: 'cloud',
    name: 'Cloud',
    from: [
      ['air', 'water'],
      ['air', 'steam'],
      ['sky', 'water'],
      ['smoke', 'water'],
      ['smoke', 'sky'],
      ['steam', 'steam'],
      ['steam', 'sky'],
      ['water', 'sun'],
      ['air', 'ocean'],
    ],
    riddle: 'I am a lake that learned to float on nothing but breath.',
    note: 'Looks like a sheep. Remember that.',
    globe: 'A plump white cloud hovering over its own small shadow.',
  },
  {
    id: 'lava',
    name: 'Lava',
    from: [
      ['earth', 'fire'],
      ['pressure', 'fire'],
    ],
    riddle:
      'Set the ground itself alight and it will come looking for you, slowly.',
    note: 'Rock that has not decided yet.',
    globe: 'A thick orange stream crawling between cooling black plates.',
  },
  {
    id: 'stone',
    name: 'Stone',
    from: [
      ['lava', 'water'],
      ['lava', 'air'],
      ['lava', 'wind'],
      ['lava', 'rain'],
      ['lava', 'ice'],
      ['mud', 'time'],
    ],
    riddle:
      'The burning river ran into something cold and wet. Now it will never go anywhere again.',
    note: 'Reliable. Not much of a talker.',
    globe:
      'A stack of three balanced gray stones, the top one very slightly swaying.',
  },
  {
    id: 'sand',
    name: 'Sand',
    from: [
      ['stone', 'air'],
      ['stone', 'wind'],
      ['stone', 'ocean'],
      ['stone', 'time'],
      ['stone', 'water'],
    ],
    riddle:
      "I was a mountain's bones until the breeze had a few thousand years to argue.",
    note: 'Coarse. You will be finding it in the workbench until spring.',
    globe:
      'Rippled golden dunes the size of a thumb, shifting whenever nobody is watching.',
  },
  {
    id: 'glass',
    name: 'Glass',
    from: [
      ['sand', 'fire'],
      ['sand', 'lightning'],
      ['sand', 'lava'],
      ['desert', 'fire'],
    ],
    riddle: 'Give the desert a furnace, and I shall let you see through stone.',
    note: 'Glass in a globe made of glass. It is very pleased with itself.',
    globe:
      'A blown-glass teardrop in amber and sea green, still warm at the tip.',
  },
  {
    id: 'rain',
    name: 'Rain',
    from: [
      ['cloud', 'water'],
      ['cloud', 'cloud'],
    ],
    riddle: 'The floating lake drank one sip more than it could carry.',
    note: 'The sky giving back what it borrowed.',
    globe:
      'Fine silver rain falling on a tiny red umbrella left open on the ground.',
  },
  {
    id: 'dust',
    name: 'Dust',
    from: [
      ['earth', 'air'],
      ['earth', 'wind'],
      ['metal', 'time'],
    ],
    riddle:
      'The ground learned to float on a breath. It is now in your eyes, your coffee and your lungs.',
    note: 'This one arrived on the shelf already looking a hundred years old.',
    globe: 'Golden motes turning in a single slanting sunbeam.',
  },
  {
    id: 'smoke',
    name: 'Smoke',
    from: [
      ['fire', 'air'],
      ['fire', 'wind'],
      ['ash', 'air'],
      ['campfire', 'rain'],
      ['fire', 'rain'],
    ],
    riddle: 'What a flame says when it breathes out.',
    note: 'It keeps drawing shapes. The shapes keep being rude.',
    globe: 'Blue-gray smoke folding itself into slow, half-recognizable faces.',
  },
  {
    id: 'ash',
    name: 'Ash',
    from: [
      ['fire', 'dust'],
      ['fire', 'tree'],
      ['fire', 'forest'],
      ['fire', 'paper'],
      ['fire', 'plant'],
      ['lightning', 'tree'],
      ['house', 'fire'],
    ],
    riddle:
      'Hand a flame something already dry, gray and finished. I am what is left of the leftovers.',
    note: 'An ending, but a very good fertilizer.',
    globe: 'Soft gray flakes settling over one ember that refuses to go out.',
  },
  {
    id: 'wind',
    name: 'Wind',
    from: [
      ['air', 'air'],
      ['air', 'energy'],
    ],
    riddle:
      'Breath upon breath. One was quite happy sitting still until the other arrived.',
    note: 'Air with somewhere to be.',
    globe: 'A spinning weathervane with leaves racing around it.',
  },
  {
    id: 'ice',
    name: 'Ice',
    from: [
      ['water', 'wind'],
      ['water', 'snow'],
      ['water', 'glacier'],
    ],
    riddle: 'A gale leaned over the pond and told it to hold perfectly still.',
    note: 'Water on its best behavior.',
    globe: 'A clear blue block of ice with one maple leaf frozen inside.',
  },
  {
    id: 'snow',
    name: 'Snow',
    from: [
      ['cloud', 'ice'],
      ['rain', 'ice'],
      ['sky', 'ice'],
      ['cloud', 'mountain'],
      ['air', 'ice'],
    ],
    riddle: 'I am what falls when the floating lake catches cold.',
    note: 'The first one to land always thinks it is a mistake.',
    globe:
      'Fat flakes settling on a tiny pine and one set of very small footprints.',
  },
  {
    id: 'storm',
    name: 'Storm',
    from: [
      ['cloud', 'wind'],
      ['rain', 'wind'],
      ['cloud', 'ocean'],
      ['snow', 'wind'],
      ['dust', 'wind'],
      ['wind', 'ocean'],
    ],
    riddle:
      'Something invisible and in a hurry ran straight into the gentle white pillows. They have stopped being gentle.',
    note: 'Weather with a grievance.',
    globe:
      'A dark spiral of cloud with driving rain and a flicker deep inside.',
  },
  {
    id: 'energy',
    name: 'Energy',
    from: [['fire', 'fire']],
    riddle:
      'Feed a flame to itself. Try not to stand in the way of the answer.',
    note: 'It hums. It does not appear to be a tune.',
    globe:
      'A bright knot of golden light bouncing off the glass and leaving trails.',
  },
  {
    id: 'lightning',
    name: 'Lightning',
    from: [
      ['storm', 'energy'],
      ['cloud', 'energy'],
      ['sky', 'energy'],
    ],
    riddle:
      'The tempest was given more power than it knew what to do with. It pointed at the ground.',
    note: 'Never strikes the same place twice, unless the place was asking for it.',
    globe:
      'A forked violet bolt striking the same scorched spot over and over.',
  },
  {
    id: 'thunder',
    name: 'Thunder',
    from: [
      ['lightning', 'air'],
      ['lightning', 'cloud'],
      ['lightning', 'sky'],
      ['storm', 'storm'],
      ['mountain', 'storm'],
    ],
    riddle:
      'The bright one tore a hole in the breeze. I am the breeze slamming the door.',
    note: 'Always late. Always louder about it.',
    globe:
      'Rings of visible sound rippling out of a black cloud and rattling the plaque.',
  },
  {
    id: 'metal',
    name: 'Metal',
    from: [
      ['stone', 'fire'],
      ['stone', 'lava'],
    ],
    riddle: 'Roast a rock until it weeps, then collect the shiny tears.',
    note: 'Stone that went to finishing school.',
    globe: 'A pour of silver metal frozen mid-splash above an iron ingot.',
  },
  {
    id: 'salt',
    name: 'Salt',
    from: [
      ['ocean', 'fire'],
      ['ocean', 'sun'],
    ],
    riddle:
      'Boil away everything blue about the sea. Dinner is grateful for what stays.',
    note: 'Improves nearly everything in this laboratory except the slugs.',
    globe: 'White crystal cubes piled around a shrinking tide pool.',
  },
  {
    id: 'crystal',
    name: 'Crystal',
    from: [
      ['stone', 'pressure'],
      ['salt', 'water'],
      ['cave', 'water'],
      ['salt', 'time'],
      ['glass', 'rainbow'],
    ],
    riddle:
      'I was an ordinary pebble. Then I was squeezed until I had a point.',
    note: 'Hums in the dark. Harmonizes, if you have two.',
    globe: 'A cluster of violet crystal spires, each lit faintly from within.',
  },
  {
    id: 'pressure',
    name: 'Pressure',
    from: [
      ['earth', 'earth'],
      ['ocean', 'ocean'],
      ['earth', 'mountain'],
    ],
    riddle:
      'Heap the ground on the ground, and ask the bottom layer how it feels.',
    note: 'The globe is fine. Everything is fine.',
    globe:
      'Bent bands of colored rock pushing against the glass from both sides.',
  },
  {
    id: 'light',
    name: 'Light',
    from: [
      ['fire', 'energy'],
      ['energy', 'energy'],
    ],
    riddle:
      'Give a flame so much vigor that it forgets to be hot and remembers only to be seen.',
    note: 'The fastest thing in the room and still waiting for you.',
    globe: 'One warm white point throwing soft rays through floating dust.',
  },
  {
    id: 'shadow',
    name: 'Shadow',
    from: [
      ['light', 'stone'],
      ['light', 'tree'],
      ['light', 'mountain'],
      ['light', 'house'],
    ],
    riddle:
      'Brightness was traveling in a straight line until a stubborn old rock refused to move.',
    note: 'It does what you do, half a second late. Try not to dwell on it.',
    globe:
      'The long shadow of a person standing on pale ground, with no person.',
  },
  {
    id: 'plasma',
    name: 'Plasma',
    from: [
      ['fire', 'lightning'],
      ['lightning', 'energy'],
      ['lightning', 'lightning'],
    ],
    riddle:
      'Ask a flame and a thunderbolt to settle which of them is hotter. I am the draw.',
    note: 'The most common stuff in the universe, and it still expects applause.',
    globe:
      'Pink and violet filaments reaching for wherever a fingertip touches the glass.',
  },
  {
    id: 'life',
    name: 'Life',
    from: [
      ['ocean', 'lightning'],
      ['ocean', 'energy'],
      ['mud', 'lightning'],
      ['mud', 'energy'],
      ['ocean', 'time'],
      ['water', 'lightning'],
    ],
    riddle:
      'A bolt from above kissed the deep below. Several billion years of consequences followed.',
    note: 'It blinked at you. There is no putting it back now.',
    globe:
      'A soft green glow beating like a heart in the middle of dark water.',
  },
]
