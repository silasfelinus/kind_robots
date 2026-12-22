// Kind Band on this device: best scores, settings and the one recording a
// player brought. The recording stays in the browser's own database and is
// never sent anywhere.
import { defineStore } from 'pinia'
import { ref, toRaw } from 'vue'
import {
  safeGetLocalStorage,
  safeParseObject,
  safeSetLocalStorage,
} from '~/stores/helpers/safeStorage'
import { soundFrom } from '~/utils/kindBand/hero/nam/recordings'
import type { KeptRecording, KindBandSave } from '~/utils/kindBand/save'
import { DEFAULT_SAVE } from '~/utils/kindBand/save'

const SAVE_KEY = 'kindBandSave'
const DATABASE = 'kindBand'
const SHELF = 'recordings'
const SLOT = 'mine'
// The media share first; the copy delivered with the app until it gets there.
const SOUND_PLACES = ['/images/audio/kind-band/nam/', '/kind-band/nam/']

async function shelf<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | null> {
  return new Promise((resolve) => {
    try {
      const opening = indexedDB.open(DATABASE, 1)
      opening.onupgradeneeded = () => opening.result.createObjectStore(SHELF)
      opening.onerror = () => resolve(null)
      opening.onsuccess = () => {
        const database = opening.result
        try {
          const transaction = database.transaction(SHELF, mode)
          const request = run(transaction.objectStore(SHELF))
          transaction.oncomplete = () => {
            database.close()
            resolve(request.result ?? null)
          }
          transaction.onabort = () => {
            database.close()
            resolve(null)
          }
        } catch {
          database.close()
          resolve(null)
        }
      }
    } catch {
      resolve(null)
    }
  })
}

export const useKindBandStore = defineStore('kindBand', () => {
  const save = ref<KindBandSave>(structuredClone(DEFAULT_SAVE))

  function load(): KindBandSave {
    const stored = safeParseObject<Partial<KindBandSave>>(
      safeGetLocalStorage(SAVE_KEY),
      {},
    )
    save.value = {
      ...structuredClone(DEFAULT_SAVE),
      ...stored,
      settings: {
        ...DEFAULT_SAVE.settings,
        still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        ...stored.settings,
      },
      best: { ...stored.best },
    }
    return structuredClone(toRaw(save.value))
  }

  function keep(next: KindBandSave) {
    save.value = next
    safeSetLocalStorage(SAVE_KEY, JSON.stringify(next))
  }

  const keepRecording = (recording: KeptRecording) =>
    shelf('readwrite', (store) => store.put(recording, SLOT))
  const loadRecording = () =>
    shelf<KeptRecording>('readonly', (store) => store.get(SLOT))
  const forgetRecording = () =>
    shelf('readwrite', (store) => store.delete(SLOT))

  const loadSound = soundFrom(SOUND_PLACES)

  return {
    save,
    load,
    keep,
    keepRecording,
    loadRecording,
    forgetRecording,
    loadSound,
  }
})
