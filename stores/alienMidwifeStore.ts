// Alien Midwife on this device: the shift somebody is in the middle of, how
// many they have finished, and whether they want the sound.
import { defineStore } from 'pinia'
import {
  safeGetLocalStorage,
  safeSetLocalStorage,
} from '~/stores/helpers/safeStorage'
import type { Kept } from '~/utils/alienMidwife/keep'
import { keep, recall } from '~/utils/alienMidwife/keep'

const SAVE_KEY = 'alienMidwifeShift'
const shelf = { getItem: safeGetLocalStorage, setItem: safeSetLocalStorage }

export const useAlienMidwifeStore = defineStore('alienMidwife', () => ({
  load: (): Kept => recall(shelf, SAVE_KEY),
  save: (kept: Kept) => keep(shelf, SAVE_KEY, kept),
}))
