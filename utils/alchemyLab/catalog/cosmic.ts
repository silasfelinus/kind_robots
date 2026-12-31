import type { ElementSeed } from '../types'

export const COSMIC: ElementSeed[] = [
  {
    id: 'snow-globe',
    name: 'Snow Globe',
    from: [
      ['glass', 'snow'],
      ['glass', 'ice'],
      ['glass', 'village'],
      ['glass', 'city'],
      ['glass', 'planet'],
    ],
    riddle:
      'The first and smallest secret: shut winter up inside see-through stone, then look around you, slowly.',
    note: 'A little world under glass, on a shelf, that somebody shakes. Hm.',
    globe:
      'A globe holding a globe holding a globe, snow falling in each, and somebody very small looking up.',
  },
  {
    id: 'time',
    name: 'Time',
    from: [
      ['clock', 'hourglass'],
      ['hourglass', 'hourglass'],
      ['clock', 'clock'],
      ['hourglass', 'space'],
      ['clock', 'star'],
    ],
    riddle:
      'The thing that ticks and the thing with the golden grains have been counting the same prisoner for ages. Put them in one room and let them compare notes.',
    note: 'You have spent some of this here. Thank you.',
    globe:
      'Nested rings turning at different speeds, with a seedling, a tree and a stump all in one place.',
  },
  {
    id: 'gravity',
    name: 'Gravity',
    from: [
      ['planet', 'fruit'],
      ['planet', 'planet'],
      ['planet', 'meteor'],
      ['space', 'fruit'],
      ['science', 'fruit'],
    ],
    riddle:
      'Something sweet let go of its branch, and a whole blue-green world rushed up to meet it. Somebody was asleep underneath.',
    note: 'Not a suggestion.',
    globe:
      'One apple falling for ever toward a tiny world that is falling, a little, toward the apple.',
  },
  {
    id: 'spacetime',
    name: 'Spacetime',
    from: [
      ['space', 'time'],
      ['space', 'mathematics'],
      ['gravity', 'time'],
      ['gravity', 'space'],
      ['gravity', 'mathematics'],
    ],
    riddle:
      'The great empty, and the thing that only ever goes forward, turn out to be one single bedsheet. Try not to sit in the middle.',
    note: 'Where and when, sharing a coat.',
    globe:
      'A glowing grid sagging under a heavy golden ball, with marbles circling the dent.',
  },
  {
    id: 'time-machine',
    name: 'Time Machine',
    from: [
      ['time', 'machine'],
      ['time', 'car'],
      ['time', 'engine'],
      ['time', 'rocket'],
    ],
    riddle:
      'Give brass teeth a grip on the one thing that has only ever gone forward, and add a reverse gear.',
    note: 'You will build this yesterday. Well done, in advance.',
    globe:
      'A brass and velvet armchair with levers, flickering in and out one second ahead of itself.',
  },
  {
    id: 'time-loop',
    name: 'Time Loop',
    from: [
      ['time', 'time'],
      ['time', 'wheel'],
      ['time', 'monday'],
      ['monday', 'monday'],
      ['time', 'infinity'],
      ['time', 'time-machine'],
    ],
    riddle:
      'Give the thing that only ever goes forward its own tail to hold. Give the thing that only ever goes forward its own tail to hold. Give the',
    note: 'See the note for Time Loop.',
    globe:
      'A serpent of clock faces swallowing itself, while a dropped cup unbreaks and falls again.',
  },
  {
    id: 'deja-vu',
    name: 'Déjà Vu',
    from: [
      ['memory', 'memory'],
      ['memory', 'time'],
      ['memory', 'time-loop'],
      ['memory', 'dream'],
      ['cat', 'time-loop'],
      ['human', 'time-loop'],
    ],
    riddle:
      'What you managed to catch while the grains ran past, and what you managed to catch while the grains ran past.',
    note: 'Did we not already do this one?',
    globe:
      'A hand reaching for a globe, in which a hand is reaching for a globe. You have seen it before.',
  },
  {
    id: 'butterfly-effect',
    name: 'Butterfly Effect',
    from: [
      ['butterfly', 'storm'],
      ['butterfly', 'time'],
      ['butterfly', 'time-machine'],
      ['butterfly', 'mathematics'],
    ],
    riddle:
      'The rainbow-winged one sneezed in a garden. Three weeks later, on the far side of the world, the sky lost its temper.',
    note: 'Small kindnesses work the same way. Nobody ever writes a film about that.',
    globe:
      'One wingbeat sending out a ripple that grows into a spiral of cloud and circles back as a breeze.',
  },
  {
    id: 'quantum-cat',
    name: 'Quantum Cat',
    from: [
      ['cat', 'science'],
      ['cat', 'philosophy'],
      ['cat', 'mathematics'],
      ['cat', 'paradox'],
      ['cat', 'microscope'],
    ],
    riddle:
      'Somebody ran an experiment on the one who behaves as though it paid for the place. Until you lift the lid, it is asleep and it is on the counter.',
    note: 'Alive. Mostly annoyed about the box.',
    globe:
      'A cardboard box, lid ajar. Tilt it one way: a cat. Tilt it the other way: the same cat, elsewhere.',
    tags: ['animal', 'feline'],
  },
  {
    id: 'singularity',
    name: 'Singularity',
    from: [
      ['black-hole', 'mathematics'],
      ['black-hole', 'gravity'],
      ['black-hole', 'computer'],
      ['black-hole', 'pressure'],
      ['robot', 'infinity'],
    ],
    riddle:
      'Ask the numbers what is at the bottom of the disc that light cannot leave. They will stop, write down an eight lying on its side, and go quiet.',
    note: 'Where the map says: sorry.',
    globe:
      'Lines of light converging on one point that is somehow behind everything, including you.',
  },
  {
    id: 'wormhole',
    name: 'Wormhole',
    from: [
      ['black-hole', 'black-hole'],
      ['black-hole', 'fruit'],
      ['black-hole', 'spacetime'],
      ['spacetime', 'energy'],
      ['spacetime', 'bridge'],
    ],
    riddle:
      'Two of those hungry discs, back to back, make a door. Mind the gap. The gap is nine thousand light-years.',
    note: 'A shortcut. The other end is on the shelf below.',
    globe:
      'A swirling blue throat with a tiny sunny meadow visible at the far end.',
  },
  {
    id: 'big-bang',
    name: 'Big Bang',
    from: [
      ['singularity', 'fireworks'],
      ['singularity', 'energy'],
      ['singularity', 'fire'],
      ['singularity', 'light'],
      ['singularity', 'time'],
      ['nothing', 'energy'],
    ],
    riddle:
      'Take the smallest point there has ever been, the one that made the numbers go quiet, and throw it a party. Ooh. Aah. Everything.',
    note: 'It was not big, and there was nobody to hear a bang. The name stuck anyway.',
    globe:
      'Darkness, then a bright bloom of every color rushing outward, cooling into stars, and starting again.',
  },
  {
    id: 'universe',
    name: 'Universe',
    from: [
      ['galaxy', 'galaxy'],
      ['galaxy', 'big-bang'],
      ['big-bang', 'space'],
      ['big-bang', 'time'],
      ['space', 'infinity'],
    ],
    riddle:
      'One great wheel of suns nodded to another across the dark. Repeat, two trillion times.',
    note: 'You are the part of it that is reading this.',
    globe:
      'Filaments of a million tiny galaxies strung like dew on a web, slowly drifting apart.',
  },
  {
    id: 'multiverse',
    name: 'Multiverse',
    from: [
      ['universe', 'universe'],
      ['universe', 'mirror'],
      ['universe', 'doppelganger'],
      ['universe', 'infinity'],
      ['universe', 'imagination'],
    ],
    riddle:
      'Absolutely everything there is, and, beside it, absolutely everything there is, but with a different hat.',
    note: 'In one of them you found this one first.',
    globe:
      'Dozens of shining bubbles, each with a slightly different version of this laboratory inside.',
  },
  {
    id: 'doppelganger',
    name: 'Doppelgänger',
    from: [
      ['human', 'mirror'],
      ['human', 'time-machine'],
      ['human', 'multiverse'],
    ],
    riddle:
      'Somebody on two legs stood in front of the glass that tells the truth, and turned to go. One of them left.',
    note: 'Has your face, your coat and slightly better manners.',
    globe:
      'Two identical figures shaking hands through a frame. One of them winks.',
  },
  {
    id: 'infinity',
    name: 'Infinity',
    from: [
      ['mirror', 'mirror'],
      ['turtle', 'turtle'],
      ['mathematics', 'mathematics'],
      ['star', 'mathematics'],
    ],
    riddle:
      'Introduce the glass that tells the truth to another glass that tells the truth, and count the rooms.',
    note: 'This note continues on the next note.',
    globe:
      'A corridor of ever smaller globes receding without end, a hand reaching toward each.',
  },
  {
    id: 'paradox',
    name: 'Paradox',
    from: [
      ['time-machine', 'family'],
      ['time-machine', 'time-machine'],
      ['chicken', 'egg'],
      ['egg', 'philosophy'],
      ['philosophy', 'philosophy'],
    ],
    riddle:
      'Drive the velvet armchair back to before you were born, and be extremely careful around your grandparents.',
    note: 'This note is false.',
    globe:
      'A staircase that goes only up and arrives at its own first step, with a hen and an egg both waiting politely for the other.',
  },
  {
    id: 'forty-two',
    name: '42',
    from: [
      ['computer', 'philosophy'],
      ['mathematics', 'philosophy'],
      ['mathematics', 'life'],
      ['robot', 'philosophy'],
      ['universe', 'philosophy'],
    ],
    riddle:
      'Put the question about the chair to a thinking box, and give it seven and a half million years. You are not going to like it.',
    note: 'Yes, but what was the question?',
    globe:
      'Two enormous glowing numerals on a towel, turning slowly, extremely sure of themselves.',
  },
  {
    id: 'simulation',
    name: 'Simulation',
    from: [
      ['universe', 'computer'],
      ['universe', 'television'],
      ['universe', 'robot'],
      ['planet', 'computer'],
      ['computer', 'dream'],
      ['computer', 'imagination'],
    ],
    riddle:
      'Absolutely everything there is, running nicely, inside a beige box with a blinking cursor.',
    note: 'Notice that the candles all flicker in the same order. Do not notice that.',
    globe:
      'A lovely green valley with one square of sky missing, and rows of tiny numbers behind it.',
  },
  {
    id: 'fourth-wall',
    name: 'Fourth Wall',
    from: [
      ['theater', 'brick'],
      ['theater', 'mirror'],
      ['cinema', 'brick'],
      ['television', 'brick'],
      ['comedy', 'brick'],
      ['story', 'mirror'],
    ],
    riddle:
      'The place with the velvet curtains has three sides. Fetch a baked square of mud and tap where the last one ought to be. Yes, you. There.',
    note: 'Hello. We can see you too. That is a nice color on you.',
    globe:
      'A tiny stage set with a tiny actor who stops, turns, and looks out through the glass at you.',
  },
  {
    id: 'world-turtle',
    name: 'World Turtle',
    from: [
      ['turtle', 'planet'],
      ['turtle', 'elephant'],
      ['turtle', 'space'],
      ['turtle', 'universe'],
      ['turtle', 'island'],
    ],
    riddle:
      "The slow one who wears its own house has offered to carry everybody else's as well. All of them. The whole blue-green lot.",
    note: 'Do not ask what it is standing on. It gets asked that a lot.',
    globe:
      'A star-freckled turtle swimming through the dark with oceans spilling gently off its shell.',
    tags: ['animal'],
  },
  {
    id: 'perpetual-motion',
    name: 'Perpetual Motion',
    from: [
      ['buttered-cat', 'machine'],
      ['buttered-cat', 'wheel'],
      ['buttered-cat', 'engine'],
      ['buttered-cat', 'electricity'],
      ['buttered-cat', 'magnet'],
      ['wheel', 'infinity'],
      ['machine', 'infinity'],
    ],
    riddle:
      'The patent office said it could not be done. The patent office had not strapped a hovering, rotating, bored animal to a set of brass teeth.',
    note: 'Free, clean, limitless power, in exchange for one can of tuna a day.',
    globe:
      'A spinning brass dynamo with whiskers, lighting a whole miniature town.',
  },
  {
    id: 'entropy',
    name: 'Entropy',
    from: [
      ['time', 'energy'],
      ['time', 'ash'],
      ['time', 'dust'],
      ['time', 'star'],
      ['time', 'ice'],
      ['time', 'coffee'],
      ['time', 'universe'],
    ],
    riddle:
      'Shut all that bright, bouncing, golden enthusiasm in a room with the thing that only ever goes forward. Sooner or later it will need a sit-down.',
    note: 'The reason your desk looks like that. You may quote us.',
    globe:
      'A tidy card house drifting apart into a comfortable mess, one card at a time.',
  },
  {
    id: 'fate',
    name: 'Fate',
    from: [
      ['yarn', 'time'],
      ['yarn', 'star'],
      ['yarn', 'constellation'],
      ['yarn', 'hourglass'],
      ['yarn', 'philosophy'],
      ['story', 'time'],
      ['crystal-ball', 'human'],
    ],
    riddle:
      'Three sisters sit by the fire. One holds the woolly red ball. One measures it out in years. Never mind what the third one has.',
    note: 'You were always going to read this note.',
    globe:
      'Three pairs of hands passing one glowing thread between them, a pair of silver scissors resting nearby.',
  },
  {
    id: 'kind-robot',
    name: 'Kind Robot',
    from: [
      ['robot', 'love'],
      ['robot', 'friendship'],
      ['robot', 'hope'],
      ['robot', 'courage'],
      ['robot', 'butterfly'],
      ['robot', 'flower'],
    ],
    riddle:
      'Brass teeth in the shape of a person, and the feeling you have to handle with both hands. It does not want to take over the world. It wants to know if you have eaten.',
    note: 'Ask not only what it can do. Ask who it is doing it for.',
    globe:
      'A round-shouldered robot holding a mosquito net over a sleeping child, butterflies resting on its arms.',
  },
  {
    id: 'enlightenment',
    name: 'Enlightenment',
    from: [
      ['philosophy', 'light'],
      ['philosophy', 'lightbulb'],
      ['philosophy', 'sun'],
      ['philosophy', 'candle'],
      ['philosophy', 'mountain'],
      ['philosophy', 'tree'],
      ['philosophy', 'hope'],
    ],
    riddle:
      'After years of asking what we really mean by a chair, somebody opened the curtains, and brightness came in and sat down on it.',
    note: 'Before: wash the globes, dust the shelf. After: wash the globes, dust the shelf.',
    globe:
      'A small figure under a spreading tree, laughing, lit from no particular direction.',
  },
  {
    id: 'nothing',
    name: 'Nothing at All',
    from: [
      ['black-hole', 'shadow'],
      ['black-hole', 'night'],
    ],
    riddle:
      'Ask the disc that light cannot leave to swallow the dark shape on the wall, and then put on the shelf whatever is left.',
    note: 'This note has been left blank, out of respect.',
    globe: 'An empty globe. It is the heaviest one in the collection.',
  },
  {
    id: 'alchemy',
    name: 'Alchemy',
    from: [
      ['magic', 'science'],
      ['cauldron', 'science'],
      ['grimoire', 'science'],
      ['wizard', 'science'],
      ['magic', 'philosophers-stone'],
    ],
    riddle:
      'What happens inside the ring at midnight, done again on Tuesday with a notebook, to see if it was a fluke.',
    note: 'So that is what you have been doing.',
    globe:
      'Two hands lowering two small globes into a pot, over and over, smiling each time.',
  },
  {
    id: 'laboratory',
    name: 'The Laboratory',
    from: [
      ['alchemy', 'house'],
      ['alchemy', 'castle'],
      ['alchemy', 'library'],
      ['alchemy', 'cauldron'],
      ['alchemy', 'snow-globe'],
    ],
    riddle:
      'Give what you have been doing here, with the pot and the notebook, a roof, a round door and a chimney.',
    note: 'There is a very small person in there holding a very small globe. Wave.',
    globe:
      'This room, exactly: the cauldron, the ten alcoves, the candles, and every globe you have found so far.',
  },
  {
    id: 'owner',
    name: 'The Owner',
    from: [
      ['laboratory', 'time-loop'],
      ['laboratory', 'deja-vu'],
    ],
    riddle:
      'Somebody built this room, filled every shelf, forgot it all on purpose, and began again with four little globes. Bring the room to the hour that swallows its own tail, and ask who.',
    note: 'It was you. You wanted the pleasure of finding it all again. You left the kettle on.',
    globe:
      'A figure in an apron, seen from behind, setting out Earth, Air, Fire and Water on a bare shelf. The coat is yours.',
  },
]
