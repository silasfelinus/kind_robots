/**
 * MONSTRIQUE: the small state tools every chapter module uses. Types only
 * from prologue.ts, so a chapter that imports these still carries no runtime
 * dependency on the prologue.
 */
import type { CaseResult, CaseState } from './prologue'

export function add(list: string[], value: string): void {
  if (!list.includes(value)) list.push(value)
}

export function drop(list: string[], value: string): void {
  const index = list.indexOf(value)
  if (index >= 0) list.splice(index, 1)
}

export function has(state: CaseState, value: string): boolean {
  return (
    state.evidence.includes(value) ||
    state.flags.includes(value) ||
    state.inventory.includes(value)
  )
}

export function done(state: CaseState, line: string): CaseResult {
  return {
    state: { ...state, transcript: [...state.transcript, line] },
    line,
    changed: true,
  }
}

export function refuse(state: CaseState, line: string): CaseResult {
  return { state, line, changed: false }
}

export function listOf(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('')
  return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)!
}
