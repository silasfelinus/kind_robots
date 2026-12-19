// /stores/helpers/safeStorage.ts
//
// Browser storage that never throws: every call is a no-op on the server and
// when storage is blocked or full. Stores keep their own keys and shapes.

const isClient = typeof window !== 'undefined'

export function safeGetLocalStorage(key: string): string | null {
  if (!isClient) return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function safeSetLocalStorage(key: string, value: string): void {
  if (!isClient) return
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage is blocked or full; the caller carries on without it.
  }
}

export function safeRemoveLocalStorage(key: string): void {
  if (!isClient) return
  try {
    localStorage.removeItem(key)
  } catch {
    // Storage is blocked or full; the caller carries on without it.
  }
}

export function safeParseArray<T>(raw: string | null): T[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** The parsed object, or `fallback` (null when none is given). */
export function safeParseObject<T>(raw: string | null): T | null
export function safeParseObject<T>(raw: string | null, fallback: T): T
export function safeParseObject<T>(
  raw: string | null,
  fallback: T | null = null,
): T | null {
  if (!raw) return fallback
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as T) : fallback
  } catch {
    return fallback
  }
}
