import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const shuffleSeeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-960-bishop-in-blue',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 10,
    title: 'Bishop in Blue',
    artist: 'The Diagonal Quartet',
    genre: 'Brush swing',
    styleTags:
      'original instrumental, no vocals or spoken words, alto saxophone, upright bass, brushed kit, mellow piano, gentle swing',
    pitch:
      'A sly ascending alto motif trades places with the piano in a warm, unhurried shuffle.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 108,
      durationSec: 210,
      keyscale: 'Bb major',
    },
  },
  {
    slug: 'kind-radio-960-knights-in-the-kitchen',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 20,
    title: 'Knights in the Kitchen',
    artist: 'The Crooked Spoons',
    genre: 'Kitchen jazz',
    styleTags:
      'original instrumental, no vocals or spoken words, vibraphone, clarinet, wooden percussion, upright bass, playful syncopation',
    pitch:
      'An original clattering motif leaps across the bar line and lands neatly on the downbeat.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 124,
      durationSec: 210,
      keyscale: 'F major',
    },
  },
  {
    slug: 'kind-radio-960-rookery-rag',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 30,
    title: 'Rookery Rag',
    artist: 'The Two Towers Trio',
    genre: 'Ragtime shuffle',
    styleTags:
      'original instrumental, no vocals or spoken words, ragtime piano, tuba, washboard, bright acoustic trio',
    pitch:
      'Two sturdy bass notes flank a wandering piano solo in a jaunty original rag.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 116,
      durationSec: 210,
      keyscale: 'C major',
    },
  },
  {
    slug: 'kind-radio-960-king-between-the-beats',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 40,
    title: 'King Between the Beats',
    artist: 'The Back Rank Five',
    genre: 'Cool jazz shuffle',
    styleTags:
      'original instrumental, no vocals or spoken words, muted trumpet, baritone saxophone, double bass, brushed drums, electric piano',
    pitch:
      'A spacious muted-trumpet theme rests between two bouncing bass accents.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 94,
      durationSec: 210,
      keyscale: 'D minor',
    },
  },
  {
    slug: 'kind-radio-960-the-queens-wrong-door',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 50,
    title: "The Queen's Wrong Door",
    artist: 'The Offbeat Sextet',
    genre: 'Gypsy swing',
    styleTags:
      'original instrumental, no vocals or spoken words, acoustic swing guitar, violin, accordion, acoustic bass, light rhythm guitar',
    pitch:
      'A quick, elegant violin melody takes unexpected turns and arrives home with a grin.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 142,
      durationSec: 210,
      keyscale: 'A minor',
    },
  },
  {
    slug: 'kind-radio-960-two-colors-one-board',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 60,
    title: 'Two Colors, One Board',
    artist: 'The Checkered Tones',
    genre: 'Soul jazz shuffle',
    styleTags:
      'original instrumental, no vocals or spoken words, Hammond organ, tenor saxophone, electric guitar, drums, warm bass groove',
    pitch:
      'Two contrasting original motifs take turns before joining in a cheerful closing chorus.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 110,
      durationSec: 210,
      keyscale: 'Eb major',
    },
  },
  {
    slug: 'kind-radio-960-shuffle-at-sunrise',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 70,
    title: 'Shuffle at Sunrise',
    artist: 'The Early Pawns',
    genre: 'Bossa jazz',
    styleTags:
      'original instrumental, no vocals or spoken words, nylon guitar, flute, shaker, upright bass, soft brushed percussion',
    pitch:
      'A gentle dawn groove with a buoyant flute melody and relaxed improvisation.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 100,
      durationSec: 210,
      keyscale: 'G major',
    },
  },
  {
    slug: 'kind-radio-960-no-two-bows-alike',
    kind: 'song',
    station: 'chaos-960',
    sortOrder: 80,
    title: 'No Two Bows Alike',
    artist: 'The Random Seating Orchestra',
    genre: 'Big band swing',
    styleTags:
      'original instrumental, no vocals or spoken words, three saxophones, trombone, trumpet, upright bass, piano, swinging drums',
    pitch:
      'An energetic finale built on brief solos for contrasting instrumental colors and an original ensemble riff.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 148,
      durationSec: 210,
      keyscale: 'Ab major',
    },
  },
  {
    slug: 'kind-radio-960-ident',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'chaos-960',
    sortOrder: 5,
    title: '960 Shuffle: Please Find Your Seat',
    artist: 'The Shuffler',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A playful station identification that explains the changing bands as prerecorded fiction.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'shuffler',
          text: 'Welcome to 960 Shuffle. Our musicians have changed chairs again. The trumpet is in a completely different emotional postcode.',
        },
        {
          speaker: 'shuffler',
          text: 'Every tune is an original recorded arrangement. The chessboard also likes rearranging its chairs. Keep listening for a starting-position forecast.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-960-forecast-one',
    kind: 'segment',
    segmentType: 'weather',
    station: 'chaos-960',
    sortOrder: 25,
    title: 'Back Rank Forecast: BRNKNRQB',
    artist: 'The Shuffler',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A fictional horoscope using a valid Chess960 back rank, read from the a-file to the h-file.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'shuffler',
          text: "Today's imaginary back rank, from a to h: bishop, rook, knight, king, knight, rook, queen, bishop.",
        },
        {
          speaker: 'shuffler',
          text: 'Bishops are on opposite colors and the king stands between the rooks. The forecast predicts a strong chance of thinking for yourself. No actual game is being predicted.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-960-forecast-two',
    kind: 'segment',
    segmentType: 'weather',
    station: 'chaos-960',
    sortOrder: 55,
    title: 'Back Rank Forecast: NRBQKBRN',
    artist: 'The Shuffler',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A second valid starting-position horoscope with no promise about an actual game.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'shuffler',
          text: 'Our next imaginary forecast, from a to h: knight, rook, bishop, queen, king, bishop, rook, knight.',
        },
        {
          speaker: 'shuffler',
          text: "The knights occupy the corners, the bishops have opposite colors, and the king is between the rooks. Take a look before moving. Today's lucky number is whichever square is safe.",
        },
      ],
    },
  },
  {
    slug: 'kind-radio-960-lesson',
    kind: 'segment',
    segmentType: 'talk',
    station: 'chaos-960',
    sortOrder: 45,
    title: 'The Shuffler Explains the Seating Chart',
    artist: 'The Shuffler',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A friendly explanation of the three constraints that make a Chess960 back rank legal.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'shuffler',
          text: 'Chess960 starts with the same pieces as ordinary chess. The two bishops begin on opposite-colored squares, and the king begins somewhere between the two rooks.',
        },
        {
          speaker: 'shuffler',
          text: "Black mirrors White's arrangement on the opposite side of the board. Pawns still begin on their usual ranks. The unfamiliar setup is an invitation to explore, not a test of memorized openings.",
        },
      ],
    },
  },
  {
    slug: 'kind-radio-960-sponsor',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'chaos-960',
    sortOrder: 75,
    title: 'The Imaginary Chair Exchange',
    artist: 'The Shuffler',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A fictional sponsor parody with no actual purchases or calls to action.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'shuffler',
          text: 'Our fictional sponsor today is the Imaginary Chair Exchange. Eight musicians, eight chairs, and nobody remembers who sat where last week.',
        },
        {
          speaker: 'shuffler',
          text: 'The exchange regrets to announce that the king must always sit between two rooks. This rule also applies to the trombone, which has been very brave about it.',
        },
      ],
    },
  },
]
