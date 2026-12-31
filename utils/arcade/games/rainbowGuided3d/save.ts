import {
  GUIDED3D_SAVE_KEY,
  type Guided3dCheckpoint,
  type Guided3dSave,
} from './types'

export { GUIDED3D_SAVE_KEY }
export type { Guided3dSave }

export function emptyGuided3dSave(): Guided3dSave {
  return {
    v: 1,
    rescuedStation: false,
    rescuedPod: false,
    collarBroken: false,
    cleared: false,
    checkpoint: 'start',
    bestTick: null,
  }
}

export function parseGuided3dSave(raw: unknown): Guided3dSave {
  const empty = emptyGuided3dSave()
  if (!raw || typeof raw !== 'object') return empty
  const value = raw as Partial<Guided3dSave>
  const checkpoint: Guided3dCheckpoint['id'] =
    value.checkpoint === 'section' || value.checkpoint === 'boss'
      ? value.checkpoint
      : 'start'
  return {
    v: 1,
    rescuedStation: Boolean(value.rescuedStation),
    rescuedPod: Boolean(value.rescuedPod),
    collarBroken: Boolean(value.collarBroken),
    cleared: Boolean(value.cleared),
    checkpoint,
    bestTick:
      typeof value.bestTick === 'number' && Number.isFinite(value.bestTick)
        ? value.bestTick
        : null,
  }
}

export function guided3dSaveFromState(state: {
  rescuedStation: boolean
  rescuedPod: boolean
  collarBroken: boolean
  outcome: string
  checkpoint: Guided3dCheckpoint
  tick: number
}): Guided3dSave {
  return {
    v: 1,
    rescuedStation: state.rescuedStation,
    rescuedPod: state.rescuedPod,
    collarBroken: state.collarBroken,
    cleared: state.outcome === 'rescued',
    checkpoint: state.checkpoint.id,
    bestTick: state.outcome === 'rescued' ? state.tick : null,
  }
}
