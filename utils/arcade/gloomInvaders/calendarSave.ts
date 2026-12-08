// A safe, bounded checkpoint for the first two seasons of Gloom Invaders.
export type GloomCalendarRun = {
  wave: 1 | 10 | 19 | 28 | 37
  score: number
  lives: number
  shed?: SeedShedProgress
  charms?: number
  leap?: number
  medals?: number[]
}

export type SeedShedProgress = {
  seeds: number
  plots: number
  cover: number
  lance: number
  hint: boolean
}

export const emptySeedShed = (): SeedShedProgress => ({
  seeds: 0,
  plots: 0,
  cover: 0,
  lance: 0,
  hint: false,
})

export type GloomCalendarSave = {
  v: 1
  run: GloomCalendarRun
}

const whole = (n: unknown, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max

export function readGloomCalendarSave(raw: unknown): GloomCalendarSave | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (record.v !== 1 || !record.run || typeof record.run !== 'object') {
    return null
  }
  if (Array.isArray(record.run)) return null
  const run = record.run as Record<string, unknown>
  if (
    run.wave !== 1 &&
    run.wave !== 10 &&
    run.wave !== 19 &&
    run.wave !== 28 &&
    run.wave !== 37
  )
    return null
  if (!whole(run.score, 99_999_999)) return null
  if (!whole(run.lives, 99) || run.lives < 1) return null
  if (run.charms !== undefined && !whole(run.charms, 4095)) return null
  if (run.leap !== undefined && !whole(run.leap, 20)) return null
  if (run.wave === 37 && run.charms !== 4095) return null
  if (
    run.medals !== undefined &&
    (!Array.isArray(run.medals) ||
      run.medals.length !== 36 ||
      !run.medals.every((m) => whole(m, 7)))
  )
    return null
  let shed: SeedShedProgress | undefined
  if (run.shed !== undefined) {
    if (!run.shed || typeof run.shed !== 'object' || Array.isArray(run.shed))
      return null
    const p = run.shed as Record<string, unknown>
    if (
      !whole(p.seeds, 9999) ||
      !whole(p.plots, 3) ||
      !whole(p.cover, 2) ||
      !whole(p.lance, 2) ||
      typeof p.hint !== 'boolean'
    )
      return null
    shed = {
      seeds: p.seeds,
      plots: p.plots,
      cover: p.cover,
      lance: p.lance,
      hint: p.hint,
    }
  }
  return {
    v: 1,
    run: {
      wave: run.wave,
      score: run.score,
      lives: run.lives,
      ...(shed ? { shed } : {}),
      ...(run.charms ? { charms: run.charms as number } : {}),
      ...(run.leap ? { leap: run.leap as number } : {}),
      ...(Array.isArray(run.medals)
        ? { medals: [...run.medals] as number[] }
        : {}),
    },
  }
}
