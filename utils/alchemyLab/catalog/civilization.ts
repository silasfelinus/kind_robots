import type { ElementSeed } from '../types'

export const CIVILIZATION: ElementSeed[] = [
  {
    id: 'human',
    name: 'Human',
    from: [
      ['life', 'mud'],
      ['life', 'campfire'],
      ['monkey', 'fire'],
      ['monkey', 'tool'],
      ['monkey', 'wheat'],
      ['monkey', 'time'],
      ['life', 'time'],
    ],
    riddle:
      'Take the stuff that ruined your boots, give it a heartbeat, and it will immediately ask what it is for.',
    note: 'Oh no. Oh, wonderful.',
    globe: 'A small figure looking up at the glass, then at you, then waving.',
  },
  {
    id: 'family',
    name: 'Family',
    from: [
      ['human', 'human'],
      ['human', 'house'],
      ['human', 'love'],
      ['love', 'love'],
      ['life', 'human'],
      ['life', 'love'],
    ],
    riddle:
      'One curious two-legged thing found another, and now nobody can agree about dinner.',
    note: 'Comes in every arrangement. All of them count.',
    globe:
      'Several very different people squeezed on one sofa, laughing at something you missed.',
  },
  {
    id: 'house',
    name: 'House',
    from: [
      ['human', 'stone'],
      ['human', 'tree'],
      ['human', 'brick'],
      ['family', 'stone'],
      ['family', 'tree'],
      ['family', 'brick'],
      ['brick', 'brick'],
    ],
    riddle:
      'Somebody on two legs piled up the most dependable thing they could find and stood inside it, pleased.',
    note: 'Rain on the roof is included.',
    globe:
      'A crooked cottage with a round door, smoke in the chimney and the kettle on.',
  },
  {
    id: 'village',
    name: 'Village',
    from: [
      ['house', 'house'],
      ['family', 'family'],
      ['family', 'house'],
      ['farm', 'house'],
    ],
    riddle:
      'One roof is private. Put a second one next to it and you have gossip.',
    note: 'Everyone knows you picked this up.',
    globe:
      'Seven cottages around a well, each window lighting up in turn as the news travels.',
  },
  {
    id: 'city',
    name: 'City',
    from: [
      ['village', 'village'],
      ['village', 'house'],
      ['village', 'road'],
      ['village', 'car'],
      ['village', 'time'],
    ],
    riddle:
      'One cluster of rooftops ran into another, and nobody has slept properly since.',
    note: 'Eight million people being alone together.',
    globe:
      'A whole miniature city at dusk with trains running, windows blinking and one tiny argument.',
  },
  {
    id: 'farmer',
    name: 'Farmer',
    from: [
      ['human', 'plant'],
      ['human', 'seed'],
      ['human', 'cow'],
      ['human', 'sheep'],
      ['human', 'pig'],
      ['human', 'chicken'],
      ['human', 'wheat'],
    ],
    riddle:
      'Somebody on two legs fell in love with a small green thing and now gets up at four.',
    note: 'Has opinions about the weather. They are correct.',
    globe:
      'A figure in a straw hat leaning on a hoe and squinting at the top of the glass for rain.',
  },
  {
    id: 'farm',
    name: 'Farm',
    from: [
      ['farmer', 'earth'],
      ['farmer', 'house'],
      ['farmer', 'plant'],
      ['farmer', 'farmer'],
      ['farmer', 'rain'],
    ],
    riddle:
      'The one in the straw hat drew a rectangle on the ground and said: this bit is mine to worry about.',
    note: 'Smells honest.',
    globe:
      'A red barn, striped fields and one gate that somebody has left open.',
  },
  {
    id: 'garden',
    name: 'Garden',
    from: [
      ['human', 'flower'],
      ['farmer', 'flower'],
      ['flower', 'flower'],
      ['flower', 'house'],
      ['grass', 'flower'],
      ['glass', 'house'],
      ['glass', 'plant'],
      ['earth', 'flower'],
    ],
    riddle:
      'Somebody on two legs met a bright-faced bloom and could not leave well enough alone.',
    note: 'Never finished. That is the entire point of it.',
    globe:
      'A walled plot stuffed with foxgloves, with a mossy bench and a watering can still dripping.',
  },
  {
    id: 'campfire',
    name: 'Campfire',
    from: [
      ['human', 'fire'],
      ['family', 'fire'],
    ],
    riddle:
      'Somebody on two legs invited the hungriest thing in the world to sit in the middle of the circle.',
    note: 'Everything interesting that people ever did started within ten feet of one.',
    globe:
      'A ring of stones, orange light, and empty logs that look recently sat upon.',
  },
  {
    id: 'brick',
    name: 'Brick',
    from: [
      ['mud', 'fire'],
      ['mud', 'sun'],
    ],
    riddle: 'Bake a puddle until it is square and ready to work.',
    note: "The laboratory's favorite brother of stone.",
    globe:
      "One warm red brick with a cat's paw print baked into it four thousand years ago.",
  },
  {
    id: 'bread',
    name: 'Bread',
    from: [
      ['wheat', 'fire'],
      ['wheat', 'campfire'],
      ['wheat', 'house'],
      ['wheat', 'water'],
    ],
    riddle:
      'The golden field went into the furnace, and the whole street followed the smell.',
    note: 'Civilization is mostly people waiting for this.',
    globe:
      'A cracked crusty loaf on a board, steaming, with one slice already gone.',
  },
  {
    id: 'buttered-toast',
    name: 'Buttered Toast',
    from: [
      ['bread', 'cow'],
      ['bread', 'fire'],
    ],
    riddle:
      'A warm slice received a small golden gift from the thoughtful one in the meadow. Do not drop me.',
    note: 'It knows exactly which way it will land.',
    globe:
      'A golden slice falling in slow motion, always turning to the wrong side at the last moment.',
  },
  {
    id: 'cheese',
    name: 'Cheese',
    from: [
      ['cow', 'cave'],
      ['cow', 'spore'],
      ['cow', 'mushroom'],
      ['cow', 'moon'],
      ['cow', 'salt'],
      ['cow', 'time'],
    ],
    riddle:
      "The meadow's thoughtful one left something in the mountain's mouth and forgot it for a year. Marvelous.",
    note: "Milk's leap toward immortality.",
    globe:
      'A veined wheel on straw in a cool stone cellar, and one mouse with a napkin.',
  },
  {
    id: 'pizza',
    name: 'Pizza',
    from: [
      ['bread', 'cheese'],
      ['cheese', 'wheel'],
      ['bread', 'wheel'],
    ],
    riddle:
      "The baker's daily work and the cellar's proudest wheel, flattened together in an act of genius.",
    note: 'Round food, square box, triangular slices. Nobody has ever complained.',
    globe:
      'A bubbling pie in a wood oven, one slice lifting away with endless strings.',
  },
  {
    id: 'honey',
    name: 'Honey',
    from: [
      ['bee', 'bee'],
      ['bee', 'house'],
      ['bee', 'tree'],
      ['bee', 'farmer'],
    ],
    riddle:
      'One small striped robber told another where the gold was. This is what they did with it.',
    note: 'Never spoils. Three-thousand-year-old jars are still perfectly good on bread.',
    globe: 'Amber light dripping slowly through golden hexagons.',
  },
  {
    id: 'wine',
    name: 'Wine',
    from: [
      ['fruit', 'spore'],
      ['fruit', 'farmer'],
      ['fruit', 'hourglass'],
      ['fruit', 'time'],
    ],
    riddle:
      'Something sweet from the branch met something invisible in the air and slowly became interesting.',
    note: 'Pairs well with cheese, confessions and philosophy.',
    globe: 'A red glass that never quite empties, on a barrel in candlelight.',
  },
  {
    id: 'yarn',
    name: 'Yarn',
    from: [
      ['sheep', 'wheel'],
      ['sheep', 'tool'],
      ['sheep', 'machine'],
    ],
    riddle:
      'One of the woolly drifters was introduced to a thing that goes round and round.',
    note: 'Something in the laboratory has already started stalking it.',
    globe: 'A plump red ball slowly unrolling itself around the base.',
  },
  {
    id: 'gold',
    name: 'Gold',
    from: [
      ['metal', 'sun'],
      ['metal', 'star'],
      ['metal', 'light'],
      ['metal', 'rainbow'],
      ['metal', 'philosophers-stone'],
    ],
    riddle:
      'What the old alchemists wanted: dull gray ore, persuaded to hold the color of noon.',
    note: 'Three thousand years of trying, and you did it with a soup pot.',
    globe: 'A slow heap of gleaming coins that rearranges itself into a grin.',
  },
  {
    id: 'monarch',
    name: 'Monarch',
    from: [
      ['human', 'gold'],
      ['human', 'castle'],
      ['knight', 'gold'],
    ],
    riddle:
      "Balance the color of noon on somebody's head and they will start calling themselves we.",
    note: 'Heavy is the head. Also slightly itchy.',
    globe: 'A bored ruler on a tall throne, crown slipping over one eye.',
  },
  {
    id: 'castle',
    name: 'Castle',
    from: [
      ['monarch', 'house'],
      ['monarch', 'stone'],
      ['monarch', 'brick'],
      ['knight', 'house'],
      ['house', 'mountain'],
      ['human', 'sand'],
      ['human', 'beach'],
    ],
    riddle:
      'The one who says we was shown an ordinary home, and asked where the rest of it was.',
    note: 'Forty bedrooms, no central heating.',
    globe:
      'Banners, turrets and a drawbridge that lowers when you tilt the globe.',
  },
  {
    id: 'knight',
    name: 'Knight',
    from: [
      ['human', 'sword'],
      ['horse', 'sword'],
      ['farmer', 'sword'],
      ['castle', 'sword'],
    ],
    riddle:
      'Hand somebody the ore with a grudge, and they will go looking for a reason to carry it.',
    note: 'Clanks when nervous.',
    globe: 'Polished armor bowing deeply, then struggling to stand up again.',
  },
  {
    id: 'market',
    name: 'Market',
    from: [
      ['village', 'gold'],
      ['village', 'farm'],
      ['city', 'gold'],
      ['farmer', 'gold'],
    ],
    riddle:
      "The color of noon came to a cluster of rooftops, and by ten o'clock everybody was shouting.",
    note: 'Three for two. Two of what, nobody will say.',
    globe:
      'Striped awnings, stacked oranges and a crowd haggling in tiny gestures.',
  },
  {
    id: 'road',
    name: 'Road',
    from: [
      ['wheel', 'stone'],
      ['wheel', 'earth'],
      ['wheel', 'brick'],
      ['wheel', 'village'],
      ['village', 'stone'],
    ],
    riddle:
      'The round thing kept complaining about the ground, so we laid down something flat and dependable.',
    note: 'Goes to the same place whether you are ready or not.',
    globe:
      'A cobbled lane winding over a hill with a signpost that points at you.',
  },
  {
    id: 'bridge',
    name: 'Bridge',
    from: [
      ['road', 'river'],
      ['road', 'valley'],
      ['road', 'water'],
      ['tool', 'river'],
    ],
    riddle:
      'The flat way came to the running water, cleared its throat, and walked straight over.',
    note: 'Somebody lives underneath. Bring something for the toll.',
    globe:
      'An arched stone bridge over fast water with two tiny lights beneath it.',
  },
  {
    id: 'graveyard',
    name: 'Graveyard',
    from: [
      ['human', 'earth'],
      ['human', 'time'],
    ],
    riddle:
      'In the end, somebody on two legs lies down in the ground and stays there. People bring flowers.',
    note: 'Quiet neighbors. Mostly.',
    globe: 'Leaning headstones in blue mist, fresh flowers on the oldest one.',
  },
  {
    id: 'pyramid',
    name: 'Pyramid',
    from: [
      ['desert', 'stone'],
      ['desert', 'monarch'],
      ['desert', 'brick'],
      ['desert', 'castle'],
    ],
    riddle:
      'In the kingdom with no water, they stacked the most dependable thing there is until it came to a point.',
    note: 'Two million blocks, and the group chat must have been unbearable.',
    globe:
      'A golden pyramid at sunset with one small lit doorway where no door is recorded.',
  },
  {
    id: 'ruins',
    name: 'Ruins',
    from: [
      ['castle', 'ivy'],
      ['castle', 'time'],
      ['castle', 'earthquake'],
      ['city', 'time'],
      ['city', 'earthquake'],
      ['city', 'jungle'],
      ['city', 'volcano'],
      ['house', 'time'],
    ],
    riddle:
      'The green leaner has finished with the forty-bedroom house. It would like you to see what it has done with the place.',
    note: "Every one of these used to be somebody's to-do list.",
    globe:
      'Broken arches wrapped in leaves, with a deer standing in the throne room.',
  },
  {
    id: 'library',
    name: 'Library',
    from: [
      ['book', 'house'],
      ['book', 'book'],
      ['book', 'city'],
      ['book', 'castle'],
    ],
    riddle:
      'Give all those pages a home of their own, and nobody inside it will ever raise their voice again.',
    note: 'The most magical room in any town, and it is free.',
    globe:
      'Spiral shelves going up forever, one lamp, one ladder moving along by itself.',
  },
  {
    id: 'school',
    name: 'School',
    from: [
      ['village', 'book'],
      ['human', 'book'],
      ['fish', 'fish'],
    ],
    riddle:
      'A cluster of rooftops found some pages and decided that the children should worry about them.',
    note: 'The bell means nothing to you now. It still made you flinch.',
    globe:
      'A small belfry, chalk dust, rows of desks and one paper plane in endless flight.',
  },
  {
    id: 'astronaut',
    name: 'Astronaut',
    from: [
      ['human', 'rocket'],
      ['human', 'space'],
      ['knight', 'space'],
      ['moon', 'rocket'],
    ],
    riddle:
      'Somebody on two legs climbed on top of a controlled explosion to see what their house looked like from there.',
    note: 'Every one of them comes home talking about how small the arguments looked.',
    globe:
      'A floating figure in white with the whole blue world reflected in the visor.',
  },
]
