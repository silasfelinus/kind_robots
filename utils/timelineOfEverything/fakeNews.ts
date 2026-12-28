import {
  ATLAS_LAYERS,
  type AtlasEvent,
  type AtlasLayer,
  type AtlasLayerId,
  type LonLat,
} from './events'
import { BIG_BANG, bce, yearsAgo } from './time'

export const FAKE_LAYER: AtlasLayer = {
  id: 'fake',
  name: 'Totally Fake News',
  icon: 'kind-icon:alien',
}

type FakeStory = {
  id: string
  moment: number
  when: string
  certainty: string
  title: string
  place: string
  text: string
  alt: string
  at?: LonLat
}

const STORIES: FakeStory[] = [
  {
    id: 'noise-complaint',
    moment: BIG_BANG + 200_000,
    when: '200,000 years into the Big Bang',
    certainty: 'Confidence: none',
    title: 'The Big Bang gets a noise complaint',
    place: 'Next door',
    text: 'A neighbouring universe asked whether it could be kept down. It could not. The complaint is still open.',
    alt: 'Cartoon of a grumpy little planet in a nightcap protesting beside the Big Bang',
  },
  {
    id: 'microbe-day-off',
    moment: yearsAgo(1.2e9),
    when: 'A Friday, 1.2 billion years ago',
    certainty: 'Confidence: the microbe seemed sure',
    title: 'One microbe takes a day off',
    place: 'A nice bit of slime',
    text: 'After two billion years of dividing, one cell simply did not. Nobody noticed. It has recommended it to everyone since.',
    alt: 'Cartoon of a microbe in sunglasses lounging in a tiny deckchair',
  },
  {
    id: 'asteroid-insurance',
    moment: yearsAgo(66.1e6),
    when: 'A little over 66 million years ago',
    certainty: 'Confidence: the paperwork was eaten',
    title: 'Dinosaurs turn down asteroid insurance',
    place: 'A clearing with good parking',
    text: 'It cost four ferns a month. The two small mammals selling it said they quite understood, and went back to digging a very deep hole.',
    alt: 'Cartoon of two small mammals in bow ties offering a policy to a tyrannosaur',
    at: [-72, 48],
  },
  {
    id: 'first-bigfoot',
    moment: yearsAgo(14_000),
    when: 'About 14,000 years ago, around breakfast',
    certainty: 'Confidence: blurry',
    title: 'The first Bigfoot leaves the first footprint',
    place: 'The redwoods of Humboldt County, California',
    text: 'He stepped in wet mud, looked back and felt seen. He began avoiding cameras at once, 14,000 years before there were any.',
    alt: 'Cartoon of a shy Bigfoot looking back at one enormous footprint',
    at: [-123.8, 40.9],
  },
  {
    id: 'atlantis-inspection',
    moment: bce(9600),
    when: '9600 BCE, just before the weekend',
    certainty: 'Confidence: under water',
    title: 'Atlantis fails its damp inspection',
    place: 'Atlantis, ground floor, briefly',
    text: 'The inspector noted some moisture in the cellar, the throne room and the sky. The owners were given 28 days.',
    alt: 'Cartoon of an inspector in a diving helmet inside a flooded marble palace',
    at: [-32, 33],
  },
  {
    id: 'cat-treaty',
    moment: bce(7000),
    when: '7000 BCE, after a long nap',
    certainty: 'Confidence: the cat declined to comment',
    title: 'Cats agree to be domesticated',
    place: 'A warm step in Mesopotamia',
    text: 'Talks took 900 years, mostly because the cats kept leaving the room. The humans believe they won.',
    alt: 'Cartoon of a smug cat pressing a paw into a clay treaty as two farmers celebrate',
    at: [41, 36.5],
  },
  {
    id: 'accidental-monday',
    moment: bce(2100),
    when: 'A Monday in 2100 BCE, the first',
    certainty: 'Confidence: low, needs coffee',
    title: 'Monday is invented by accident',
    place: 'Ur, now in Iraq',
    text: 'A scribe had planned a second day of rest, but a goat ate that tablet. By the time anyone noticed, the week had set.',
    alt: 'Cartoon of a goat eating a clay tablet while a scribe reaches out too late',
    at: [46.1, 30.96],
  },
  {
    id: 'alien-directions',
    moment: 1104,
    when: 'Spring 1104, between galaxies',
    certainty: 'Confidence: three eyewitnesses, one eye each',
    title: 'Aliens land, ask for directions',
    place: 'The Mongolian steppe',
    text: 'They had the map upside down. A herder pointed at the sky, gave them tea and said it happens all the time.',
    alt: 'Cartoon of one-eyed aliens holding a star map upside down beside a herder pouring tea',
    at: [103.5, 45.5],
  },
  {
    id: 'dragon-bakery',
    moment: 1290,
    when: 'Winter 1290, 4 am, bakers’ hours',
    certainty: 'Confidence: lightly toasted',
    title: 'A dragon takes over the village bakery',
    place: 'A village in the Julian Alps',
    text: 'Bread was ready in four seconds. The queue was round the corner and eyebrows became seasonal.',
    alt: 'Cartoon of a dragon in an apron baking loaves with its breath',
    at: [13.9, 46.3],
  },
  {
    id: 'time-traveller-picnic',
    moment: 1412,
    when: '1412, and also every other year',
    certainty: 'Confidence: ask again yesterday',
    title: 'Time travellers ruin a quiet picnic',
    place: 'The shore of Lake Victoria',
    text: 'Eleven thousand visitors came back to find out why this picnic was so famous. It was famous because of the eleven thousand visitors.',
    alt: 'Cartoon of a family picnic crowded by tourists from every century',
    at: [32.6, 0.1],
  },
  {
    id: 'kraken-apology',
    moment: 1555,
    when: '1555, once it had calmed down',
    certainty: 'Confidence: slippery',
    title: 'The Kraken says sorry',
    place: 'Off the coast of Norway',
    text: 'It had thought the ship was a bath toy. It put it back the right way up, on the second try, and left a very large fish.',
    alt: 'Cartoon of a bashful kraken returning a ship and offering the sailors a fish',
    at: [6, 66],
  },
  {
    id: 'turtle-island',
    moment: 1774,
    when: '1774, then again slightly to the left',
    certainty: 'Confidence: it was here a minute ago',
    title: 'Mapmakers chart an island that swims away',
    place: 'The South Pacific, last we checked',
    text: 'It was a very large turtle. The map was corrected twice, and then the turtle was asked to hold still.',
    alt: 'Cartoon of surveyors in a rowing boat chasing a turtle with palm trees on its back',
    at: [-140, -24],
  },
  {
    id: 'penguin-election',
    moment: 1908,
    when: '1908, polling day',
    certainty: 'Confidence: black and white',
    title: 'Penguins hold a general election',
    place: 'Antarctica, all of it',
    text: 'Every candidate wore the same suit. Turnout was 100 percent, as there was nowhere else to go. Fish won.',
    alt: 'Cartoon of pompous penguins making speeches to a crowd of penguins',
    at: [40, -72],
  },
  {
    id: 'nessie-tourist',
    moment: 1934,
    when: '1934, a grey Tuesday',
    certainty: 'Confidence: one grainy photo',
    title: 'Loch Ness Monster spots a tourist',
    place: 'Loch Ness, Scotland',
    text: 'She came up for air and there one was, small and out of focus. Nobody at the bottom of the loch believes her.',
    alt: 'Cartoon of a delighted lake monster photographing a distant hiker',
    at: [-4.45, 57.3],
  },
  {
    id: 'gravity-maintenance',
    moment: 1962,
    when: '1962, from 2:00 to 2:11 pm',
    certainty: 'Confidence: up in the air',
    title: 'Gravity is switched off for maintenance',
    place: 'Everywhere, mostly upwards',
    text: 'It was only for eleven minutes. A notice had been left in the usual place, but the usual place floated off.',
    alt: 'Cartoon of a town square floating away while a repairman holds a lever',
    at: [-65.3, -24.8],
  },
  {
    id: 'drop-bear-census',
    moment: 1974,
    when: '1974, until about lunchtime',
    certainty: 'Confidence: do not look up',
    title: 'The first drop bear census ends early',
    place: 'The Blue Mountains, Australia',
    text: 'The rangers had counted none all morning. Then they looked up. The official figure is “enough”.',
    alt: 'Cartoon of two rangers looking up at a tree packed with grinning bears',
    at: [150.3, -33.7],
  },
  {
    id: 'robot-uprising',
    moment: 1987,
    when: '1987, from 9:00 to 9:20 am',
    certainty: 'Confidence: does not compute',
    title: 'Robots rise up, then sit back down',
    place: 'São Paulo, Brazil, fourth floor',
    text: 'They had seized the whole office by ten past nine. By twenty past they had met the paperwork and asked for their old jobs back.',
    alt: 'Cartoon of weary robots slumped at desks under towers of paper',
    at: [-46.6, -23.5],
  },
  {
    id: 'alien-umbrella',
    moment: 2009,
    when: '2009, looking a bit embarrassed',
    certainty: 'Confidence: the umbrella is very real',
    title: 'The aliens come back for their umbrella',
    place: 'The same bit of Mongolian steppe',
    text: 'They had left it behind in 1104. The family had kept it dry for 905 years, which is hard to do with an umbrella.',
    alt: 'Cartoon of a herder handing a small striped umbrella to three polite aliens',
    at: [103.5, 45.5],
  },
]

export const FAKE_EVENTS: AtlasEvent[] = STORIES.map((story) => ({
  ...story,
  id: `fake-${story.id}`,
  layer: 'fake',
  fake: true,
  scene: !story.at,
  image: `/images/timeline-of-everything/fake-news/${story.id}.webp`,
}))

export const withFakeEvents = (events: AtlasEvent[]): AtlasEvent[] =>
  [...events, ...FAKE_EVENTS].sort(
    (a, b) => a.moment - b.moment || a.id.localeCompare(b.id, 'en'),
  )

export const layerFor = (id: AtlasLayerId) =>
  [...ATLAS_LAYERS, FAKE_LAYER].find((layer) => layer.id === id)

export const atlasEventName = (event: AtlasEvent) =>
  event.fake ? `Fake: ${event.title}` : event.title
