// Shared save and load for registered games (utils/gameSaves/registry.ts).
//
// The game keeps saving to browser storage exactly as before. This store
// snapshots the game's registered keys, keeps the snapshot in the signed-in
// player's account and restores it on another device. When a device and the
// account both hold progress that was never reconciled, it does nothing on
// its own: the player chooses which to keep.
import { ref, watch as watchRef } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import {
  accountGameStorage,
  gameProgressOwner,
} from '~/utils/gameSaves/accountStorage'
import {
  chooseGameSync,
  gameSaveDigest,
  gameSyncMarkKey,
  isEmptyGameSave,
  parseGameSave,
  readGameSyncMark,
  restoreGameSave,
  snapshotGameSave,
  type GameSaveEnvelope,
  type GameSyncMark,
  type KeyedStorage,
} from '~/utils/gameSaves/envelope'
import { gameSaveBySlug, type GameSaveSpec } from '~/utils/gameSaves/registry'

export type GameSavePhase =
  'idle' | 'guest' | 'syncing' | 'synced' | 'conflict' | 'error'

export type GameSaveStatus = {
  phase: GameSavePhase
  /** Account revision this device last agreed on; null when none exists. */
  revision: number | null
  syncedAt: string | null
  /** The account copy held back while the player chooses. */
  remote: GameSaveEnvelope | null
  remoteRevision: number | null
  message: string
}

const idle = (): GameSaveStatus => ({
  phase: 'idle',
  revision: null,
  syncedAt: null,
  remote: null,
  remoteRevision: null,
  message: '',
})

/** How long a game waits for the account before starting from the device. */
const PREPARE_TIMEOUT_MS = 4000
const AUTOSAVE_MS = 45_000

export const useGameSaveStore = defineStore('gameSaves', () => {
  const userStore = useUserStore()
  const statuses = ref<Record<string, GameSaveStatus>>({})
  const timers = new Map<string, ReturnType<typeof setInterval>>()
  const hidden = new Map<string, () => void>()

  let accountEpoch = 0
  watchRef(
    () => userStore.authenticatedUserId,
    () => {
      accountEpoch++
    },
    {
      flush: 'sync',
    },
  )
  const owner = () => gameProgressOwner(userStore.authenticatedUserId)
  const statusKey = (slug: string) =>
    gameSaveBySlug(slug)?.accountScoped ? slug + ':' + owner() : slug

  function storage(slug: string): KeyedStorage | null {
    try {
      if (typeof localStorage === 'undefined') return null
      return gameSaveBySlug(slug)?.accountScoped
        ? accountGameStorage(localStorage, owner())
        : localStorage
    } catch {
      return null
    }
  }
  const statusFor = (slug: string): GameSaveStatus =>
    statuses.value[statusKey(slug)] ?? idle()
  function setStatus(slug: string, patch: Partial<GameSaveStatus>) {
    statuses.value = {
      ...statuses.value,
      [statusKey(slug)]: { ...statusFor(slug), ...patch },
    }
  }
  const signedIn = () =>
    typeof userStore.authenticatedUserId === 'number' &&
    userStore.authenticatedUserId !== 10

  function readMark(slug: string): GameSyncMark | null {
    const user = userStore.authenticatedUserId
    if (typeof user !== 'number') return null
    try {
      return readGameSyncMark(
        storage(slug)?.getItem(gameSyncMarkKey(slug)) ?? null,
        user,
      )
    } catch {
      return null
    }
  }
  function writeMark(
    slug: string,
    revision: number | null,
    save: GameSaveEnvelope,
  ) {
    const user = userStore.authenticatedUserId
    if (typeof user !== 'number') return
    const mark: GameSyncMark = { user, revision, digest: gameSaveDigest(save) }
    try {
      storage(slug)?.setItem(gameSyncMarkKey(slug), JSON.stringify(mark))
    } catch {
      // Without a mark the next visit asks instead of assuming.
    }
  }
  function localSave(spec: GameSaveSpec): GameSaveEnvelope | null {
    const store = storage(spec.slug)
    return store ? snapshotGameSave(spec, store, new Date()) : null
  }

  async function push(
    spec: GameSaveSpec,
    save: GameSaveEnvelope,
    expectedRevision: number | null,
  ): Promise<boolean> {
    const epoch = accountEpoch
    const response = await performFetch<{ revision: number }>(
      '/api/game-saves/' + spec.slug,
      { method: 'PUT', body: JSON.stringify({ save, expectedRevision }) },
    )
    if (epoch !== accountEpoch) return false
    if (response.success && typeof response.data?.revision === 'number') {
      writeMark(spec.slug, response.data.revision, save)
      setStatus(spec.slug, {
        phase: 'synced',
        revision: response.data.revision,
        syncedAt: new Date().toISOString(),
        remote: null,
        remoteRevision: null,
        message: 'Saved to your account.',
      })
      return true
    }
    if (response.status === 409) return reconcile(spec, { adopt: false })
    setStatus(spec.slug, {
      phase: 'error',
      message: 'Could not reach your account. Progress is safe on this device.',
    })
    return false
  }

  /**
   * Reads the account and applies the one safe action, if there is one.
   * `adopt` is only true before the game has loaded: once a game holds its
   * state in memory, replacing its storage underneath it would let the next
   * autosave overwrite the newer account copy. Mid-session, a newer account
   * copy is put to the player instead.
   */
  async function reconcile(
    spec: GameSaveSpec,
    options: { adopt: boolean; timeout?: number },
  ): Promise<boolean> {
    const epoch = accountEpoch
    const timeout = options.timeout ?? 10_000
    const store = storage(spec.slug)
    const local = localSave(spec)
    if (!store || !local) return false
    setStatus(spec.slug, { phase: 'syncing', message: '' })
    const response = await performFetch<{
      save: unknown
      revision: number | null
    }>('/api/game-saves/' + spec.slug, { cache: 'no-store' }, 0, timeout)
    if (epoch !== accountEpoch) return false
    if (!response.success || !response.data) {
      setStatus(spec.slug, {
        phase: 'error',
        message:
          'Could not reach your account. Progress is safe on this device.',
      })
      return false
    }
    let remote: GameSaveEnvelope | null = null
    if (response.data.save) {
      try {
        remote = parseGameSave(spec, response.data.save)
      } catch {
        setStatus(spec.slug, {
          phase: 'error',
          message: 'Your account save could not be read. Nothing was changed.',
        })
        return false
      }
    }
    const remoteRevision = response.data.revision ?? null
    const choice = chooseGameSync({
      local,
      remote,
      remoteRevision,
      mark: readMark(spec.slug),
    })
    if (choice === 'same') {
      writeMark(spec.slug, remoteRevision, local)
      setStatus(spec.slug, {
        phase: 'synced',
        revision: remoteRevision,
        syncedAt: new Date().toISOString(),
        remote: null,
        remoteRevision: null,
        message: remote ? 'Up to date with your account.' : '',
      })
      return true
    }
    if (choice === 'upload') return push(spec, local, remoteRevision)
    if (choice === 'adopt' && remote && options.adopt) {
      restoreGameSave(spec, store, remote)
      writeMark(spec.slug, remoteRevision, remote)
      setStatus(spec.slug, {
        phase: 'synced',
        revision: remoteRevision,
        syncedAt: new Date().toISOString(),
        remote: null,
        remoteRevision: null,
        message: 'Loaded your progress from your account.',
      })
      return true
    }
    setStatus(spec.slug, {
      phase: 'conflict',
      remote,
      remoteRevision,
      message:
        'This device and your account hold different progress. Choose which to keep.',
    })
    return false
  }

  /**
   * Call before a game's own store loads. A signed-in player on a fresh device
   * gets their account progress first; everyone else starts from the device.
   * Never waits longer than a few seconds.
   */
  async function prepare(slug: string): Promise<void> {
    const spec = gameSaveBySlug(slug)
    if (!spec || !storage(slug)) return
    if (!signedIn()) {
      setStatus(slug, { phase: 'guest', message: '' })
      return
    }
    await reconcile(spec, { adopt: true, timeout: PREPARE_TIMEOUT_MS })
  }

  /** Uploads when this device has changed since it last agreed with the account. */
  async function autosave(slug: string): Promise<void> {
    const spec = gameSaveBySlug(slug)
    if (!spec || !signedIn()) return
    const status = statusFor(slug)
    if (status.phase === 'conflict' || status.phase === 'syncing') return
    if (status.phase !== 'synced') {
      // The account has not been read this visit (signed in late, or offline
      // at the start): read before writing, and never restore mid-session.
      await reconcile(spec, { adopt: false })
      return
    }
    const local = localSave(spec)
    if (!local || isEmptyGameSave(local)) return
    const mark = readMark(slug)
    if (mark && mark.digest === gameSaveDigest(local)) return
    await push(spec, local, status.revision)
  }

  /** Keeps the account current while the game is open. */
  function watch(slug: string) {
    if (timers.has(slug) || typeof window === 'undefined') return
    timers.set(
      slug,
      setInterval(() => void autosave(slug), AUTOSAVE_MS),
    )
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void autosave(slug)
    }
    hidden.set(slug, onHidden)
    document.addEventListener('visibilitychange', onHidden)
  }
  function unwatch(slug: string) {
    const timer = timers.get(slug)
    if (timer) clearInterval(timer)
    timers.delete(slug)
    const onHidden = hidden.get(slug)
    if (onHidden) document.removeEventListener('visibilitychange', onHidden)
    hidden.delete(slug)
  }

  /** The Save Now button. */
  async function saveNow(slug: string): Promise<boolean> {
    const spec = gameSaveBySlug(slug)
    if (!spec || !signedIn()) return false
    const status = statusFor(slug)
    if (status.phase === 'conflict') return false
    const local = localSave(spec)
    if (!local) return false
    if (status.phase !== 'synced') return reconcile(spec, { adopt: false })
    setStatus(slug, { phase: 'syncing', message: '' })
    return push(spec, local, status.revision)
  }

  /**
   * Settles a conflict. `device` overwrites the account copy the player was
   * shown; `account` replaces this device's progress and returns true so the
   * caller can reload the game from storage.
   */
  async function resolve(
    slug: string,
    keep: 'device' | 'account',
  ): Promise<boolean> {
    const spec = gameSaveBySlug(slug)
    const store = storage(slug)
    const status = statusFor(slug)
    if (!spec || !store || status.phase !== 'conflict') return false
    if (keep === 'account') {
      if (!status.remote) return false
      restoreGameSave(spec, store, status.remote)
      writeMark(slug, status.remoteRevision, status.remote)
      setStatus(slug, {
        phase: 'synced',
        revision: status.remoteRevision,
        syncedAt: new Date().toISOString(),
        remote: null,
        remoteRevision: null,
        message: 'Loaded your progress from your account.',
      })
      return true
    }
    const local = localSave(spec)
    if (!local) return false
    setStatus(slug, { phase: 'syncing', message: '' })
    return push(spec, local, status.remoteRevision)
  }

  /** A backup the player can keep as a file. Works signed out. */
  function exportBackup(slug: string): string {
    const spec = gameSaveBySlug(slug)
    const local = spec ? localSave(spec) : null
    return local ? JSON.stringify(local) : ''
  }
  /**
   * Replaces this device's progress with a backup. Returns true so the caller
   * can reload the game from storage; an invalid backup changes nothing.
   */
  function importBackup(slug: string, text: string): boolean {
    const spec = gameSaveBySlug(slug)
    const store = storage(slug)
    if (!spec || !store) return false
    let save: GameSaveEnvelope
    try {
      save = parseGameSave(spec, text)
    } catch {
      setStatus(slug, {
        message: 'That file is not a save for this game. Nothing was changed.',
      })
      return false
    }
    restoreGameSave(spec, store, save)
    setStatus(slug, { message: 'Backup restored on this device.' })
    return true
  }

  return {
    statuses,
    statusFor,
    prepare,
    autosave,
    watch,
    unwatch,
    saveNow,
    resolve,
    exportBackup,
    importBackup,
  }
})
