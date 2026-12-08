import type { Move } from './chess'

export type ScenarioRule = 'alternate-destination' | 'pawn-after-move'
export type CampaignObjective =
  | { kind: 'checkmate' }
  | { kind: 'mate-in-one'; witness: Move }
  | { kind: 'capture'; square: number; witness: Move }
  | { kind: 'promote'; witness: Move }

export type Encounter = {
  id: string
  title: string
  opening: string
  success: string
  failure: string
  fen: string
  objective: CampaignObjective
  scenario?: ScenarioRule
  maxPlies: number
  difficulty: 1 | 2 | 3 | 4
  art: string
  rewardChoices: readonly string[]
}

type Pact = {
  id: string
  title: string
  description: string
  encounter: string
}

type Campaign = {
  id: string
  title: string
  introduction: string
  art: string
  chapters: readonly [Encounter, Encounter, Encounter, Encounter, Encounter]
  pacts: readonly [Pact, Pact]
  endings: {
    victory: string
    objective: string
    retry: string
    defeat: string
  }
  endingArt: string
}

const artRoot = '/images/chessweeper/'
const classic = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export const CAMPAIGN_VERSION = 1

export const CAMPAIGNS: readonly Campaign[] = [
  {
    id: 'sugarbomb-kingdom',
    title: 'Sugarbomb Kingdom',
    introduction:
      'The Licorice King has declared every square his personal dessert plate. The candy court needs a champion who can think several bites ahead.',
    art: artRoot + 'sugarbomb-kingdom.webp',
    chapters: [
      {
        id: 'first-sprinkle',
        title: 'The First Sprinkle',
        opening:
          'A sugar-glass queen waits for your signal. End the duel in one move.',
        success: 'The court erupts in a hail of sugared confetti.',
        failure:
          'The crown slips away. Find the square that closes every escape.',
        fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1',
        objective: { kind: 'mate-in-one', witness: { from: 38, to: 22 } },
        maxPlies: 1,
        difficulty: 1,
        art: artRoot + 'sugar-rush-action-scene.webp',
        rewardChoices: ['pawn-parade', 'horse-trade', 'bishop-guard'],
      },
      {
        id: 'taffy-trap',
        title: 'Taffy Trap',
        opening:
          'A licorice tower is stranded at the far end of the sticky road. Take it before the court can intervene.',
        success: 'The tower comes apart in a glorious spiral of taffy.',
        failure: 'The sticky road remains under the king’s control.',
        fen: '4k3/r7/8/8/8/8/8/R3K3 w - - 0 1',
        objective: {
          kind: 'capture',
          square: 16,
          witness: { from: 112, to: 16 },
        },
        maxPlies: 1,
        difficulty: 1,
        art: artRoot + 'sugarbomb-board.webp',
        rewardChoices: ['rook-relay', 'reinforcement', 'side-step'],
      },
      {
        id: 'royal-shelter',
        title: 'Glitter Rebellion: Royal Shelter',
        opening:
          'The candy guards offer you a rook and a sheltered position. Turn their trust into a victory.',
        success: 'The guards open the gates and join the procession.',
        failure: 'The guards retreat, leaving you another chance to rally.',
        fen: '4k3/pp3ppp/8/8/8/8/PP3PPP/R3K3 w - - 0 1',
        objective: { kind: 'checkmate' },
        maxPlies: 100,
        difficulty: 2,
        art: artRoot + 'sugarbomb-kingdom.webp',
        rewardChoices: ['rook-guard', 'pawn-garden', 'clear-the-air'],
      },
      {
        id: 'glitter-dare',
        title: 'Glitter Rebellion: Glitter Dare',
        opening:
          'The rebels insist that every move land on the opposite color from your last. Dance across the board and topple the court.',
        success: 'The rebels crown you with a dazzling sugar star.',
        failure: 'The dance falters; the rebels offer another rehearsal.',
        fen: '4k3/pp3ppp/8/8/8/8/PP3PPP/1Q2K2R w - - 0 1',
        objective: { kind: 'checkmate' },
        scenario: 'alternate-destination',
        maxPlies: 100,
        difficulty: 3,
        art: artRoot + 'sugar-rush-action-scene.webp',
        rewardChoices: ['knight-guard', 'light-dark-repeat', 'switcheroo'],
      },
      {
        id: 'sugar-crown',
        title: 'The Sugar Crown',
        opening:
          'The Licorice King rallies his last tower and a pawn-producing machine. Your queen and towers have the advantage, but leave room for the sweetest reinforcements.',
        success:
          'The Licorice King yields, and the dessert plates become communal.',
        failure: 'The king declares a second serving. Rebuild your strategy.',
        fen: 'r3k3/pp3p2/8/8/8/8/PP3P2/R2QK2R w KQq - 0 1',
        objective: { kind: 'checkmate' },
        scenario: 'pawn-after-move',
        maxPlies: 160,
        difficulty: 4,
        art: artRoot + 'sugarbomb-kingdom.webp',
        rewardChoices: ['pawn-garden', 'forward-outpost', 'switcheroo'],
      },
    ],
    pacts: [
      {
        id: 'shelter',
        title: 'Royal Shelter',
        description: 'A safer starting board and a reliable rook.',
        encounter: 'royal-shelter',
      },
      {
        id: 'dare',
        title: 'Glitter Dare',
        description: 'Extra material, but alternating destination colors.',
        encounter: 'glitter-dare',
      },
    ],
    endings: {
      victory:
        'The Sugar Crown becomes a shared crown, passed from champion to champion.',
      objective:
        'Even without a crown, your tactical triumph earns a seat at the candy court.',
      retry:
        'The rebels save a slice of cake and invite you back for another attempt.',
      defeat:
        'The Licorice King closes the gates, but a tiny pawn leaves a key beneath the mat.',
    },
    endingArt: '/images/checkmate-chaos/endings/sugarbomb-kingdom.webp',
  },
  {
    id: 'ashen-checkmate',
    title: 'Ashen Checkmate',
    introduction:
      'A cathedral bell tolls beneath a sky of ash. The Iron Sentinel offers safe passage only to a player who can read the board through the smoke.',
    art: artRoot + 'ashen-checkmate.webp',
    chapters: [
      {
        id: 'ash-gate',
        title: 'The Ash Gate',
        opening:
          'A lone pawn has reached the last threshold. Promote it before the gate seals.',
        success: 'The pawn rises into a new form and the iron gate unlocks.',
        failure: 'The gate remains closed. Look for the pawn’s final step.',
        fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1',
        objective: {
          kind: 'promote',
          witness: { from: 16, to: 0, promotion: 'q' },
        },
        maxPlies: 1,
        difficulty: 1,
        art: artRoot + 'ashen-laststand-action-scene.webp',
        rewardChoices: ['reinforcement', 'new-vocation', 'tower-to-trot'],
      },
      {
        id: 'bell-toll',
        title: 'The Bell Toll',
        opening:
          'A black pawn has just crossed two squares. Capture it as it passes before the bell’s echo fades.',
        success:
          'The passing pawn vanishes into the ash and the bell falls silent.',
        failure: 'The opportunity passes. Listen for the next opening.',
        fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
        objective: {
          kind: 'capture',
          square: 51,
          witness: { from: 52, to: 35, enPassant: true },
        },
        maxPlies: 1,
        difficulty: 2,
        art: artRoot + 'ashen-board.webp',
        rewardChoices: ['backstep', 'pawn-guard', 'court-dance'],
      },
      {
        id: 'ember-vigil',
        title: 'The Furnace Choir: Ember Vigil',
        opening:
          'The embers reveal an open file and a spare rook. Use the warmth of the hearth to build a winning position.',
        success: 'The choir sings your name among the living.',
        failure: 'The embers dim. The choir keeps one candle lit.',
        fen: '4k3/pp3ppp/8/8/8/8/PP3PPP/R3K2R w KQ - 0 1',
        objective: { kind: 'checkmate' },
        maxPlies: 120,
        difficulty: 2,
        art: artRoot + 'ashen-checkmate.webp',
        rewardChoices: ['rook-guard', 'tower-to-temple', 'clear-the-air'],
      },
      {
        id: 'iron-oath',
        title: 'The Furnace Choir: Iron Oath',
        opening:
          'The Sentinel demands alternating colors for every destination. Your queen, knight and bishop must work together.',
        success: 'The Sentinel lowers its hammer in respect.',
        failure: 'The hammer strikes the floor. Try a different route.',
        fen: '4k3/pp3ppp/8/8/8/8/PP3PPP/1NBQK2R w K - 0 1',
        objective: { kind: 'checkmate' },
        scenario: 'alternate-destination',
        maxPlies: 120,
        difficulty: 3,
        art: artRoot + 'ashen-laststand-action-scene.webp',
        rewardChoices: ['bishop-guard', 'light-dark-repeat', 'little-detour'],
      },
      {
        id: 'iron-judgment',
        title: 'Iron Judgment',
        opening:
          'The Sentinel commands a full army. Follow the oath of alternating colors, and prove that steel can yield to imagination.',
        success: 'The iron gates open onto a valley of new green shoots.',
        failure: 'The cathedral bell tolls again. Your next oath awaits.',
        fen: classic,
        objective: { kind: 'checkmate' },
        scenario: 'alternate-destination',
        maxPlies: 160,
        difficulty: 4,
        art: artRoot + 'ashen-checkmate.webp',
        rewardChoices: ['light-dark-repeat', 'rook-guard', 'switcheroo'],
      },
    ],
    pacts: [
      {
        id: 'vigil',
        title: 'Ember Vigil',
        description: 'Two rooks and unrestricted ordinary movement.',
        encounter: 'ember-vigil',
      },
      {
        id: 'oath',
        title: 'Iron Oath',
        description: 'A different army and alternating destination colors.',
        encounter: 'iron-oath',
      },
    ],
    endings: {
      victory:
        'The Iron Sentinel lays down its hammer and plants a garden in the cathedral.',
      objective:
        'The furnace choir remembers the brave pawn that crossed the threshold.',
      retry: 'A single ember survives; you carry it into another attempt.',
      defeat:
        'Ash settles over the board. The bell will ring again when you return.',
    },
    endingArt: '/images/checkmate-chaos/endings/ashen-checkmate.webp',
  },
  {
    id: 'jackpot-apocalypse',
    title: 'Jackpot Apocalypse',
    introduction:
      'The neon board flickers above the ruins of a game hall. The House deals only chess cards now; the prize is a city that lights up again.',
    art: artRoot + 'jackpot-apocalypse.webp',
    chapters: [
      {
        id: 'opening-odds',
        title: 'Opening Odds',
        opening:
          'A black tower sits directly opposite your tower. Take the exposed piece in a single move.',
        success: 'The board flashes and the first city block lights up.',
        failure: 'The tower escapes the spotlight. Look down the open file.',
        fen: 'r3k3/8/8/8/8/8/8/R3K3 w - - 0 1',
        objective: {
          kind: 'capture',
          square: 0,
          witness: { from: 112, to: 0 },
        },
        maxPlies: 1,
        difficulty: 1,
        art: artRoot + 'jackpot-double-or-nothing-action-scene.webp',
        rewardChoices: ['horse-trade', 'rook-relay', 'pawn-parade'],
      },
      {
        id: 'tilt-pit',
        title: 'The Tilt Pit',
        opening:
          'The House has left its king backed into a corner. Find the one-move checkmate.',
        success: 'The House’s lights blink in astonishment.',
        failure: 'The lights reset. Close every escape before giving check.',
        fen: '8/8/8/8/8/1qk5/8/K7 b - - 0 1',
        objective: { kind: 'mate-in-one', witness: { from: 81, to: 97 } },
        maxPlies: 1,
        difficulty: 2,
        art: artRoot + 'jackpot-board.webp',
        rewardChoices: ['change-of-plans', 'clear-the-air', 'side-step'],
      },
      {
        id: 'house-insurance',
        title: 'High-Roller Alley: House Insurance',
        opening:
          'The House offers an uncomplicated duel with extra material. Find a clean route to victory.',
        success: 'An entire avenue lights up, no wager required.',
        failure: 'The avenue goes dark. Another route remains open.',
        fen: '4k3/pp3ppp/8/8/8/8/PP3PPP/R3K2R w KQ - 0 1',
        objective: { kind: 'checkmate' },
        maxPlies: 120,
        difficulty: 2,
        art: artRoot + 'jackpot-apocalypse.webp',
        rewardChoices: ['reinforcement', 'rook-guard', 'clear-the-air'],
      },
      {
        id: 'high-roller',
        title: 'High-Roller Alley: High Roller',
        opening:
          'A mysterious machine manufactures pawns after every move. You have a stronger opening, but the board can fill quickly.',
        success: 'The machine powers the city instead of the game hall.',
        failure: 'The pawns crowd the streets. Clear a path next time.',
        fen: '4k3/4p3/8/8/8/8/4P3/1Q2K2R w K - 0 1',
        objective: { kind: 'checkmate' },
        scenario: 'pawn-after-move',
        maxPlies: 120,
        difficulty: 3,
        art: artRoot + 'jackpot-double-or-nothing-action-scene.webp',
        rewardChoices: ['pawn-garden', 'advance-party', 'forward-outpost'],
      },
      {
        id: 'final-spin',
        title: 'The Final Spin',
        opening:
          'The last generator runs on a Chess960 arrangement. Defeat the House and give its energy back to the city.',
        success: 'The city’s lights return, one square at a time.',
        failure: 'The generator powers down. The city still needs you.',
        fen: 'nrkbbrqn/pppppppp/8/8/8/8/PPPPPPPP/NRKBBRQN w FBfb - 0 1',
        objective: { kind: 'checkmate' },
        maxPlies: 160,
        difficulty: 4,
        art: artRoot + 'jackpot-apocalypse.webp',
        rewardChoices: ['switcheroo', 'pawn-garden', 'light-dark-repeat'],
      },
    ],
    pacts: [
      {
        id: 'insurance',
        title: 'House Insurance',
        description: 'A favorable conventional starting board.',
        encounter: 'house-insurance',
      },
      {
        id: 'roller',
        title: 'High Roller',
        description: 'A different starting army and after-move pawn creation.',
        encounter: 'high-roller',
      },
    ],
    endings: {
      victory:
        'The neon board becomes a public gathering place, powered by imagination.',
      objective:
        'Your clever tactical victories bring several streets back to life.',
      retry: 'A sign blinks in the dark: try again, no coins required.',
      defeat: 'The city goes quiet, but its little lights never quite go out.',
    },
    endingArt: '/images/checkmate-chaos/endings/jackpot-apocalypse.webp',
  },
]

export function campaignRoute(
  campaign: Campaign,
  pactId: string,
): readonly Encounter[] {
  const pact = campaign.pacts.find((candidate) => candidate.id === pactId)
  if (!pact) throw new Error('Unknown campaign pact')
  const branch = campaign.chapters.find((item) => item.id === pact.encounter)
  if (!branch) throw new Error('Missing campaign branch')
  return [
    campaign.chapters[0],
    campaign.chapters[1],
    branch,
    campaign.chapters[4],
  ]
}

export const PUZZLES = CAMPAIGNS.flatMap((campaign) =>
  campaign.chapters.filter(
    (encounter) => encounter.objective.kind !== 'checkmate',
  ),
)
