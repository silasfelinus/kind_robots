// The light inside each globe: a kind of movement and two colors. It is what
// a globe shows until its painting is ready, and what the cauldron flashes
// when that element goes in or comes out. Paintings and models replace the
// inside of the glass and leave this alone.
import { ELEMENTS } from './catalog'

export const MOTIONS = [
  'flame',
  'liquid',
  'mist',
  'ground',
  'stars',
  'growth',
  'pulse',
  'rays',
  'rings',
  'facets',
  'spiral',
  'void',
] as const

export type Motion = (typeof MOTIONS)[number]

export interface Look {
  motion: Motion
  /** The brighter color, as #rrggbb. */
  bright: string
  deep: string
}

const TABLE = `
earth ground a5713c 3b2412|air mist dff1f5 5d8fa3|fire flame ffb02e c42410|water liquid 58c4f0 0f3f7d
steam mist f4f4ee 7f97a0|mud ground 8b5a32 2c1a0f|cloud mist ffffff 7fa6cf|lava flame ff7a1a 4b0d06
stone ground a7a39a 3d3b3a|sand ground f0cc84 a86f30|glass facets c9fff0 2a8f86|rain liquid 9cc7e8 2b4666
dust mist dcbf8b 6a5030|smoke mist a3a3ae 33333d|ash ground b9b4ae 4a403c|wind spiral d8f5e6 4a8f86
ice facets d6f6ff 4a9ad0|snow mist ffffff 8fb4d9|storm spiral 8d9cc4 1b2240|energy rays ffe34d f08a00
lightning rays e9d8ff 5b2bd6|thunder pulse b5a8ff 2a1f5c|metal rings dfe6ee 5b6675|salt facets ffffff b9c6cf
crystal facets d9a6ff 5a1fb0|pressure pulse e08a5a 4a1f14|light rays fff6cf f2b83a|shadow void 6a5f8a 0c0a14
plasma rays ff8df2 5a22d8|life pulse 8dff9a 0f7a44
ocean liquid 3fb8c9 06304f|river liquid 7fd0e6 1f6d6a|mountain ground e8eef5 4a5568|volcano flame ff6a2a 2a1414
cave void 8a7a6a 120d0c|valley growth 9ed67a 2f6b3f|desert ground f2a65a a8431f|beach liquid f6dfa6 2fa8b0
island growth 8fd694 1c7f9c|glacier facets bfeaff 2f6fae|geyser liquid e6fbff 3c9a9c|earthquake ground d98a4a 2a1a14
tsunami liquid 9fe8ee 0a4a78|sky mist a9dcff 2f74c8|rainbow spiral ff7ad0 35b8ff|aurora mist 7dffb8 5a35c8
night stars c8d2ff 14184a|space stars e6e2ff 0a0824|star rays ffffff 5f9cff|sun rays ffe06a f0801a
moon pulse f3f3ea 6a7a9c|planet liquid 6fd08c 1d5fb8|meteor flame ffb05a 3a1a24|comet spiral bdf3ff 2c4fae
constellation stars ffe9a8 1c2464|galaxy spiral e7b3ff 3a1c8c|nebula mist ff9ad0 2a8fa0|supernova rays fff0d0 ff4f8a
black-hole void ffb45e 050308|eclipse rays fff2dc 1a1220
algae growth 7de08a 0f6b58|moss growth a8c85a 2f4a1c|seed pulse e8c07a 5a3418|plant growth 9cf07a 1f7a3a
grass growth b5e65a 3a7f24|flower growth ff7a8a 2f7a3c|tree growth 8fcf5a 5a3a1c|forest growth 5fae6a 0f3a28
jungle growth 6fe06a 0b4a2a|bog liquid 9ab85a 1c2a14|mushroom growth ff6a5a 5a2f2a|spore stars f5d98a 6a5a24
fairy-ring rings ffe6f2 3f7a4a|glowcap pulse 7affea 104a5c|puppeteer-fungus growth e8a45a 3a2a4a|cactus growth 8fd07a c8602f
kelp growth c8b03a 0f5a50|bamboo growth c4e87a 3f8a4a|ivy growth 5f9f4a 1f3a24|rose growth ff3f5f 6a0f2a
sunflower growth ffd23a 7a4a10|flytrap growth ff6fa0 3f8a2f|moonflower growth f5f5ff 3a3f8a|dandelion stars ffffff 8fae4a
clover growth 7aea6a 146a34|fruit pulse ff5a4a 5f9f2f|pumpkin flame ff9a2a 5a2a0a|wheat growth f7d06a a86a1c
coffee mist c89a6a 2f1a10|redwood growth c8603a 2a4a34
fish liquid ff9a5a 1f6f9a|insect pulse 7fe0a0 1f5a3a|bee pulse ffd03a 3a2408|butterfly spiral ff9ad8 4fb4ff
ant ground c8703a 4a2414|spider rings d8d2e8 2a1f3a|frog liquid 9af05a 1f6a3a|lizard ground 6fd0c0 b8743a
snake spiral 5fe07a 0f4a2f|turtle ground a8c86a 4a5a2f|dinosaur ground 9fc05a 5a3a24|bird mist 7fc8ff f0a05a
egg pulse fff2dc b89a7a|chicken pulse ff7a4a 8a2f1a|duck liquid f5d04a 1f7a6a|bat void a08ad0 1a1230
wolf stars d8e2ee 2f3f5a|dog pulse e8b07a 7a4a24|tiger flame ff9a3a 2a1408|cat pulse c8c2d0 4a4458
horse spiral d89a5a 5a3018|cow ground f5efe6 6a4a3a|sheep mist ffffff a8b8a0|pig pulse ffb0c0 9a4a5a
monkey growth f0c05a 5f3f1c|rabbit stars ffffff 5a5f9a|elephant ground b8bcc8 4a4f5f|octopus spiral ff8a7a 5a2f9a
jellyfish liquid ffb0e8 2a2f8a|tardigrade stars c8e0b0 2a2450
human pulse ffcf9a 8a4a3a|family pulse ffb07a a83f5a|house flame ffd08a 5a3424|village flame ffc86a 3a3f5a
city stars ffd88a 243a6a|farmer growth f0d07a 6a4a24|farm growth f06a4a 6a9a3a|garden growth ff9ad0 3f8f4a
campfire flame ffa83a 3a1a14|brick ground e0704a 6a2414|bread pulse f5c88a 8a4f1c|buttered-toast ground ffdf8a a8601c
cheese ground ffd85a c8861c|pizza ground ffb04a c02f1c|honey liquid ffc02f a85a0a|wine liquid d83f6a 4a0a24
yarn spiral ff5a5a 8a142a|gold facets ffe06a b8780f|monarch rays ffd86a 6a1f7a|castle ground c8c8d8 3f3f6a
knight rings e0e6f0 4a5a7a|market stars ff9a5a 3f8a8a|road ground c8b8a0 5a4f45|bridge liquid c8c0b0 2f6a7a
graveyard mist a8c8b8 24303a|pyramid facets f7d27a b8702a|ruins growth c8c0a8 3f6a45|library flame f0b86a 4a2414
school rings e8c85a 2f5a45|astronaut stars f5f5ff 1f3f8a
tool rings d8a86a 5a4a45|wheel rings d8a05a 4a2f1c|machine rings f0c05a 7a4a1c|sword facets eef4ff 5a6f9a
boat liquid f5e2c0 1f6f9f|paper mist fff8e6 c8b48a|book flame e8b87a 6a2424|hourglass spiral ffdc8a 8a5a24
clock rings ffd87a 6a4414|candle flame ffe0a0 a85a1c|magnet rays ff5a5a 3f4a7a|electricity rays 8ae8ff 1f4fd8
lightbulb rays fff0a8 d8901c|engine mist e8e0d8 a83f1c|car rings ff5a4a 6a1c1c|airplane mist e8f0f8 4a8fd0
hot-air-balloon mist ffb05a 5fb0e8|rocket flame ffb86a 3a4a8a|lens facets d8f8ff b88a3a|mirror facets f0f6ff 7a8aa8
telescope stars f5cf7a 24307a|microscope pulse c8ffb0 4a6a3a|camera rays f5f0e0 3a3035|radio rings ffb86a 6a2f1c
television rays 9ad0ff 4a3a5a|computer rings 7affa0 24403a|internet stars 8affea 24409a|robot rings a8d8e8 4a6f8a
laser rays ff4a5a 5a0a1c|fireworks rays ff9af0 2f2f8a
story flame ffc07a 5a2f5a|love pulse ff7a9a a81f4a|friendship pulse ffc86a d8604a|dream mist c8b0ff 3f4ab0
nightmare void b04a6a 14081c|fear void 8a8ab0 101018|courage flame ffd05a a82f24|idea rays fff29a f09a2a
language spiral ffe0b0 3f7a9a|music spiral ffb0e0 5a3fb8|drum pulse ff9a5a 7a241c|dance spiral ff8a5a a82f8a
theater flame ff5a5a 5a0f1f|cinema rays e8f0ff 5a1a2f|joke pulse ffe05a f0603a|comedy rays fff0b8 b8402f
painting liquid ffb05a 3f6fb8|mathematics facets ffe8a0 2f4a8a|science liquid 9affc0 2f5fa8|philosophy void e8dcc8 4a3f6a
chess facets f5f0e0 2a2424|festival stars ffc05a a82f6a|pride spiral ff6a8a 5a8aff|rainbow-hair spiral ff5ad0 3fd0ff
memory mist f5dcb0 7a5a6a|nostalgia mist ffc88a b8605a|grief liquid 9ab0d8 24304f|hope rays ffeab0 5fb87a
imagination spiral ffd0f0 4fa8e8|juggling rings ffd05a d83f8a
magic spiral e8a0ff 6a2fd8|witch flame a8f05a 4a1f6a|wizard stars b8c8ff 3a1f8a|grimoire void c890ff 24102f
wand rays f5c8ff 6a4a2a|cauldron liquid 8af07a 1c1a20|potion liquid ff8ae0 1fa89a|broomstick spiral f0c87a 5a3f7a
familiar void f5d04a 14101c|crystal-ball mist d0e0ff 6a4ac8|dragon flame ff5a2a 6a0f1f|unicorn spiral ffe0fa 9a8aff
phoenix flame ffd04a d8241c|mermaid liquid 8affd0 1f5f9a|fairy stars ffe8ff 6ac87a|gnome growth ff5a4a 3f7a3a
giant ground d8b08a 5a4a4a|golem ground e89a5a 5a3424|kraken liquid c88aff 0c2f4a|medusa growth 9ae06a 2f4a3f
sphinx ground f5d08a a8703a|troll void a8c05a 24301f|leprechaun rays 6aea7a c8961c|ghost mist e8f5ff 5a7a9a
zombie ground a8d07a 4a3a4a|vampire void ff3f5a 1c0a18|werewolf stars e8e8d8 3a3440|bigfoot growth a8784a 24402f
philosophers-stone facets ff5a3a ffc83a|mandrake growth c8a86a 3f6a2f
internet-cat pulse ff9ac8 4a8ae8|space-wizard stars 9ad8ff 4a1f9a|killer-rabbit pulse ffffff d8243a|buttered-cat spiral ffdf7a 8a7a90
flying-pig mist ffb8d0 7ac0f5|elephant-in-the-room ground c8ccd8 a86a6a|rubber-duck liquid ffe03a 3fb0e8|space-cat stars ffc88a 24206a
grinning-cat void ff8af0 3a1f6a|trash-panda void c8c8d0 2f4a3f|disco-ball facets ffffff ff4fc8|rock-star rays ffcf4a 6a2f8a
heavy-metal flame ff4a2a 1a1a24|kaiju flame 8aff7a 24404a|alien pulse 9aff5a 3a2f9a|flying-saucer rings b8fff0 4a4fb8
crop-circle rings f7dc7a 8a7a2a|ninja void 7a8ab0 08080f|pirate liquid f0c05a 24405a|taxes mist f0ead8 6a705f
pineapple-pizza ground ffe04a f0602a|monday mist a8b0b8 4a4a55|missing-sock spiral ff8a5a 3a2a8a|meme rays ffffff 5a8af0
selfie rays ffe0c8 f0608a|eight-bit-hero facets 6aff8a 3a3fc8|midnight-movie rays ff4a6a 2a0f3a|mime void ffffff 24242c
fire-juggler flame ffc03a a81f3a|dust-festival flame ffd8a0 a8602f
snow-globe mist ffffff 4a8ac8|time spiral ffe0a0 4a3a8a|gravity void 9ab8ff 14143a|spacetime rings 8ad0ff 2a1f7a
time-machine rings ffcf6a 3a6a9a|time-loop rings d8a8ff 3a246a|deja-vu mist d0c8ff 5a4a8a|butterfly-effect spiral ffb0d8 3a5a9a
quantum-cat void a8ffe0 3a2a5a|singularity void ffffff 000000|wormhole spiral 8ae0ff 2f149a|big-bang rays ffffff ff7a3a
universe stars f0d8ff 1a1050|multiverse stars b0ffe8 4a1f8a|doppelganger facets e0e0ff 5a5a7a|infinity rings ffffff 5a6ad8
paradox spiral ffd0a0 5a2a7a|forty-two rays ffe86a 2f6ae8|simulation facets 6affb0 0f2f24|fourth-wall ground ff9a7a 5a1f2f
world-turtle stars 9ae8a0 1c2f6a|perpetual-motion rings ffe07a 3a8a8a|entropy mist c8b8a8 4a3f4a|fate spiral ff8a8a 6a5a2f
kind-robot pulse ffb8c8 4aa8d0|enlightenment rays fffbe8 ffc86a|nothing void 2a2a30 000000|alchemy spiral ffd86a 8a2fb8
laboratory flame ffcf8a 4a2468|owner rays ffe8b8 5a3a24
`

export const LOOKS: Readonly<Record<string, Look>> = Object.fromEntries(
  TABLE.trim()
    .split(/[|\n]/)
    .map((row): [string, Look] => {
      const [id = '', motion = 'mist', bright = '', deep = ''] = row
        .trim()
        .split(' ')
      return [
        id,
        { motion: motion as Motion, bright: `#${bright}`, deep: `#${deep}` },
      ]
    }),
)

const PLAIN: Look = { motion: 'mist', bright: '#ffffff', deep: '#4a4a5a' }

export const lookOf = (id: string): Look => LOOKS[id] ?? PLAIN

export const looksMissing = (): string[] =>
  ELEMENTS.map(({ id }) => id).filter((id) => !(id in LOOKS))
