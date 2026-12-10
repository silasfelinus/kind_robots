import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const draftSeeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-draft-first-pick-fanfare',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 10,
    title: 'First Pick Fanfare',
    artist: 'The Draft House Band',
    genre: 'Arena funk',
    styleTags:
      'original instrumental, no vocals or spoken words, bright brass, clean funk guitar, bass, handclaps, punchy drums, instrumental',
    pitch:
      'A jubilant opening fanfare for the fictional draft desk, with a quick brass hook that leaves space for the presenters.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 118,
      durationSec: 180,
      keyscale: 'C major',
    },
  },
  {
    slug: 'kind-radio-draft-the-scouts-notebook',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 20,
    title: "The Scout's Notebook",
    artist: 'The Draft House Band',
    genre: 'Jazz funk',
    styleTags:
      'original instrumental, no vocals or spoken words, electric piano, staccato bass, brushed drums, muted trumpet, instrumental',
    pitch:
      'A thoughtful groove for evaluating a hand of cards, featuring a small melodic question that the trumpet answers.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 98,
      durationSec: 180,
      keyscale: 'F major',
    },
  },
  {
    slug: 'kind-radio-draft-two-cards-back',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 30,
    title: 'Two Cards Back',
    artist: 'The Three Card Trio',
    genre: 'Shuffle funk',
    styleTags:
      'original instrumental, no vocals or spoken words, syncopated rhythm guitar, Hammond organ, walking bass, crisp drums, instrumental',
    pitch:
      "A playful instrumental exchange between three musical motifs, inspired by the shared draft's choices without encoding any actual game outcomes.",
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 110,
      durationSec: 180,
      keyscale: 'G minor',
    },
  },
  {
    slug: 'kind-radio-draft-pawns-in-the-stands',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 40,
    title: 'Pawns in the Stands',
    artist: 'The Bleacher Brass',
    genre: 'Brass band pop',
    styleTags:
      'original instrumental, no vocals or spoken words, trombone, tuba, trumpet, snare, bright original melody, instrumental',
    pitch:
      'A friendly fictional stadium band plays a buoyant anthem for the smallest chess pieces, with a memorable brass refrain.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 126,
      durationSec: 180,
      keyscale: 'Bb major',
    },
  },
  {
    slug: 'kind-radio-draft-the-trade-that-wasnt',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 50,
    title: "The Trade That Wasn't",
    artist: 'The Draft House Band',
    genre: 'Comic jazz',
    styleTags:
      'original instrumental, no vocals or spoken words, pizzicato bass, bass clarinet, piano, drum fills, original comic swing, instrumental',
    pitch:
      "A lightly comic musical negotiation in which two motifs repeatedly decline each other's offer before finding a happy ending.",
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 92,
      durationSec: 180,
      keyscale: 'D minor',
    },
  },
  {
    slug: 'kind-radio-draft-pick-and-pass',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 60,
    title: 'Pick and Pass',
    artist: 'The Three Card Trio',
    genre: 'Rhythmic soul jazz',
    styleTags:
      'original instrumental, no vocals or spoken words, Hammond organ, electric bass, guitar chops, congas, drums, instrumental',
    pitch:
      'A passing motif travels among the musicians in an original syncopated arrangement, evoking the give-and-take of a shared card draft.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 114,
      durationSec: 180,
      keyscale: 'Eb major',
    },
  },
  {
    slug: 'kind-radio-draft-halftime-on-the-board',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 70,
    title: 'Halftime on the Board',
    artist: 'The Bleacher Brass',
    genre: 'Midtempo stadium soul',
    styleTags:
      'original instrumental, no vocals or spoken words, mellow trumpet, electric piano, bass, steady drums, instrumental',
    pitch:
      'A calm interlude for the fictional sports broadcast, intended to let listeners think without distracting them from the chessboard.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 84,
      durationSec: 180,
      keyscale: 'A minor',
    },
  },
  {
    slug: 'kind-radio-draft-one-more-good-game',
    kind: 'song',
    station: 'chaos-draft',
    sortOrder: 80,
    title: 'One More Good Game',
    artist: 'The Draft House Band',
    genre: 'Uplifting funk finale',
    styleTags:
      'original instrumental, no vocals or spoken words, brass section, guitar, electric piano, bass, live drums, instrumental',
    pitch:
      'An original warm closing theme for the broadcast, celebrating a good match rather than victory, with a rising ensemble refrain.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 122,
      durationSec: 180,
      keyscale: 'D major',
    },
  },
  {
    slug: 'kind-radio-draft-ident',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'chaos-draft',
    sortOrder: 5,
    title: "Draft Day Radio: You're on the Clock",
    artist: 'The Pick Desk',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'The Pick Desk welcomes listeners to a fictional card-draft broadcast with a friendly disclaimer.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'pick-desk',
          text: 'Welcome to Draft Day Radio, Pick One on the dial! Our imaginary draft desk is staffed by three analysts and one suspiciously knowledgeable pawn.',
        },
        {
          speaker: 'pick-desk',
          text: 'These are prerecorded stories, not your live match. Your actual choices and rules are on the board. Now, cue the band!',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-draft-shared-draft',
    kind: 'segment',
    segmentType: 'talk',
    station: 'chaos-draft',
    sortOrder: 25,
    title: 'The Desk Explains the Shared Draft',
    artist: 'The Pick Desk',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      "A short accessible explanation of the shared-hand choice, emphasizing the opponent's options rather than invented specific card effects.",
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'pick-desk',
          text: 'In a shared draft, you get a hand of three cards. Choose one, and the remaining two are offered to your opponent. That makes your decision a little puzzle.',
        },
        {
          speaker: 'pick-desk',
          text: 'Think about what helps you and what you are leaving behind. There is no universally best pick, because the board matters. Read the actual card before deciding.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-draft-rumor',
    kind: 'segment',
    segmentType: 'news',
    station: 'chaos-draft',
    sortOrder: 45,
    title: 'Trade Rumor: Rook Requests a Window Seat',
    artist: 'The Pick Desk',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A fictional sports-news parody involving chess pieces rather than real trades or game outcomes.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'pick-desk',
          text: 'Breaking imaginary news: a rook has requested a window seat on the team bus. The rook argues that a straight line to the scenery is essential to its training.',
        },
        {
          speaker: 'pick-desk',
          text: 'The bishop prefers the diagonal aisle. The knight was last seen taking an L-shaped route to the snack table. No actual trades have occurred.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-draft-caller',
    kind: 'segment',
    segmentType: 'skit',
    station: 'chaos-draft',
    sortOrder: 65,
    title: 'Caller on Line Three: The Pawns Are Not Happy',
    artist: 'The Pick Desk',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'An energetic mock call-in using the same established host as a narrator, with a fictional pawn complaint and a respectful response.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'pick-desk',
          text: 'Our fictional caller writes: why does everybody draft the fancy cards? I am a pawn and I have feelings.',
        },
        {
          speaker: 'pick-desk',
          text: 'Fair question, caller! A small move can matter enormously. Read the position, not the label. We appreciate every pawn in our entirely imaginary listening audience.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-draft-sponsor',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'chaos-draft',
    sortOrder: 75,
    title: "A Word from the Imaginary Scout's Notebook",
    artist: 'The Pick Desk',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A clearly fictional sponsor parody of an impossible notebook that grades its own notes, with no real sales or purchases.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'pick-desk',
          text: "Today's imaginary sponsor is the Scout's Notebook, a notebook that evaluates your evaluations. Its first report says your handwriting has room to develop.",
        },
        {
          speaker: 'pick-desk',
          text: 'The notebook is not for sale, but the idea is free: write one thought after a match, then try it next time.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-draft-signoff',
    kind: 'segment',
    segmentType: 'dj',
    station: 'chaos-draft',
    sortOrder: 85,
    title: 'The Pick Desk Signs Off',
    artist: 'The Pick Desk',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'An encouraging sign-off reminding young players that every game offers a chance to learn, without claiming a winner.',
    segment: {
      script: [
        { sfx: 'chime' },
        {
          speaker: 'pick-desk',
          text: 'That is all from the imaginary draft table. Whether your pick worked beautifully or your plan went sideways, you learned something today.',
        },
        {
          speaker: 'pick-desk',
          text: 'Thank your opponent, enjoy the music, and come back when you feel like another game. This is the Pick Desk, signing off until the next rotation.',
        },
      ],
    },
  },
]
