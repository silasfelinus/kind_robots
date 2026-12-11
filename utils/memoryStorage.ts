// /utils/memoryStorage.ts
// In-memory Web Storage for visitors whose browser blocks site storage.
// See plugins/00.storage-fallback.client.ts.

export type StorageName = 'localStorage' | 'sessionStorage'

export function createMemoryStorage(): Storage {
  const values = new Map<string, string>()
  const storage = {
    get length() {
      return values.size
    },
    clear() {
      values.clear()
    },
    getItem(key: string) {
      return values.has(String(key))
        ? (values.get(String(key)) as string)
        : null
    },
    key(index: number) {
      return [...values.keys()][index] ?? null
    },
    removeItem(key: string) {
      values.delete(String(key))
    },
    setItem(key: string, value: string) {
      values.set(String(key), String(value))
    },
  }
  return storage as Storage
}

/** True when reading the storage object, or using it, throws. */
export function storageBlocked(target: object, name: StorageName): boolean {
  try {
    const storage = (target as Record<StorageName, Storage | undefined>)[name]
    if (!storage) return true
    // Some browsers hand out the object but refuse to use it.
    storage.getItem('__kind_storage_probe__')
    return false
  } catch {
    return true
  }
}

/**
 * Replace each blocked storage on `target` (the window) with an in-memory
 * one. Returns the names that were replaced; readable storage is untouched.
 */
export function installMemoryStorageFallback(target: object): StorageName[] {
  const replaced: StorageName[] = []
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    if (!storageBlocked(target, name)) continue
    try {
      Object.defineProperty(target, name, {
        configurable: true,
        enumerable: true,
        value: createMemoryStorage(),
        writable: false,
      })
      replaced.push(name)
    } catch {
      // A non-configurable property cannot be shadowed; leave it as it is.
    }
  }
  return replaced
}
