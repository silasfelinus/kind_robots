import type { GameExperience } from '../types'

export const ALIEN_MIDWIFE_EXPERIENCE: GameExperience = {
  key: 'alien-midwife',
  title: 'Alien Midwife',
  routes: ['/play/alien-midwife'],
  introMode: 'none',
  introVersion: 1,
  loading: {
    poster: '/alien-midwife/alien-midwife-splash.webp',
    heading: 'Washing all of your hands...',
    messages: [
      'Warming the Speculator...',
      'Asking the patient which end is up...',
      'Tuning an instrument that denies being one...',
      'Hanging the instructions the right way round...',
      'Telling Dennis to breathe...',
      'Telling Dennis to breathe less...',
      'Checking the expiry date on the jar...',
      'Rinsing the blender from last time...',
      'Counting the babies. Counting them again...',
      'Signing your certificate in advance...',
    ],
  },
}
