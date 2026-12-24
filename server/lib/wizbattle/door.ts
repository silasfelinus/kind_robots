// The way in to WizBattle's matches among people on the site. The matches run here, in one hall for everybody
// (wiz-hall.ts). The first message says who somebody is: with their Kind Robots session they see every open match and
// may open one; without it they are a guest, who needs a match's own link and sees only that match. Without a
// socket or a database in it, so that all of it can be tried in a test.
import type { TableCard, WizTell } from '~/utils/wizbattle/rules/wire'
import { RULES } from '~/utils/wizbattle/rules/wire'
import type { LiveLine } from './line'
import { WizHall } from './wiz-hall'

/** One visitor's socket. */
export type Caller = {
  send(text: string): void
  buffered(): number
  close(code: number, why: string): void
}
export type Member = { id: number; name: string }
/** Somebody's own session, or null when it is no good. Throws when nobody can say just now. */
export type Admit = (bearer: string) => Promise<Member | null>

type Seat = {
  line?: LiveLine
  asked: boolean
  match: string | null
  heardAt: number
}

export const EVERYWHERE = 'kind-robots'
export const GUEST = 'guest'
/** Sign-in no good, or a page from before an update: liveLink.ts knows both, and does not call again. */
export const REFUSED = 4403
export const OLD = 4409
const MOST = 64
const LONGEST = 16 * 1024
const TO_SIGN_IN = 12_000
/** Whoever says nothing for so long gives their place to somebody else. A page in a match is never this quiet. */
const QUIET = 10 * 60_000
const STEP = 8
const TABLE = /^match:([a-z2-7]{4,32})$/

const isMark = (key: unknown): key is string =>
  typeof key === 'string' && /^[a-zA-Z0-9-]{16,64}$/.test(key)

export class WizDoor {
  private readonly seats = new Map<Caller, Seat>()
  private clock: ReturnType<typeof setInterval> | undefined
  private round: ReturnType<typeof setInterval> | undefined
  private at = 0

  constructor(
    private readonly admit: Admit,
    readonly hall = new WizHall(),
    private readonly now: () => number = () => performance.now(),
  ) {}

  open(caller: Caller) {
    if (this.seats.size >= MOST) {
      caller.close(1013, 'Full')
      return
    }
    this.seats.set(caller, {
      asked: false,
      match: null,
      heardAt: this.now(),
    })
    this.wake()
  }

  async message(caller: Caller, text: string) {
    const seat = this.seats.get(caller)
    if (!seat) return
    seat.heardAt = this.now()
    try {
      if (text.length > LONGEST) throw new Error('Too long')
      if (seat.line) this.hear(seat, seat.line, text)
      else await this.enter(caller, seat, text)
    } catch {
      caller.close(1008, 'Invalid')
    }
    this.wake()
  }

  leave(caller: Caller) {
    const seat = this.seats.get(caller)
    this.seats.delete(caller)
    if (seat?.line) this.hall.leave(seat.line)
    this.rest()
  }

  private hear(seat: Seat, line: LiveLine, text: string) {
    if (seat.match) {
      const said = JSON.parse(text) as { type?: unknown; table?: unknown }
      const elsewhere =
        said.type === 'open' ||
        (said.type === 'join' && said.table !== seat.match)
      if (elsewhere) {
        line.send(JSON.stringify({ type: 'no', why: 'gone' } satisfies WizTell))
        return
      }
    }
    this.hall.receive(line, text)
  }

  private async enter(caller: Caller, seat: Seat, text: string) {
    if (seat.asked) throw new Error('Still at the door')
    seat.asked = true
    const { type, rules, room, key, bearer } = (JSON.parse(text) ??
      {}) as Record<string, unknown>
    if (
      type !== 'enter' ||
      !isMark(key) ||
      typeof bearer !== 'string' ||
      !bearer ||
      typeof room !== 'string'
    )
      throw new Error('Not a greeting')
    if (rules !== RULES) {
      caller.close(OLD, 'Load the page again')
      return
    }
    const match = TABLE.exec(room)?.[1] ?? null
    const member = await this.who(caller, bearer, match)
    if (!member || !this.seats.has(caller)) return
    const guest = bearer === GUEST
    seat.match = guest ? match : null
    const line: LiveLine = (seat.line = {
      roomId: EVERYWHERE,
      actorId: member.id,
      key,
      name: member.name,
      may: () => true,
      send: guest
        ? (said) => caller.send(onlyThe(match!, said))
        : (said) => caller.send(said),
      buffered: () => caller.buffered(),
      close: () => caller.close(1000, 'Gone'),
    })
    this.hall.enter(line)
  }

  private async who(caller: Caller, bearer: string, match: string | null) {
    if (bearer === GUEST) {
      if (match) return { id: 0, name: 'Guest' }
      caller.close(REFUSED, 'Sign in')
      return null
    }
    try {
      const member = await this.admit(bearer)
      if (!member) caller.close(REFUSED, 'Sign in again')
      return member
    } catch {
      caller.close(1013, 'Try again')
      return null
    }
  }

  private wake() {
    this.round ??= setInterval(() => this.look(), TO_SIGN_IN / 2)
    this.round.unref?.()
    if (this.clock || !this.hall.busy) return
    this.at = this.now()
    this.clock = setInterval(() => {
      const now = this.now()
      const ms = now - this.at
      this.at = now
      this.hall.advance(ms)
      this.rest()
    }, STEP)
    this.clock.unref?.()
  }
  private rest() {
    if (this.clock && !this.hall.busy) {
      clearInterval(this.clock)
      this.clock = undefined
    }
    if (this.round && !this.seats.size) {
      clearInterval(this.round)
      this.round = undefined
    }
  }
  /** Sends home whoever never signed in, and whoever has left the page open and gone. */
  look() {
    const now = this.now()
    for (const [caller, { line, heardAt }] of this.seats)
      if (now - heardAt > (line ? QUIET : TO_SIGN_IN))
        caller.close(1000, 'Quiet')
  }
}

/** A guest hears of the match they were invited to, and of no other. */
function onlyThe(match: string, said: string) {
  if (!said.startsWith('{"type":"hall"')) return said
  const { tables } = JSON.parse(said) as { tables: TableCard[] }
  return JSON.stringify({
    type: 'hall',
    tables: tables.filter((table) => table.id === match),
  } satisfies WizTell)
}
