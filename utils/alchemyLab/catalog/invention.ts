import type { ElementSeed } from '../types'

export const INVENTION: ElementSeed[] = [
  {
    id: 'tool',
    name: 'Tool',
    from: [
      ['human', 'metal'],
      ['monkey', 'metal'],
      ['monkey', 'stone'],
    ],
    riddle:
      'Give somebody on two legs a lump of cooled, shiny ore and suddenly everything in the room needs fixing.',
    note: 'The first one was for making the second one.',
    globe:
      'A worn hammer that taps the glass twice when it thinks you are doing it wrong.',
  },
  {
    id: 'wheel',
    name: 'Wheel',
    from: [
      ['tool', 'tree'],
      ['tool', 'stone'],
    ],
    riddle:
      'Something for fixing met the tall wooden one, cut a slice, and accidentally let go of it on a hill.',
    note: 'We had soup, songs and sculpture before we had this. Priorities.',
    globe: 'A wooden cartwheel rolling endlessly along the curve of the glass.',
  },
  {
    id: 'machine',
    name: 'Machine',
    from: [
      ['wheel', 'metal'],
      ['wheel', 'wheel'],
      ['tool', 'wheel'],
      ['tool', 'tool'],
    ],
    riddle:
      'The round thing, cast in shiny ore, with teeth, and holding hands with its brothers.',
    note: 'Does one thing perfectly. Nobody remembers what.',
    globe:
      'Interlocking brass gears turning smoothly, except for one that is just enjoying itself.',
  },
  {
    id: 'sword',
    name: 'Sword',
    from: [
      ['metal', 'fire'],
      ['tool', 'metal'],
      ['tool', 'fire'],
    ],
    riddle: 'Heat the shiny ore again, and this time give it a grudge.',
    note: 'Pointy end toward the problem.',
    globe:
      'A silver blade in a boulder, humming slightly when somebody worthy walks past. It is not humming.',
  },
  {
    id: 'boat',
    name: 'Boat',
    from: [
      ['tree', 'ocean'],
      ['tree', 'river'],
      ['tree', 'water'],
      ['tool', 'ocean'],
      ['human', 'ocean'],
      ['human', 'river'],
      ['ocean', 'house'],
      ['water', 'house'],
    ],
    riddle:
      'The tall wooden one lay down on the great blue and discovered it was good at this.',
    note: 'A hole in the water into which you pour enthusiasm.',
    globe:
      'A little ship in a globe instead of a bottle, sails full, riding real waves.',
  },
  {
    id: 'paper',
    name: 'Paper',
    from: [
      ['tree', 'pressure'],
      ['tree', 'machine'],
      ['grass', 'pressure'],
    ],
    riddle: 'Squeeze the tall wooden one until it is as thin as an excuse.',
    note: 'Bears anything. Is judged by what you put on it.',
    globe:
      'Drifting cream sheets folding themselves into cranes and unfolding again.',
  },
  {
    id: 'book',
    name: 'Book',
    from: [
      ['paper', 'story'],
      ['paper', 'human'],
      ['paper', 'language'],
      ['paper', 'paper'],
    ],
    riddle:
      'What was told around the flames, pressed flat between thin white sheets so that it can be told by somebody who is gone.',
    note: 'A voice you can put in your bag.',
    globe:
      'A leather volume whose pages turn by themselves, a little too fast to read the ending.',
  },
  {
    id: 'hourglass',
    name: 'Hourglass',
    from: [
      ['glass', 'sand'],
      ['glass', 'beach'],
      ['glass', 'desert'],
      ['glass', 'time'],
    ],
    riddle:
      'The see-through stone and the thing it used to be, trapped together, counting.',
    note: 'Turn it over and nothing gets younger. Everyone tries.',
    globe: 'Gold grains falling upward through a slender double bulb.',
  },
  {
    id: 'clock',
    name: 'Clock',
    from: [
      ['machine', 'sun'],
      ['machine', 'night'],
      ['machine', 'hourglass'],
      ['wheel', 'sun'],
      ['wheel', 'hourglass'],
    ],
    riddle:
      'Teach a set of brass teeth to follow the great golden lamp across the ceiling.',
    note: 'Right twice a day, even on its worst day.',
    globe: 'An ornate brass clock with thirteen numbers and no apology.',
  },
  {
    id: 'candle',
    name: 'Candle',
    from: [
      ['honey', 'fire'],
      ['honey', 'light'],
      ['bee', 'fire'],
      ['yarn', 'fire'],
    ],
    riddle:
      'The small striped robbers build in wax. Put a flame to their leftovers and you can read in bed.',
    note: 'The floating ones around the room are its cousins.',
    globe:
      'One dripping ivory candle that brightens when somebody tells the truth.',
  },
  {
    id: 'magnet',
    name: 'Magnet',
    from: [
      ['metal', 'lightning'],
      ['metal', 'planet'],
      ['metal', 'energy'],
      ['metal', 'electricity'],
    ],
    riddle:
      'A bolt from above struck a lump of shiny ore, and now it has favorites.',
    note: 'Attractive. Also repulsive. Depends how you approach it.',
    globe:
      'A red horseshoe with iron filings standing up around it like startled hair.',
  },
  {
    id: 'electricity',
    name: 'Electricity',
    from: [
      ['magnet', 'machine'],
      ['magnet', 'wheel'],
      ['magnet', 'energy'],
      ['lightning', 'tool'],
      ['lightning', 'machine'],
    ],
    riddle:
      'Spin the thing that has favorites inside a set of brass teeth. Lightning comes out, house-trained.',
    note: 'Kindly do not lick the globe.',
    globe: 'Blue sparks climbing between two brass posts, crackling politely.',
  },
  {
    id: 'lightbulb',
    name: 'Light Bulb',
    from: [
      ['electricity', 'glass'],
      ['electricity', 'light'],
      ['electricity', 'candle'],
      ['lightning', 'glass'],
    ],
    riddle:
      'House-trained lightning, shut in a bubble of see-through stone, thinking hard.',
    note: "Appears over people's heads. We have no explanation.",
    globe: 'A warm glowing filament that flares whenever you have a thought.',
  },
  {
    id: 'engine',
    name: 'Engine',
    from: [
      ['steam', 'machine'],
      ['steam', 'metal'],
      ['steam', 'wheel'],
      ['fire', 'machine'],
      ['energy', 'machine'],
    ],
    riddle:
      'Let the breath of a boiling kettle loose among some brass teeth, and the century changes.',
    note: 'Chuffs contentedly. Then it ate the countryside.',
    globe:
      'A polished little locomotive engine puffing real steam, pistons pumping.',
  },
  {
    id: 'car',
    name: 'Car',
    from: [
      ['engine', 'road'],
      ['engine', 'wheel'],
      ['engine', 'horse'],
      ['machine', 'road'],
    ],
    riddle:
      'The kettle with brass teeth found the long flat way, and never walked again.',
    note: 'Freedom, plus parking.',
    globe:
      'A round-nosed little red car driving laps with a surfboard on the roof.',
  },
  {
    id: 'airplane',
    name: 'Airplane',
    from: [
      ['machine', 'bird'],
      ['machine', 'sky'],
      ['engine', 'bird'],
      ['engine', 'sky'],
      ['car', 'sky'],
    ],
    riddle:
      'Brass teeth studied a feathered thing for four hundred years and finally got the point about the wings.',
    note: 'The snacks have gotten worse. The miracle has not.',
    globe: 'A silver propeller plane looping the loop through cotton clouds.',
  },
  {
    id: 'hot-air-balloon',
    name: 'Hot-Air Balloon',
    from: [
      ['yarn', 'smoke'],
      ['yarn', 'air'],
      ['yarn', 'sky'],
      ['campfire', 'sky'],
      ['paper', 'smoke'],
    ],
    riddle:
      'Unwind the woolly red ball, weave it into a bag, and catch what a flame breathes out.',
    note: 'First passengers: a sheep, a duck and a rooster. All reviewed it highly.',
    globe:
      'A striped balloon rising past the plaque with a sheep looking over the basket.',
  },
  {
    id: 'rocket',
    name: 'Rocket',
    from: [
      ['airplane', 'fire'],
      ['airplane', 'energy'],
      ['airplane', 'space'],
      ['engine', 'space'],
    ],
    riddle:
      'Take the metal bird, stand it on its tail, and set fire to the end that you are not sitting in.',
    note: 'Not a job for the easily startled.',
    globe:
      'A red and white rocket on a column of flame, forever just clearing the tower.',
  },
  {
    id: 'lens',
    name: 'Lens',
    from: [
      ['glass', 'light'],
      ['glass', 'sun'],
      ['glass', 'tool'],
      ['glass', 'water'],
    ],
    riddle:
      'See-through stone, curved until the brightness inside it learned to bow.',
    note: 'It is not that things are bigger. You are finally paying attention.',
    globe:
      'A curved brass-rimmed lens in which your own eye appears, enormous and surprised.',
  },
  {
    id: 'mirror',
    name: 'Mirror',
    from: [
      ['glass', 'metal'],
      ['glass', 'moon'],
      ['glass', 'night'],
    ],
    riddle:
      'Put shiny ore behind see-through stone, and you will finally meet whoever has been solving these riddles.',
    note: 'You look tired. Lovely, but tired.',
    globe:
      'An oval silver mirror showing the room behind you, with one extra person in it.',
  },
  {
    id: 'telescope',
    name: 'Telescope',
    from: [
      ['lens', 'sky'],
      ['lens', 'night'],
      ['lens', 'star'],
      ['lens', 'space'],
      ['lens', 'moon'],
      ['tool', 'star'],
      ['glass', 'star'],
    ],
    riddle:
      'Point the bowing glass at the great blue ceiling and find out that it was never a ceiling.',
    note: 'Galileo looked once, and got into trouble for the rest of his life. Worth it.',
    globe:
      'A brass telescope on a balcony, turning to follow something you cannot see.',
  },
  {
    id: 'microscope',
    name: 'Microscope',
    from: [
      ['lens', 'life'],
      ['lens', 'insect'],
      ['lens', 'algae'],
      ['lens', 'dust'],
      ['lens', 'lens'],
    ],
    riddle:
      'Point the bowing glass at a single drop with a heartbeat in it. It is standing room only in there.',
    note: 'You are never alone. Sorry.',
    globe:
      'A brass eyepiece above a slide where tiny creatures hold what looks like a parade.',
  },
  {
    id: 'camera',
    name: 'Camera',
    from: [
      ['lens', 'shadow'],
      ['lens', 'machine'],
      ['lens', 'human'],
      ['lens', 'painting'],
    ],
    riddle:
      'Shut the dark shape that does what you do in a little room with one bowing window, and it will catch an instant and keep it.',
    note: 'Everyone blinked.',
    globe:
      'A bellows camera that flashes now and then and drops a tiny photograph of you.',
  },
  {
    id: 'radio',
    name: 'Radio',
    from: [
      ['electricity', 'air'],
      ['electricity', 'wind'],
      ['electricity', 'sky'],
      ['electricity', 'language'],
      ['electricity', 'music'],
    ],
    riddle:
      'House-trained lightning, whispered into plain breath, and heard on the other side of the sea.',
    note: 'Between the stations, somebody is reading out numbers.',
    globe:
      'A glowing walnut radio with a dial that drifts and a faint far-off dance band.',
  },
  {
    id: 'television',
    name: 'Television',
    from: [
      ['radio', 'camera'],
      ['radio', 'light'],
      ['radio', 'painting'],
      ['radio', 'theater'],
    ],
    riddle:
      "The whisper that crosses the sea was given the dark little room's pictures to carry as well.",
    note: 'Two hundred channels. The cat is watching the plug.',
    globe:
      'A rounded wooden set showing a tiny flickering picture of this very shelf.',
  },
  {
    id: 'computer',
    name: 'Computer',
    from: [
      ['electricity', 'sand'],
      ['electricity', 'mathematics'],
      ['electricity', 'book'],
      ['machine', 'mathematics'],
      ['machine', 'idea'],
    ],
    riddle:
      'We tricked the tiny gold grains of the beach into thinking, by filling them with house-trained lightning.',
    note: 'Have you tried turning it off and on again?',
    globe:
      'A chunky beige machine with a green cursor blinking as if it is waiting for you to go first.',
  },
  {
    id: 'internet',
    name: 'Internet',
    from: [
      ['computer', 'computer'],
      ['computer', 'spider'],
      ['computer', 'radio'],
      ['computer', 'library'],
    ],
    riddle:
      'One thinking box said hello to another. I am what happened next, all of it, I am so sorry.',
    note: 'The sum of human knowledge, and an argument about a sandwich.',
    globe:
      'A shining web of threads between tiny windows, all of them talking at once.',
  },
  {
    id: 'robot',
    name: 'Robot',
    from: [
      ['machine', 'human'],
      ['machine', 'life'],
      ['machine', 'computer'],
      ['metal', 'life'],
      ['computer', 'human'],
    ],
    riddle:
      'Brass teeth, put together in the shape of whoever is holding the screwdriver.',
    note: 'Would like to know if you need anything. Would really like to know.',
    globe: 'A small round-shouldered robot watering a daisy with great care.',
  },
  {
    id: 'laser',
    name: 'Laser',
    from: [
      ['light', 'mirror'],
      ['light', 'lens'],
      ['light', 'machine'],
      ['light', 'light'],
    ],
    riddle:
      'Shut brightness in with its own reflection until it has only one idea.',
    note: 'The most focused thing in this laboratory, by some distance.',
    globe:
      "One thin ruby beam bouncing between facets, with a cat's paw reaching in from the edge.",
  },
  {
    id: 'fireworks',
    name: 'Fireworks',
    from: [
      ['rocket', 'night'],
      ['rocket', 'rainbow'],
      ['rainbow', 'fire'],
    ],
    riddle:
      'Send the bird that stands on its tail up into the dark, for no reason except joy.',
    note: 'Ooh. Also: aah.',
    globe:
      'Chrysanthemums of colored light opening over a tiny harbor, each with a delayed pop.',
  },
]
