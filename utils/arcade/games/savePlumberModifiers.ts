/**
 * Save the Plumber's Golden Gear modifiers (conductor save-the-plumber t-107).
 *
 * Unique Golden Gears in the persistent album unlock optional modifiers: a
 * count of discoveries, never a currency, so nothing is spent and replaying a
 * course cannot farm them. The modifiers are chosen before a game starts and
 * stay frozen for the whole attempt. Any active modifier makes the attempt an
 * unranked sandbox: it keeps no clears, Gears, records, quest or achievement
 * rewards and is never eligible for a leaderboard (`plumberModsActive`).
 */

export const PLUMBER_GRAVITIES = ['normal', 'heavy', 'low'] as const
export type PlumberGravity = (typeof PLUMBER_GRAVITIES)[number]

export type PlumberMods = {
  /** Draw-only: a bigger head on the same body and the same hitbox. */
  bigHead: boolean
  /** The heroine's own gravity; heavy and low are mutually exclusive. */
  gravity: PlumberGravity
  /** Foes, shots and hazards that hurt on contact cannot; pits and water still end a life. */
  noDamage: boolean
}

export type PlumberModKey =
  'big-head' | 'heavy-gravity' | 'low-gravity' | 'no-damage'

export type PlumberModifier = {
  key: PlumberModKey
  name: string
  /** Unique Golden Gears in the album that unlock it. */
  gears: number
  blurb: string
}

export const PLUMBER_MODIFIERS: readonly PlumberModifier[] = [
  {
    key: 'big-head',
    name: 'Big Head',
    gears: 3,
    blurb: 'A bigger head on the same body. Looks only: same hitbox.',
  },
  {
    key: 'heavy-gravity',
    name: 'Heavy Gravity',
    gears: 6,
    blurb: 'She falls faster and jumps lower.',
  },
  {
    key: 'low-gravity',
    name: 'Low Gravity',
    gears: 9,
    blurb: 'Floaty jumps that hang in the air.',
  },
  {
    key: 'no-damage',
    name: 'No Damage',
    gears: 12,
    blurb: 'Foes and hazards cannot hurt her. Pits and water still can.',
  },
]

export const PLUMBER_MODS_OFF: Readonly<PlumberMods> = Object.freeze({
  bigHead: false,
  gravity: 'normal',
  noDamage: false,
})

/**
 * The heroine's gravity under each setting; foes, fruit and crates keep normal gravity.
 * Heavy is tuned against the Gen 1 campaign (t-107): at 1.1 her jump peaks near
 * 4.6 tiles (normal 5.1) and a running jump still spans every authored gap; from
 * about 1.15 the running-jump gaps in 1-4, 2-3, 4-2, 8-2, 8-3 and 8-4 stop
 * clearing, so keep heavy below that.
 */
export const PLUMBER_GRAVITY_SCALE: Readonly<Record<PlumberGravity, number>> = {
  normal: 1,
  heavy: 1.1,
  low: 0.7,
}

export function plumberModifier(key: PlumberModKey): PlumberModifier {
  return PLUMBER_MODIFIERS.find((mod) => mod.key === key)!
}

export function plumberModUnlocked(
  key: PlumberModKey,
  uniqueGears: number,
): boolean {
  return uniqueGears >= plumberModifier(key).gears
}

export function plumberModOn(mods: PlumberMods, key: PlumberModKey): boolean {
  if (key === 'big-head') return mods.bigHead
  if (key === 'no-damage') return mods.noDamage
  return mods.gravity === (key === 'heavy-gravity' ? 'heavy' : 'low')
}

/** True when any modifier is on: the attempt is unranked sandbox play. */
export function plumberModsActive(mods: PlumberMods | undefined): boolean {
  return !!mods && (mods.bigHead || mods.noDamage || mods.gravity !== 'normal')
}

/** The names of the modifiers that are on, in pane order. */
export function plumberModNames(mods: PlumberMods): string[] {
  return PLUMBER_MODIFIERS.filter((mod) => plumberModOn(mods, mod.key)).map(
    (mod) => mod.name,
  )
}

/**
 * Untrusted modifiers (a save, a store) checked against the album: unknown
 * values fall back to off, and any modifier the unique Gears have not
 * unlocked is dropped, so a tampered save cannot enable a locked one.
 */
export function readPlumberMods(
  raw: unknown,
  uniqueGears: number,
): PlumberMods {
  const r =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {}
  const gravity =
    r.gravity === 'heavy' && plumberModUnlocked('heavy-gravity', uniqueGears)
      ? 'heavy'
      : r.gravity === 'low' && plumberModUnlocked('low-gravity', uniqueGears)
        ? 'low'
        : 'normal'
  return {
    bigHead: r.bigHead === true && plumberModUnlocked('big-head', uniqueGears),
    gravity,
    noDamage:
      r.noDamage === true && plumberModUnlocked('no-damage', uniqueGears),
  }
}

/** Flip one modifier; a locked one stays off and turning on a gravity turns the other off. */
export function togglePlumberMod(
  mods: PlumberMods,
  key: PlumberModKey,
  uniqueGears: number,
): PlumberMods {
  const next = readPlumberMods(mods, uniqueGears)
  if (!plumberModUnlocked(key, uniqueGears)) return next
  if (key === 'big-head') return { ...next, bigHead: !next.bigHead }
  if (key === 'no-damage') return { ...next, noDamage: !next.noDamage }
  const gravity = key === 'heavy-gravity' ? 'heavy' : 'low'
  return { ...next, gravity: next.gravity === gravity ? 'normal' : gravity }
}
