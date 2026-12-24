// Where everything in the ward stands, in metres round the spot somebody works from:
// x to their right, y up, z toward the patient. Everything that has to be touched is
// within an arm of a ring 1.2 metres wide, so that nobody needs a bigger floor.
import type { Vec3 } from './math'

/** Round the ring: degrees to the right of the patient, how far out, and how high. */
export const ring = (degrees: number, out: number, y = 0): Vec3 => {
  const a = (degrees * Math.PI) / 180
  return [Math.sin(a) * out, y, Math.cos(a) * out]
}
/** Which way something on the ring looks to face its middle. */
export const inward = (degrees: number) => ((degrees + 180) * Math.PI) / 180

export const ROOM = {
  left: -2.35,
  right: 2.35,
  back: -1.95,
  front: 2.55,
  high: 2.8,
} as const

export const HATCH: Vec3 = [0, 1.02, 0.86]
/** How wide she opens. */
export const HATCH_R = 0.165
export const LOBE: Vec3 = [0.37, 1.15, 0.9]
export const LOBE_ROOT: Vec3 = [0.34, 1.35, 1.05]
export const DRUM: Vec3 = [-0.36, 1.22, 0.985]
export const LANTERN: Vec3 = [0.33, 0.8, 0.93]
export const BLOOM: Vec3 = [-0.5, 1.66, 1.16]
/** The far end of an improbably deep biological cavity. */
export const DEEP: Vec3 = [0, 1.0, 2.05]

/** Dennis: where he stands, and where he is turned. */
export const DENNIS = {
  at: [-1.24, 0, 0.66] as Vec3,
  yaw: Math.atan2(-1.24, 0.66),
}
export const TRAY: Vec3 = [0.74, 0.86, 0.52]
export const TROLLEY: Vec3 = [-0.56, 0.6, 0.42]
export const RACK = { out: 1.16, y: 1.34, from: 66, step: 14 } as const
export const REMIXER = { at: ring(-116, 1.14, 0.86), degrees: -116 }
export const SOCKET: Vec3 = ring(-116, 0.93, 0.95)
export const LEVERS: readonly [Vec3, Vec3] = [
  ring(-88, 1.16, 1.16),
  ring(-145, 1.16, 1.16),
]
export const TILES: readonly Vec3[] = [0, 1, 2, 3, 4].map((i) =>
  ring(-94 - i * 11, 1.44, 1.78),
)
export const CHART = {
  at: [1.13, 1.5, 1.36] as Vec3,
  yaw: Math.atan2(1.13, 1.36),
}
export const MONITOR = { at: [0.8, 2.28, 1.66] as Vec3 }
export const WINDOW: Vec3 = [-1.5, 1.62, 2.55]
/** Over the last of the instruments. */
export const INTERCOM: Vec3 = ring(164, 1.42, 1.98)
export const DOOR: Vec3 = [-0.45, 0, -1.95]
/** The dark gap under the instrument cabinet. */
export const CREVICE: Vec3 = ring(92, 1.18, 0.1)
