export type SceneVector = [number, number, number]

export function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function exactKeys(value: Record<string, unknown>, keys: string[]) {
  return (
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  )
}

export function readVector(
  value: unknown,
  min: number,
  max: number,
): SceneVector | null {
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    ![...value].every(
      (n) =>
        typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max,
    )
  )
    return null
  return [value[0], value[1], value[2]]
}
