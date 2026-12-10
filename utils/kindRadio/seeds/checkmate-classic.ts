import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const classicSeeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-classic-prelude-to-a-pawn',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 10,
    title: 'Prelude to a Pawn',
    artist: 'The Unhurried Chamber Players',
    genre: 'Harpsichord prelude',
    styleTags:
      'original instrumental, no vocals or spoken words, solo harpsichord, graceful original arpeggios, lightly ornamented counterpoint',
    pitch:
      'An elegant opening in which a tiny rising motif becomes a miniature conversation.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 92,
      durationSec: 240,
      keyscale: 'C major',
    },
  },
  {
    slug: 'kind-radio-classic-two-squares-of-sunlight',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 20,
    title: 'Two Squares of Sunlight',
    artist: 'The Unhurried Chamber Players',
    genre: 'Chamber quartet',
    styleTags:
      'original instrumental, no vocals or spoken words, two violins, viola, cello, buoyant pizzicato, flowing original melody',
    pitch: "A sunlit miniature inspired by a pawn's two-square opening move.",
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 104,
      durationSec: 240,
      keyscale: 'G major',
    },
  },
  {
    slug: 'kind-radio-classic-the-unmoved-knight',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 30,
    title: 'The Unmoved Knight',
    artist: 'The Unhurried Chamber Players',
    genre: 'Baroque chamber music',
    styleTags:
      'original instrumental, no vocals or spoken words, harpsichord, viola da gamba, recorder, measured dotted rhythm',
    pitch:
      'A poised musical question from a knight waiting patiently on its starting square.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 84,
      durationSec: 240,
      keyscale: 'D minor',
    },
  },
  {
    slug: 'kind-radio-classic-a-bishop-in-the-wings',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 40,
    title: 'A Bishop in the Wings',
    artist: 'The Unhurried Chamber Players',
    genre: 'Chamber sonata',
    styleTags:
      'original instrumental, no vocals or spoken words, oboe, cello, harpsichord, interlocking original motifs',
    pitch:
      'Two melodic lines cross diagonally without losing their independent character.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 100,
      durationSec: 240,
      keyscale: 'F major',
    },
  },
  {
    slug: 'kind-radio-classic-clock-without-a-hurry',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 50,
    title: 'Clock Without a Hurry',
    artist: 'The Unhurried Chamber Players',
    genre: 'Chamber adagio',
    styleTags:
      'original instrumental, no vocals or spoken words, cello, quiet harpsichord, soft flute, spacious phrases',
    pitch: 'A patient slow movement with a gentle clocklike accompaniment.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 68,
      durationSec: 240,
      keyscale: 'A minor',
    },
  },
  {
    slug: 'kind-radio-classic-the-rooks-window',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 60,
    title: "The Rook's Window",
    artist: 'The Unhurried Chamber Players',
    genre: 'Baroque dance suite',
    styleTags:
      'original instrumental, no vocals or spoken words, harpsichord, violin, cello, lively original gavotte rhythm',
    pitch:
      'A bright dance built around straight ascending and descending melodic lines.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 112,
      durationSec: 240,
      keyscale: 'D major',
    },
  },
  {
    slug: 'kind-radio-classic-between-two-moves',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 70,
    title: 'Between Two Moves',
    artist: 'The Unhurried Chamber Players',
    genre: 'Chamber nocturne',
    styleTags:
      'original instrumental, no vocals or spoken words, muted strings, delicate harpsichord, mellow recorder',
    pitch:
      'A quiet intermission that makes space for thought rather than demanding a quick answer.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 76,
      durationSec: 240,
      keyscale: 'Bb major',
    },
  },
  {
    slug: 'kind-radio-classic-end-of-the-afternoon',
    kind: 'song',
    station: 'chaos-classic',
    sortOrder: 80,
    title: 'End of the Afternoon',
    artist: 'The Unhurried Chamber Players',
    genre: 'Chamber finale',
    styleTags:
      'original instrumental, no vocals or spoken words, harpsichord, flute, violin, viola, cello, warm contrapuntal finale',
    pitch:
      'A gently triumphant original closing piece, with no final chess result implied.',
    song: {
      instrumental: true,
      lyrics: [],
      bpm: 96,
      durationSec: 240,
      keyscale: 'Eb major',
    },
  },
  {
    slug: 'kind-radio-classic-archive-ident',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'chaos-classic',
    sortOrder: 5,
    title: 'Classic Radio: Since 1791',
    artist: 'The Whispering Commentator',
    genre: 'Spoken radio',
    styleTags: '',
    pitch: 'A fictional long-running chess exhibition, unmistakably imaginary.',
    segment: {
      script: [
        {
          sfx: 'chime',
        },
        {
          speaker: 'whispering-commentator',
          text: 'Welcome to Classic Radio, e four. Our entirely fictional exhibition match began in seventeen ninety-one. The players are still considering the position. Please keep your voices down. The pieces have had a long afternoon.',
          direction: 'Hushed, dignified, utterly serious.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-classic-move-one-white',
    kind: 'segment',
    segmentType: 'news',
    station: 'chaos-classic',
    sortOrder: 15,
    title: 'The Very Long Game: 1. e4',
    artist: 'The Whispering Commentator',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'The first archival bulletin of a legal, deliberately slow opening. A prerecorded fiction, not live game data.',
    segment: {
      script: [
        {
          speaker: 'whispering-commentator',
          text: "We return to our imaginary archive. White has made the extraordinary decision to advance the king's pawn from e two to e four. Two squares. Two entire squares.",
          direction: 'Whisper with escalating admiration.',
        },
        {
          sfx: 'pause',
        },
        {
          speaker: 'whispering-commentator',
          text: 'The committee has confirmed that the intervening square was empty. The board remains in excellent condition. We anticipate a response from Black in a subsequent archival bulletin. Until then, please enjoy the chamber ensemble.',
          direction: 'Maintain the solemn cadence.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-classic-move-one-black',
    kind: 'segment',
    segmentType: 'news',
    station: 'chaos-classic',
    sortOrder: 35,
    title: 'The Very Long Game: 1... e5',
    artist: 'The Whispering Commentator',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'The second archival bulletin continues the same legal opening, without any claim about live chess.',
    segment: {
      script: [
        {
          speaker: 'whispering-commentator',
          text: 'A development of considerable historical importance in our fictional exhibition. Black has responded to e four with e five. The two pawns now face one another.',
          direction: 'Hushed excitement.',
        },
        {
          sfx: 'pause',
        },
        {
          speaker: 'whispering-commentator',
          text: 'Neither pawn can simply move straight into the square occupied by the other. This is an excellent moment to reflect on the distinction between moving and capturing. We will leave the players to contemplate their next turn.',
          direction: 'Patient, clear explanation for a young listener.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-classic-knight-bulletin',
    kind: 'segment',
    segmentType: 'news',
    station: 'chaos-classic',
    sortOrder: 55,
    title: 'The Very Long Game: 2. Nf3',
    artist: 'The Whispering Commentator',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'White develops the g1 knight to f3, with the preceding moves retained.',
    segment: {
      script: [
        {
          speaker: 'whispering-commentator',
          text: "White's knight has moved from g one to f three. This is the third half-move in our fictional archive. We must ask the audience not to applaud until the knight has finished being a knight.",
          direction: 'Quiet comic gravity.',
        },
        {
          sfx: 'pause',
        },
        {
          speaker: 'whispering-commentator',
          text: 'A knight moves in an L shape and can jump over intervening pieces. This is not an announcement of a winner. It is merely a very good afternoon for the knight.',
          direction: 'Warm instructional tone.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-classic-quiet-lesson',
    kind: 'segment',
    segmentType: 'talk',
    station: 'chaos-classic',
    sortOrder: 65,
    title: 'The Quiet Lesson: A Move of Your Own',
    artist: 'The Whispering Commentator',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A short family-friendly chess lesson encouraging independent thought rather than prescribing a move.',
    segment: {
      script: [
        {
          speaker: 'whispering-commentator',
          text: 'When you play your own game, you need not take two centuries to make a decision. A little patience can be useful, though. Before you move, ask which pieces might be attacked and which squares your opponent controls.',
          direction: 'Gentle and conversational.',
        },
        {
          speaker: 'whispering-commentator',
          text: 'There are many reasonable openings. A friend may choose a different move from yours, and you can still enjoy the game together. Our imaginary commentators will be here when you return.',
          direction: 'Reassuring and light.',
        },
        {
          sfx: 'chime',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-classic-move-two-black',
    kind: 'segment',
    segmentType: 'dj',
    station: 'chaos-classic',
    sortOrder: 75,
    title: 'The Very Long Game: 2... Nc6',
    artist: 'The Whispering Commentator',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Fourth legal opening half-move in the archived sequence, ending on a position rather than an invented result.',
    segment: {
      script: [
        {
          speaker: 'whispering-commentator',
          text: "We can confirm that Black's knight has reached c six from b eight. Our archive now reads e four, e five, knight f three, knight c six. The match is, in the traditional sense, still going.",
          direction: 'Hushed, slightly astonished.',
        },
        {
          sfx: 'pause',
        },
        {
          speaker: 'whispering-commentator',
          text: 'We will take a short musical interval while the players consider move three. For repeat listeners, remember that these are archived bulletins, not an evolving live position. This has been Classic Radio.',
          direction: 'Soft sign-off.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-classic-sponsor',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'chaos-classic',
    sortOrder: 45,
    title: 'A Word from the Chair Cushion Society',
    artist: 'The Whispering Commentator',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Fictional sponsor parody, without real products, prices or purchase requests.',
    segment: {
      script: [
        {
          sfx: 'register',
        },
        {
          speaker: 'whispering-commentator',
          text: 'This fictional broadcast is supported by the Chair Cushion Society. Dedicated to the comfort of spectators who have waited a very long time for a chess move.',
          direction: 'Whispering announcer.',
        },
        {
          speaker: 'whispering-commentator',
          text: 'Our imaginary cushions are available in two patterns: light square and dark square. They come with absolutely no promise that the game will finish before bedtime.',
          direction: 'Dry comic finish.',
        },
        {
          sfx: 'chime',
        },
      ],
    },
  },
]
