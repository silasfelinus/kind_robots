import {
  nextClashStrike,
  passClash,
  strikeClash,
  type ClashState,
} from './clash'

export type ClashForecast = 'danger' | 'advantage'
/**
 * Estimate the next sweep using the existing engine. Never use the live RNG
 * or reveal hidden traps/deck contents. Different synthetic seeds suppress
 * markers when the sampled outcomes disagree. Future plays can change this.
 */
export function forecastClash(
  input: ClashState,
): Record<number, ClashForecast> {
  if (input.victor) return {}
  const samples = [1, 129, 1021, 8191, 65521].map((rng) => {
    // JSON also unwraps the reactive proxy produced by the duel view.
    let state: ClashState = JSON.parse(JSON.stringify(input))
    state.rng = rng
    state.traps = []
    state.decks = { player: [], enemy: [] }
    state.hands = { player: [], enemy: [] }
    state.discards = { player: [], enemy: [] }
    state.nextUid = Math.max(0, ...state.units.map((u) => u.uid)) + 1
    const active = state.active
    const original = new Set(state.units.map((u) => u.uid))
    const favored = new Set<number>()
    if (state.phase === 'play') state = passClash(state, active)
    while (nextClashStrike(state, active) >= 0) {
      const lane = nextClashStrike(state, active)
      const attacker = state.units.find(
        (u) => u.side === active && u.lane === lane,
      )
      const defender = state.units.find(
        (u) => u.side !== active && u.lane === lane,
      )
      state = strikeClash(state, active)
      if (!attacker || !state.strike) continue
      const alive = (uid: number) => state.units.some((u) => u.uid === uid)
      if (
        alive(attacker.uid) &&
        (defender ? !alive(defender.uid) : state.strike.dealt > 0)
      )
        favored.add(attacker.uid)
      if (defender && alive(defender.uid) && !alive(attacker.uid))
        favored.add(defender.uid)
    }
    const alive = new Set(state.units.map((u) => u.uid))
    const result: Record<number, ClashForecast> = {}
    for (const uid of original) {
      if (!alive.has(uid)) result[uid] = 'danger'
      else if (favored.has(uid)) result[uid] = 'advantage'
    }
    return result
  })
  const result: Record<number, ClashForecast> = {}
  for (const unit of input.units) {
    const first = samples[0]?.[unit.uid]
    if (first && samples.every((sample) => sample[unit.uid] === first))
      result[unit.uid] = first
  }
  return result
}

export function clashForecastLabel(value?: ClashForecast): string {
  if (value === 'danger')
    return 'Projected knockout on the next fight (visible board only)'
  if (value === 'advantage')
    return 'Projected surviving knockout or unopposed strike (visible board only)'
  return ''
}
