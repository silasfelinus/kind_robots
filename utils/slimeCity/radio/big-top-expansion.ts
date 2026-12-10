import type { RadioEntrySeed } from './doc'

const ANARKISS = 'ANARKISS (The Beautiful Catastrophe cast)'

export const BIG_TOP_EXPANSION: RadioEntrySeed[] = [
  {
    slug: 'song-applause-in-escrow',
    kind: 'song',
    station: 'big-top',
    sortOrder: 200,
    title: 'Applause in Escrow',
    artist: ANARKISS,
    genre: 'Dark carnival cabaret',
    styleTags:
      'detuned cabaret piano, brushed drums, bass clarinet, theatrical ensemble, sinister waltz, original melody',
    pitch:
      'A late-act courtroom number from The Beautiful Catastrophe. The council confiscates the audience applause and the cast tries to reclaim it through increasingly absurd paperwork. A three-beat cabaret waltz becomes a furious ensemble petition.',
    song: {
      bpm: 126,
      durationSec: 190,
      keyscale: 'G minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The clerk has taken every cheer',
            'And filed it under fiscal year',
            'A rubber stamp has sealed our fate',
            'The hearing starts at half past late',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Applause in escrow, hands on hold',
            'Your little joy has all been sold',
            'But every heartbeat in this room',
            'Is banging on the door of doom',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Exhibit A: a single grin',
            'Exhibit B: the violin',
            'The judge requests a quieter band',
            'The jury rises, hand in hand',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'No form can hold a standing crowd',
            'No box can keep a heartbeat loud',
            'The clerk begins to tap a shoe',
            'And now the clerk is singing too',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Applause in escrow, hands on hold',
            'Your little joy has all been sold',
            'But every heartbeat in this room',
            'Is banging on the door of doom',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-encore-for-the-empty-tent',
    kind: 'song',
    station: 'big-top',
    sortOrder: 240,
    title: 'Encore for the Empty Tent',
    artist: ANARKISS,
    genre: 'Goth glam curtain-call ballad',
    styleTags:
      'slow glam guitar, warm upright piano, distant organ, intimate lead vocal, swelling cast harmonies, original melody',
    pitch:
      'A secret bonus track after the original finale of The Beautiful Catastrophe. The stage crew sings while sweeping an empty tent, remembering the strangers who became a community for one night. Start intimate and let the cast join from the wings.',
    song: {
      bpm: 86,
      durationSec: 220,
      keyscale: 'F major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The velvet sags, the lights are low',
            'The final paying guests all go',
            'A paper star beneath a chair',
            'A little glitter everywhere',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Encore for the empty tent',
            'For every stranger heaven sent',
            'We sweep the stars into a pile',
            'And keep the night a little while',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The ropes are coiled, the props are packed',
            'The mask has got a tiny crack',
            'We sing to seats that cannot hear',
            'And somehow everybody is here',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'Tomorrow brings another town',
            'Another sign to hang upside down',
            'But leave one lantern burning bright',
            'For those who need a home tonight',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Encore for the empty tent',
            'For every stranger heaven sent',
            'We sweep the stars into a pile',
            'And keep the night a little while',
          ],
        },
      ],
    },
  },
  {
    slug: 'seg-big-top-lost-property',
    kind: 'segment',
    segmentType: 'talk',
    station: 'big-top',
    sortOrder: 80,
    title: 'Lost Property with Saint Kaboom',
    artist: 'Saint Kaboom',
    genre: 'Backstage talk',
    styleTags: '',
    pitch:
      'Saint Kaboom reads the lost-property inventory as if announcing the nominees for an awards ceremony. A feather boa, an empty frame and a mysterious unsigned apology all receive their own theatrical introductions.',
    segment: {
      script: [
        { sfx: 'crowd' },
        {
          speaker: 'saint-kaboom',
          text: 'Welcome to lost property, the only award show in which everyone has already lost.',
        },
        {
          speaker: 'saint-kaboom',
          text: 'First nominee: a black feather boa. It insists it came here with someone famous. Naturally, we believe it.',
        },
        {
          speaker: 'saint-kaboom',
          text: 'Second: an empty picture frame. The portrait has left to pursue a solo career. We respect its decision.',
        },
        {
          speaker: 'saint-kaboom',
          text: 'And finally, an unsigned apology. It says, I regret the chandelier. Darlings, that narrows it down to absolutely nobody.',
        },
        {
          speaker: 'saint-kaboom',
          text: 'Claim your belongings at the box office. Claim your dignity wherever you last saw it.',
        },
        { sfx: 'sting' },
      ],
    },
  },
  {
    slug: 'seg-big-top-curtain-ident',
    kind: 'segment',
    segmentType: 'station-id',
    station: 'big-top',
    sortOrder: 250,
    title: 'The Curtain Is Not a Boundary',
    artist: 'Saint Kaboom',
    genre: 'Pirate station ident',
    styleTags: '',
    pitch:
      'A compact late-night station identification after the cast recording, delivered with extravagant solemnity and an organ sting. Kaboom promises an encore, whether the city council has licensed one or not.',
    segment: {
      script: [
        { sfx: 'static' },
        {
          speaker: 'saint-kaboom',
          text: 'This is Big Top Pirate FM. The curtain is not a boundary. It is a very dramatic suggestion.',
        },
        {
          speaker: 'saint-kaboom',
          text: 'The council has asked us to stop transmitting. We have asked the council to sing harmony.',
        },
        { sfx: 'organ-sting' },
        {
          speaker: 'saint-kaboom',
          text: 'Stay tuned, beautiful catastrophes. There is always an encore.',
        },
      ],
    },
  },
]
