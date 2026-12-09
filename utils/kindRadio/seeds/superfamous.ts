import type { RadioEntrySeed } from '../../slimeCity/radio/doc'
import { juniperSeeds } from './superfamous-juniper'
import { grannySeeds } from './superfamous-granny'
import { remySeeds } from './superfamous-remy'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-table-for-nobody',
    kind: 'song',
    station: 'empty-room-cabaret',
    sortOrder: 10,
    title: 'Table for Nobody',
    artist: 'Remy',
    genre: 'Cabaret lounge',
    styleTags:
      'theatrical cabaret, brushed drums, upright bass, expressive piano, warm crooning vocal, playful swing',
    pitch:
      "Remy performs a grand showstopper to an audience smaller than the staff. A stage magician's devotion to the empty seat makes the joke unexpectedly tender.",
    song: {
      bpm: 96,
      durationSec: 150,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The waiter has a waiting list',
            'The pianist has a cold',
            'The spotlight found a chair it missed',
            'And suddenly turned gold',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Table for nobody, front row seat',
            'Give the empty room a beat',
            'Every curtain has a side',
            'Every silence gets a ride',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The tickets never learned to sell',
            'The roses missed their cue',
            'But if the room has one good spell',
            "I'll save that spell for you",
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Table for nobody, front row seat',
            'Give the empty room a beat',
            'Every curtain has a side',
            'Every silence gets a ride',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-applause-is-not-a-vote',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 10,
    title: 'Applause Is Not a Vote',
    artist: 'Fen',
    genre: 'Soul-pop anthem',
    styleTags:
      'warm electric piano, live drums, pulsing bass, expressive androgynous lead, restrained strings',
    pitch:
      'Fen reflects on their involuntary emotional influence and the difference between freely offered applause and fame.',
    song: {
      bpm: 96,
      durationSec: 240,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'I sang outside the tower doors',
            'For change enough to eat',
            'The speakers caught a spark one night',
            'And hearts began to beat',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Applause is not a vote',
            'A cheer is not a choice',
            'I want to hear you singing back',
            'In your own honest voice',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The crowd can turn away from me',
            'The song can miss its mark',
            "I'd rather leave a little room",
            'For silence in the dark',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Applause is not a vote',
            'A cheer is not a choice',
            'I want to hear you singing back',
            'In your own honest voice',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-headline-in-the-rain',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 20,
    title: 'Headline in the Rain',
    artist: 'The Civic Signals',
    genre: 'Bright synth rock',
    styleTags:
      'bright synth bass, rhythmic guitar, strong live drums, warm group chorus',
    pitch: 'A hero anthem about helping someone when no camera is watching.',
    song: {
      bpm: 122,
      durationSec: 220,
      keyscale: 'G major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The headlines washed across the street',
            'The cameras lost their view',
            'A stranger needed somewhere dry',
            "There wasn't much to do",
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Headline in the rain',
            'Let the ink run down the drain',
            'If nobody knows your name',
            'The kindness counts the same',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'A borrowed coat, a telephone',
            'A chair beside the door',
            "The little things don't make the news",
            "But that is what they're for",
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Headline in the rain',
            'Let the ink run down the drain',
            'If nobody knows your name',
            'The kindness counts the same',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-a-cape-with-no-pockets',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 30,
    title: 'A Cape with No Pockets',
    artist: 'The Costume Budget',
    genre: 'Funk pop',
    styleTags: 'syncopated bass, clavinet, brass, playful guitar and vocal',
    pitch:
      'A comic hero wardrobe anthem about impractical costumes and the mundane work of public service.',
    song: {
      bpm: 118,
      durationSec: 210,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'I bought a cape in crimson red',
            'It looked impressive overhead',
            'I had a key and had a phone',
            'And nowhere for the things I own',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'A cape with no pockets',
            'A badge with no clip',
            'A magnificent costume',
            'And a very long trip',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The tailor found a clever seam',
            'It held my lunch and held my dream',
            'The morning news called it a trend',
            'I called it somewhere for my pen',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'A cape with no pockets',
            'A badge with no clip',
            'A magnificent costume',
            'And a very long trip',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-the-camera-loves-a-corner',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 40,
    title: 'The Camera Loves a Corner',
    artist: 'The Civic Signals',
    genre: 'New-wave dance pop',
    styleTags:
      'angular synths, new wave guitar, drum machine, tight bass, satirical lead',
    pitch:
      'Media satire about staging heroic entrances for cameras, without asserting a particular session outcome.',
    song: {
      bpm: 132,
      durationSec: 205,
      keyscale: 'E minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The camera loves a corner',
            'The corner loves a face',
            'The face has learned to turn around',
            'At just the proper place',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Smile for the flash',
            'Then step aside',
            "There's someone waiting",
            'On the other side',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The news crew packed the cables up',
            'The crowd began to go',
            'A neighbor asked for help at last',
            'Away from every show',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Smile for the flash',
            'Then step aside',
            "There's someone waiting",
            'On the other side',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-the-sponsor-breaks',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 50,
    title: 'The Sponsor Breaks',
    artist: 'The Press Kit',
    genre: 'Corporate disco satire',
    styleTags:
      'disco strings, funky bass, rhythmic electric guitar, vocoder accents, dry lead',
    pitch:
      'An original song about sponsor copy colliding with ordinary hero work; no endorsement of Sterling Dynamics.',
    song: {
      bpm: 120,
      durationSec: 215,
      keyscale: 'C minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The sponsor sent a silver pen',
            'A contract and a phrase',
            'The hero signed the autograph',
            'And asked for shorter days',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The sponsor breaks',
            'The cameras roll',
            'The fine print wants',
            'A starring role',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The billboard had a perfect smile',
            'The street had need of light',
            'A little work without a brand',
            'Would get us through the night',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The sponsor breaks',
            'The cameras roll',
            'The fine print wants',
            'A starring role',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-fame-is-a-moving-target',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 60,
    title: 'Fame Is a Moving Target',
    artist: 'The Press Kit',
    genre: 'Arena electro-rock',
    styleTags:
      'energetic drums, electric guitar, melodic synth, soaring chorus',
    pitch:
      'A playful anthem about changing fame rankings and avoiding the trap of equating celebrity with worth.',
    song: {
      bpm: 142,
      durationSec: 240,
      keyscale: 'D major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'A name was climbing up the chart',
            'Another slipped away',
            'The numbers had a life of their own',
            'And changed from day to day',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Fame is a moving target',
            'It never holds its place',
            "Don't let a little number",
            'Become your only face',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'A hero took a quiet walk',
            'A neighbor waved hello',
            'The chart could not record the thing',
            'That made the moment glow',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Fame is a moving target',
            'It never holds its place',
            "Don't let a little number",
            'Become your only face',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-the-tower-after-hours',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 70,
    title: 'The Tower After Hours',
    artist: 'Fen',
    genre: 'Intimate late-night soul',
    styleTags:
      'solo electric piano, gentle brushed drums, soft bass, intimate androgynous vocal',
    pitch:
      'Fen remembers their pre-power street performances and hopes to recover the freedom of ordinary musical connection.',
    song: {
      bpm: 78,
      durationSec: 250,
      keyscale: 'F major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The tower hums above the street',
            'The night is getting cold',
            'I used to sing beside the door',
            'With nothing bought or sold',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'At the tower after hours',
            'Let the windows close',
            'Sing a song that someone hears',
            'And chooses how it goes',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'A stranger passes down the block',
            'I leave the music low',
            'They need not stop or turn around',
            'They have a place to go',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'At the tower after hours',
            'Let the windows close',
            'Sing a song that someone hears',
            'And chooses how it goes',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-more-than-the-marquee',
    kind: 'song',
    station: 'fame-fm',
    sortOrder: 80,
    title: 'More Than the Marquee',
    artist: 'The Civic Signals',
    genre: 'Warm pop rock',
    styleTags:
      'warm acoustic guitar, piano, live drums, bass, inclusive group harmonies',
    pitch: 'A closing anthem affirming that a person is more than publicity.',
    song: {
      bpm: 102,
      durationSec: 235,
      keyscale: 'Bb major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The marquee burned a thousand lights',
            'The letters spelled my name',
            'I watched them flicker in the rain',
            'And wondered what became',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'More than the marquee',
            'More than the morning news',
            'More than a winning photograph',
            'More than the things we lose',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'When every little light goes out',
            'A friend can call me home',
            'The city has a thousand songs',
            'And none of us sings alone',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'More than the marquee',
            'More than the morning news',
            'More than a winning photograph',
            'More than the things we lose',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-weekly-chart',
    kind: 'segment',
    segmentType: 'news',
    station: 'fame-fm',
    sortOrder: 15,
    title: 'Weekly Fame Chart: Unofficial Edition',
    artist: 'Fen',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Fen reads a fictional publicity chart, expressly distinct from live game scores.',
    segment: {
      script: [
        {
          sfx: 'sting',
        },
        {
          speaker: 'fen',
          text: "Welcome to FAME FM. This is our imaginary weekly chart, not your actual game score. Today's number one is an exceptionally photogenic rescue ladder. Nobody got its name.",
        },
        {
          speaker: 'fen',
          text: 'At number two, the entire team that carried it. At number three, a photographer who has requested a correction to number two. We thank everybody who helped, whether or not they made the chart.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-sterling-sponsor',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'fame-fm',
    sortOrder: 35,
    title: 'Sponsor Read: Sterling Dynamics',
    artist: 'Fen',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      "Fictional sponsor read for Bart's family corporation, with understated skepticism rather than a real product claim.",
    segment: {
      script: [
        {
          sfx: 'register',
        },
        {
          speaker: 'fen',
          text: 'This fictional segment is sponsored by Sterling Dynamics. Their imaginary brochure promises a brighter tomorrow, provided tomorrow is compatible with its proprietary charging port.',
        },
        {
          speaker: 'fen',
          text: "Bart, if you're listening, you can come on the show without the armor. We'll even leave the company logo out of your introduction.",
        },
        {
          sfx: 'chime',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-live-crossing',
    kind: 'segment',
    segmentType: 'dj',
    station: 'fame-fm',
    sortOrder: 45,
    title: 'Live Crossing: The Runaway Banner',
    artist: 'Fen',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A fictional lighthearted disaster crossing, guest Juniper comments without exposing private thoughts.',
    segment: {
      script: [
        {
          sfx: 'static',
        },
        {
          speaker: 'fen',
          text: 'We interrupt our fictional broadcast for a city-center update. An oversized promotional banner has escaped its display and is currently being folded by a very patient cleanup crew.',
        },
        {
          speaker: 'juniper',
          text: "I'm at the scene. I have a column to write, but I don't need to publish what everyone is thinking. They are doing fine.",
        },
        {
          speaker: 'fen',
          text: "Thanks, Juniper. We'll leave them to finish the job. No need to make the banner famous.",
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-guest-cabaret',
    kind: 'segment',
    segmentType: 'talk',
    station: 'fame-fm',
    sortOrder: 65,
    title: 'Morning Guest: Remy',
    artist: 'Fen',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Canon Remy guest spot, discussing their empty cabaret and the ambiguity of manufactured acclaim.',
    segment: {
      script: [
        {
          sfx: 'pause',
        },
        {
          speaker: 'fen',
          text: 'Remy, what do you miss about the cabaret before the audience started loving you?',
        },
        {
          speaker: 'remy',
          text: "The first row was usually empty. But occasionally someone sat there, and I knew they'd chosen the seat.",
        },
        {
          speaker: 'fen',
          text: "I miss that too. Let's play a song for anyone who wants to listen, and leave the door open for anyone who doesn't.",
        },
        {
          sfx: 'sting',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-fame-fame-ident',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'fame-fm',
    sortOrder: 5,
    title: 'FAME FM: On Your Own Terms',
    artist: 'Fen',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A short station identity from Fen; no implied use of emotional powers on the listener.',
    segment: {
      script: [
        {
          sfx: 'chime',
        },
        {
          speaker: 'fen',
          text: "One hundred Fame. I'm Fen, and this is FAME FM. You don't need to applaud to stay. Just listen if you like.",
        },
      ],
    },
  },
  ...juniperSeeds,
  ...grannySeeds,
  ...remySeeds,
]
