import type { GameExperience } from '../types'

export const ALCHEMY_LAB_EXPERIENCE: GameExperience = {
  key: 'alchemy-lab',
  title: 'Alchemy Lab',
  routes: ['/play/alchemy-lab'],
  introMode: 'none',
  introVersion: 1,
  loading: {
    heading: 'Lighting the candles...',
    messages: [
      'Dusting three hundred empty places...',
      'Setting out four little globes...',
      'Asking the cauldron to stop humming...',
      'Sweeping up the last glass you broke...',
      'Hiding the answers in the riddles...',
      'Reminding Water that Fire is a friend...',
      'Finding the page the grimoire lost...',
      'Tasting the cauldron. Regretting it...',
    ],
  },
}
