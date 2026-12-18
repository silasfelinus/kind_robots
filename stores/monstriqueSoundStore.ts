import {
  DEFAULT_MONSTRIQUE_MIX,
  MONSTRIQUE_MIX_KEY,
  MonstriqueSound,
  type MonstriqueCue,
  type MonstriqueMood,
} from '~/utils/monstrique/sound'
import { defineMoodSoundStore } from './helpers/moodSoundStore'

export const useMonstriqueSoundStore = defineMoodSoundStore<
  MonstriqueMood,
  MonstriqueCue
>('monstriqueSound', {
  storageKey: MONSTRIQUE_MIX_KEY,
  defaults: DEFAULT_MONSTRIQUE_MIX,
  initialMood: 'title',
  create: () => new MonstriqueSound(),
})
