import type { CardDefinition, NonKingPiece } from './cards'

export type PowerId =
  | 'moonwalk'
  | 'full-gallop'
  | 'secret-passage'
  | 'haunted-bishops'
  | 'revolving-door'
  | 'battering-rams'
  | 'running-shoes'
  | 'battlefield-promotion'
  | 'powder-keg'
  | 'dress-up-box'
  | 'breadcrumbs'
  | 'booby-traps'
  | 'nine-lives'
  | 'marching-orders'
  | 'magnetic-rooks'
  | 'heavy-landing'
  | 'stage-fright'
  | 'royal-umbrella'
  | 'short-leash'
  | 'party-crashers'

export type PowerPiece = NonKingPiece | 'k'

type PowerSeed = {
  id: PowerId
  title: string
  scope: 'self' | 'opponent'
  // One entry per stack level: what the power says, and which pieces carry it.
  levels: readonly { text: string; carriers: string }[]
  artPrompt: string
}

const each = (
  carriers: string,
  ...texts: readonly string[]
): PowerSeed['levels'] => texts.map((text) => ({ text, carriers }))

const SEEDS: readonly PowerSeed[] = [
  {
    id: 'moonwalk',
    title: 'Moonwalk',
    scope: 'self',
    levels: each(
      'p',
      "{side}'s pawns can also glide one square straight back.",
      "{side}'s pawns can also glide up to two squares straight back.",
      "{side}'s pawns can also glide up to three squares straight back.",
    ),
    artPrompt:
      'a round little chess pawn in a glittering jacket gliding backwards across a glowing dance floor of chess squares under a huge pale moon',
  },
  {
    id: 'full-gallop',
    title: 'Full Gallop',
    scope: 'self',
    levels: each(
      'n',
      "{side}'s knights can take a second leap in the same direction if the first square is empty.",
      "{side}'s knights can take up to three leaps in the same direction over empty squares.",
      "{side}'s knights can keep leaping in the same direction, up to four times.",
    ),
    artPrompt:
      'a horse-headed chess knight at full gallop leaving three glowing hoof-print rings behind it in a straight line, mane streaming with sparks',
  },
  {
    id: 'secret-passage',
    title: 'Secret Passage',
    scope: 'self',
    levels: each(
      'r',
      "{side}'s rooks can slip through one friendly piece.",
      "{side}'s rooks can slip through two friendly pieces.",
      "{side}'s rooks can slip through three friendly pieces.",
    ),
    artPrompt:
      'a stone castle tower chess rook with a hidden door swung open at its base, warm lantern light spilling from a secret stairway inside',
  },
  {
    id: 'haunted-bishops',
    title: 'Haunted Bishops',
    scope: 'self',
    levels: each(
      'b',
      "{side}'s bishops can drift through one pawn, friend or foe.",
      "{side}'s bishops can drift through two pawns, friend or foe.",
      "{side}'s bishops can drift through three pawns, friend or foe.",
    ),
    artPrompt:
      'a translucent ghostly chess bishop with a wispy trailing hem floating straight through a startled small wooden chess pawn, pale teal glow',
  },
  {
    id: 'revolving-door',
    title: 'Revolving Door',
    scope: 'self',
    levels: [
      {
        text: "{side}'s rooks can slide off one side of the board and come back on the other.",
        carriers: 'r',
      },
      {
        text: "{side}'s rooks and queens can slide off one side of the board and come back on the other.",
        carriers: 'rq',
      },
      {
        text: "{side}'s rooks, queens and bishops can slide off one side of the board and come back on the other.",
        carriers: 'rqb',
      },
    ],
    artPrompt:
      'a grand brass and glass revolving door standing on a chessboard, a stone rook going in on the left side and coming out on the right side',
  },
  {
    id: 'battering-rams',
    title: 'Battering Rams',
    scope: 'self',
    levels: each(
      'p',
      "{side}'s pawns can also capture straight ahead.",
      "{side}'s pawns can also capture up to two squares straight ahead.",
    ),
    artPrompt:
      'three small chess pawns in iron helmets charging forward together carrying a huge ram-headed battering log, splinters flying',
  },
  {
    id: 'running-shoes',
    title: 'Running Shoes',
    scope: 'self',
    levels: each(
      'k',
      "{side}'s king can dash two squares in a straight line without capturing.",
      "{side}'s king can dash up to three squares in a straight line without capturing.",
      "{side}'s king can dash up to four squares in a straight line without capturing.",
    ),
    artPrompt:
      'a chess king holding his crown on with one hand and sprinting in bright winged running shoes, speed lines and dust behind him',
  },
  {
    id: 'battlefield-promotion',
    title: 'Battlefield Promotion',
    scope: 'self',
    levels: each(
      'p',
      'A {side} pawn that captures becomes a knight.',
      'A {side} pawn that captures becomes a rook.',
      'A {side} pawn that captures becomes a queen.',
    ),
    artPrompt:
      'a muddy proud chess pawn receiving an enormous shining medal and a horse-headed helmet far too big for it, confetti falling',
  },
  {
    id: 'powder-keg',
    title: 'Powder Keg',
    scope: 'self',
    levels: each(
      'b',
      'When a {side} bishop captures, the blast destroys {rival} pawns next to it.',
      'When a {side} bishop captures, the blast destroys {rival} pawns, knights and bishops next to it.',
      'When a {side} bishop captures, the blast destroys every {rival} piece next to it except the king and queen.',
    ),
    artPrompt:
      'a chess bishop calmly standing in the middle of a big starburst firework explosion with a small powder barrel at its feet, tiny pawns flung outward',
  },
  {
    id: 'dress-up-box',
    title: 'Dress-Up Box',
    scope: 'self',
    levels: [
      {
        text: 'A {side} knight that captures a rook or queen turns into it.',
        carriers: 'n',
      },
      {
        text: 'A {side} knight or bishop that captures a rook or queen turns into it.',
        carriers: 'nb',
      },
      {
        text: 'Any {side} piece but the king that captures something fancier turns into it.',
        carriers: 'pnbr',
      },
    ],
    artPrompt:
      'a horse-headed chess knight trying on a jewelled queen crown and velvet cape from an overflowing open theatre costume trunk',
  },
  {
    id: 'breadcrumbs',
    title: 'Breadcrumbs',
    scope: 'self',
    levels: [
      {
        text: "When {side}'s queen captures, a pawn appears on the square she left.",
        carriers: 'q',
      },
      {
        text: 'When a {side} queen or rook captures, a pawn appears on the square it left.',
        carriers: 'qr',
      },
      {
        text: 'When any {side} piece but a pawn or king captures, a pawn appears on the square it left.',
        carriers: 'qrbn',
      },
    ],
    artPrompt:
      'a chess queen walking away through a dark forest scattering a trail of golden breadcrumbs, each crumb sprouting into a tiny chess pawn',
  },
  {
    id: 'booby-traps',
    title: 'Booby Traps',
    scope: 'self',
    levels: each(
      'p',
      "A pawn, knight or bishop that captures one of {side}'s pawns goes down with it.",
      "Anything but a queen or king that captures one of {side}'s pawns goes down with it.",
      "Anything but a king that captures one of {side}'s pawns goes down with it.",
    ),
    artPrompt:
      'an innocent smiling chess pawn standing on a spring-loaded trapdoor surrounded by coiled springs, ropes and a boxing glove, seen from the front',
  },
  {
    id: 'nine-lives',
    title: 'Nine Lives',
    scope: 'self',
    levels: [
      {
        text: 'A captured {side} knight crawls home as a pawn.',
        carriers: 'n',
      },
      {
        text: 'A captured {side} knight or bishop crawls home as a pawn.',
        carriers: 'nb',
      },
      {
        text: 'A captured {side} knight, bishop or rook crawls home as a pawn.',
        carriers: 'nbr',
      },
      {
        text: 'Any captured {side} piece but a pawn crawls home as a pawn.',
        carriers: 'nbrq',
      },
    ],
    artPrompt:
      'a scruffy black cat curled around a horse-headed chess knight, nine little ghostly glowing pawns circling above them like a halo',
  },
  {
    id: 'marching-orders',
    title: 'Marching Orders',
    scope: 'self',
    levels: each(
      'p',
      "After each of {side}'s turns, {side}'s rearmost pawn marches one square by itself.",
      "After each of {side}'s turns, {side}'s two rearmost pawns march one square by themselves.",
      "After each of {side}'s turns, {side}'s three rearmost pawns march one square by themselves.",
    ),
    artPrompt:
      'a row of wooden toy-soldier chess pawns with big wind-up keys in their backs marching in step behind a tiny brass drum',
  },
  {
    id: 'magnetic-rooks',
    title: 'Magnetic Rooks',
    scope: 'self',
    levels: each(
      'r',
      'When a {side} rook moves, it pulls the nearest {rival} piece in each line one square closer.',
      'When a {side} rook moves, it pulls the nearest {rival} piece in each line up to two squares closer.',
      'When a {side} rook moves, it pulls the nearest {rival} piece in each line up to three squares closer.',
    ),
    artPrompt:
      'a castle tower chess rook shaped with a giant red horseshoe magnet on top, curved lines of force dragging small metal chess pieces towards it',
  },
  {
    id: 'heavy-landing',
    title: 'Heavy Landing',
    scope: 'self',
    levels: each(
      'n',
      'When a {side} knight lands, {rival} pawns next to it are shoved one square away.',
      'When a {side} knight lands, {rival} pawns, knights and bishops next to it are shoved one square away.',
      'When a {side} knight lands, every {rival} piece next to it but the king is shoved one square away.',
    ),
    artPrompt:
      'a massive armoured horse-headed chess knight slamming down onto a chessboard, a circular shockwave cracking the tiles and tossing small pawns aside',
  },
  {
    id: 'stage-fright',
    title: 'Stage Fright',
    scope: 'self',
    levels: each(
      'q',
      "{rival}'s pawns next to {side}'s queen freeze and cannot move.",
      "{rival}'s pawns, knights and bishops next to {side}'s queen freeze and cannot move.",
      "Every {rival} piece next to {side}'s queen but the king freezes and cannot move.",
    ),
    artPrompt:
      'a dazzling chess queen in a theatre spotlight on a red-curtained stage while small nervous chess pawns around her are frozen in blue ice',
  },
  {
    id: 'royal-umbrella',
    title: 'Royal Umbrella',
    scope: 'self',
    levels: each(
      'k',
      "Pieces next to {side}'s king cannot be captured by pawns.",
      "Pieces next to {side}'s king cannot be captured by pawns, knights or bishops.",
      "Pieces next to {side}'s king can only be captured by a queen or king.",
    ),
    artPrompt:
      'a kind chess king holding a giant striped umbrella over three small huddled chess pieces while arrows bounce off the top like rain',
  },
  {
    id: 'short-leash',
    title: 'Short Leash',
    scope: 'opponent',
    levels: each(
      'brq',
      "{rival}'s rooks, bishops and queens can slide at most five squares.",
      "{rival}'s rooks, bishops and queens can slide at most four squares.",
      "{rival}'s rooks, bishops and queens can slide at most three squares.",
      "{rival}'s rooks, bishops and queens can slide at most two squares.",
    ),
    artPrompt:
      'a haughty chess queen straining forward against a short taut jewelled leash that is tied to a heavy iron peg in the chessboard',
  },
  {
    id: 'party-crashers',
    title: 'Party Crashers',
    scope: 'self',
    levels: each(
      'p',
      "Whenever another power lands, a pawn joins {side}'s second row, up to eight pawns.",
      "Whenever another power lands, two pawns join {side}'s second row, up to eight pawns.",
    ),
    artPrompt:
      'cheerful chess pawns in party hats bursting through a paper banner with streamers, one carrying a cake, one blowing a party horn',
  },
]

export const POWER_ART_ROOT = '/images/checkmate-chaos/powers/'

// Each painting is a round emblem on a plain ground, and the emblem fills a
// different share of the frame every time. This is how far to enlarge each one
// so the painted scene, without its own rim, fills a medal.
const EMBLEM_ZOOM: Record<PowerId, number> = {
  moonwalk: 1.5,
  'full-gallop': 1.41,
  'secret-passage': 1.63,
  'haunted-bishops': 1.43,
  'revolving-door': 1.24,
  'battering-rams': 1.78,
  'running-shoes': 1.4,
  'battlefield-promotion': 1.19,
  'powder-keg': 1.3,
  'dress-up-box': 1.62,
  breadcrumbs: 1.43,
  'booby-traps': 1.63,
  'nine-lives': 1.62,
  'marching-orders': 1.45,
  'magnetic-rooks': 1.6,
  'heavy-landing': 1.49,
  'stage-fright': 1.48,
  'royal-umbrella': 1.51,
  'short-leash': 1.62,
  'party-crashers': 1.26,
}

function fillNames(text: string, side: string, rival: string): string {
  return text.replaceAll('{side}', side).replaceAll('{rival}', rival)
}

type PowerCard = Extract<CardDefinition, { ruleKey: string }>

export const POWER_CARDS: readonly PowerCard[] = SEEDS.map((seed) => ({
  id: seed.id,
  title: seed.title,
  points: 0,
  rules: fillNames(seed.levels[0]!.text, 'White', 'Black'),
  artPrompt: seed.artPrompt,
  artPath: POWER_ART_ROOT + seed.id + '.webp',
  timing: 'continuous',
  effect: { kind: 'power', scope: seed.scope, power: seed.id },
  ruleKey: 'power:' + seed.id,
  duration: 'until-retired',
}))

const seeds = new Map(SEEDS.map((seed) => [seed.id, seed]))

export function powerArtZoom(id: PowerId): number {
  return EMBLEM_ZOOM[id]
}

export function powerLimit(id: PowerId): number {
  return seeds.get(id)!.levels.length
}

function levelOf(id: PowerId, level: number) {
  const { levels } = seeds.get(id)!
  return levels[Math.min(level, levels.length) - 1]!
}

// `side` holds the power; `rival` is the other colour.
export function powerText(
  id: PowerId,
  level: number,
  side: string,
  rival: string,
): string {
  return fillNames(levelOf(id, level).text, side, rival)
}

export function powerCarriers(id: PowerId, level: number): string {
  return levelOf(id, level).carriers
}
