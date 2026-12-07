import {
  MEMORY_COLLISION_ORDER,
  MEMORY_REALITY_EXPERIENCES,
  MEMORY_REALITY_PAIRS,
  type ExperienceId,
} from './reimaginerCampaign'

export type MemoryResumeStage =
  | 'briar'
  | 'earth'
  | 'sea'
  | 'hoshimori'
  | 'hoshimori-night'
  | 'collision'
  | 'earth-collision'
  | 'sea-collision'
  | 'last-road'

const RESUME_AFTER: readonly [ExperienceId, MemoryResumeStage][] = [
  ['e11', 'last-road'],
  ['e10', 'sea-collision'],
  ['e09', 'earth-collision'],
  ['e08', 'collision'],
  ['e07', 'hoshimori-night'],
  ['e06', 'hoshimori'],
  ['e04', 'sea'],
  ['e02', 'earth'],
]

export function memoryResumeStage(
  completed: readonly string[],
): MemoryResumeStage {
  const done = new Set(completed)
  if (done.has('e12')) return 'briar'
  return RESUME_AFTER.find(([after]) => done.has(after))?.[1] ?? 'briar'
}

export function memoryResumePlace(completed: readonly string[]): string {
  const done = new Set(completed)
  const next = [...MEMORY_REALITY_PAIRS.flat(), ...MEMORY_COLLISION_ORDER].find(
    (id) => !done.has(id),
  )
  if (!next) return 'Briar Camp · every door remembered'
  return (
    MEMORY_REALITY_EXPERIENCES.find((entry) => entry.id === next)?.title ??
    'Briar Marches'
  )
}
