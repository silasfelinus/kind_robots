import type { RadioEntrySeed, RadioSegmentType } from '../../slimeCity/radio/doc'

/** Finite commissioned themes for the hall at the time of this catalog. */
export const ATTRACT_THEMES = [
  {
    slug: 'superkate-spectrum',
    title: 'Spectrum Sparkle',
    cabinet: "Superkate's Spectrum",
    bpm: 126,
    keyscale: 'C major',
    tags:
      'bubbly arpeggios, iridescent FM bells, bouncing bass, gentle snare',
  },
  {
    slug: 'butterfly-blaster',
    title: 'Wings Against the Stars',
    cabinet: 'Butterfly Blaster',
    bpm: 132,
    keyscale: 'G major',
    tags:
      'twinkling arpeggios, soft square bass, sparkling leads',
  },
  {
    slug: 'battery-maze',
    title: 'Friend Train Circuit',
    cabinet: 'Battery Maze',
    bpm: 120,
    keyscale: 'D major',
    tags:
      'nimble pulse melody, syncopated beeps, warm FM bass',
  },
  {
    slug: 'rescue-rally',
    title: 'Kindness Beam Parade',
    cabinet: 'Rescue Rally',
    bpm: 142,
    keyscale: 'A major',
    tags:
      'driving square leads, snappy percussion, bright brass synth',
  },
  {
    slug: 'sink-suds',
    title: 'Bubble Current',
    cabinet: 'Sink Suds',
    bpm: 106,
    keyscale: 'F major',
    tags:
      'rounded sine bass, bubbly FM keys, drifting liquid arpeggios',
  },
  {
    slug: 'pipe-pals',
    title: 'Valve Waltz',
    cabinet: 'Pipe Pals',
    bpm: 124,
    keyscale: 'G major',
    tags:
      'bouncy square-wave counterpoint, pipe-like FM organ, springy percussion',
  },
  {
    slug: 'butterfly-joust',
    title: 'Petal Tournament',
    cabinet: 'Butterfly Joust',
    bpm: 130,
    keyscale: 'D minor',
    tags:
      'bright pulse fanfare, lilting triplets, sweeping arpeggios',
  },
  {
    slug: 'kind-pinball',
    title: 'Silver Ball Galaxy',
    cabinet: 'Kind Pinball',
    bpm: 138,
    keyscale: 'E minor',
    tags:
      'electromechanical percussion, rolling synth bass, FM bell flourishes',
  },
  {
    slug: 'gloom-invaders',
    title: 'Sun Through the Static',
    cabinet: 'Gloom Invaders',
    bpm: 138,
    keyscale: 'C major',
    tags:
      'rain shaker, marching analog bass, glass arpeggios',
  },
  {
    slug: 'hedgehog-crossing',
    title: 'Little Lantern Crossing',
    cabinet: 'Hedgehog Crossing',
    bpm: 110,
    keyscale: 'F major',
    tags:
      'gentle triangle melody, hopping bass, woodblock rhythm',
  },
  {
    slug: 'ribbon-riders',
    title: 'Loop of Light',
    cabinet: 'Ribbon Riders',
    bpm: 148,
    keyscale: 'A minor',
    tags:
      'neon pulse ostinato, arpeggiator, motoric drum machine',
  },
  {
    slug: 'burrow-buddy',
    title: 'Under the Turnips',
    cabinet: 'Burrow Buddy',
    bpm: 114,
    keyscale: 'Bb major',
    tags:
      'earthy FM marimba, plucked synth, warm bouncing bass',
  },
  {
    slug: 'repair-rampage',
    title: 'Rooftop Repair Crew',
    cabinet: 'Repair Rampage',
    bpm: 128,
    keyscale: 'D major',
    tags:
      'mechanical rhythm, synth brass, jaunty pulse lead',
  },
  {
    slug: 'kindness-gauntlet',
    title: 'Party of Four',
    cabinet: 'Kindness Gauntlet',
    bpm: 120,
    keyscale: 'G minor',
    tags:
      'harp-like FM arpeggios, soft brass, hand drum pulses',
  },
  {
    slug: 'prize-show-panic',
    title: 'Prize Wheel Fever',
    cabinet: 'Prize Show Panic',
    bpm: 148,
    keyscale: 'C major',
    tags:
      'slap-style synth bass, disco stabs, game-show percussion',
  },
  {
    slug: 'station-sweep',
    title: 'Platform Polisher',
    cabinet: 'Station Sweep',
    bpm: 112,
    keyscale: 'A major',
    tags:
      'clean staccato FM plucks, steady rail rhythm, bell motifs',
  },
  {
    slug: 'rain-catcher',
    title: 'Droplets in Formation',
    cabinet: 'Rain Catcher',
    bpm: 102,
    keyscale: 'Eb major',
    tags:
      'glassy droplets, soft triangle bass, calm percussion',
  },
  {
    slug: 'brick-bloom',
    title: 'Greenhouse Ricochet',
    cabinet: 'Brick Bloom',
    bpm: 116,
    keyscale: 'F major',
    tags:
      'FM marimba, bubbly synth, springy bass, light shaker',
  },
  {
    slug: 'seed-lander',
    title: 'Touchdown in the Garden',
    cabinet: 'Seed Lander',
    bpm: 94,
    keyscale: 'D minor',
    tags:
      'floating synth pads, soft pulse leads, gentle landing cadence',
  },
  {
    slug: 'pixel-hop',
    title: 'One More Ledge',
    cabinet: 'Pixel Hop',
    bpm: 140,
    keyscale: 'C major',
    tags:
      'crisp square-wave lead, nimble octave bass, punchy snare',
  },
  {
    slug: 'glitch-garden',
    title: 'Bloom Through the Glitch',
    cabinet: 'Glitch Garden',
    bpm: 124,
    keyscale: 'E major',
    tags:
      'glitch percussion, bright FM chimes, evolving melodic synth',
  },
  {
    slug: 'quilt-quest',
    title: 'Patchwork Paths',
    cabinet: 'Quilt Quest',
    bpm: 108,
    keyscale: 'Bb major',
    tags:
      'interlocking pulse melodies, warm FM piano, soft drums',
  },
  {
    slug: 'cocoa-counter',
    title: 'Chocolate Assembly Line',
    cabinet: 'Cocoa Counter',
    bpm: 118,
    keyscale: 'F major',
    tags:
      'rounded bass, busy mallet synth, playful syncopation',
  },
  {
    slug: 'seed-burst',
    title: 'Potting Shed Polka',
    cabinet: 'Seed Burst',
    bpm: 134,
    keyscale: 'G major',
    tags:
      'springy square melody, quick marimba synth, bright percussion',
  },
  {
    slug: 'lantern-swarm',
    title: 'Firefly Circuit',
    cabinet: 'Lantern Swarm',
    bpm: 128,
    keyscale: 'A minor',
    tags:
      'flickering arpeggios, warm pads, steady pulse bass',
  },
  {
    slug: 'rover-ramble',
    title: 'Red Dust Relay',
    cabinet: 'Rover Ramble',
    bpm: 120,
    keyscale: 'E minor',
    tags:
      'desert-like FM plucks, robotic percussion, forward synth bass',
  },
  {
    slug: 'cable-crawler',
    title: 'Copper Current',
    cabinet: 'Cable Crawler',
    bpm: 126,
    keyscale: 'D minor',
    tags:
      'interlocking electrical bleeps, wiry bass, precise percussion',
  },
  {
    slug: 'petal-post',
    title: 'Special Delivery Blossom',
    cabinet: 'Petal Post',
    bpm: 110,
    keyscale: 'C major',
    tags:
      'cheerful bell melody, soft pulse bass, delicate percussion',
  },
  {
    slug: 'bumper-bubbles',
    title: 'Bouncy Orbit',
    cabinet: 'Bumper Bubbles',
    bpm: 132,
    keyscale: 'G major',
    tags:
      'round FM pops, lively pulse lead, spring percussion',
  },
  {
    slug: 'crate-stack-shuffle',
    title: 'Stack in Sync',
    cabinet: 'Crate Stack Shuffle',
    bpm: 116,
    keyscale: 'A minor',
    tags:
      'syncopated staccato plucks, chunky FM bass, crisp snare',
  },
  {
    slug: 'lamp-lighter-run',
    title: 'Light Every Window',
    cabinet: 'Lamp Lighter Run',
    bpm: 136,
    keyscale: 'D major',
    tags:
      'cascading square leads, warm bells, brisk running rhythm',
  },
  {
    slug: 'dune-digger-dash',
    title: 'Sand in the Circuits',
    cabinet: 'Dune Digger Dash',
    bpm: 132,
    keyscale: 'E minor',
    tags:
      'dry FM percussion, shifting bass, desert-inspired melodic synth',
  },
  {
    slug: 'zuzu-pinball',
    title: 'The Last Bell Rings',
    cabinet: 'Zuzu: The Last Bell',
    bpm: 110,
    keyscale: 'D minor',
    tags:
      'bell-like FM tones, sparse taiko-like synth percussion, metallic pulses',
  },
  {
    slug: 'chessweeper-triple',
    title: 'Three Boards, One Clock',
    cabinet: 'Chessweeper: Triple Threat',
    bpm: 116,
    keyscale: 'C minor',
    tags:
      'precise syncopated FM patterns, ticking percussion, measured pulse melody',
  },
  {
    slug: 'zuzu-showdown',
    title: 'Dust and Discipline',
    cabinet: 'Zuzu Showdown',
    bpm: 124,
    keyscale: 'A minor',
    tags:
      'koto-like FM plucks, breakbeat snare, windswept lead',
  },
] as const

// The coin drops are separate sound-only interludes, not voice recordings.
// Keep them directly after their respective tracks.
const bumperFormats: RadioSegmentType[] = ['station-id', 'dj', 'skit']

export const attractSeeds: RadioEntrySeed[] = ATTRACT_THEMES.flatMap(
  (theme, index): RadioEntrySeed[] => [
    {
      slug: `kind-radio-attract-${theme.slug}`,
      kind: 'song',
      station: 'attract-mode',
      sortOrder: index * 10 + 10,
      title: theme.title,
      artist: 'The Attract Mode Orchestra',
      genre: 'Instrumental FM chiptune',
      styleTags: `original instrumental arcade music, no vocals, no spoken words, ${theme.tags}`,
      pitch: `An original radio arrangement for the Kind Robots cabinet ${theme.cabinet}. Keep it melodic, unobtrusive during play and entirely instrumental; no borrowed game melodies.`,
      song: {
        instrumental: true,
        lyrics: [],
        bpm: theme.bpm,
        durationSec: 70,
        keyscale: theme.keyscale,
      },
    },
    {
      slug: `kind-radio-attract-coin-${theme.slug}`,
      kind: 'segment',
      segmentType: bumperFormats[index % bumperFormats.length] ?? 'station-id',
      station: 'attract-mode',
      sortOrder: index * 10 + 15,
      title: `Coin drop: ${theme.cabinet}`,
      artist: 'Attract Mode',
      genre: 'Procedural sound-only bumper',
      styleTags: '',
      pitch: 'A short original coin-drop interlude between consecutive cabinet themes. No host or spoken words.',
      segment: { script: [{ sfx: 'coin-drop' }] },
    },
  ],
)
