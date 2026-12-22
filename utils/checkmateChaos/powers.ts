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
      'Pawns can also glide one square straight back.',
      'Pawns can also glide up to two squares straight back.',
      'Pawns can also glide up to three squares straight back.',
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
      'Knights can take a second leap in the same direction if the first square is empty.',
      'Knights can take up to three leaps in the same direction over empty squares.',
      'Knights can keep leaping in the same direction, up to four times.',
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
      'Rooks can slip through one of your own pieces.',
      'Rooks can slip through two of your own pieces.',
      'Rooks can slip through three of your own pieces.',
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
      'Bishops can drift through one pawn, yours or theirs.',
      'Bishops can drift through two pawns, yours or theirs.',
      'Bishops can drift through three pawns, yours or theirs.',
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
        text: 'Rooks can slide off one side of the board and come back on the other.',
        carriers: 'r',
      },
      {
        text: 'Rooks and queens can slide off one side of the board and come back on the other.',
        carriers: 'rq',
      },
      {
        text: 'Rooks, queens and bishops can slide off one side of the board and come back on the other.',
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
      'Pawns can also capture straight ahead.',
      'Pawns can also capture up to two squares straight ahead.',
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
      'Your king can dash two squares in a straight line without capturing.',
      'Your king can dash up to three squares in a straight line without capturing.',
      'Your king can dash up to four squares in a straight line without capturing.',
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
      'A pawn that captures becomes a knight.',
      'A pawn that captures becomes a rook.',
      'A pawn that captures becomes a queen.',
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
      'When a bishop captures, the blast destroys enemy pawns next to it.',
      'When a bishop captures, the blast destroys enemy pawns, knights and bishops next to it.',
      'When a bishop captures, the blast destroys every enemy next to it except the king and queen.',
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
        text: 'A knight that captures a rook or queen turns into it.',
        carriers: 'n',
      },
      {
        text: 'A knight or bishop that captures a rook or queen turns into it.',
        carriers: 'nb',
      },
      {
        text: 'Any piece but the king that captures something fancier turns into it.',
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
        text: 'When your queen captures, a pawn appears on the square she left.',
        carriers: 'q',
      },
      {
        text: 'When a queen or rook captures, a pawn appears on the square it left.',
        carriers: 'qr',
      },
      {
        text: 'When any piece but a pawn or king captures, a pawn appears on the square it left.',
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
      'A pawn, knight or bishop that captures one of your pawns goes down with it.',
      'Anything but a queen or king that captures one of your pawns goes down with it.',
      'Anything but a king that captures one of your pawns goes down with it.',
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
        text: 'A captured knight crawls home as a pawn.',
        carriers: 'n',
      },
      {
        text: 'A captured knight or bishop crawls home as a pawn.',
        carriers: 'nb',
      },
      {
        text: 'A captured knight, bishop or rook crawls home as a pawn.',
        carriers: 'nbr',
      },
      {
        text: 'Any captured piece but a pawn crawls home as a pawn.',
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
      'After each of your turns, your rearmost pawn marches one square by itself.',
      'After each of your turns, your two rearmost pawns march one square by themselves.',
      'After each of your turns, your three rearmost pawns march one square by themselves.',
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
      'When a rook moves, it pulls the nearest enemy in each line one square closer.',
      'When a rook moves, it pulls the nearest enemy in each line up to two squares closer.',
      'When a rook moves, it pulls the nearest enemy in each line up to three squares closer.',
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
      'When a knight lands, enemy pawns next to it are shoved one square away.',
      'When a knight lands, enemy pawns, knights and bishops next to it are shoved one square away.',
      'When a knight lands, every enemy next to it but the king is shoved one square away.',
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
      'Enemy pawns next to your queen freeze and cannot move.',
      'Enemy pawns, knights and bishops next to your queen freeze and cannot move.',
      'Every enemy next to your queen but the king freezes and cannot move.',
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
      'Pieces next to your king cannot be captured by pawns.',
      'Pieces next to your king cannot be captured by pawns, knights or bishops.',
      'Pieces next to your king can only be captured by a queen or king.',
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
      'Enemy rooks, bishops and queens can slide at most five squares.',
      'Enemy rooks, bishops and queens can slide at most four squares.',
      'Enemy rooks, bishops and queens can slide at most three squares.',
      'Enemy rooks, bishops and queens can slide at most two squares.',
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
      'Whenever another power lands, a pawn turns up on your second row.',
      'Whenever another power lands, two pawns turn up on your second row.',
    ),
    artPrompt:
      'cheerful chess pawns in party hats bursting through a paper banner with streamers, one carrying a cake, one blowing a party horn',
  },
]

export const POWER_ART_ROOT = '/images/checkmate-chaos/powers/'

type PowerCard = Extract<CardDefinition, { timing: 'continuous' }> & {
  timing: 'continuous'
}

export const POWER_CARDS: readonly PowerCard[] = SEEDS.map((seed) => ({
  id: seed.id,
  title: seed.title,
  points: 0,
  rules: seed.levels[0]!.text,
  artPrompt: seed.artPrompt,
  artPath: POWER_ART_ROOT + seed.id + '.webp',
  timing: 'continuous',
  effect: { kind: 'power', scope: seed.scope, power: seed.id },
  ruleKey: 'power:' + seed.id,
  duration: 'until-retired',
}))

const seeds = new Map(SEEDS.map((seed) => [seed.id, seed]))

export function powerLimit(id: PowerId): number {
  return seeds.get(id)!.levels.length
}

function levelOf(id: PowerId, level: number) {
  const { levels } = seeds.get(id)!
  return levels[Math.min(level, levels.length) - 1]!
}

export function powerText(id: PowerId, level: number): string {
  return levelOf(id, level).text
}

export function powerCarriers(id: PowerId, level: number): string {
  return levelOf(id, level).carriers
}
