import type { RadioEntrySeed } from './doc'

// Additive catalog entries: never replace an existing canon slug.
export const KSLM_EXPANSION: RadioEntrySeed[] = [
  {
    slug: 'song-gutter-neon',
    kind: 'song',
    station: 'kslm',
    sortOrder: 260,
    title: 'Gutter Neon',
    artist: 'Queen Pin & the Bloodfairies',
    genre: 'Glam punk anthem',
    styleTags:
      'stomping drums, original crunchy guitar riffs, warm bass, handclaps, raspy lead vocals, gang chorus',
    pitch:
      'A Bloodfairies anthem about a tiny underground venue that stays open because the neighborhood keeps it alive. Give the chorus a memorable, original guitar hook and a communal shout without borrowing an existing tune.',
    song: {
      bpm: 142,
      durationSec: 230,
      keyscale: 'A major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The sign went dark on Needle Lane',
            'The roof was arguing with the rain',
            'We brought a wire and a borrowed light',
            'And made ourselves a stage tonight',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Gutter neon, shine on me',
            'Little sparks make electricity',
            'Raise your voice and raise the roof',
            'Every tiny light is proof',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The drummer found a battered chair',
            'The bass was buzzing everywhere',
            'We left a space beside the door',
            'For anyone who wanted more',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Gutter neon, shine on me',
            'Little sparks make electricity',
            'Raise your voice and raise the roof',
            'Every tiny light is proof',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'No velvet rope, no golden crown',
            'The whole damn street can hear us now',
            'Turn the little lights back on',
            'The night is ours until the dawn',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Gutter neon, shine on me',
            'Little sparks make electricity',
            'Raise your voice and raise the roof',
            'Every tiny light is proof',
          ],
        },
      ],
    },
  },
  {
    slug: 'song-last-train-underwater',
    kind: 'song',
    station: 'kslm',
    sortOrder: 320,
    title: 'Last Train Underwater',
    artist: 'The Bloodsprites (Bloodfairies backup screamers)',
    genre: 'Post-punk power ballad',
    styleTags:
      'post-punk guitar, melodic bass, spacious live drums, bittersweet lead, layered backing screams, original anthemic chorus',
    pitch:
      'The Bloodsprites take the late-night slot with a bittersweet city anthem about missed connections and keeping a seat for a friend. The melody should grow from a quiet platform into a huge, cathartic chorus.',
    song: {
      bpm: 116,
      durationSec: 240,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The platform clock has lost a hand',
            'The ticket reads another land',
            'The gutter hums a quiet tune',
            'Beneath a bent and borrowed moon',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Last train underwater',
            'Carry all the strays',
            'Leave a seat beside the window',
            'For the ones who lost their way',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The tunnel lights are turning green',
            'The strangest sky we have ever seen',
            'A stranger waves across the track',
            'We save a place and wave right back',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Last train underwater',
            'Carry all the strays',
            'Leave a seat beside the window',
            'For the ones who lost their way',
          ],
        },
        {
          kind: 'bridge',
          lines: [
            'The city never learned to sleep',
            'The river holds the songs we keep',
            'We ride until the lights come through',
            'There is a little room for you',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Last train underwater',
            'Carry all the strays',
            'Leave a seat beside the window',
            'For the ones who lost their way',
          ],
        },
      ],
    },
  },
]
