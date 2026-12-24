// How an instrument is put together where it is, and what it is doing with itself.
import type { Sheet } from './stage'
import { KEYS, T, TOOLS } from './tools'
import type { Tool } from './tools'
import { about, add, clamp, euler, mix, still, times, turn } from './math'
import type { Quat, Vec3 } from './math'

/** Everything about an instrument that moves, each from 0 to 1 unless it says otherwise. */
export type Works = {
  /** Speculator: how far its lobes stand open. */ open: number
  crank: number
  /** Stimulator: 1 to 3, and how hard it is at it. */ setting: number
  zap: number
  /** Tickle Stick. */ flutter: number
  /** Encourager: how far out its fist is, in metres. */ reach: number
  /** Grabulator: shut or not, and how far out. */ claw: number
  long: number
  /** Extractoplasm: how full, how squeezed, and which way it blows. */ sac: number
  squeeze: number
  blow: number
  /** Resonator: a bulb each. */ keys: number[]
  /** Lullaby: how far its neck is stretched, in metres, how flat its pillow is, and which way the cap hangs. */ neck: number
  flat: number
  flop: number
}
export const idle = (): Works => ({
  open: 0,
  crank: 0,
  setting: 1,
  zap: 0,
  flutter: 0,
  reach: 0.07,
  claw: 0,
  long: 0.27,
  sac: 0,
  squeeze: 0,
  blow: 0,
  keys: KEYS.map(() => 0),
  neck: 0.24,
  flat: 0,
  flop: 0,
})

export function placeTool(
  s: Sheet,
  tool: Tool,
  at: Vec3,
  q: Quat,
  w: Works,
  time: number,
  size = 1,
) {
  const put = (
    part: number,
    o: Readonly<Vec3>,
    r: Readonly<Quat> = still,
    z: number | Vec3 = 1,
  ) =>
    s.put(
      part,
      add(at, turn(q, [o[0] * size, o[1] * size, o[2] * size])),
      times(q, r),
      typeof z === 'number'
        ? z * size
        : [z[0] * size, z[1] * size, z[2] * size],
    )
  if (tool === 'speculator') {
    put(T.speculator, [0, 0, 0])
    put(T.crank, [0.045, 0.03, 0.02], about([1, 0, 0], w.crank * 2.1))
    for (let i = 0; i < 3; i++) {
      const round = about([0, 0, 1], (i * Math.PI * 2) / 3)
      put(
        T.lobe + i,
        add([0, 0.03, 0.095], turn(round, [0, 0.006 + 0.012 * w.open, 0])),
        times(round, about([1, 0, 0], -w.open * 0.62)),
      )
    }
  } else if (tool === 'stimulator') {
    const j = w.zap * 0.004
    put(T.stimulator, [0, 0, 0])
    put(
      T.urchin,
      [j * Math.sin(time * 91), 0.082 + j * Math.sin(time * 77), 0.28],
      euler(time * 0.4, time * 0.3 * w.setting),
      1 + 0.06 * Math.sin(time * 6 * w.setting) + w.zap * 0.16,
    ).tint(T.urchin, [1, 1, 1], 0.08 * w.setting + w.zap * 0.7)
    put(T.dial, [-0.036, 0.012, 0.005], about([1, 0, 0], (w.setting - 2) * 1.2))
  } else if (tool === 'tickle') {
    const f = 0.05 + w.flutter * 0.4
    put(T.tickle, [0, 0, 0])
    const wave = euler(
      Math.sin(time * 19) * f * 0.7,
      Math.sin(time * 23) * f,
      Math.sin(time * 7) * f,
    )
    put(T.plume, [0, 0.022, 0.15], wave)
    put(
      T.plumeEye,
      add([0, 0.022, 0.15], turn(wave, [0, 0.055, 0.035])),
      times(wave, about([0, 1, 0], 0.3 * Math.sin(time * 0.9))),
    )
  } else if (tool === 'encourager') {
    put(T.encourager, [0, 0, 0])
    put(T.bellows, [0, 0.03, 0.05], still, [
      1 - w.reach * 0.7,
      1 - w.reach * 0.7,
      w.reach,
    ])
    put(
      T.fist,
      [0, 0.03, 0.05 + w.reach + 0.03],
      euler(0, 0, 0.1 * Math.sin(time * 2)),
    )
  } else if (tool === 'grabulator') {
    const c = (v: Vec3) =>
        add(at, turn(q, [v[0] * size, v[1] * size, v[2] * size])),
      l = w.long,
      sway = 0.012 * Math.sin(time * 2.1)
    put(T.grabulator, [0, 0, 0])
    s.bend(T.spine, [
      c([0, 0.03, 0.04]),
      c([sway, 0.08, 0.04 + l * 0.3]),
      c([-sway, -0.02, 0.04 + l * 0.66]),
      c([0, 0.03, 0.04 + l]),
    ])
    for (let i = 0; i < 3; i++) {
      const round = about([0, 0, 1], (i * Math.PI * 2) / 3 + 0.3 * w.claw)
      put(
        T.claw + i,
        add([0, 0.03, 0.04 + l], turn(round, [0, 0.01, 0])),
        times(round, about([1, 0, 0], mix(-0.22, 0.42, w.claw))),
      )
    }
  } else if (tool === 'extractoplasm') {
    put(T.extractoplasm, [0, 0, 0])
    const k = w.squeeze
    put(T.bulb, [0, 0, 0], still, [1 + k * 0.12, 1 - k * 0.45, 1 + k * 0.12])
    put(
      T.sac,
      [0.022, 0.1, -0.012],
      still,
      0.35 + clamp(w.sac, 0, 3) * 0.24 + 0.03 * Math.sin(time * 3),
    ).tint(
      T.sac,
      w.sac > 0 ? [1, 1, 1] : [0.5, 0.6, 0.5],
      w.sac > 0 ? 0.2 : -0.3,
    )
  } else if (tool === 'lullaby') {
    // It breathes, and now and then it smacks its lips.
    const l = w.neck,
      puff = 1 + 0.025 * Math.sin(time * 1.7),
      k = clamp(w.flat, -0.4, 0.6),
      head: Vec3 = [0, 0.062, 0.08 + l],
      tip = euler(0.05 * Math.sin(time * 1.7), 0, 0.03 * Math.sin(time * 0.9))
    put(T.lullaby, [0, 0, 0])
    put(T.neck, [0, 0.03, 0.08], still, [1, 1, Math.max(0.02, l)])
    put(T.pillow, head, tip, [
      puff * (1 + k * 0.5),
      puff * (1 - k),
      puff * (1 + k * 0.5),
    ])
    put(
      T.cap,
      add(head, turn(tip, [0, 0.088 * puff * (1 - k), 0])),
      times(
        tip,
        euler(
          0.1 + w.flop * 0.5,
          0,
          -0.1 + 0.1 * Math.sin(time * 1.7 + 1) + w.flop,
        ),
      ),
      1,
    )
  } else {
    put(T.resonator, [0, 0, 0])
    KEYS.forEach((k, i) => {
      const p = w.keys[i]!
      put(T.key + i, add(k, [0, 0, 0.012 * p]), still, 1 - 0.18 * p)
      s.tint(T.key + i, [1, 1, 1], p * 0.6)
    })
  }
}
export const hideTool = (s: Sheet, tool: Tool) => {
  const i = TOOLS.indexOf(tool),
    from = [
      T.speculator,
      T.stimulator,
      T.tickle,
      T.encourager,
      T.grabulator,
      T.extractoplasm,
      T.resonator,
      T.lullaby,
    ][i]!,
    until = [
      T.stimulator,
      T.tickle,
      T.encourager,
      T.grabulator,
      T.extractoplasm,
      T.resonator,
      T.lullaby,
      T.hose,
    ][i]!
  for (let p = from; p < until; p++) s.hide(p)
}
