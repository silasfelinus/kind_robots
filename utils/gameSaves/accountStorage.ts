import type { KeyedStorage } from './envelope'

export function gameProgressOwner(userId: number | null | undefined): string {
  return typeof userId === 'number' && userId > 0 && userId !== 10
    ? String(userId)
    : 'guest'
}

const prefix = (owner: string) => `kr-game-owner:${owner}:`

export const accountStorageKey = (owner: string, key: string) =>
  prefix(owner) + key

/** Keep the canonical envelope keys while mapping this device to one owner. */
export function accountGameStorage(
  backing: KeyedStorage,
  owner: string,
): KeyedStorage {
  const scope = prefix(owner)
  let cached: string[] | null = null
  const keys = () =>
    (cached ??= Array.from({ length: backing.length }, (_, index) =>
      backing.key(index),
    )
      .filter((key): key is string => key !== null && key.startsWith(scope))
      .map((key) => key.slice(scope.length)))
  return {
    get length() {
      return keys().length
    },
    key: (index) => keys()[index] ?? null,
    getItem: (key) => backing.getItem(scope + key),
    setItem(key, value) {
      backing.setItem(scope + key, value)
      cached = null
    },
    removeItem(key) {
      backing.removeItem(scope + key)
      cached = null
    },
  }
}
