import type { ElementSeed } from '../types'

export const COSMOS: ElementSeed[] = [
  {
    id: 'ocean',
    name: 'Ocean',
    from: [
      ['water', 'water'],
      ['rain', 'rain'],
    ],
    riddle: 'One drop said to another: let us never stop doing this.',
    note: 'Hold the globe to your ear. It is also holding you to its ear.',
    globe:
      'Deep teal swell under a small moonlit horizon, with something large passing below.',
  },
  {
    id: 'river',
    name: 'River',
    from: [
      ['water', 'mountain'],
      ['rain', 'mountain'],
      ['glacier', 'fire'],
      ['glacier', 'sun'],
      ['water', 'valley'],
    ],
    riddle:
      'Spill a drink from the highest place you can find. I am its long way home.',
    note: 'You cannot step in the same one twice, but the globe will let you try.',
    globe:
      'A silver river falling from a peak and looping endlessly back to its own source.',
  },
  {
    id: 'mountain',
    name: 'Mountain',
    from: [
      ['earth', 'stone'],
      ['stone', 'stone'],
      ['earth', 'earthquake'],
    ],
    riddle:
      'The ground wore a crown of rock and stood up straight to show it off.',
    note: 'Has never once asked you to climb it. Has noticed that you did not.',
    globe:
      'A snow-tipped peak with a goat on a ledge that no goat could have reached.',
  },
  {
    id: 'volcano',
    name: 'Volcano',
    from: [
      ['mountain', 'lava'],
      ['mountain', 'fire'],
      ['earthquake', 'lava'],
      ['earth', 'lava'],
    ],
    riddle:
      'The tallest one in the valley swallowed something hot and is trying to be brave about it.',
    note: 'A mountain with something to say.',
    globe: 'A dark cone with a glowing throat and a tidy plume of ash.',
  },
  {
    id: 'cave',
    name: 'Cave',
    from: [
      ['mountain', 'air'],
      ['mountain', 'wind'],
      ['mountain', 'shadow'],
      ['stone', 'shadow'],
    ],
    riddle: 'Take one bite from a mountain. Leave nothing behind but breath.',
    note: 'It has your voice in it now.',
    globe:
      'A dark arched mouth with hanging stone teeth and two small eyes far inside.',
  },
  {
    id: 'valley',
    name: 'Valley',
    from: [
      ['river', 'earth'],
      ['river', 'stone'],
      ['glacier', 'earth'],
      ['mountain', 'time'],
      ['river', 'time'],
    ],
    riddle:
      'I am the long green bed that running water dug for itself out of the ground.',
    note: 'A mountain, inside out.',
    globe:
      'Two green slopes with a bright thread of river and evening mist between them.',
  },
  {
    id: 'desert',
    name: 'Desert',
    from: [
      ['sand', 'sand'],
      ['sand', 'sun'],
      ['sand', 'wind'],
      ['earth', 'salt'],
      ['earth', 'sun'],
      ['earth', 'sand'],
      ['air', 'sand'],
    ],
    riddle:
      'One grain is a nuisance. Grain upon grain upon grain is a kingdom with no water.',
    note: 'Very quiet. Very sure of itself.',
    globe:
      'Rust-red dunes under a white sun, with a wavering lake that is not there.',
  },
  {
    id: 'beach',
    name: 'Beach',
    from: [
      ['sand', 'ocean'],
      ['sand', 'water'],
      ['moon', 'ocean'],
      ['water', 'moon'],
    ],
    riddle:
      'Where the great blue comes to count the tiny gold, loses its place, and starts again.',
    note: 'Someone has already left a towel on the best spot.',
    globe: 'Lace-edged surf sliding up pale sand past a lopsided castle.',
  },
  {
    id: 'island',
    name: 'Island',
    from: [
      ['ocean', 'earth'],
      ['ocean', 'volcano'],
      ['ocean', 'lava'],
      ['ocean', 'mountain'],
    ],
    riddle:
      'A piece of ground went swimming and has not been seen with the others since.',
    note: 'Population: one palm, one crab, one long-running dispute.',
    globe:
      'One palm tree on a hump of land, circled by a very small shark fin.',
  },
  {
    id: 'glacier',
    name: 'Glacier',
    from: [
      ['ice', 'mountain'],
      ['ice', 'river'],
      ['ice', 'ice'],
      ['snow', 'mountain'],
      ['snow', 'snow'],
      ['ice', 'ocean'],
      ['snow', 'ice'],
      ['earth', 'ice'],
    ],
    riddle:
      'Frozen water took the scenic route down from the peak. It should arrive in ten thousand years.',
    note: 'The slowest thing on this shelf ever to win an argument with a hill.',
    globe:
      'A cracked blue river of ice creeping between black peaks, groaning now and then.',
  },
  {
    id: 'geyser',
    name: 'Geyser',
    from: [
      ['steam', 'earth'],
      ['steam', 'stone'],
      ['steam', 'pressure'],
    ],
    riddle:
      'Hide a boiling breath underground and it will find the smallest door, on schedule.',
    note: 'Punctual. Damp.',
    globe:
      'A ringed mineral pool that erupts in a tall white column every so often.',
  },
  {
    id: 'earthquake',
    name: 'Earthquake',
    from: [
      ['earth', 'energy'],
      ['earth', 'thunder'],
      ['mountain', 'energy'],
    ],
    riddle: 'Give the most patient thing you own a sudden burst of enthusiasm.',
    note: 'Do not shelve this one next to the glassware. Oh.',
    globe:
      'A zigzag crack in a tiny field, with one cottage tilting politely toward it.',
  },
  {
    id: 'tsunami',
    name: 'Tsunami',
    from: [
      ['ocean', 'earthquake'],
      ['ocean', 'meteor'],
      ['ocean', 'storm'],
    ],
    riddle:
      'The seabed flinched. By the time the deep had finished passing the message on, I was very tall.',
    note: 'Shake gently.',
    globe:
      'One enormous curling wave, held forever at the moment before it falls.',
  },
  {
    id: 'sky',
    name: 'Sky',
    from: [
      ['air', 'cloud'],
      ['air', 'light'],
      ['air', 'sun'],
      ['cloud', 'sun'],
    ],
    riddle:
      'Take plain breath, hang one white pillow in it, and call it a ceiling.',
    note: 'Goes on for ages. Fits in your palm.',
    globe:
      'Layered blue from pale to deep, with a line of birds crossing the middle.',
  },
  {
    id: 'rainbow',
    name: 'Rainbow',
    from: [
      ['rain', 'light'],
      ['rain', 'sun'],
      ['light', 'crystal'],
      ['sky', 'crystal'],
      ['water', 'light'],
    ],
    riddle:
      'Brightness walked through a downpour and came out wearing everything it owned.',
    note: 'Technically a circle. Nobody ever lets it finish.',
    globe:
      'A saturated rainbow springing from one cloud and landing in another.',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    from: [
      ['sky', 'plasma'],
      ['night', 'plasma'],
      ['sky', 'magnet'],
    ],
    riddle:
      'Spill the hottest stuff there is across the ceiling of the world, and watch it dance green.',
    note: "The planet's night light.",
    globe: 'Green and violet curtains rippling above a black treeline.',
  },
  {
    id: 'night',
    name: 'Night',
    from: [
      ['sky', 'shadow'],
      ['sky', 'moon'],
    ],
    riddle:
      'The dark shape that does what you do grew until it covered the whole great blue ceiling, and everyone went to bed.',
    note: 'The candles in the laboratory just leaned toward this one.',
    globe: 'Deep indigo dark with a single lit window.',
  },
  {
    id: 'space',
    name: 'Space',
    from: [
      ['sky', 'sky'],
      ['night', 'night'],
      ['sky', 'rocket'],
    ],
    riddle:
      'Above the ceiling there is another ceiling. Keep going until there is not.',
    note: 'Mostly nothing, beautifully arranged.',
    globe:
      'Velvet black with far, fine points of light and a sense of enormous depth.',
  },
  {
    id: 'star',
    name: 'Star',
    from: [
      ['space', 'fire'],
      ['space', 'light'],
      ['space', 'plasma'],
      ['night', 'light'],
      ['night', 'fire'],
      ['nebula', 'pressure'],
    ],
    riddle:
      'Light a campfire in the middle of the great empty and wait for wishes to arrive.',
    note: 'It may have gone out years ago. It is polite not to ask.',
    globe:
      'A blue-white star with slow flares, too bright to look at for long.',
  },
  {
    id: 'sun',
    name: 'Sun',
    from: [
      ['star', 'sky'],
      ['sky', 'fire'],
      ['star', 'planet'],
    ],
    riddle:
      'Of all those distant lamps, one came close enough to own the daytime ceiling.',
    note: 'Do not look directly at the globe. You are looking directly at the globe.',
    globe: 'A golden sun with a patient carved face and turning rays.',
  },
  {
    id: 'moon',
    name: 'Moon',
    from: [
      ['night', 'stone'],
      ['planet', 'stone'],
      ['planet', 'night'],
    ],
    riddle: 'Hang a rock in the dark. Poets will do the rest.',
    note: 'Has pulled every tide in history and never once taken credit.',
    globe: 'A cratered silver moon passing slowly through all its phases.',
  },
  {
    id: 'planet',
    name: 'Planet',
    from: [
      ['space', 'earth'],
      ['space', 'ocean'],
    ],
    riddle:
      'Take a handful of ground, roll it round, and lose it in the great empty.',
    note: 'Contains everyone you know. Please do not juggle it.',
    globe: 'A blue-green world turning under tiny weather.',
  },
  {
    id: 'meteor',
    name: 'Meteor',
    from: [
      ['space', 'stone'],
      ['sky', 'stone'],
      ['space', 'metal'],
    ],
    riddle:
      'A pebble from the great empty is dropping by. It has not called ahead.',
    note: 'A guest who makes a lasting impression.',
    globe: 'A burning rock streaking in circles with a long orange tail.',
  },
  {
    id: 'comet',
    name: 'Comet',
    from: [
      ['space', 'ice'],
      ['space', 'snow'],
      ['meteor', 'ice'],
      ['star', 'ice'],
    ],
    riddle: 'A dirty snowball in the great empty, growing out its hair.',
    note: 'Back in seventy-six years. Leave the light on.',
    globe: 'An icy core with two luminous tails, one blue and one gold.',
  },
  {
    id: 'constellation',
    name: 'Constellation',
    from: [
      ['star', 'star'],
      ['star', 'story'],
    ],
    riddle:
      'One distant lamp waved to another, and somebody below drew a line between them and called it a bear.',
    note: 'It does not look like a bear. It has never looked like a bear.',
    globe:
      'Bright points joined by fine gold lines that keep redrawing themselves as different animals.',
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    from: [
      ['constellation', 'space'],
      ['constellation', 'constellation'],
      ['star', 'space'],
    ],
    riddle:
      'Take every picture ever drawn in the lamps above, give them room, and stir.',
    note: 'Two hundred billion suns. Still collects dust on the top shelf.',
    globe: 'A tilted spiral of violet and gold wheeling around a bright heart.',
  },
  {
    id: 'nebula',
    name: 'Nebula',
    from: [
      ['star', 'cloud'],
      ['star', 'dust'],
      ['space', 'cloud'],
      ['space', 'dust'],
    ],
    riddle:
      'I am the drifting mist where newborn lamps are kept until they are old enough to shine.',
    note: 'A nursery with excellent lighting.',
    globe: 'Rose and turquoise clouds with sparks waking inside them.',
  },
  {
    id: 'supernova',
    name: 'Supernova',
    from: [
      ['star', 'energy'],
      ['star', 'pressure'],
      ['sun', 'energy'],
    ],
    riddle:
      'A distant lamp was given one burst of golden enthusiasm too many. For a week it outshone all its neighbors.',
    note: 'Everything gold in this room came from one of these. You are welcome, it says.',
    globe:
      'A white burst blooming outward in colored shells, then gathering to do it again.',
  },
  {
    id: 'black-hole',
    name: 'Black Hole',
    from: [
      ['supernova', 'pressure'],
      ['supernova', 'shadow'],
      ['supernova', 'gravity'],
      ['star', 'gravity'],
    ],
    riddle:
      'After the brightest of all goodbyes, squeeze what remains until not even light can leave the party.',
    note: 'Please keep sleeves, jewelry and small pets away from the plaque.',
    globe:
      'A perfect black disc bending the starlight, and the shelf behind it, into a ring.',
  },
  {
    id: 'eclipse',
    name: 'Eclipse',
    from: [
      ['sun', 'moon'],
      ['sun', 'shadow'],
    ],
    riddle:
      "Day and night's two lanterns share a single chair, and the birds go quiet.",
    note: 'Four minutes of standing in a parking lot with strangers, being moved.',
    globe:
      'A black disc with a blazing silver crown and a ring of sunset all the way around.',
  },
]
