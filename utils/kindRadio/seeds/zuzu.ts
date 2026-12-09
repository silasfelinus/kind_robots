import type { RadioEntrySeed } from '../../slimeCity/radio/doc'
import { bellTownSeeds } from './zuzu-bell-town'
import { roninSeeds } from './zuzu-ronin'
import { salvageSeeds } from './zuzu-salvage'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-water-on-credit',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 10,
    title: 'Water on Credit',
    artist: 'The Dry Wells',
    genre: 'Desert surf rock',
    styleTags:
      'baritone guitar, whistled melody, spring reverb, dusty trumpet, slow surf drums, desert rock',
    pitch:
      'A frontier ballad for a traveler discovering that even the rain apparently owes the town council money. The joke is carried by a lonely western melody.',
    song: {
      bpm: 112,
      durationSec: 150,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The well wore a padlock Sunday',
            'The clouds wore a note from the bank',
            'I offered a song for the bucket',
            'The clerk said the bucket was blank',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Water on credit, dust for free',
            'Write my name on the empty sea',
            'A mile of road and a copper sky',
            'Even the rain has an alibi',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The preacher blessed my canteen',
            'The crows took turns with the shade',
            'I traded the last of my silver',
            'For a receipt that the thunder had paid',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Water on credit, dust for free',
            'Write my name on the empty sea',
            'A mile of road and a copper sky',
            'Even the rain has an alibi',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-a-mile-of-nothing',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 20,
    title: 'A Mile of Nothing',
    artist: 'The Dry Wells',
    genre: 'Desert western rock',
    styleTags:
      'baritone guitar, distant trumpet, sparse brushed snare, whistled melody, weary low lead',
    pitch:
      'A lonely frontier traveler measures the road in shade rather than miles.',
    song: {
      bpm: 96,
      durationSec: 205,
      keyscale: 'E minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The sign said shade a mile ahead',
            'The mile turned out to be a lie',
            'I walked until the stones went red',
            'And watched a vulture draw the sky',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'A mile of nothing, a mile of sun',
            'The road keeps going when the day is done',
            'A cup of silence, a mouthful of sand',
            'A little kindness in a thirsty land',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'A stranger offered half a drink',
            'I offered half a place to rest',
            'We watched the evening start to sink',
            'No one asked whose road was best',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'A mile of nothing, a mile of sun',
            'The road keeps going when the day is done',
            'A cup of silence, a mouthful of sand',
            'A little kindness in a thirsty land',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-hollow-bell-waltz',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 30,
    title: 'Hollow Bell Waltz',
    artist: 'The Dust Choir',
    genre: 'Haunted frontier waltz',
    styleTags:
      'slow 3/4 western waltz, harmonica, bowed bass, distant bells, tremolo guitar, restrained group vocals',
    pitch:
      'A haunted waltz inspired by the unsettled landscape and the sound of Hollow Bell; no fixed ending or story revelations.',
    song: {
      bpm: 84,
      durationSec: 230,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'A bell hangs black against the moon',
            'The empty road has learned its tune',
            'The wind walks softly through the square',
            "As if it knows who's sleeping there",
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Turn, turn, hollow bell',
            'There are stories you need not tell',
            'Let the dust settle where it may',
            'We will walk another day',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'A lantern flickers in the night',
            'A window holds a scrap of light',
            'I leave my footprints by the stone',
            'The road need not be walked alone',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Turn, turn, hollow bell',
            'There are stories you need not tell',
            'Let the dust settle where it may',
            'We will walk another day',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-the-shade-collectors',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 40,
    title: 'The Shade Collectors',
    artist: 'Copper Sky Band',
    genre: 'Fuzz surf',
    styleTags:
      'driving fuzz surf guitar, dry toms, surf bass, handclaps, sardonic melodic vocal, spring reverb',
    pitch:
      'A pair of fictional merchants try to sell a patch of shade that refuses to stay put.',
    song: {
      bpm: 148,
      durationSec: 180,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Two traders came with a canvas sack',
            'They swore the shade would follow you back',
            'They sold it once and sold it twice',
            'The sunset dropped the asking price',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Shade collectors, count your coins',
            'The shadow slips where the daylight joins',
            'Buy it cheap before the sun',
            'By dusk it belongs to everyone',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The clerk drew lines across the ground',
            'The shade moved on without a sound',
            'We sat beneath a broken cart',
            'And watched their business fall apart',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Shade collectors, count your coins',
            'The shadow slips where the daylight joins',
            'Buy it cheap before the sun',
            'By dusk it belongs to everyone',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-boots-at-the-crossing',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 50,
    title: 'Boots at the Crossing',
    artist: 'The Trail Lanterns',
    genre: 'Harmonica dirge',
    styleTags:
      'slow harmonica, fingerpicked acoustic guitar, low upright bass, footstep percussion, rough warm vocal',
    pitch:
      'A quiet ballad about strangers leaving worn boots beside a crossing for the next person who needs them.',
    song: {
      bpm: 72,
      durationSec: 210,
      keyscale: 'G minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'A pair of boots beside the ford',
            'No name was carved upon the board',
            'A little mud, a little thread',
            'And room for someone else instead',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Boots at the crossing, leave them dry',
            'For whoever comes walking by',
            'The river takes the day away',
            'The kindness need not float away',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'I left a pair of laces there',
            'And tied the knot with extra care',
            'The next one may not know my name',
            'But both our roads can end the same',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Boots at the crossing, leave them dry',
            'For whoever comes walking by',
            'The river takes the day away',
            'The kindness need not float away',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-the-mesa-has-no-clock',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 60,
    title: 'The Mesa Has No Clock',
    artist: 'The Noonless Three',
    genre: 'Desert doom',
    styleTags:
      'heavy slow desert rock, sustained fuzz guitar, floor toms, low trumpet drone, gravelly vocal',
    pitch:
      "A heavy slow song about a frontier clockmaker discovering that the mesa doesn't recognize office hours.",
    song: {
      bpm: 66,
      durationSec: 255,
      keyscale: 'B minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The clockmaker climbed the stony hill',
            'His little brass gears clicking still',
            'He held the hands against the sky',
            'The sun refused to testify',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The mesa has no clock',
            "The stone won't punch a card",
            'The hours fall between the rocks',
            'And time is working hard',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'He packed the gears away at last',
            'The wind was neither slow nor fast',
            'He heard the silence on the ridge',
            'And built himself a little bridge',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The mesa has no clock',
            "The stone won't punch a card",
            'The hours fall between the rocks',
            'And time is working hard',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-the-crows-owe-me-a-feather',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 70,
    title: 'The Crows Owe Me a Feather',
    artist: 'The Toll Road Troubadours',
    genre: 'Whistled western shuffle',
    styleTags:
      'whistling lead, bright acoustic strum, shuffle drums, twang guitar, jaunty trumpet, sly vocal',
    pitch:
      'A fictional toll-road misunderstanding leaves a traveler with an unpaid invoice. It does not determine faction guilt.',
    song: {
      bpm: 120,
      durationSec: 195,
      keyscale: 'D major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'A receipt went flying down the pass',
            'The ink was fading rather fast',
            'A feather landed on the line',
            'And someone said the toll was mine',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The crows owe me a feather',
            'The wind owes me a song',
            'The road says nothing either way',
            'And so I travel on',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'A council clerk and raider both',
            'Made very complicated oaths',
            'I bought them tea and let it rest',
            'The dust was not impressed',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'The crows owe me a feather',
            'The wind owes me a song',
            'The road says nothing either way',
            'And so I travel on',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-lantern-on-the-long-road',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 80,
    title: 'Lantern on the Long Road',
    artist: 'Copper Sky Band',
    genre: 'Western trumpet ballad',
    styleTags:
      'lonely trumpet, baritone guitar, brushed snare, warm low strings, soft duet vocals, expansive reverb',
    pitch:
      "An original closing ballad about a light left for travelers, fitting the world's merciful as well as dangerous frontier.",
    song: {
      bpm: 88,
      durationSec: 240,
      keyscale: 'C minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'When every ridge is painted blue',
            'And no familiar road is true',
            'A lantern burns beside a gate',
            'For anyone who travels late',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Lantern on the long road',
            'Little light against the night',
            'No one needs to earn the glow',
            'No one has to win the fight',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The morning takes the stars away',
            'The lamp has nothing left to say',
            'I fill its oil before I go',
            'For someone I may never know',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Lantern on the long road',
            'Little light against the night',
            'No one needs to earn the glow',
            'No one has to win the fight',
          ],
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-sermon-on-the-mesa-01',
    kind: 'segment',
    segmentType: 'talk',
    station: 'kdst-dust-devil',
    sortOrder: 5,
    title: 'Sermon on the Mesa: A Cup of Shade',
    artist: 'Padre Carrion',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      "Padre Carrion's brief sermon about shared shade and frontier generosity, with no claim about named characters' secrets.",
    segment: {
      script: [
        {
          sfx: 'wind',
        },
        {
          speaker: 'padre-carrion',
          text: 'This is KDST Dust Devil, eleven-eighty AM. I have climbed the mesa to deliver a sermon. Unfortunately the mesa has climbed considerably higher than my congregation.',
        },
        {
          speaker: 'padre-carrion',
          text: "Today's lesson is shade. It does not become less useful when shared. If a stranger sits beside your rock, perhaps there is room for two. You need not agree about the shape of the rock.",
        },
        {
          sfx: 'pause',
        },
        {
          speaker: 'padre-carrion',
          text: 'May your canteen hold water, your boots hold together, and your song hold out until sundown.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-wanted-poster-01',
    kind: 'segment',
    segmentType: 'news',
    station: 'kdst-dust-devil',
    sortOrder: 25,
    title: 'Wanted Posters Read Aloud: The Missing Sign',
    artist: 'Padre Carrion',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'Fictional local bulletin about a missing wanted poster, not a real accusation or named canon event.',
    segment: {
      script: [
        {
          sfx: 'static',
        },
        {
          speaker: 'padre-carrion',
          text: 'The following is a fictional notice from the frontier board. Wanted: one missing wanted poster, last seen attached to the notice board. Description: rectangular, considerably more interesting from a distance.',
        },
        {
          speaker: 'padre-carrion',
          text: "A reward of one empty envelope is offered for its return. Please do not remove the reward notice in order to claim the reward. This caused last week's difficulty.",
        },
        {
          sfx: 'chime',
        },
        {
          speaker: 'padre-carrion',
          text: 'This concludes our local bulletin. Nobody has been convicted of anything except poor handwriting.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-water-ration-report-01',
    kind: 'segment',
    segmentType: 'news',
    station: 'kdst-dust-devil',
    sortOrder: 45,
    title: 'Water Ration Report: The Empty Ledger',
    artist: 'Padre Carrion',
    genre: 'Spoken radio',
    styleTags: '',
    pitch:
      'A fictional, non-actionable in-world ration bulletin. No real water safety guidance or asserted faction victory.',
    segment: {
      script: [
        {
          sfx: 'wind',
        },
        {
          speaker: 'padre-carrion',
          text: 'The imaginary water ledger is open for our hourly report. The east cistern says half full. The west cistern says half empty. Both have filed a complaint against the same measuring stick.',
        },
        {
          speaker: 'padre-carrion',
          text: 'The council and the pass representatives disagree about whose handwriting belongs on the ledger. The ledger has declined to comment.',
        },
        {
          speaker: 'padre-carrion',
          text: 'That is all we know. The weather remains remarkably committed to dust.',
        },
      ],
    },
  },
  {
    slug: 'kind-radio-zuzu-dust-devil-id',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'kdst-dust-devil',
    sortOrder: 75,
    title: 'KDST: Benediction for the Next Record',
    artist: 'Padre Carrion',
    genre: 'Spoken radio',
    styleTags: '',
    pitch: 'Station ident and transition to a frontier song.',
    segment: {
      script: [
        {
          sfx: 'sting',
        },
        {
          speaker: 'padre-carrion',
          text: 'KDST Dust Devil. Our transmitter is held together by a prayer, three lengths of string and a part that the repairman says is not supposed to be there.',
        },
        {
          sfx: 'wind',
        },
        {
          speaker: 'padre-carrion',
          text: 'Here comes another song. Bless its little grooves; it has traveled a long way to meet you.',
        },
      ],
    },
  },
  ...bellTownSeeds,
  ...roninSeeds,
  ...salvageSeeds,
]
