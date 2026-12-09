import type { RadioEntrySeed } from '../../slimeCity/radio/doc'
import { driveInSeeds } from './monstrique-drive-in'
import { conFloorSeeds } from './monstrique-con-floor'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-applause-in-the-pipes',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 10,
    title: 'Applause in the Pipes',
    artist: 'Albina',
    genre: 'Noir torch ballad',
    styleTags:
      'smoky torch ballad, upright bass, brushes, muted trumpet, vintage lounge piano, weary lead vocal',
    pitch:
      'Albina sings to the plumbing of the dressing suite where the forgotten star can still hear her old ovations. A theatrical, intimate number about owning a voice after losing a credit.',
    song: {
      bpm: 72,
      durationSec: 150,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The mirror has a little crack',
            'The tiles remember every show',
            'The marquee never called me back',
            'But water knows the words I know',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Hear the applause in the pipes',
            'Still coming down through the floor',
            'I need no name in the lights',
            'To know I was here before',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'They kept the photograph and frame',
            'I kept the tune they could not buy',
            'A dressing room without my name',
            'Still has a ceiling full of sky',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Hear the applause in the pipes',
            'Still coming down through the floor',
            'I need no name in the lights',
            'To know I was here before',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-moonburn-drive-in',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 10,
    title: 'Moonburn at the Drive-In',
    artist: 'Draculina, Roxie Lupin, Laguna Brine, Cleo Pappatra',
    genre: 'surf guitar and girl-group harmony',
    styleTags:
      'spring reverb guitar, handclaps, upright bass, four-part girl-group vocals, bright surf drums',
    pitch:
      'An original fictional 1964 Beach Hex era recording performed by the canon billed quartet. A period-styled single for the MONSTRIQUE archive. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 138,
      durationSec: 190,
      keyscale: 'E major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The screen lights up the midnight sand',
            "The moon is holding someone's hand",
            'A ticket buys a double fright',
            'And popcorn glitters in the night',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Moonburn, moonburn, stay with me',
            'Past the last reel by the sea',
            "Don't turn the house lights up just yet",
            'The tide has bought another set',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The lifeguard clocks out at the dawn',
            'The movie monsters linger on',
            'A cardboard castle meets the tide',
            'We take the long way home tonight',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Moonburn, moonburn, stay with me',
            'Past the last reel by the sea',
            "Don't turn the house lights up just yet",
            'The tide has bought another set',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-velvet-receipt',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 20,
    title: 'Velvet Receipt',
    artist: 'Draculina, Roxie Lupin, Francesca Stein, Cleo Pappatra',
    genre: 'psychedelic glam prog',
    styleTags:
      'fuzz guitar, swirling organ, melodic bass, live glam drums, theatrical female quartet, extended instrumental bridge',
    pitch:
      'An original fictional 1974 Velvet Crypt era recording performed by the canon billed quartet. A period-styled single for the MONSTRIQUE archive. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 108,
      durationSec: 240,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The velvet rope divides the room',
            'The chandelier is shedding gloom',
            'The manager has signed the night',
            'And sold the moon a cheaper light',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Keep the velvet receipt',
            'For the stars beneath your feet',
            'Every glittering little debt',
            "Is a name they won't forget",
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The organ plays a crooked chord',
            'The coats applaud their landlord',
            'We dance until the floor gives way',
            'And send the bill to yesterday',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Keep the velvet receipt',
            'For the stars beneath your feet',
            'Every glittering little debt',
            "Is a name they won't forget",
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-chrome-at-midnight',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 30,
    title: 'Chrome at Midnight',
    artist: 'Draculina, Roxie Lupin, Francesca Stein, Dr. Vespa Vane',
    genre: 'arena synth pop',
    styleTags:
      'gated drums, huge analog synth chords, electric bass, laser-like original synth sweeps, soaring four-part chorus',
    pitch:
      'An original fictional 1986 Night Creatures era recording performed by the canon billed quartet. A period-styled single for the MONSTRIQUE archive. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 124,
      durationSec: 190,
      keyscale: 'F# minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'A television in the hall',
            'Has learned to make a shadow tall',
            'The camera wants a brighter smile',
            'The mirror needs another dial',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Chrome at midnight, turn it on',
            'Make the dark a neon dawn',
            'We are louder than the screen',
            'More than something you have seen',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The monitor begins to glow',
            'The cables form a little bow',
            'The stage is ours until the light',
            "And then we'll own the rest of night",
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Chrome at midnight, turn it on',
            'Make the dark a neon dawn',
            'We are louder than the screen',
            'More than something you have seen',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-motel-ceiling',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 40,
    title: 'Motel Ceiling',
    artist: 'Roxie Lupin, Francesca Stein, Dr. Vespa Vane, Blobzo',
    genre: 'alternative grunge',
    styleTags:
      'distorted alternative guitar, dry live drums, restrained verse vocals, loud quartet chorus, noisy feedback tail',
    pitch:
      'An original fictional 1994 Silver Bite era recording performed by the canon billed quartet. A period-styled single for the MONSTRIQUE archive. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 96,
      durationSec: 190,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The rain has signed the motel wall',
            "The wallpaper won't take my call",
            'A photograph is curling up',
            'Beside an empty coffee cup',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Motel ceiling, hear me out',
            'I have learned to live with doubt',
            'No clean frame can keep me still',
            'No press release can pay this bill',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'They told me I should look away',
            'I wrote another song that day',
            'The room was small but not the sound',
            'We made the floor shake underground',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Motel ceiling, hear me out',
            'I have learned to live with doubt',
            'No clean frame can keep me still',
            'No press release can pay this bill',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-curtain-has-a-pulse',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 50,
    title: 'The Curtain Has a Pulse',
    artist: 'Draculina, Roxie Lupin, Blobzo, Cleo Pappatra',
    genre: 'operatic goth emo',
    styleTags:
      'dramatic piano, distorted emo guitars, pipe organ, theatrical strings, pounding drums, layered operatic female quartet',
    pitch:
      'An original fictional 2006 Back From the Grave era recording performed by the canon billed quartet. A period-styled single for the MONSTRIQUE archive. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 148,
      durationSec: 190,
      keyscale: 'C minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'They closed the theater years ago',
            'The dust rehearsed its final bow',
            'The curtains heard a distant drum',
            "And swore the ending hadn't come",
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The curtain has a pulse tonight',
            'A little heart behind the light',
            'If every seat has turned to stone',
            "We'll sing until it feels like home",
          ],
        },
        {
          kind: 'verse',
          lines: [
            'A rose lies sleeping in the aisle',
            'A ticket bears a crooked smile',
            'The orchestra has lost its score',
            'We know the tune from years before',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The curtain has a pulse tonight',
            'A little heart behind the light',
            'If every seat has turned to stone',
            "We'll sing until it feels like home",
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-four-beats-to-the-moon',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 60,
    title: 'Four Beats to the Moon',
    artist: 'Draculina, Roxie Lupin, Laguna (billed), Siobhan MacRae',
    genre: 'precision idol pop',
    styleTags:
      'bright idol pop, precise electronic drums, sparkling arpeggios, four distinct female vocal parts, synchronized chorus',
    pitch:
      'An original fictional 2017 Blood Moon era recording performed by the canon billed quartet. A period-styled single for the MONSTRIQUE archive. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 132,
      durationSec: 190,
      keyscale: 'G minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'One for the camera, two for the floor',
            'Three for the heart that is asking for more',
            'Four for the moon on a perfect cue',
            'Five is a step that belongs to you',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Four beats to the moon',
            "We're arriving a little too soon",
            'Hands in the air, feet on the ground',
            'Make your own orbit around the sound',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Pictures are traded and names are sold',
            'A little rectangle of pink and gold',
            'But when the lights and the banners depart',
            'Nobody owns the beat of your heart',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Four beats to the moon',
            "We're arriving a little too soon",
            'Hands in the air, feet on the ground',
            'Make your own orbit around the sound',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-last-encore',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 70,
    title: 'The Last Encore Is Never Last',
    artist:
      'Draculina, Laguna (billed), Cleo Pappatra, younger Pack recruit (unnamed)',
    genre: 'prestige legacy pop',
    styleTags:
      'polished legacy-tour pop, orchestral strings, modern bass, warm guitar, layered mature female quartet, wide concert production',
    pitch:
      'An original fictional 2024 Six Decades of Screams era recording performed by the canon billed quartet. A period-styled single for the MONSTRIQUE archive. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 110,
      durationSec: 190,
      keyscale: 'Bb major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The old marquee has learned new names',
            'The velvet curtains hide new seams',
            'The souvenir shop sells the flames',
            'That used to light our little dreams',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The last encore is never last',
            "Tomorrow's dressed up as the past",
            'We leave the stage and hear the roar',
            'And find the stairs to one song more',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The sleeve is smooth, the ink is clean',
            'The photograph has lost a year',
            'But somewhere in the space between',
            'A voice remembers being here',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The last encore is never last',
            "Tomorrow's dressed up as the past",
            'We leave the stage and hear the roar',
            'And find the stairs to one song more',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-skeletons-snack-bar',
    kind: 'song',
    station: 'monstrique-decades',
    sortOrder: 15,
    title: 'Skeletons at the Snack Bar',
    artist: 'Draculina, Roxie Lupin, Laguna Brine, Cleo Pappatra',
    genre: 'surf novelty',
    styleTags:
      'fast surf guitar, bouncing bass, brushed snare, handclaps, four-part female doo-wop harmonies',
    pitch:
      'An original fictional 1964 Beach Hex era recording performed by the canon billed quartet. A playful drive-in concession novelty. The billed credits follow the public era ledger, not later reissues. No mystery revelations.',
    song: {
      bpm: 152,
      durationSec: 190,
      keyscale: 'G major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            "There's a skeleton in line for fries",
            "He's wearing very dark sunglasses",
            'The cashier tries to meet his eyes',
            'He pays with four expired passes',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Skeletons at the snack bar',
            'Everybody gets a seat',
            'Shake your bones beneath the stars',
            'Keep the rhythm in your feet',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The jukebox takes a nickel still',
            'The soda fountain makes a wish',
            'The werewolves dance beside the grill',
            'The moon looks like a silver dish',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Skeletons at the snack bar',
            'Everybody gets a seat',
            'Shake your bones beneath the stars',
            'Keep the rhythm in your feet',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-archive-welcome',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'monstrique-decades',
    sortOrder: 5,
    title: 'The Night Archivist: Seven Shelves',
    artist: 'The Night Archivist',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A station identification and introduction to the seven public album eras.',
    segment: {
      script: [
        {
          sfx: 'organ-sting',
        },
        {
          speaker: 'night-archivist',
          text: 'This is WMON, Seven Decades of Screams. Seven shelves, seven albums, and an eighth shelf reserved for the lawyers. You are listening to the public billed editions. Please handle all records by their edges; the center holes have already been licensed.',
        },
        {
          sfx: 'static',
        },
        {
          speaker: 'night-archivist',
          text: 'From Beach Hex to Six Decades of Screams, the archive never closes. The Night Archivist thanks you for not asking what happens in the basement.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-garlic-free-ad',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'monstrique-decades',
    sortOrder: 18,
    title: '1964 Advertisement: Moon-Mint',
    artist: 'The Night Archivist',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'An entirely fictional period concession and toothpaste spot, not a real product claim.',
    segment: {
      script: [
        {
          sfx: 'sting',
        },
        {
          speaker: 'night-archivist',
          text: 'A word from our fictional 1964 sponsors. Moon-Mint, the garlic-free toothpaste for people who would rather not cancel their evening plans. Comes in a tube, a travel tube, and a deluxe tube with a photograph of the ordinary tube.',
        },
        {
          sfx: 'chime',
        },
        {
          speaker: 'night-archivist',
          text: 'Moon-Mint. The only thing you should be biting tonight is the price. Available nowhere outside our archive.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-chrome-ad',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'monstrique-decades',
    sortOrder: 32,
    title: '1986 Advertisement: Coffin Waterbeds',
    artist: 'The Night Archivist',
    genre: 'Spoken radio',
    styleTags: '',
    pitch: 'An extravagant fictional neon-era radio advertisement.',
    segment: {
      script: [
        {
          sfx: 'laser',
        },
        {
          speaker: 'night-archivist',
          text: 'Introducing the fictional Neon Rest coffin waterbed. Why sleep in plain darkness when you can illuminate your entire sarcophagus in hot pink? The optional remote has thirty-six buttons, none marked off.',
        },
        {
          sfx: 'bleep',
        },
        {
          speaker: 'night-archivist',
          text: 'Neon Rest: for the sleeper with a taste for excess. The archive accepts no returns on imaginary furniture.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-archive-credit-desk',
    kind: 'segment',
    segmentType: 'talk',
    station: 'monstrique-decades',
    sortOrder: 78,
    title: 'Liner Notes: Please Read the Small Print',
    artist: 'The Night Archivist',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'The archivist discusses how public lineups change without revealing hidden identities or case evidence.',
    segment: {
      script: [
        {
          sfx: 'register',
        },
        {
          speaker: 'night-archivist',
          text: 'A listener asks why the names on our seven public album sleeves differ. Because bands change, executives change their minds, and the printing press is far less sentimental than the people who sing.',
        },
        {
          speaker: 'night-archivist',
          text: 'Beach Hex names four performers. Velvet Crypt also names four, but not the same four. That is why we file by edition rather than guessing that one portrait represents an entire career.',
        },
        {
          sfx: 'pause',
        },
        {
          speaker: 'night-archivist',
          text: 'Please read the credits. The person who made a sound may not be the person who sold you the record. This has been Liner Notes, paid for by nobody in legal.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-the-spotlight-is-mine',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 20,
    title: 'The Spotlight Is Mine',
    artist: 'Albina',
    genre: '1963 roadshow torch song',
    styleTags:
      'vintage theatrical jazz, brushed kit, upright bass, muted trumpet, intimate dramatic alto',
    pitch:
      'A roadshow-era torch number about a performer demanding one more spotlight. The stage history remains an ambiguous reminiscence, never a clue or proof.',
    song: {
      bpm: 70,
      durationSec: 220,
      keyscale: 'F minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The velvet has a memory',
            'The footlights know my shoes',
            'The house has made its mind up',
            'But I have not agreed to lose',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The spotlight is mine for a minute',
            "I won't ask the clock for a year",
            'Give me a song with a little room in it',
            'And I will make someone appear',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The mirror needs a silver coat',
            'The chair has lost its spring',
            'The ceiling drips a counterpoint',
            'And darling, I can sing',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The spotlight is mine for a minute',
            "I won't ask the clock for a year",
            'Give me a song with a little room in it',
            'And I will make someone appear',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-a-very-small-explosion',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 30,
    title: 'A Very Small Explosion',
    artist: 'Francesca Stein',
    genre: '1960s science novelty',
    styleTags:
      'retro novelty pop, upright bass, vibraphone, springy organ, hand percussion, clever theatrical vocal',
    pitch:
      "A novelty number from Francesca's independent science-cinema repertoire; the experiment is a theatrical prop, not a real procedure.",
    song: {
      bpm: 128,
      durationSec: 165,
      keyscale: 'C major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The prop department sent a note',
            'The moon has lost its silver coat',
            'I built a star from painted tin',
            'It blinked at me and let me in',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'A very small explosion',
            'Of glitter in the air',
            'A spectacular commotion',
            'With a budget we can bear',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The director wants a bigger sky',
            'The producer wants to know the price',
            'I told them all to close their eyes',
            'And drew a moon that looked quite nice',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'A very small explosion',
            'Of glitter in the air',
            'A spectacular commotion',
            'With a budget we can bear',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-river-without-a-frame',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 40,
    title: 'River Without a Frame',
    artist: 'Laguna Brine',
    genre: 'Bayou experimental film score',
    styleTags:
      'slow swamp blues, tremolo guitar, bowed bass, field-recording water textures, sparse wordless vocal harmonies',
    pitch:
      'A spare vocal score by the real Laguna in her independent bayou career; never confuses her with the later billed Laguna.',
    song: {
      bpm: 68,
      durationSec: 250,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'A ripple takes the evening light',
            'The reeds are black against the white',
            'No camera tells the river where',
            'To put the rain or leave the air',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'River without a frame',
            'Keep the evening still',
            'No one gets to own your name',
            'No one tells the water where to spill',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The boat has found a place to rest',
            'The heron knows the channel best',
            'The credits fade across the screen',
            'The river keeps the in-between',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'River without a frame',
            'Keep the evening still',
            'No one gets to own your name',
            'No one tells the water where to spill',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-good-evening-insomniacs',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 50,
    title: 'Good Evening, Insomniacs',
    artist: 'Dr. Vespa Vane',
    genre: 'Late-night television theme',
    styleTags:
      'bright brass, jazzy electric piano, walking bass, television studio drums, playful sophisticated female vocal',
    pitch:
      "Vespa's independent late-night theme welcomes eccentric guests and makes fun of show-business vanity.",
    song: {
      bpm: 116,
      durationSec: 180,
      keyscale: 'Bb major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The orchestra is on its feet',
            'The cue cards have a missing sheet',
            'Our first guest has a grand new plan',
            'To sell the moon a ceiling fan',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Good evening, insomniacs',
            'We have some minor breaking facts',
            'The stars are out, the desk is lit',
            'And no one knows when we should quit',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The second guest has brought a pie',
            'The sponsor needs to know exactly why',
            'The camera rolls, the coffee steams',
            'We interrupt your regularly scheduled dreams',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Good evening, insomniacs',
            'We have some minor breaking facts',
            'The stars are out, the desk is lit',
            'And no one knows when we should quit',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-commercially-unviable',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 60,
    title: 'Commercially Unviable',
    artist: 'Blobzo',
    genre: 'Slime noise-pop',
    styleTags:
      'fuzz bass, rubbery synth, crunchy drums, distorted melodic guitar, exuberant layered vocal',
    pitch:
      "Blobzo turns an executive's dismissive phrase into an exuberant independent noise-pop anthem. The joke targets the executives, not her body.",
    song: {
      bpm: 146,
      durationSec: 185,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'They gave me seven charts to read',
            'A demographic I should feed',
            "I brought a tune that wouldn't fit",
            'They put a little warning next to it',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Commercially unviable',
            'Emotionally reliable',
            'Turn up the sound until the floor',
            'Asks what the charts are even for',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'I made a record in my room',
            'The bass refused to stay in tune',
            'A hundred people sang along',
            'And none of them had bought the boardroom song',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Commercially unviable',
            'Emotionally reliable',
            'Turn up the sound until the floor',
            'Asks what the charts are even for',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-split-the-moon-siobhan',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 70,
    title: "Split the Moon (Siobhan's Mix)",
    artist: 'Siobhan MacRae',
    genre: 'Pack garage demo',
    styleTags:
      'raw garage punk pop, rattling live drums, bright gritty guitars, exuberant Scottish-accented adult female vocal',
    pitch:
      "One interpretation of an original co-written Pack demo, billed here under Siobhan's disputed credit. Same lyrics as Nyx's alternate mix; no resolution of the dispute.",
    song: {
      bpm: 152,
      durationSec: 175,
      keyscale: 'G major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'We wrote a tune on borrowed time',
            'You took the beat, I took the rhyme',
            'The room was cold, the amp was warm',
            'We made a little indoor storm',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Split the moon in two tonight',
            "You take the dark, I'll take the light",
            'But when we sing the final line',
            'The whole damn sky is yours and mine',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The sleeve has room for only one',
            'The song has room for everyone',
            'We left the tape beside the door',
            'And both came back to ask for more',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Split the moon in two tonight',
            "You take the dark, I'll take the light",
            'But when we sing the final line',
            'The whole damn sky is yours and mine',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-split-the-moon-nyx',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 80,
    title: "Split the Moon (Nyx's Mix)",
    artist: 'Nyx Sable',
    genre: 'Pack garage demo',
    styleTags:
      'minimal post-punk guitar, tight garage drums, angular bass, cool precise female lead, spare harmonies',
    pitch:
      "A second interpretation of the same co-written Pack demo, billed here under Nyx's disputed credit. Alternate arrangement, identical lyrics. Neither credit is adjudicated.",
    song: {
      bpm: 144,
      durationSec: 180,
      keyscale: 'G major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'We wrote a tune on borrowed time',
            'You took the beat, I took the rhyme',
            'The room was cold, the amp was warm',
            'We made a little indoor storm',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Split the moon in two tonight',
            "You take the dark, I'll take the light",
            'But when we sing the final line',
            'The whole damn sky is yours and mine',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The sleeve has room for only one',
            'The song has room for everyone',
            'We left the tape beside the door',
            'And both came back to ask for more',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Split the moon in two tonight',
            "You take the dark, I'll take the light",
            'But when we sing the final line',
            'The whole damn sky is yours and mine',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-lounge-welcome',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'monstrique-losers-lounge',
    sortOrder: 5,
    title: "Welcome to the Losers' Lounge",
    artist: 'Albina',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Albina welcomes the listener from a dramatically underfunded dressing room.',
    segment: {
      script: [
        {
          sfx: 'crowd',
        },
        {
          speaker: 'albina',
          text: "Darlings, welcome to thirteen FM, the Losers' Lounge. The applause is prerecorded, but my appreciation is entirely live.",
        },
        {
          speaker: 'albina',
          text: 'Our green room is a slightly different shade of green than advertised. The pianist is a pipe that makes a lovely B flat when the upstairs bath drains. We have made do with considerably less.',
        },
        {
          sfx: 'chime',
        },
        {
          speaker: 'albina',
          text: 'Tonight, the songs belong to the people who sang them. Pull up a chair.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-lounge-sponsor',
    kind: 'segment',
    segmentType: 'commercial',
    station: 'monstrique-losers-lounge',
    sortOrder: 25,
    title: 'Advertisement: Second-Hand Ovations',
    artist: 'Albina',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Fictional advertisement for reusable applause, with the joke aimed at the economics of fame.',
    segment: {
      script: [
        {
          sfx: 'register',
        },
        {
          speaker: 'albina',
          text: 'This imaginary commercial is brought to you by Second-Hand Ovations. Why pay for a full audience when you can buy an applause recording that has already enjoyed a successful career?',
        },
        {
          sfx: 'crowd',
        },
        {
          speaker: 'albina',
          text: 'Our deluxe package includes an encore, one standing ovation, and a mysterious person coughing during your best note. We cannot guarantee that the applause belongs to your performance.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-lounge-doubles',
    kind: 'segment',
    segmentType: 'dj',
    station: 'monstrique-losers-lounge',
    sortOrder: 65,
    title: 'Two Credits, One Tape',
    artist: 'Albina',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Albina introduces both versions of the Pack demo without deciding which singer deserves solo credit.',
    segment: {
      script: [
        {
          sfx: 'static',
        },
        {
          speaker: 'albina',
          text: 'We have two versions of Split the Moon, a song associated with Siobhan MacRae and Nyx Sable. The credits on our copies disagree. Fortunately, the speakers do not require a verdict.',
        },
        {
          speaker: 'albina',
          text: 'You will hear each arrangement, and you are welcome to like both. I have survived enough record executives to know that a song is often larger than the name printed on its sleeve.',
        },
        {
          sfx: 'sting',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-monstrique-lounge-after-hours',
    kind: 'segment',
    segmentType: 'talk',
    station: 'monstrique-losers-lounge',
    sortOrder: 85,
    title: 'After Hours: An Empty Chair',
    artist: 'Albina',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      "Albina's monologue gives the faded star dignity without revealing hidden evidence.",
    segment: {
      script: [
        {
          sfx: 'pause',
        },
        {
          speaker: 'albina',
          text: 'An empty chair is a terrible critic, darling. It never applauds, never asks for an autograph, and never tells you that your second verse is too long.',
        },
        {
          speaker: 'albina',
          text: 'But every night I put one beside the mirror, because somebody might come in. Perhaps they will want a song. Perhaps they will only want to sit somewhere for a while.',
        },
        {
          speaker: 'albina',
          text: "There is room for both. You are listening to the Losers' Lounge. Stay as long as you like.",
        },
      ],
    },
  },
  ...driveInSeeds,
  ...conFloorSeeds,
]
