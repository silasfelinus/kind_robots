import type { GameExperience } from '../types'

export const WIZBATTLE_EXPERIENCE: GameExperience = {
  key: 'wizbattle',
  title: 'WizBattle',
  routes: ['/play/wizbattle'],
  introMode: 'none',
  introVersion: 1,
  loading: {
    poster: '/wizbattle/wizbattle-splash.webp',
    heading: 'Opening the drain...',
    messages: [
      'Hosing down the arena...',
      'Inflating the superballs...',
      'Reminding the sponsors what they signed...',
      'Asking everybody to stop licking the walls...',
      'Teaching a mushroom to aim...',
      'Counting arms. Counting them again...',
      'Oiling the pushcart. It did not help...',
      'Measuring heads, for no reason...',
      'Moving the drain. It moved back...',
      'Reading the winner their rights...',
    ],
  },
}
