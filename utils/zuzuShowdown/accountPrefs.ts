import { isRenderStyle, type RenderStyle } from '../arcade/display'
import { CPU_LEVELS, type CpuLevel } from './cpu'
import { FIGHTERS } from './fighters'
import { DUMMY_MODES, type DummyMode } from './training'

export type ShowdownMode = 'cpu' | 'versus' | 'dummy' | 'arcade'

export type ShowdownAccountPrefs = {
  v: 1
  renderStyle: RenderStyle
  easySpecials: boolean
  mode: ShowdownMode
  cpuLevel: CpuLevel
  fighters: [string, string]
  dummy: DummyMode
  infiniteMeter: boolean
  infiniteHealth: boolean
}

/** Account preferences are deliberately separate from audio, CRT and debug controls. */
export function readShowdownAccountPrefs(
  raw: unknown,
): ShowdownAccountPrefs | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Partial<ShowdownAccountPrefs>
  if (
    p.v !== 1 ||
    !isRenderStyle(p.renderStyle) ||
    !['cpu', 'versus', 'dummy', 'arcade'].includes(p.mode ?? '') ||
    !CPU_LEVELS.includes(p.cpuLevel as CpuLevel) ||
    !DUMMY_MODES.includes(p.dummy as DummyMode) ||
    !Array.isArray(p.fighters) ||
    p.fighters.length !== 2 ||
    !p.fighters.every((slug) => FIGHTERS.some((f) => f.slug === slug)) ||
    typeof p.easySpecials !== 'boolean' ||
    typeof p.infiniteMeter !== 'boolean' ||
    typeof p.infiniteHealth !== 'boolean'
  )
    return null
  return {
    v: 1,
    renderStyle: p.renderStyle,
    easySpecials: p.easySpecials,
    mode: p.mode!,
    cpuLevel: p.cpuLevel!,
    fighters: [p.fighters[0]!, p.fighters[1]!],
    dummy: p.dummy!,
    infiniteMeter: p.infiniteMeter,
    infiniteHealth: p.infiniteHealth,
  }
}
