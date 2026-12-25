// WizBattle among people (wizbattle/t-008): who has opened which match, who is
// in it, and the matches themselves, which run here and nowhere else. A page
// sends what its buttons ask for; where anybody is, who was hit and what is
// offered to whom is worked out here by the same rules a match against bots
// has. Somebody whose line drops has a bot carry on in their body and gets it
// back when they return. Transport, sign-in and room access belong to the
// caller (live-games.ts), so all of it is testable without a socket or a clock.
import { randomBytes, randomUUID } from 'node:crypto'
import type { WizRoundReward, LiveHall, LiveLine } from './line'
import { NAMES } from '~/utils/wizbattle/rules/names'
import {
  DT,
  Match,
  MOST_FIGHTERS,
  REWIND,
  still,
} from '~/utils/wizbattle/rules/match'
import type { Input, WizEvent } from '~/utils/wizbattle/rules/match'
import {
  fits,
  frameOf,
  parseWizSend,
  sightOf,
} from '~/utils/wizbattle/rules/wire'
import type {
  Device,
  Sight,
  TableCard,
  TableSetup,
  TableView,
  WizRefusal,
  WizSend,
  WizTell,
} from '~/utils/wizbattle/rules/wire'

/** One page's line; the transport is the same for every game (live-games.ts). */
export type WizLine = LiveLine
/** Matches open at once, in one room and on this machine. */
export const MOST_TABLES = 4
/** Bytes a page may be behind before it is left out until it has caught up. */
export const WIZ_BACKLOG = 48 * 1024
/** How long a bot keeps somebody's place. */
export const AWAY_MS = 90_000
/** Messages a second from one page. */
const RATE = 150
/** Steps between two pictures; steps an empty line is waited for before a body just stands there; most inputs kept. */
const EVERY = 2,
  PATIENT = 15,
  MOST_QUEUED = 45
/** What nobody misses in a picture that comes late. */
const FLEETING = new Set<WizEvent['type']>([
  'shot',
  'bounce',
  'splat',
  'hit',
  'plates',
  'guard',
  'chain',
  'jump',
  'armed',
])

type Person = {
  id: number
  key: string
  actorId: number
  name: string
  coat: number
  device: Device
  line?: WizLine
  awaySince: number
  /** Their body in the match, once there is one. */
  fighter: number
  queue: Input[]
  ack: number
  dry: number
  owed: number
  pick: number | null
  /** They have every picture so far, and the next can lean on them. */
  level: boolean
}
type Table = {
  id: string
  roomId: string
  setup: TableSetup
  people: Person[]
  gone: { key: string; actorId: number; fighter: number }[]
  host: number
  nextId: number
  match?: Match
  phase: TableView['phase']
  clock: number
  sight: Sight | null
  sentAt: number
  events: [number, WizEvent][]
  rewardMatch?: string
  activeSteps: Map<number, number>
  rewardHumans: Set<number>
  rewardBots: Set<number>
  completedRounds: Map<number, number>
  foughtWins: Map<number, number>
}
type Seat = {
  line: WizLine
  table?: Table
  person?: Person
  budget: number
  at: number
  told: string
}

export class WizHall implements LiveHall {
  private readonly seats = new Map<WizLine, Seat>()
  private readonly tables: Table[] = []
  private readonly now: () => number
  private readonly seed: () => number
  /** Told whenever the open matches of a room have changed. */
  onChange: (roomId: string, tables: TableCard[]) => void = () => {}
  onRoundReward?: (reward: WizRoundReward) => void
  constructor(
    now: () => number = () => performance.now(),
    seed: () => number = () => randomBytes(4).readUInt32BE() >>> 1,
  ) {
    this.now = now
    this.seed = seed
  }

  /** Whether anything needs `advance`. */
  get busy() {
    return this.tables.length > 0
  }
  cards(roomId: string): TableCard[] {
    return this.tables
      .filter((t) => t.roomId === roomId)
      .map((t) => ({
        id: t.id,
        host: t.people.find((p) => p.id === t.host)?.name ?? '',
        people: t.people.filter((p) => p.line).length,
        bots: t.setup.bots,
        target: t.setup.target,
        phase: t.phase,
        round: t.match?.state.round ?? 0,
        full: t.people.length >= MOST_FIGHTERS,
        open: t.setup.open,
      }))
  }

  // --- Who is here ------------------------------------------------------------------
  /** A page that is signed in and may be in its room. If it was in a match a moment ago, it still is. */
  enter(line: WizLine) {
    for (const other of [...this.seats.values()])
      if (other.line.key === line.key && other.line.actorId === line.actorId) {
        this.leave(other.line)
        other.line.close()
      }
    const seat: Seat = { line, budget: RATE, at: this.now(), told: '' }
    this.seats.set(line, seat)
    const table = this.tables.find(
        (t) =>
          t.roomId === line.roomId &&
          t.people.some(
            (p) => p.key === line.key && p.actorId === line.actorId && !p.line,
          ),
      ),
      person = table?.people.find(
        (p) => p.key === line.key && p.actorId === line.actorId,
      )
    if (table && person) {
      person.line = line
      person.name = this.nameFor(table, line.name, person)
      this.forget(person)
      seat.table = table
      seat.person = person
      table.match?.handOver(person.fighter, 'human')
      if (!table.people.find((p) => p.id === table.host)?.line)
        table.host = person.id
      this.tell(table)
      if (table.match) this.begin(table, person)
    }
    this.advertise(line.roomId, seat)
  }
  /** The line is gone; their place is kept for a while. */
  leave(line: WizLine) {
    const seat = this.seats.get(line)
    if (!seat) return
    this.seats.delete(line)
    const { table, person } = seat
    if (!table || !person || person.line !== line) return
    person.line = undefined
    person.awaySince = this.now()
    this.forget(person)
    // Nobody waits for them before a match has begun, or once it is over.
    if (table.phase !== 'match') this.remove(table, person)
    else {
      table.match?.handOver(person.fighter, 'bot')
      this.passOn(table)
      this.tell(table)
    }
    this.advertise(table.roomId)
  }
  /** The account may not be here any more: out at once, and no bot stands in. */
  deny(line: WizLine) {
    const seat = this.seats.get(line)
    if (seat?.table && seat.person) this.remove(seat.table, seat.person)
    this.seats.delete(line)
    line.close()
  }
  private forget(person: Person) {
    person.queue = []
    person.ack = person.owed = 0
    person.dry = PATIENT
    person.pick = null
    person.level = false
  }
  private nameFor(table: Table, name: string, not?: Person) {
    const taken = new Set(
        table.people.filter((p) => p !== not).map((p) => p.name),
      ),
      plain = name.trim().slice(0, 20) || 'Contestant'
    for (let n = 1; ; n++) {
      const tried = n > 1 ? plain + ' ' + n : plain
      if (!taken.has(tried)) return tried
    }
  }
  /** Nobody looks like anybody else, as far as there are coats. */
  private coatFor(table: Table, coat: number, not?: Person) {
    const worn = new Set(
      table.people.filter((p) => p !== not).map((p) => p.coat),
    )
    for (let i = 0; i < 8; i++)
      if (!worn.has((coat + i) % 8)) return (coat + i) % 8
    return coat
  }
  private passOn(table: Table) {
    if (table.people.find((p) => p.id === table.host)?.line) return
    const next = table.people.find((p) => p.line)
    if (next) table.host = next.id
  }
  private remove(table: Table, person: Person) {
    table.people = table.people.filter((p) => p !== person)
    if (table.match && table.phase === 'match') {
      table.match.leave(person.fighter)
      table.gone.push({
        key: person.key,
        actorId: person.actorId,
        fighter: person.fighter,
      })
    }
    const seat = person.line && this.seats.get(person.line)
    if (seat) {
      seat.table = seat.person = undefined
      this.say(seat, { type: 'table', table: null })
    }
    // A match with nobody left to see it is nobody's.
    if (!table.people.length) this.tables.splice(this.tables.indexOf(table), 1)
    else {
      this.passOn(table)
      this.tell(table)
    }
    this.advertise(table.roomId)
  }

  // --- What is said -------------------------------------------------------------------
  private say(seat: Seat, message: WizTell) {
    seat.line.send(JSON.stringify(message))
  }
  private refuse(seat: Seat, why: WizRefusal) {
    this.say(seat, { type: 'no', why })
  }
  private advertise(roomId: string, only?: Seat) {
    const tables = this.cards(roomId),
      text = JSON.stringify({ type: 'hall', tables } satisfies WizTell)
    for (const seat of only ? [only] : this.seats.values())
      if (seat.line.roomId === roomId && seat.told !== text) {
        seat.told = text
        seat.line.send(text)
      }
    if (!only) this.onChange(roomId, tables)
  }
  private tell(table: Table) {
    const people = table.people.map((p) => ({
      id: p.id,
      name: p.name,
      coat: p.coat,
      here: !!p.line,
      device: p.device,
    }))
    for (const p of table.people) {
      const seat = p.line && this.seats.get(p.line)
      if (seat)
        this.say(seat, {
          type: 'table',
          table: {
            id: table.id,
            host: table.host,
            you: p.id,
            setup: table.setup,
            phase: table.phase,
            people,
          },
        })
    }
  }
  private begin(table: Table, person: Person) {
    const seat = person.line && this.seats.get(person.line),
      { state } = table.match!
    person.level = false
    if (seat)
      this.say(seat, {
        type: 'match',
        me: person.fighter,
        arena: state.arena,
        target: state.target,
        patience: state.patience,
      })
  }

  /** One message from a page; throws on one that is not of the protocol, or on a flood. */
  receive(line: WizLine, text: string) {
    const seat = this.seats.get(line)
    if (!seat) throw Error('Not here')
    const now = this.now()
    seat.budget =
      Math.min(RATE, seat.budget + ((now - seat.at) / 1000) * RATE) - 1
    seat.at = now
    if (seat.budget < 0) throw Error('Too many messages')
    this.act(seat, parseWizSend(JSON.parse(text)))
  }
  private act(seat: Seat, message: WizSend) {
    const { table, person } = seat
    if (message.type === 'open' || message.type === 'join') {
      if (table) return
      if (message.type === 'join') {
        const found = this.tables.find(
          (t) => t.id === message.table && t.roomId === seat.line.roomId,
        )
        if (!found) {
          this.refuse(seat, 'gone')
          return
        }
        if (
          found.people.length >= MOST_FIGHTERS ||
          (found.match?.state.fighters.length ?? 0) >= 40
        ) {
          this.refuse(seat, 'full')
          return
        }
        if (!fits(found.setup.open, message.device)) {
          this.refuse(
            seat,
            found.setup.open === 'headset' ? 'headset-only' : 'screen-only',
          )
          return
        }
        this.sit(seat, found, message.coat, message.device)
        return
      }
      if (
        this.tables.filter((t) => t.roomId === seat.line.roomId).length >=
          MOST_TABLES ||
        this.tables.length >= MOST_TABLES * 2
      ) {
        this.refuse(seat, 'busy')
        return
      }
      const opened: Table = {
        id: Array.from(
          randomBytes(8),
          (b) => 'abcdefghijklmnopqrstuvwxyz234567'[b % 32],
        ).join(''),
        roomId: seat.line.roomId,
        setup: fits(message.setup.open, message.device)
          ? message.setup
          : { ...message.setup, open: 'any' },
        people: [],
        gone: [],
        host: 1,
        nextId: 1,
        phase: 'lobby',
        clock: 0,
        sight: null,
        sentAt: 0,
        events: [],
        activeSteps: new Map(),
        rewardHumans: new Set(),
        rewardBots: new Set(),
        completedRounds: new Map(),
        foughtWins: new Map(),
      }
      this.tables.push(opened)
      this.sit(seat, opened, message.coat, message.device)
      return
    }
    if (!table || !person) return
    const host = person.id === table.host
    switch (message.type) {
      case 'leave':
        this.remove(table, person)
        return
      case 'coat':
        if (table.phase !== 'match') {
          person.coat = this.coatFor(table, message.coat, person)
          this.tell(table)
        }
        return
      case 'set':
        if (!host) {
          this.refuse(seat, 'host-only')
          return
        }
        if (table.phase === 'match') return
        // Nobody shuts themselves out. Anybody else it is not for any more is told why.
        if (!fits(message.setup.open, person.device)) {
          this.refuse(
            seat,
            message.setup.open === 'headset' ? 'headset-only' : 'screen-only',
          )
          return
        }
        table.setup = message.setup
        for (const p of [...table.people]) this.fitted(table, p)
        this.tell(table)
        this.advertise(table.roomId)
        return
      case 'device':
        if (person.device !== message.device) {
          person.device = message.device
          if (this.fitted(table, person)) this.tell(table)
        }
        return
      case 'start':
        if (!host) {
          this.refuse(seat, 'host-only')
          return
        }
        if (table.phase !== 'match') this.start(seat, table)
        return
      case 'end':
        if (!host) {
          this.refuse(seat, 'host-only')
          return
        }
        if (table.phase === 'match') table.match!.finish()
        return
      case 'pick': {
        // Only for the round it was meant for: one that comes twice, or late, chooses nothing.
        const f = table.match?.fighter(person.fighter)
        if (f?.offer.length && message.round === table.match!.state.round)
          person.pick ??= message.choice
        return
      }
      case 'in': {
        const f = table.match?.fighter(person.fighter)
        if (
          !f?.alive ||
          table.phase !== 'match' ||
          message.round !== table.match!.state.round
        )
          return
        const first = message.seq - message.steps.length + 1,
          had = person.ack + person.queue.length
        message.steps.forEach((step, i) => {
          const n = first + i
          // A step counts once, and in its turn.
          if (n <= had) return
          person.queue.push({
            ...step,
            n,
            late: message.view - (message.steps.length - 1 - i),
          })
        })
        // A page counts on through the whole match, so the first after a gap says where it is.
        if (first > had + 1 && person.queue.length)
          person.ack = person.queue[0]!.n! - 1
        if (person.queue.length > MOST_QUEUED)
          person.ack = person.queue
            .splice(0, person.queue.length - MOST_QUEUED)
            .at(-1)!.n!
      }
    }
  }
  /** Whether a match is still open to what somebody plays on. If not, they are out of it. */
  private fitted(table: Table, person: Person) {
    const { open } = table.setup
    if (fits(open, person.device)) return true
    const seat = person.line && this.seats.get(person.line)
    this.remove(table, person)
    if (seat)
      this.refuse(seat, open === 'headset' ? 'headset-only' : 'screen-only')
    return false
  }
  private sit(seat: Seat, table: Table, coat: number, device: Device) {
    const { line } = seat,
      person: Person = {
        id: table.nextId++,
        key: line.key,
        actorId: line.actorId,
        name: '',
        coat: 0,
        device,
        line,
        awaySince: 0,
        fighter: -1,
        queue: [],
        ack: 0,
        dry: PATIENT,
        owed: 0,
        pick: null,
        level: false,
      }
    person.name = this.nameFor(table, line.name)
    person.coat = this.coatFor(table, coat)
    table.people.push(person)
    seat.table = table
    seat.person = person
    if (table.people.length === 1) table.host = person.id
    if (table.match && table.phase === 'match') this.admit(table, person)
    this.tell(table)
    if (table.match && table.phase === 'match') this.begin(table, person)
    this.advertise(table.roomId)
  }
  /** Somebody comes to a match under way: back into the body they left, or a new one, for which a bot gives up its place if there is none. */
  private admit(table: Table, person: Person) {
    const match = table.match!,
      here = () => match.state.fighters.filter((f) => f.here),
      old = table.gone.findIndex(
        (g) => g.key === person.key && g.actorId === person.actorId,
      )
    if (here().length >= MOST_FIGHTERS) {
      const mine = new Set(table.people.map((p) => p.fighter)),
        bot = here()
          .filter((f) => f.kind === 'bot' && !mine.has(f.id))
          .sort((a, b) => a.score - b.score)[0]
      if (bot) match.leave(bot.id)
    }
    if (old >= 0) {
      const [{ fighter }] = table.gone.splice(old, 1) as [Table['gone'][0]]
      if (match.comeBack(fighter)) {
        match.handOver(fighter, 'human')
        person.fighter = fighter
        person.coat = match.fighter(fighter)!.coat
        return
      }
    }
    person.fighter = match.join(
      person.name,
      'human',
      'normal',
      person.coat,
      true,
    ).id
  }
  private start(seat: Seat, table: Table) {
    const people = table.people.filter((p) => p.line),
      bots = Math.min(table.setup.bots, MOST_FIGHTERS - people.length)
    if (people.length + bots < 2) {
      this.refuse(seat, 'lonely')
      return
    }
    const worn = new Set(people.map((p) => p.coat)),
      spare = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => !worn.has(c)),
      first = this.seed() % NAMES.length
    table.match = new Match({
      seed: this.seed(),
      arena: 'undergloop',
      target: table.setup.target,
      countdown: 3.2,
      patience: table.setup.patience,
      distant: true,
      fighters: [
        ...people.map((p) => ({
          name: p.name,
          kind: 'human' as const,
          coat: p.coat,
        })),
        ...Array.from({ length: bots }, (_, i) => ({
          name: NAMES[(first + i * 5) % NAMES.length]!,
          kind: 'bot' as const,
          skill: table.setup.skill,
          coat: spare[i]!,
        })),
      ],
    })
    table.rewardMatch = this.onRoundReward ? randomUUID() : undefined
    table.activeSteps.clear()
    table.completedRounds.clear()
    table.foughtWins.clear()
    table.rewardHumans = new Set(people.map((p) => p.actorId))
    table.rewardBots = new Set(
      table.match.state.fighters
        .filter((f) => f.kind === 'bot' && f.skill !== 'easy')
        .map((f) => f.id),
    )
    table.phase = 'match'
    table.clock = 0
    table.sight = null
    table.sentAt = -EVERY
    table.events = []
    table.gone = []
    people.forEach((p, i) => {
      this.forget(p)
      p.fighter = table.match!.state.fighters[i]!.id
    })
    this.tell(table)
    for (const p of people) this.begin(table, p)
    this.advertise(table.roomId)
  }

  // --- The matches ----------------------------------------------------------------------
  /** Everything that has been going on for this many milliseconds. */
  advance(ms: number) {
    const now = this.now()
    for (const table of [...this.tables]) {
      for (const person of [...table.people])
        if (!person.line && now - person.awaySince >= AWAY_MS)
          this.remove(table, person)
      if (
        table.phase !== 'match' ||
        !this.tables.includes(table) ||
        !table.people.some((p) => p.line)
      )
        continue
      const match = table.match!,
        pace = this.paceOf(table),
        round = match.state.round
      table.clock += (ms / 1000) * pace
      // A machine that was busy with something else does not make up for a whole second of it.
      if (table.clock > 0.3 * pace) table.clock = 0.3 * pace
      while (table.clock >= DT && match.state.phase !== 'over') {
        table.clock -= DT
        this.step(table)
      }
      if (match.state.phase === 'over') {
        // What ended it may have been said between two steps.
        for (const event of match.step(new Map()))
          table.events.push([match.state.tick, event])
        this.show(table, pace)
        table.phase = 'over'
        for (const person of [...table.people])
          if (!person.line) this.remove(table, person)
        this.tell(table)
        this.advertise(table.roomId)
      } else {
        if (match.state.tick - table.sentAt >= EVERY * pace)
          this.show(table, pace)
        if (match.state.round !== round) this.advertise(table.roomId)
      }
    }
  }
  /** Quicker once no person has anything left to do in a round. */
  private paceOf({ match }: Table) {
    const { state } = match!
    return state.phase === 'live' &&
      !state.fighters.some(
        (f) => f.here && f.kind === 'human' && (f.alive || f.offer.length),
      )
      ? 2.5
      : 1
  }
  private step(table: Table) {
    const match = table.match!,
      { state } = match,
      inputs = new Map<number, Input | Input[]>(),
      round = state.round
    for (const p of table.people) {
      const f = match.fighter(p.fighter)
      if (!f || f.kind !== 'human') continue
      if (!f.alive) {
        p.queue = []
        if (p.pick !== null && f.offer.length)
          inputs.set(f.id, { ...still(f.yaw), pick: p.pick })
        else p.pick = null
        continue
      }
      const steps = this.take(p, f.yaw, state.tick + 1)
      inputs.set(f.id, steps)
      if (table.rewardMatch && state.phase === 'live' && p.line) {
        const used = steps.filter(
          (step) =>
            step.n !== undefined &&
            (step.fire ||
              step.jump ||
              step.dash ||
              step.deploy ||
              step.tongue ||
              Math.hypot(...step.move) >= 0.2 ||
              Math.hypot(...step.nudge) >= 0.02),
        ).length
        if (used)
          table.activeSteps.set(
            p.actorId,
            (table.activeSteps.get(p.actorId) ?? 0) + used,
          )
      }
    }
    // A round awarded from leave() between ticks is not a played round.
    const beforeScores = table.rewardMatch
      ? new Map(state.fighters.map((f) => [f.id, f.score]))
      : undefined
    const events = match.step(inputs)
    for (const event of events) {
      table.events.push([state.tick, event])
      if (
        event.type === 'round' &&
        table.rewardMatch &&
        this.onRoundReward &&
        event.n <= 10000 &&
        (match.fighter(event.winner)?.score ?? 0) >
          (beforeScores?.get(event.winner) ?? 0)
      ) {
        const final =
          !!state.target &&
          state.phase === 'over' &&
          events.some(
            (item) => item.type === 'over' && item.winner === event.winner,
          )
        const completedAt = Date.now(),
          earned = new Map<number, Person>()
        for (const p of table.people) {
          if (
            !p.line?.may(p.actorId) ||
            p.actorId === 10 ||
            p.actorId < 1 ||
            (table.activeSteps.get(p.actorId) ?? 0) < 12
          )
            continue
          const previous = earned.get(p.actorId)
          if (!previous || p.fighter === event.winner) earned.set(p.actorId, p)
        }
        for (const { actorId } of earned.values())
          table.completedRounds.set(
            actorId,
            (table.completedRounds.get(actorId) ?? 0) + 1,
          )
        const qualifiedHumans = [...earned.keys()].filter(
          (id) =>
            table.rewardHumans.has(id) &&
            (table.completedRounds.get(id) ?? 0) >=
              (final ? Math.ceil(state.target / 2) : 1),
        )
        const qualifiedBots = state.fighters.filter(
          (f) => f.here && f.kind === 'bot' && table.rewardBots.has(f.id),
        ).length
        for (const p of earned.values()) {
          const wonRound = p.fighter === event.winner
          const roundWins =
            (table.foughtWins.get(p.actorId) ?? 0) + Number(wonRound)
          if (wonRound) table.foughtWins.set(p.actorId, roundWins)
          const champion = final && wonRound && roundWins === state.target
          const opponents = Math.min(
            MOST_FIGHTERS - 1,
            qualifiedBots +
              qualifiedHumans.filter((id) => id !== p.actorId).length,
          )
          this.onRoundReward({
            userId: p.actorId,
            matchId: table.rewardMatch,
            round: event.n,
            final,
            completedAt,
            wonRound,
            champion,
            opponents,
            roundWins,
          })
        }
      }
    }
    if (state.round !== round) {
      table.activeSteps.clear()
      for (const p of table.people) {
        p.queue = []
        p.dry = PATIENT
        p.owed = 0
        p.pick = null
      }
    }
    if (table.events.length > 500)
      table.events = table.events.filter(([, e]) => !FLEETING.has(e.type))
  }
  /**
   * This step's input of somebody far away. Each of theirs is acted on once and
   * in order, so their own page can know what comes of it. When none has come
   * their body waits for a moment, and makes up for that when they do, never for
   * more: nobody gets more steps than there were.
   */
  private take(p: Person, yaw: number, tick: number): Input[] {
    if (!p.queue.length) {
      if (p.dry >= PATIENT) return [still(yaw)]
      p.dry++
      p.owed = Math.min(PATIENT, p.owed + 1)
      return []
    }
    p.dry = 0
    const taken = [p.queue.shift()!]
    if (p.owed && p.queue.length > 1) {
      p.owed--
      taken.push(p.queue.shift()!)
    }
    p.ack = taken[taken.length - 1]!.n!
    return taken.map((i) => ({
      ...i,
      late: Math.max(0, Math.min(REWIND, tick - i.late!)),
    }))
  }
  private show(table: Table, pace: number) {
    const { tick } = table.match!.state,
      sight = sightOf(table.match!, { pace })
    let next = '',
      whole = ''
    for (const p of table.people) {
      if (!p.line) continue
      // Whoever cannot keep up is shown everything afresh when they can.
      if (p.line.buffered() > WIZ_BACKLOG) {
        p.level = false
        continue
      }
      const frame =
        p.level && table.sight
          ? (next ||= JSON.stringify(
              frameOf(table.sight, sight, tick, table.events),
            ))
          : (whole ||= JSON.stringify(frameOf(null, sight, tick, [])))
      p.level = true
      const f = table.match!.fighter(p.fighter),
        body = f?.alive ? [...f.at, ...f.velocity] : []
      p.line.send(
        `{"type":"see","ack":${p.ack},"spare":${p.queue.length},"body":${JSON.stringify(body)},"frame":${frame}}`,
      )
    }
    table.sight = sight
    table.sentAt = tick
    table.events = []
  }
  shutdown() {
    for (const seat of [...this.seats.values()]) seat.line.close()
    this.seats.clear()
    this.tables.length = 0
  }
}
