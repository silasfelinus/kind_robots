// What is kept of a shift between visits: on this device, and nowhere else.
import { restore } from './shift'
import type { State } from './shift'

export type Kept = {
  shift: State | null
  /** Shifts finished here. */ births: number
  sound: boolean
}
type Store = Pick<Storage, 'getItem' | 'setItem'>
export function recall(store: Store | null | undefined, key: string): Kept {
  try {
    const raw = JSON.parse(
      store?.getItem(key) ?? 'null',
    ) as Partial<Kept> | null
    const shift = restore(raw?.shift)
    return {
      shift: shift?.done ? null : shift,
      births: Number.isFinite(raw?.births)
        ? Math.max(0, Math.floor(raw!.births!))
        : 0,
      sound: raw?.sound !== false,
    }
  } catch {
    return { shift: null, births: 0, sound: true }
  }
}
export function keep(store: Store | null | undefined, key: string, kept: Kept) {
  try {
    store?.setItem(key, JSON.stringify(kept))
  } catch {
    /* it is not kept */
  }
}
