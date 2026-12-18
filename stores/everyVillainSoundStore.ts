import {
  DEFAULT_TACTICS_MIX,
  TACTICS_MIX_KEY,
  createTacticsSound,
  type TacticsCue,
  type TacticsMood,
} from '~/utils/everyVillainTactics/sound'
import { defineMoodSoundStore } from './helpers/moodSoundStore'

export const useEveryVillainSoundStore = defineMoodSoundStore<
  TacticsMood,
  TacticsCue
>('everyVillainSound', {
  storageKey: TACTICS_MIX_KEY,
  defaults: DEFAULT_TACTICS_MIX,
  initialMood: 'title',
  create: createTacticsSound,
})
