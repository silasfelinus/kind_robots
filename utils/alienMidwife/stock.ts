// Every mesh there is, by name: made the first time it is asked for and shared after that.
// Making them all takes a headset a second or two, so a page has them made in a worker
// while somebody is still on their way in, and hands them over with `supply`.
import { CHART } from './places'
import { dennis } from './dennis'
import { drops, gloves, glass, babies, things } from './things'
import { mother } from './mother'
import { Mold, cast } from './mold'
import type { Cast } from './mold'
import { PAGES, drawPage } from './sheets'
import type { SheetId } from './sheets'
import { tools } from './tools'
import { ward } from './ward'
import { about, add, turn } from './math'

/** How roughly things are made for an older headset: a third fewer triangles, and hard to tell apart. */
export const LIGHT = 1.4
/** How many drops can be in the air. */
export const DROPS = 40
const page = (id: SheetId): Mold => {
  const m = new Mold(),
    q = about([0, 1, 0], CHART.yaw)
  m.onSheet(
    add(CHART.at, turn(q, [0, -0.01, 0.006])),
    turn(q, [1, 0, 0]),
    [0, 1, 0],
    0.62,
  )
  drawPage(m, PAGES[id])
  return m
}
const MAKERS: Record<string, () => Mold> = {
  mother,
  dennis,
  ward,
  tools,
  things,
  glass,
  gloves,
  babies: () => babies(0),
  'babies-2': () => babies(1),
  drops: () => drops(DROPS),
  ...Object.fromEntries(
    (Object.keys(PAGES) as SheetId[]).map((id) => [
      'page-' + id,
      () => page(id),
    ]),
  ),
}
export const STOCK: readonly string[] = Object.keys(MAKERS)
const made = new Map<string, Cast>()
export function stock(name: string): Cast {
  let mesh = made.get(name)
  if (!mesh) {
    mesh = cast(MAKERS[name]!().mesh)
    made.set(name, mesh)
  }
  return mesh
}
/** One that was made somewhere else. */
export const supply = (name: string, mesh: Cast) => {
  made.set(name, mesh)
}
export const stocked = () => STOCK.every((name) => made.has(name))

/** For a worker's whole life: makes everything, and hands each over as it is done. */
export function makeAll(
  give: (name: string, mesh: Cast, buffers: ArrayBuffer[]) => void,
) {
  for (const name of STOCK) {
    const mesh = cast(MAKERS[name]!().mesh)
    give(
      name,
      mesh,
      Object.values(mesh).map((list) => list.buffer as ArrayBuffer),
    )
  }
}
/** Has a worker make what is not there yet. Without one, or if it fails, whoever asks for a mesh makes it. */
export function restock(hire: () => Worker): Promise<void> {
  if (stocked()) return Promise.resolve()
  return new Promise((done) => {
    try {
      const worker = hire(),
        end = () => {
          worker.terminate()
          done()
        }
      worker.onmessage = ({
        data,
      }: MessageEvent<{ name: string; mesh: Cast }>) => {
        if (!made.has(data.name)) supply(data.name, data.mesh)
        if (stocked()) end()
      }
      worker.onerror = end
    } catch {
      done()
    }
  })
}
