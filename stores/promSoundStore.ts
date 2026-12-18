import {
  DEFAULT_PROM_MIX,
  PROM_MIX_KEY,
  createPromSound,
  type PromCue,
  type PromMood,
} from '~/utils/cometAcademy/sound'
import { defineMoodSoundStore } from './helpers/moodSoundStore'

export const usePromSoundStore = defineMoodSoundStore<PromMood, PromCue>(
  'promSound',
  {
    storageKey: PROM_MIX_KEY,
    defaults: DEFAULT_PROM_MIX,
    initialMood: 'title',
    create: createPromSound,
  },
)
