// Turns events into sentences and nights into a short account of who earned
// what. Used by the page, by screen readers and by anything without a screen.
import { cardOf, INGREDIENT_NAME } from './cards'
import type { BogEvent, Ingredient } from './types'

export interface Teller {
  names: readonly string[]
  you: number
}

export type Tone = 'plain' | 'good' | 'bad' | 'loud'

export interface Line {
  text: string
  tone: Tone
  seat: number | null
}

const count = (amount: number, one: string, many = `${one}s`) =>
  `${amount} ${amount === 1 ? one : many}`

function article(kind: Ingredient): string {
  return kind === 'bogweed' ? 'some bogweed' : `a ${INGREDIENT_NAME[kind][0]}`
}

export function tell(event: BogEvent, teller: Teller): Line | null {
  const isYou = (seat: number) => seat === teller.you
  const who = (seat: number) =>
    isYou(seat) ? 'You' : (teller.names[seat] ?? 'A witch')
  const whom = (seat: number) =>
    isYou(seat) ? 'you' : (teller.names[seat] ?? 'a witch')
  const verb = (seat: number, you: string, they: string) =>
    isYou(seat) ? you : they
  const line = (
    text: string,
    seat: number | null = null,
    tone: Tone = 'plain',
  ): Line => ({ text, seat, tone })
  switch (event.type) {
    case 'night':
      return line(
        `Night ${event.night}. ${who(event.lantern)} ${verb(event.lantern, 'hold', 'holds')} the lantern and ${verb(event.lantern, 'forage', 'forages')} first.`,
        event.lantern,
      )
    case 'pity':
      return line(
        `The bog pities ${whom(event.seat)}: ${count(event.count, 'wisp')} to start the night.`,
        event.seat,
        'good',
      )
    case 'reshuffle':
      return line('The bog swallows the discard pile and starts afresh.')
    case 'draw':
      return event.card === 'curse'
        ? null
        : line(
            `${who(event.seat)} ${verb(event.seat, 'pull', 'pulls')} up ${article(event.card)}.`,
            event.seat,
          )
    case 'curse':
      return line(
        `${who(event.seat)} ${verb(event.seat, 'wake', 'wakes')} a curse. That makes ${event.curses}.`,
        event.seat,
        'bad',
      )
    case 'extra':
      return event.card === 'curse'
        ? null
        : line(
            `${cardOf(event.familiar).name} brings ${whom(event.seat)} ${article(event.card)}.`,
            event.seat,
            'good',
          )
    case 'lost':
      return line(
        `${cardOf(event.hex).name}: ${who(event.seat)} ${verb(event.seat, 'lose', 'loses')} ${event.cards
          .map((card) => (card === 'curse' ? 'a curse' : article(card)))
          .join(' and ')}.`,
        event.seat,
        'bad',
      )
    case 'cursePassed':
      return line(
        event.landed
          ? `${who(event.seat)} ${verb(event.seat, 'wake', 'wakes')} a curse and it becomes somebody else’s problem: it goes to ${whom(event.target)}.`
          : `${who(event.seat)} ${verb(event.seat, 'wake', 'wakes')} a curse. It slides off into the bog.`,
        event.target,
        event.landed ? 'bad' : 'plain',
      )
    case 'peek':
      return line(
        `${who(event.seat)} ${verb(event.seat, 'ask', 'asks')} the hat what comes next.`,
        event.seat,
      )
    case 'insist':
      return line(
        `“Go on, one more.” ${who(event.seat)} ${verb(event.seat, 'have', 'has')} to draw again.`,
        event.seat,
        'bad',
      )
    case 'keep':
      return line(
        `${who(event.seat)} ${verb(event.seat, 'keep', 'keeps')} ${count(event.harvest, 'ingredient')}.`,
        event.seat,
      )
    case 'burst':
      return line(
        event.saved > 0
          ? `Bogburst! The Dramatic Opossum dies beautifully and ${who(event.seat).replace('You', 'you')} ${verb(event.seat, 'keep', 'keeps')} ${count(event.saved, 'ingredient')}.`
          : `Bogburst! ${who(event.seat)} ${verb(event.seat, 'lose', 'loses')} ${count(event.lost, 'ingredient')}.`,
        event.seat,
        'loud',
      )
    case 'claim':
      return line(
        `${who(event.seat)} ${verb(event.seat, 'claim', 'claims')} ${cardOf(event.card).name}.`,
        event.seat,
      )
    case 'pass':
      return line(
        `${who(event.seat)} ${verb(event.seat, 'are', 'is')} done at the market.`,
        event.seat,
      )
    case 'hex':
      return line(
        event.blocked
          ? `${who(event.seat)} ${verb(event.seat, 'play', 'plays')} ${cardOf(event.card).name} on ${whom(event.target)}. The goose is unmoved.`
          : `${who(event.seat)} ${verb(event.seat, 'play', 'plays')} ${cardOf(event.card).name} on ${whom(event.target)}.`,
        event.target,
        event.blocked ? 'plain' : 'bad',
      )
    case 'renown':
      return line(
        `${who(event.seat)} ${
          event.amount > 0
            ? verb(event.seat, 'gain', 'gains')
            : verb(event.seat, 'lose', 'loses')
        } ${Math.abs(event.amount)} Renown${sourceOf(event)}.`,
        event.seat,
        event.amount > 0 ? 'good' : 'bad',
      )
    case 'phase':
      if (event.phase === 'draft') return line('The market opens.')
      if (event.phase === 'bewitch')
        return line('The cauldrons come to a boil.')
      return null
    case 'over':
      return line(
        event.winners.length > 1
          ? `${event.winners.map(who).join(' and ')} share the crown.`
          : `${who(event.winners[0] ?? 0)} ${verb(event.winners[0] ?? 0, 'are', 'is')} Her Most Moist Majesty.`,
        event.winners[0] ?? null,
        'loud',
      )
  }
}

function sourceOf(event: Extract<BogEvent, { type: 'renown' }>): string {
  if (event.reason === 'stew') return ' from stew'
  if (event.reason === 'company') return ' for familiars who stayed'
  return event.card ? ` (${cardOf(event.card).name})` : ''
}

export interface NightAccount {
  seat: number
  harvest: number | null
  burst: boolean
  gained: number
  total: number
  lines: { label: string; amount: number }[]
  claimed: string[]
  hexed: { by: number; card: string; blocked: boolean } | null
}

export function accountOfNight(
  events: readonly BogEvent[],
  before: readonly number[],
): NightAccount[] {
  const accounts = before.map((renown, seat): NightAccount => ({
    seat,
    harvest: null,
    burst: false,
    gained: 0,
    total: renown,
    lines: [],
    claimed: [],
    hexed: null,
  }))
  for (const event of events) {
    if (!('seat' in event)) continue
    const account = accounts[event.seat]
    if (!account) continue
    if (event.type === 'claim') account.claimed.push(event.card)
    else if (event.type === 'hex') {
      const target = accounts[event.target]
      if (target)
        target.hexed = {
          by: event.seat,
          card: event.card,
          blocked: event.blocked,
        }
    } else if (event.type === 'keep') account.harvest = event.harvest
    else if (event.type === 'burst') account.burst = true
    else if (event.type === 'renown') {
      account.gained += event.amount
      account.total = event.total
      const label = event.card
        ? cardOf(event.card).name
        : event.reason === 'stew'
          ? 'Leftover stew'
          : 'Familiars who stayed'
      const same = account.lines.find((line) => line.label === label)
      if (same) same.amount += event.amount
      else account.lines.push({ label, amount: event.amount })
    }
  }
  return accounts
}
