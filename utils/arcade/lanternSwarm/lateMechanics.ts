// Shared deterministic late-watch physics; no visual or game RNG.
import { W, type Pt } from './zones'
export const lightning = (tick: number) => tick % 180 < 36
export const cloudAt = (tick: number) => ({
  x: 112 + Math.sin(tick / 130) * 48,
  y: 76 + Math.sin(tick / 91) * 18,
})
export function inCloud(x: number, y: number, tick: number) {
  const c = cloudAt(tick)
  return Math.abs(x - c.x) < 58 && Math.abs(y - c.y) < 27
}
export const curtainY = (x: number, tick: number) =>
  120 + Math.sin(x / 29 + tick / 100) * 12
export function curtainBend(x: number, y: number, tick: number) {
  return Math.abs(y - curtainY(x, tick)) < 11
    ? Math.cos(x / 29 + tick / 100) * 0.42
    : 0
}
export function clockSlot(col: number, row: number, tick: number): Pt {
  const a = tick / 210 + (col * Math.PI * 2) / 10 + row * 0.22
  const radius = 28 + row * 14
  return { x: W / 2 + Math.cos(a) * radius, y: 112 + Math.sin(a) * radius }
}
export const flowersOpen = (tick: number) => tick % 150 < 75
export function moonflowers(tick: number): Pt[] {
  return [0, 1, 2].map((i) => ({
    x: W / 2 + (i - 1) * 58 + Math.sin(tick / 90 + i) * 9,
    y: 115 + (i % 2) * 22,
  }))
}
export function flowerBlocks(x: number, y: number, tick: number) {
  return (
    flowersOpen(tick) &&
    moonflowers(tick).some((p) => Math.hypot(x - p.x, y - p.y) < 12)
  )
}
