/**
 * New-player tutorial (Silas, 2026-12-03 PT: "we should have a full tutorial
 * for new users"). A rigged first fight on the real Clash engine, then a
 * short tour of the other screens. Everything here is pure: the store keeps
 * the step, the board keeps the match, and this file decides what each step
 * says, what it points at and when it is finished.
 *
 * The match never pays. It is dealt here, never issued by the server, and
 * the board never reports it to the reward store.
 */
import {
  CLASH_LANES,
  applyClashCommand,
  canClashPlay,
  clashBalance,
  clashLevel,
  clashUnitAt,
  createClash,
  nextClashStrike,
  type ClashCommand,
  type ClashState,
  type ClashUnit,
} from './clash'
import { cardById, teamById, type Side, type TeamId } from './prototypes'
import type { BossMood } from './bossReactions'

export const TUTORIAL_NARRATOR = 'Auditor Prime Gilt'

interface TutorialNarration {
  mood: BossMood
  line: string
}

const narratorLines: Record<string, TutorialNarration> = {
  offer: {
    mood: 'ready',
    line: 'An introductory consultation. Free, for once.',
  },
  welcome: {
    mood: 'ready',
    line: 'Welcome to my little corner of the ledger.',
  },
  'rival-boss': { mood: 'gloat', line: 'Every account has a closing balance.' },
  'your-boss': { mood: 'hit', line: 'Mind your own solvency, apprentice.' },
  'play-card': { mood: 'ready', line: 'Put our assets to work.' },
  stats: { mood: 'ready', line: 'Numbers are sacred. Read them carefully.' },
  fresh: { mood: 'ready', line: 'Even fresh meat needs a moment.' },
  'end-turn': { mood: 'gloat', line: 'Time to collect.' },
  'rival-turn': { mood: 'hit', line: 'An unexpected expense!' },
  lanes: { mood: 'ready', line: 'The books must balance alley by alley.' },
  spell: { mood: 'gloat', line: 'A little aggressive accounting.' },
  trade: { mood: 'gloat', line: 'Present the invoice.' },
  'trade-watch': { mood: 'hit', line: 'Ouch. That goes in the loss column.' },
  wounds: { mood: 'beaten', line: 'The city offers no refunds on bruises.' },
  level: { mood: 'gloat', line: 'Compound interest, but with teeth.' },
  'level-play': { mood: 'gloat', line: 'Our investment has matured.' },
  'boss-hit': { mood: 'gloat', line: 'An unsecured debt! Collect it.' },
  'boss-watch': { mood: 'gloat', line: 'Beautiful. Direct to the debtor.' },
  finish: { mood: 'gloat', line: 'Close the account.' },
  win: { mood: 'gloat', line: 'Excellent work. Not bad for an unpaid intern.' },
  crew: { mood: 'ready', line: 'Loyalty is a negotiable instrument.' },
  cpu: { mood: 'ready', line: 'Practice before signing anything.' },
  collection: { mood: 'ready', line: 'Inventory is everything.' },
  deck: { mood: 'ready', line: 'Diversify your holdings.' },
  packs: { mood: 'gloat', line: 'A delicious investment opportunity.' },
  bounties: { mood: 'gloat', line: 'I do appreciate a paying client.' },
  tower: { mood: 'hit', line: 'The higher you climb, the dearer the fall.' },
  versus: { mood: 'ready', line: 'Meet the other parties to the contract.' },
  done: { mood: 'gloat', line: 'My work here is done. Make me proud.' },
}

export function tutorialNarration(id: string): TutorialNarration {
  return narratorLines[id] ?? { mood: 'ready', line: 'Back to the ledger.' }
}

export const TUTORIAL_SEED = 4535
export const TUTORIAL_PLAYER: TeamId = 'exchange'
export const TUTORIAL_RIVAL: TeamId = 'bloodfairies'
/** Ossuary Goblin: a plain fighter, no keywords at level one. */
export const TUTORIAL_FIGHTER = 'repo'
/** Summons of the Butchers: one-target damage that comes back stronger. */
export const TUTORIAL_SPELL = 'collection'
export const TUTORIAL_PLAYER_DECK = [TUTORIAL_FIGHTER, TUTORIAL_SPELL]
/** Pogo Brat blocks first; the Bloodsprite only ever stands to one side. */
export const TUTORIAL_BLOCKER = 'pogo'
export const TUTORIAL_FLANKER = 'sprite'
export const TUTORIAL_RIVAL_DECK = [TUTORIAL_BLOCKER, TUTORIAL_FLANKER]
export const TUTORIAL_PLAYER_LIFE = 20
/** A tutorial-only rival boss, low enough to finish in four rounds. */
export const TUTORIAL_RIVAL_LIFE = 6

const BALANCE = 2 as const
const fighterStats = clashBalance(cardById(TUTORIAL_FIGHTER), 1, BALANCE)
const blockerStats = clashBalance(cardById(TUTORIAL_BLOCKER), 1, BALANCE)
const spellHit = (level: number) =>
  clashBalance(cardById(TUTORIAL_SPELL), level, BALANCE).power

/** The rigged first fight: a fixed seed and a two-card hand. */
export function createTutorialClash(): ClashState {
  const s = createClash(TUTORIAL_PLAYER, TUTORIAL_RIVAL, TUTORIAL_SEED, {
    balanceVersion: BALANCE,
    powerVersion: 2,
    decks: { player: TUTORIAL_PLAYER_DECK, enemy: TUTORIAL_RIVAL_DECK },
    bosses: { player: TUTORIAL_PLAYER_LIFE, enemy: TUTORIAL_PLAYER_LIFE },
  })
  s.bossMax = { player: TUTORIAL_PLAYER_LIFE, enemy: TUTORIAL_RIVAL_LIFE }
  s.boss = { player: TUTORIAL_PLAYER_LIFE, enemy: TUTORIAL_RIVAL_LIFE }
  return s
}

function fighterOf(s: ClashState, side: Side): ClashUnit | undefined {
  return s.units.find((u) => u.side === side && u.cardId === TUTORIAL_FIGHTER)
}
/** The alley your Goblin holds, or the middle alley before it lands. */
export function tutorialLane(s: ClashState): number {
  return fighterOf(s, 'player')?.lane ?? 2
}
function rivalUnit(s: ClashState): ClashUnit | undefined {
  return s.units.find((u) => u.side === 'enemy')
}

/**
 * The weak CPU, scripted: round one it blocks your Goblin; after that it
 * plays one fighter as far from your Goblin as it can, then sends its crew.
 */
export function tutorialRivalCommand(s: ClashState): ClashCommand | null {
  if (s.victor || s.active !== 'enemy' || s.phase !== 'play') return null
  if (s.plays.enemy === 0) {
    const order =
      s.round === 1
        ? [TUTORIAL_BLOCKER]
        : s.round === 2
          ? [TUTORIAL_FLANKER, TUTORIAL_BLOCKER]
          : [TUTORIAL_BLOCKER, TUTORIAL_FLANKER]
    const goblin = tutorialLane(s)
    const lanes =
      s.round === 1
        ? [goblin]
        : Array.from({ length: CLASH_LANES }, (_, lane) => lane)
            .filter((lane) => lane !== goblin && !clashUnitAt(s, 'enemy', lane))
            .sort(
              (a, b) => Math.abs(b - goblin) - Math.abs(a - goblin) || a - b,
            )
    for (const card of order)
      for (const lane of lanes)
        if (canClashPlay(s, 'enemy', card, lane))
          return { t: 'play', side: 'enemy', card, lane }
  }
  return { t: 'pass', side: 'enemy' }
}

export type TutorialMode = 'read' | 'act' | 'watch'
export interface TutorialBattleStep {
  id: string
  title: string
  body: string
  /** read: NEXT, and the board holds. act: do it. watch: the board plays on. */
  mode: TutorialMode
  /** A selector inside the Slime City shell; none means a centered card. */
  target?: (s: ClashState) => string | null
  /** Other controls the move needs; the coach card stays off them too. */
  keep?: (s: ClashState) => string[]
  done?: (s: ClashState) => boolean
  /** The one card play this step accepts, if any. */
  play?: (s: ClashState, card: string, side: Side, lane: number) => boolean
  /** This step accepts FIGHT. */
  fight?: boolean
}

const slot = (side: Side, lane: number) =>
  `[data-testid="clash-${side}-${lane}"]`
const handCard = (id: string) => `.cxh-slot[data-id="${id}"] .cxh-card`
const playerTurn = (s: ClashState, round: number) =>
  !s.victor && s.round >= round && s.active === 'player' && s.phase === 'play'
const fighterName = cardById(TUTORIAL_FIGHTER).name
const spellName = cardById(TUTORIAL_SPELL).name
const blockerName = cardById(TUTORIAL_BLOCKER).name
const flankerName = cardById(TUTORIAL_FLANKER).name
const rivalCrew = teamById(TUTORIAL_RIVAL).name
const playerCrew = teamById(TUTORIAL_PLAYER).name
const spellAt = (s: ClashState, card: string, side: Side, lane: number) =>
  card === TUTORIAL_SPELL && side === 'enemy' && !!clashUnitAt(s, side, lane)

export const TUTORIAL_BATTLE: TutorialBattleStep[] = [
  {
    id: 'welcome',
    mode: 'read',
    title: 'WELCOME TO THE GUTTER',
    body:
      'Five alleys. Two bosses. One rule: knock their boss flat. ' +
      'You run with ' +
      playerCrew +
      ' tonight. The ' +
      rivalCrew +
      ' are soft. Practice on them.',
  },
  {
    id: 'rival-boss',
    mode: 'read',
    title: 'THAT BOSS IS THE TARGET',
    body:
      'Rival boss life sits here. Drop it from ' +
      TUTORIAL_RIVAL_LIFE +
      ' to 0 and the street is yours.',
    target: () => '[data-testid="clash-boss-enemy"]',
  },
  {
    id: 'your-boss',
    mode: 'read',
    title: 'THAT ONE IS YOU',
    body: 'Your boss. Same deal in reverse. Hit 0 and you lose.',
    target: () => '[data-testid="clash-boss-player"]',
  },
  {
    id: 'play-card',
    mode: 'act',
    title: 'PLAY A CARD',
    body:
      'This is your hand. Drag ' +
      fighterName +
      ' onto any alley in your row, the bottom one. Or tap the card, then tap an alley.',
    target: () => handCard(TUTORIAL_FIGHTER),
    keep: () => ['.clash-row.is-player'],
    play: (_s, card, side) => card === TUTORIAL_FIGHTER && side === 'player',
    done: (s) => !!fighterOf(s, 'player'),
  },
  {
    id: 'stats',
    mode: 'read',
    title: 'ATTACK AND LIFE',
    body:
      '⚔ ' +
      fighterStats.attack +
      ' is attack: the damage it deals. ♥ ' +
      fighterStats.hp +
      ' is life: hit 0 and it drops.',
    target: (s) => slot('player', tutorialLane(s)),
  },
  {
    id: 'fresh',
    mode: 'read',
    title: 'NEW BLOOD WAITS',
    body: 'A fighter that just landed can block, but it cannot swing until your next turn. The opening turn only gets one card. After that you get two.',
    target: (s) => slot('player', tutorialLane(s)),
  },
  {
    id: 'end-turn',
    mode: 'act',
    title: 'END YOUR TURN',
    body: 'Done playing? Hit FIGHT. Your crew swings, then the rival moves.',
    target: () => '[data-testid="clash-pass"]',
    fight: true,
    done: (s) => s.round > 1 || s.active === 'enemy',
  },
  {
    id: 'rival-turn',
    mode: 'watch',
    title: 'RIVAL MOVE',
    body: 'Their turn. Watch where they drop a fighter.',
    target: () => '.clash-row.is-enemy',
    done: (s) => playerTurn(s, 2),
  },
  {
    id: 'lanes',
    mode: 'read',
    title: 'ALLEYS FIGHT STRAIGHT ACROSS',
    body:
      'A ' +
      blockerName +
      ' moved in across from your Goblin. Every alley is its own fight. A fighter only hits what stands across from it.',
    target: (s) => slot('enemy', tutorialLane(s)),
  },
  {
    id: 'spell',
    mode: 'act',
    title: 'SOFTEN IT UP',
    body:
      'Not every card is a fighter. Drag ' +
      spellName +
      ' onto the ' +
      blockerName +
      '. It deals ' +
      spellHit(1) +
      '.',
    target: () => handCard(TUTORIAL_SPELL),
    keep: (s) => [slot('enemy', tutorialLane(s))],
    play: (s, card, side, lane) =>
      spellAt(s, card, side, lane) && lane === tutorialLane(s),
    done: (s) => clashLevel(s, 'player', TUTORIAL_SPELL) >= 2,
  },
  {
    id: 'trade',
    mode: 'act',
    title: 'SEND THEM IN',
    body:
      'Hit FIGHT. Your Goblin swings at the ' +
      blockerName +
      ' and it swings back at the same time.',
    target: () => '[data-testid="clash-pass"]',
    fight: true,
    done: (s) => s.round > 2 || s.active === 'enemy' || s.phase === 'attack',
  },
  {
    id: 'trade-watch',
    mode: 'watch',
    title: 'BLOWS TRADED',
    body: 'Both hit at once. Then the rival takes its turn.',
    target: (s) => slot('player', tutorialLane(s)),
    done: (s) => playerTurn(s, 3),
  },
  {
    id: 'wounds',
    mode: 'read',
    title: 'WOUNDS STICK',
    body:
      'The ' +
      blockerName +
      ' dropped. Your Goblin took ' +
      blockerStats.attack +
      ' back and keeps that damage. Fighters do not heal between rounds.',
    target: (s) => slot('player', tutorialLane(s)),
  },
  {
    id: 'level',
    mode: 'read',
    title: 'PLAY IT AGAIN, IT GETS MEANER',
    body:
      'See the stars? Every card you play comes back one level up, to ★★★ max. ' +
      spellName +
      ' hit for ' +
      spellHit(1) +
      '. At ★★ it hits for ' +
      spellHit(2) +
      '.',
    target: () => handCard(TUTORIAL_SPELL),
  },
  {
    id: 'level-play',
    mode: 'act',
    title: 'USE THE ★★',
    body:
      'A ' +
      flankerName +
      ' showed up down the street. Drag ' +
      spellName +
      ' onto it.',
    target: () => handCard(TUTORIAL_SPELL),
    keep: (s) => {
      const foe = rivalUnit(s)
      return foe ? [slot('enemy', foe.lane)] : []
    },
    play: spellAt,
    done: (s) => clashLevel(s, 'player', TUTORIAL_SPELL) >= 3,
  },
  {
    id: 'boss-hit',
    mode: 'act',
    title: 'EMPTY ALLEY, OPEN BOSS',
    body: 'Nobody stands across from your Goblin now. With no blocker, the hit goes straight to the rival boss. Hit FIGHT.',
    target: () => '[data-testid="clash-pass"]',
    fight: true,
    done: (s) => s.boss.enemy < TUTORIAL_RIVAL_LIFE,
  },
  {
    id: 'boss-watch',
    mode: 'watch',
    title: 'STRAIGHT TO THE FACE',
    body:
      'Your Goblin hit the boss for ' +
      fighterStats.attack +
      '. The rival takes its turn.',
    target: () => '[data-testid="clash-boss-enemy"]',
    done: (s) => playerTurn(s, 4),
  },
  {
    id: 'finish',
    mode: 'act',
    title: 'FINISH IT',
    body:
      'Rival boss is on ' +
      (TUTORIAL_RIVAL_LIFE - fighterStats.attack) +
      '. Your Goblin hits for ' +
      fighterStats.attack +
      '. Hit FIGHT and end this.',
    target: () => '[data-testid="clash-pass"]',
    fight: true,
    play: spellAt,
    done: (s) => s.victor === 'player',
  },
  {
    id: 'win',
    mode: 'read',
    title: 'BOSS DOWN. YOU WIN.',
    body: 'That is the whole fight: play cards into alleys, trade blows across, punch through empty alleys. Cards level up every time you play them. This one paid no Meat. Real fights do.',
  },
]

export interface TutorialTourStep {
  id: string
  title: string
  body: string
  /** Which screen the tour opens for this step. */
  screen: 'vs' | 'cards' | 'deck' | 'rewards' | 'tower' | 'settings'
  target?: string
}

export const TUTORIAL_TOUR: TutorialTourStep[] = [
  {
    id: 'crew',
    screen: 'vs',
    title: 'PICK A CREW',
    body: 'Six crews run this city. Each has its own fighters and one boss power. Tap a crew to ride with it.',
    target: '[data-testid="slime-vs-roster"]',
  },
  {
    id: 'cpu',
    screen: 'vs',
    title: 'FIGHT THE CPU',
    body: 'Warm up here any time. Signed in, CPU wins pay Meat.',
    target: '[data-testid="slime-vs-cpu"]',
  },
  {
    id: 'collection',
    screen: 'cards',
    title: 'YOUR COLLECTION',
    body: 'Every card you own lives in the binder. It starts on your own crew. Switch the filter to see the rest.',
    target: '[data-testid="slime-collection-gallery"]',
  },
  {
    id: 'deck',
    screen: 'deck',
    title: 'BUILD A DECK',
    body: 'A deck is exactly 20 cards. Your crew plus mercenaries, or add a second faction.',
    target: '[data-testid="slime-unified-workbench"]',
  },
  {
    id: 'packs',
    screen: 'deck',
    title: 'MEAT BUYS PACKS',
    body: 'Packs cost Meat. Every pack unlocks new cards for your decks.',
    target: '[data-testid="slime-collection-pack-shop"]',
  },
  {
    id: 'bounties',
    screen: 'rewards',
    title: 'MEAT AND BOUNTIES',
    body: 'Meat is the money. Bounties are daily and weekly jobs. Finish one, claim the Meat. Sign in to keep it.',
    target: '[data-testid="slime-progression"]',
  },
  {
    id: 'tower',
    screen: 'tower',
    title: 'THE TOWER',
    body: 'Twelve floors, one deck. Each floor hits harder. It opens after ten VS games. Lose once and the climb starts over.',
    target: '[data-testid="slime-alliance-tower"]',
  },
  {
    id: 'versus',
    screen: 'vs',
    title: 'REAL PLAYERS',
    body: 'Challenge a friend or find a player. Games run turn by turn, so take your time between moves.',
    target: '[data-testid="slime-vs-players"]',
  },
  {
    id: 'done',
    screen: 'vs',
    title: 'NOW GO MAKE A MESS',
    body: 'That is the city. Want the lesson again? It lives in Settings.',
  },
]

/** True when the current battle step is finished by this board state. */
export function tutorialStepDone(
  step: TutorialBattleStep | undefined,
  s: ClashState,
): boolean {
  return !!step && step.mode !== 'read' && !!step.done?.(s)
}

/** The tutorial board only accepts the play the current step asks for. */
export function tutorialAllowsPlay(
  step: TutorialBattleStep | undefined,
  s: ClashState,
  card: string,
  side: Side,
  lane: number,
): boolean {
  return !!step?.play?.(s, card, side, lane)
}

export function tutorialAllowsFight(
  step: TutorialBattleStep | undefined,
): boolean {
  return !!step?.fight
}

/**
 * Play the tutorial the way a player who follows every step would, with the
 * board's automatic sweep and the scripted rival. Tests use it.
 */
export function tutorialFollowAlong(): {
  state: ClashState
  steps: string[]
} {
  let s = createTutorialClash()
  const steps: string[] = []
  for (const step of TUTORIAL_BATTLE) {
    steps.push(step.id)
    if (step.mode === 'read') continue
    for (let guard = 0; !step.done?.(s) && !s.victor && guard < 80; guard++) {
      const command = nextFollowAlong(step, s)
      if (!command) break
      s = applyClashCommand(s, command)
    }
  }
  return { state: s, steps }
}
function nextFollowAlong(
  step: TutorialBattleStep,
  s: ClashState,
): ClashCommand | null {
  if (s.phase === 'attack')
    return nextClashStrike(s, s.active) >= 0
      ? { t: 'strike', side: s.active }
      : { t: 'end', side: s.active }
  if (s.active === 'enemy') return tutorialRivalCommand(s)
  for (const card of s.hands.player)
    for (const side of ['player', 'enemy'] as const)
      for (let lane = 0; lane < CLASH_LANES; lane++)
        if (
          step.play?.(s, card, side, lane) &&
          canClashPlay(s, 'player', card, lane)
        )
          return { t: 'play', side: 'player', card, lane }
  return step.fight ? { t: 'pass', side: 'player' } : null
}

/**
 * The three-step HOW TO PLAY (Silas, 2026-12-18 PT: "a large hero three or
 * so stage simplified tutorial ... a simple three step walkthrough visual
 * instructions with images"). The title screen links it; the full coached
 * fight above stays the long version.
 */
export interface QuickTutorialStep {
  id: string
  title: string
  body: string
  image: string
  alt: string
}

export const QUICK_TUTORIAL: QuickTutorialStep[] = [
  {
    id: 'play',
    title: 'PLAY TWO CARDS',
    body: 'Drag a card onto a glowing alley. Two plays a turn, then press FIGHT.',
    image: '/slime-city/tutorial/two-plays.webp',
    alt: 'Two cards from the hand dragged onto two glowing alleys, then the FIGHT button.',
  },
  {
    id: 'strike',
    title: 'FIGHTERS HIT STRAIGHT ACROSS',
    body: 'A fighter hits whoever faces it. If the alley across is empty, it hits the rival boss.',
    image: '/slime-city/tutorial/attack-toughness.webp',
    alt: 'A fighter striking the fighter facing it, and another striking the rival boss through an empty alley.',
  },
  {
    id: 'win',
    title: 'KNOCK OUT THE RIVAL BOSS',
    body: 'Both bosses start at 40. Drop theirs to 0 before they drop yours.',
    image: '/slime-city/tutorial/how-to-win.webp',
    alt: 'Three fighters hitting the rival boss down from 40 to 0 while your boss still stands.',
  },
]
