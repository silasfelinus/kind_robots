// A page's line to a game that people play together on the room service
// (apps/room-service/live-games.ts). It calls again by itself when the line drops,
// under the same mark, so whoever was in the middle of something is put back into
// it. The sign-in stays in memory, goes in the first message and never in an
// address. What is said is the game's own (wizLink.ts, huntLink.ts).

/** The same for this tab until it is closed, also after loading it again. */
function mark(key: string) {
  let kept: string | null = null
  try {
    kept = sessionStorage.getItem(key)
  } catch {
    /* a private window gets a new one each time */
  }
  if (kept && /^[a-zA-Z0-9-]{16,64}$/.test(kept)) return kept
  const made = crypto.randomUUID()
  try {
    sessionStorage.setItem(key, made)
  } catch {
    /* for this visit */
  }
  return made
}
/** `out`: not signed in to a room. `off`: nobody asked. `refused`: the room does not let this account in. `old`: this page is from before an update. */
export type LinkState = 'out' | 'off' | 'calling' | 'on' | 'refused' | 'old'
export type LiveGameLine = { path: string; rules: string; key: string }

export abstract class LiveLink<Say extends { type: string }, Tell> {
  state: LinkState = 'out'
  private account: { origin: string; room: string; bearer: string } | null =
    null
  private socket: WebSocket | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private tries = 0
  private wanted = false
  private readonly game: LiveGameLine
  private readonly key: string
  constructor(game: LiveGameLine) {
    this.game = game
    this.key = mark(game.key)
  }
  /** Throws on what is not of the protocol. */
  protected abstract parse(value: unknown): Tell
  protected abstract hear(message: Tell): void
  /** Whatever this page had there, it has no more. */
  protected abstract gone(): void
  /** The line has just been opened, and nothing has been heard on it. */
  protected calls() {
    /* nothing to put away */
  }

  signIn(origin: string, room: string, bearer: string) {
    if (
      this.account?.origin === origin &&
      this.account.room === room &&
      this.account.bearer === bearer
    )
      return
    this.hangUp()
    this.account = { origin, room, bearer }
    this.state = 'off'
    if (this.wanted) this.call()
  }
  signOut() {
    this.hangUp()
    this.account = null
    this.state = 'out'
  }
  /** Somebody is where the game is, or is not any more. */
  want(on: boolean) {
    if (on === this.wanted) return
    this.wanted = on
    if (on && this.account) this.call()
    else if (!on) {
      this.say({ type: 'leave' } as Say)
      this.hangUp()
      if (this.account) this.state = 'off'
    }
  }
  /** Calls again now, after a refusal or an update. */
  again() {
    if (
      this.wanted &&
      this.account &&
      (this.state === 'refused' || this.state === 'off')
    )
      this.call()
  }
  private hangUp() {
    clearTimeout(this.timer)
    this.tries = 0
    const { socket } = this
    this.socket = null
    if (socket) {
      socket.onopen = socket.onmessage = socket.onclose = null
      socket.close(1000)
    }
    this.gone()
  }
  private call() {
    const { account } = this
    clearTimeout(this.timer)
    if (!account) return
    this.state = 'calling'
    this.calls()
    const endpoint = new URL(this.game.path, account.origin)
    endpoint.protocol = endpoint.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = (this.socket = new WebSocket(endpoint))
    socket.onopen = () =>
      socket.send(
        JSON.stringify({
          type: 'enter',
          rules: this.game.rules,
          room: account.room,
          key: this.key,
          bearer: account.bearer,
        }),
      )
    socket.onmessage = (event) => {
      if (this.socket !== socket || typeof event.data !== 'string') return
      let message: Tell
      try {
        message = this.parse(JSON.parse(event.data))
      } catch {
        socket.close()
        return
      }
      this.hear(message)
    }
    socket.onclose = (event) => {
      if (this.socket !== socket) return
      this.dropped(event.code)
    }
  }
  private dropped(code = 0) {
    this.socket = null
    // Asking again would not help.
    if (code === 4403 || code === 4409) {
      this.state = code === 4403 ? 'refused' : 'old'
      this.gone()
      return
    }
    this.state = 'calling'
    // A place is not kept for ever, and neither is the hope of getting back to it.
    if (++this.tries > 12) this.gone()
    this.timer = setTimeout(
      () => this.call(),
      Math.min(8000, 300 * 2 ** Math.min(5, this.tries - 1)),
    )
  }
  /** Let in. True when it had not been known yet. */
  protected up(): boolean {
    if (this.state === 'on') return false
    this.state = 'on'
    this.tries = 0
    return true
  }
  /** False when it could not be said just now. */
  say(message: Say): boolean {
    const { socket } = this
    if (this.state !== 'on' || socket?.readyState !== WebSocket.OPEN)
      return false
    // Nothing has got through for a good while: a line that died without a word. A browser may take minutes to say so.
    if (socket.bufferedAmount > 64 * 1024) {
      socket.close()
      this.dropped()
      return false
    }
    socket.send(JSON.stringify(message))
    return true
  }
}
