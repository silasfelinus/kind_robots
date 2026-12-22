import {
  applyChallengeTurn,
  challengeHint,
  challengeTurns,
  startCardPuzzle,
} from './challengePlay'
import type { VariantTurn } from './variantTurns'
import { squareName } from '../chessweeper/chessEngine'

export type TutorialLesson = {
  id: string
  title: string
  explanation: string
  art: string
  question: string
  choices: readonly [string, string, string]
  answer: 0 | 1 | 2
  feedback: string
}

export const TUTORIAL_LESSONS: readonly TutorialLesson[] = [
  {
    id: 'turn',
    title: 'A little chaos, then chess',
    explanation:
      'Cards bend the rules, but your king still needs protection. Play a legal card before moving a piece, or make an ordinary chess move.',
    art: '/images/checkmate-chaos/mode-constructed.webp',
    question: 'When do you move your chess piece?',
    choices: [
      'Instead of every card',
      'After the optional card',
      'Only when your hand is empty',
    ],
    answer: 1,
    feedback:
      'A card is part of a turn, not a replacement for your chess move.',
  },
  {
    id: 'constructed',
    title: 'Construct your own chaos',
    explanation:
      'Constructed uses private decks and three-card hands. Build within the point budget, or try a starter deck. You can play one card, discard instead, or keep your cards; then move. Your hand refills after the turn.',
    art: '/images/checkmate-chaos/mode-constructed.webp',
    question: 'Who can see the cards in your hand?',
    choices: ['Only you', 'Both players', 'Only your opponent'],
    answer: 0,
    feedback:
      'Your cards are private. Played effects and the board are public.',
  },
  {
    id: 'shared',
    title: 'The shared shelf',
    explanation:
      'Shared uses three public cards instead of private decks. Each player can use one before a move; only the used slot is replaced. Cards left on the shelf are available to your opponent.',
    art: '/images/checkmate-chaos/shared-mode.webp',
    question: 'You play the middle card. What happens to the other two?',
    choices: [
      'They are discarded',
      'They become yours',
      'They remain available',
    ],
    answer: 2,
    feedback: 'Think about the opportunities you leave behind.',
  },
  {
    id: 'effects',
    title: 'Rules that stick',
    explanation:
      'Instant cards change the board once. Temporary and continuous cards stay in play beside your powers, and there is no limit to how many you hold. Copies of one effect add together when a longer reach would help.',
    art: '/images/checkmate-chaos/encounters/royal-shelter.webp',
    question: 'You already have five effects in play. Can you add another?',
    choices: [
      'Only by giving one up',
      'Yes, they all pile up',
      'No, five is the limit',
    ],
    answer: 1,
    feedback:
      'Pile them up. A card that retires an effect is how your opponent fights back.',
  },
  {
    id: 'chaos-clock',
    title: 'Every third move, a new power',
    explanation:
      'In every card battle, a power lands after each third move, counting both players. The first goes to White, the next to Black, and they keep taking turns. Powers stay for the whole battle and stack: a second copy makes the first one stronger. A glowing piece carries powers, and its number counts them. Tap a piece or a medal to read them.',
    art: '/images/checkmate-chaos/encounters/royal-shelter.webp',
    question: 'White just got a power. Who gets the next one?',
    choices: ['White again', 'Whoever captures first', 'Black'],
    answer: 2,
    feedback: 'Powers trade sides, so watch the counter and plan around it.',
  },
  {
    id: 'local',
    title: 'Pass the device',
    explanation:
      'Local pass-and-play is for two people sharing one screen. After a private-hand turn, the handoff screen hides the hand until the next player takes control. CPU practice needs no second person.',
    art: '/images/checkmate-chaos/mode-classic.webp',
    question: 'When should the next player reveal their hand?',
    choices: [
      'Before the other player moves',
      'After taking the device',
      'While the other player is choosing cards',
    ],
    answer: 1,
    feedback: 'Use the handoff to protect both players’ private information.',
  },
  {
    id: 'online',
    title: 'Friends near and far',
    explanation:
      'Invite a friend to a private online match. Play together live or return later for asynchronous turns. Both see the authoritative board, and each can resume a saved match. A connection interruption does not grant another move.',
    art: '/images/checkmate-chaos/mode-960.webp',
    question: 'What should you do if your connection drops?',
    choices: [
      'Create a replacement match',
      'Assume you get a free move',
      'Reconnect and check the match',
    ],
    answer: 2,
    feedback: 'The server remembers committed turns and rejects duplicates.',
  },
  {
    id: 'draft',
    title: 'Draft a deck on the fly',
    explanation:
      'Optional draft lets you choose cards from offered selections before the battle. Constructed also supports saved or starter decks. Draft choices must leave enough budget to finish a legal deck.',
    art: '/images/checkmate-chaos/mode-constructed.webp',
    question: 'Do you need to draft every time?',
    choices: [
      'No, a saved or starter deck works too',
      'Yes, even in Classic chess',
      'Yes, even in Shared',
    ],
    answer: 0,
    feedback: 'Choose the setup that suits your match.',
  },
]

export function tutorialPractice() {
  const state = startCardPuzzle('sugar-glass-shapeshifter')
  const winning = challengeHint(state)
  if (!winning) throw Error('Missing tutorial solution')
  const alternatives: VariantTurn[] = []
  for (const turn of challengeTurns(state)) {
    if (turn.card) continue
    if (applyChallengeTurn(state, turn).result?.outcome !== 'failure') continue
    alternatives.push(turn)
    if (alternatives.length === 2) break
  }
  if (alternatives.length !== 2) throw Error('Missing tutorial alternatives')
  return { state, choices: [alternatives[0]!, winning, alternatives[1]!] }
}

export function tutorialTurnLabel(turn: VariantTurn) {
  const move = squareName(turn.move.from) + ' → ' + squareName(turn.move.to)
  return turn.card ? 'Play Change of Plans, then ' + move : 'Move ' + move
}
