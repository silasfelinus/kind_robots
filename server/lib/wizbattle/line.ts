// What a match among people (wiz-hall.ts) needs of the way in and of a visitor's line. The way in is door.ts.
export type LiveLine = {
  roomId: string
  actorId: number
  /** The page's own mark, the same when it calls again after its line dropped. */
  key: string
  name: string
  may(account: number): boolean
  send(text: string): void
  /** Bytes queued and not yet sent. */
  buffered(): number
  close(): void
}
export interface LiveHall {
  readonly busy: boolean
  enter(line: LiveLine): void
  leave(line: LiveLine): void
  deny(line: LiveLine): void
  receive(line: LiveLine, text: string): void
  advance(ms: number): void
  shutdown(): void
}

/** What the hall says when a round is over, to whoever pays for them. Holodeck does; nobody asks here yet. */
export type WizRoundReward = {
  userId: number
  matchId: string
  round: number
  final: boolean
  completedAt: number
  wonRound: boolean
  champion: boolean
  opponents: number
  roundWins: number
}
