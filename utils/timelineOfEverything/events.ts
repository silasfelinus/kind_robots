import { BIG_BANG, bce, yearsAgo } from './time'
import { atlasEventsFromDataset } from './eventAdapter'
import pilot from './fixtures/pilot-v1.json'
import deepTime from './fixtures/deep-time-v1.json'
import countries from './fixtures/countries-v1.json'
import borders from './fixtures/borders-v1.json'
import people from './fixtures/people-v1.json'
import animals from './fixtures/animals-v1.json'
import conflicts from './fixtures/conflicts-v1.json'
import disasters from './fixtures/disasters-v1.json'
import discoveries from './fixtures/discoveries-v1.json'
import culture from './fixtures/culture-v1.json'
import states from './fixtures/states-v1.json'
import migration from './fixtures/migration-v1.json'
import society from './fixtures/society-v1.json'
import { validateAtlasDataset, type AtlasRecord } from './schema'

export type AtlasLayerId =
  | 'cosmos'
  | 'earth'
  | 'life'
  | 'catastrophe'
  | 'war'
  | 'movement'
  | 'society'
  | 'culture'
  | 'idea'
  | 'birth'
  | 'fake'

export type AtlasLayer = { id: AtlasLayerId; name: string; icon: string }

export const ATLAS_LAYERS: AtlasLayer[] = [
  { id: 'cosmos', name: 'Cosmos', icon: 'kind-icon:orbit' },
  { id: 'earth', name: 'Earth and Moon', icon: 'kind-icon:earth' },
  { id: 'life', name: 'Life', icon: 'kind-icon:butterflybw' },
  { id: 'catastrophe', name: 'Disasters', icon: 'kind-icon:fire' },
  { id: 'war', name: 'Wars', icon: 'kind-icon:swords' },
  { id: 'movement', name: 'Journeys', icon: 'kind-icon:paper-ship' },
  { id: 'society', name: 'Societies', icon: 'kind-icon:castle' },
  { id: 'culture', name: 'Culture', icon: 'kind-icon:palette' },
  { id: 'idea', name: 'Ideas', icon: 'kind-icon:magic-stick' },
  { id: 'birth', name: 'People', icon: 'kind-icon:egg' },
]

export type LonLat = [number, number]

export type AtlasEvent = {
  id: string
  layer: AtlasLayerId
  moment: number
  until?: number
  when: string
  certainty: string
  title: string
  place: string
  text: string
  image?: string
  thumb?: string
  alt: string
  picture?: AtlasRecord['image']
  scene?: boolean
  at?: LonLat
  route?: LonLat[]
  source?: { name: string; url: string }
  fake?: true
  record?: AtlasRecord
  dispute?: string
  reviewLabel?: string
  locationHint?: string
  moreInfo?: string
}

const event = (id: string) => `/images/timeline-of-everything/events/${id}.webp`
const scene = (id: string) => `/images/timeline-of-everything/scenes/${id}.webp`

export const ATLAS_PROTOTYPE_EVENTS: AtlasEvent[] = [
  {
    id: 'first-light',
    layer: 'cosmos',
    moment: BIG_BANG + 380_000,
    when: '380,000 years after the Big Bang',
    certainty: 'Measured from the oldest light there is',
    title: 'The universe becomes see-through',
    place: 'Everywhere',
    text: 'For its first 380,000 years the universe was a hot fog. Then it cooled to a brisk 2,700°C and light has been getting out ever since.',
    image: scene('first-light'),
    alt: 'Illustration of glowing fog tearing open onto clear darkness',
    scene: true,
    source: {
      name: 'European Space Agency',
      url: 'https://www.esa.int/Science_Exploration/Space_Science/Planck/Planck_reveals_an_almost_perfect_Universe',
    },
  },
  {
    id: 'moon',
    layer: 'earth',
    moment: yearsAgo(4.5e9),
    when: 'About 4.5 billion years ago',
    certainty: 'Leading explanation, still being refined',
    title: 'Earth gets a Moon the hard way',
    place: 'Earth, all of it',
    text: 'Another young world ran into this one. The debris went up, thought about it, and became the Moon.',
    image: scene('moon'),
    alt: 'Illustration of a small molten planet striking the young Earth',
    scene: true,
    source: {
      name: 'NASA',
      url: 'https://science.nasa.gov/moon/formation',
    },
  },
  {
    id: 'first-water',
    layer: 'earth',
    moment: yearsAgo(4.4e9),
    when: 'About 4.4 billion years ago',
    certainty: 'Crystals dated, the water is inferred',
    title: 'Possibly, an ocean',
    place: 'Crystals found in the Jack Hills, Western Australia',
    text: 'A few Australian crystals have outlived every rock they ever formed in. Their chemistry hints that Earth already had water.',
    image: scene('first-water'),
    alt: 'Illustration of a dark, steaming early ocean under a very close Moon',
    scene: true,
    source: {
      name: 'NASA Earth Observatory',
      url: 'https://science.nasa.gov/earth/earth-observatory/ancient-crystals-suggest-earlier-ocean',
    },
  },
  {
    id: 'stromatolites',
    layer: 'life',
    moment: yearsAgo(3.48e9),
    when: 'About 3.5 billion years ago',
    certainty: 'Among the oldest accepted signs of life',
    title: 'Slime builds something',
    place: 'Dresser Formation, Pilbara, Western Australia',
    text: 'Microbes left layered mounds that are still standing. They would have the planet to themselves for the next couple of billion years.',
    image: scene('stromatolites'),
    alt: 'Illustration of domed microbial mounds in a shallow sea',
    scene: true,
    source: {
      name: 'UNSW Sydney',
      url: 'https://www.unsw.edu.au/newsroom/news/2019/09/earliest-signs-of-life--scientists-find-microbial-remains-in-anc',
    },
  },
  {
    id: 'chengjiang',
    layer: 'life',
    moment: yearsAgo(518e6),
    when: 'About 518 million years ago',
    certainty: 'Dated rock, exact position approximate',
    title: 'Everybody turns up at once',
    place: 'Chengjiang, now in Yunnan, China',
    text: 'Fine mud kept the soft parts of more than 300 kinds of sea creature, some of them early relatives of anything with a spine. That includes you.',
    image: event('chengjiang'),
    alt: 'Illustration of a crowded Cambrian sea floor',
    at: [161.5, 35],
    source: {
      name: 'IUGS Geological Heritage',
      url: 'https://iugs-geoheritage.org/geoheritage_sites/cambrian-chengjiang-fossil-site-chengjiang-lagerstatte/',
    },
  },
  {
    id: 'great-dying',
    layer: 'catastrophe',
    moment: yearsAgo(251.9e6),
    when: 'About 252 million years ago',
    certainty: 'Date firm, exact position approximate',
    title: 'The Great Dying',
    place: 'Siberian Traps, felt everywhere',
    text: 'Vast eruptions changed the air and the sea. Around four in five marine species disappeared. Life has not come closer to stopping since.',
    image: event('great-dying'),
    alt: 'Illustration of lava crossing a dark plain of leafless trees',
    at: [42.7, 55.7],
    source: {
      name: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Permian%E2%80%93Triassic_extinction_event',
    },
  },
  {
    id: 'chicxulub',
    layer: 'catastrophe',
    moment: yearsAgo(66e6),
    when: 'About 66 million years ago',
    certainty: 'Date firm, exact position approximate',
    title: 'A rock the size of a city',
    place: 'Chicxulub, now in Yucatán, Mexico',
    text: 'An asteroid nearly ten kilometres across came down in a shallow sea. Most species did not survive it. The small, furry and overlooked did fairly well.',
    image: event('chicxulub'),
    alt: 'Illustration of a vast burning asteroid above a shallow sea',
    at: [-71.1, 25.5],
    source: {
      name: 'US Science Foundation',
      url: 'https://www.nsf.gov/science-matters/moment-changed-earth',
    },
  },
  {
    id: 'jebel-irhoud',
    layer: 'life',
    moment: yearsAgo(315_000),
    when: 'About 315,000 years ago',
    certainty: 'Give or take 34,000 years',
    title: 'Recognisably us',
    place: 'Jebel Irhoud, Morocco',
    text: 'The oldest known Homo sapiens fossils so far. The face would pass unnoticed on a bus. The braincase was still being worked on.',
    image: event('jebel-irhoud'),
    alt: 'Illustration of stone tools beside a small hearth at a cave mouth',
    at: [-8.87, 31.85],
    source: {
      name: 'Nature, via PubMed',
      url: 'https://pubmed.ncbi.nlm.nih.gov/28593953/',
    },
  },
  {
    id: 'white-sands',
    layer: 'movement',
    moment: yearsAgo(22_000),
    when: '23,000 to 21,000 years ago',
    certainty: 'Dated three ways',
    title: 'Someone walks by the lake',
    place: 'White Sands, New Mexico',
    text: 'People left footprints in wet mud beside an ice age lake. Many textbooks had them arriving several thousand years later.',
    image: event('white-sands'),
    alt: 'Illustration of footprints along a lake shore with two walkers ahead',
    at: [-106.3, 32.8],
    source: {
      name: 'US Geological Survey',
      url: 'https://www.usgs.gov/news/national-news-release/study-confirms-age-oldest-fossil-human-footprints-north-america',
    },
  },
  {
    id: 'caral',
    layer: 'society',
    moment: bce(3000),
    until: bce(1800),
    when: 'About 3000 to 1800 BCE',
    certainty: 'Radiocarbon dated, start and end approximate',
    title: 'Caral builds in the desert',
    place: 'Supe Valley, Peru',
    text: 'Six large pyramids, sunken plazas and a record kept in knotted string. Little gold or silver turned up, so looters mostly left it alone.',
    image: event('caral'),
    alt: 'Illustration of stone platform mounds above green fields',
    at: [-77.52, -10.89],
    source: {
      name: 'UNESCO World Heritage',
      url: 'https://whc.unesco.org/en/list/1269/',
    },
  },
  {
    id: 'lapita',
    layer: 'movement',
    moment: bce(1000),
    when: 'About 3,000 years ago',
    certainty: 'Landfalls dated, route approximate',
    title: 'Into the open Pacific',
    place: 'Bismarck Archipelago to Vanuatu and Tonga',
    text: 'For 30,000 years the gap east of the Solomons had stopped everyone. Lapita sailors crossed it, then kept going.',
    image: event('lapita'),
    alt: 'Illustration of a double-hulled voyaging canoe at dawn',
    at: [168.3, -17.7],
    route: [
      [150.5, -4.5],
      [160.2, -9.4],
      [166, -10.7],
      [168.3, -17.7],
      [178, -17.8],
      [-175.2, -21.2],
    ],
    source: {
      name: 'Radio New Zealand',
      url: 'https://www.rnz.co.nz/news/ourchangingworld/546545/tracking-the-lapita-expansion-across-the-pacific',
    },
  },
  {
    id: 'zero',
    layer: 'idea',
    moment: 628,
    when: '628 CE',
    certainty: 'Dated by its author',
    title: 'Zero gets house rules',
    place: 'Bhinmal, India',
    text: 'Brahmagupta wrote down how to do sums with zero and with debts. He also ruled that zero divided by zero is zero. It was worth a try.',
    image: event('zero'),
    alt: 'Illustration of an astronomer on a rooftop at dusk',
    at: [72.27, 25],
    source: {
      name: 'University of St Andrews',
      url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Brahmagupta/',
    },
  },
  {
    id: 'mansa-musa',
    layer: 'movement',
    moment: 1324,
    when: '1324',
    certainty: 'Year firm, route approximate',
    title: 'Mansa Musa passes through Cairo',
    place: 'Mali to Mecca',
    text: 'The emperor of Mali spent and gave away so much gold in Cairo that its price took twelve years to recover. He was only passing through.',
    image: event('mansa-musa'),
    alt: 'Illustration of a long royal caravan crossing dunes',
    at: [31.24, 30.04],
    route: [
      [-8.4, 11.4],
      [-7, 17.3],
      [0.2, 27.5],
      [31.24, 30.04],
      [39.83, 21.42],
    ],
    source: {
      name: 'World History',
      url: 'https://www.worldhistory.org/Mansa_Musa_I/',
    },
  },
  {
    id: 'haiti',
    layer: 'society',
    moment: 1804,
    when: '1 January 1804',
    certainty: 'Day recorded',
    title: 'Haiti declares independence',
    place: 'Gonaïves, Haiti',
    text: 'After thirteen years of revolution, people who had been enslaved ended French rule and gave the country back its older name.',
    image: event('haiti'),
    alt: 'Illustration of a crowd gathered in a sunlit town square',
    at: [-72.69, 19.45],
    source: {
      name: 'An Island Luminous',
      url: 'https://islandluminous.fiu.edu/part02-slide15.html',
    },
  },
  {
    id: 'tambora',
    layer: 'catastrophe',
    moment: 1815,
    when: '10 April 1815',
    certainty: 'Day recorded, death toll debated',
    title: 'Tambora erupts',
    place: 'Sumbawa, Indonesia',
    text: 'It killed tens of thousands of people on Sumbawa, Lombok and Bali. The next summer failed in places that had never heard of it.',
    image: event('tambora'),
    alt: 'Illustration of an ash column rising from a distant island',
    at: [118, -8.25],
    source: {
      name: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/1815_eruption_of_Mount_Tambora',
    },
  },
  {
    id: 'curie',
    layer: 'birth',
    moment: 1867,
    when: '7 November 1867',
    certainty: 'Day recorded',
    title: 'Maria Skłodowska is born',
    place: 'Warsaw, Poland',
    text: 'Later known as Marie Curie. She won the Nobel Prize in Physics, then the one in Chemistry, as if to be thorough.',
    image: event('curie'),
    alt: 'Illustration of a cradle by a snowy window and a shelf of glass flasks',
    at: [21.01, 52.25],
    source: {
      name: 'The Nobel Prize',
      url: 'https://www.nobelprize.org/prizes/chemistry/1911/marie-curie/facts',
    },
  },
  {
    id: 'smallpox',
    layer: 'idea',
    moment: 1977,
    when: 'October 1977',
    certainty: 'Day recorded',
    title: 'Smallpox runs out of road',
    place: 'Merca, Somalia',
    text: 'Ali Maow Maalin, a hospital cook, caught the last natural case and recovered. He spent years afterwards helping to vaccinate other people.',
    image: event('smallpox'),
    alt: 'Illustration of vaccinators walking down a white coastal street',
    at: [44.77, 1.71],
    source: {
      name: 'CDC',
      url: 'https://www.cdc.gov/smallpox/about/history.html',
    },
  },
]

export const ATLAS_EVENTS = atlasEventsFromDataset(
  validateAtlasDataset({
    ...pilot,
    dataset: 'timeline-of-everything-private-atlas',
    version: '2.17.0',
    events: [
      pilot,
      deepTime,
      countries,
      borders,
      people,
      animals,
      conflicts,
      disasters,
      discoveries,
      culture,
      states,
      migration,
      society,
    ].flatMap((part): unknown[] => part.events),
  }),
  ATLAS_PROTOTYPE_EVENTS,
)
