import type { GameExperience } from '../types'

export const BREAK_A_LEG_EXPERIENCE: GameExperience = {
  key: 'break-a-leg',
  title: 'Break a Leg!',
  routes: ['/play/break-a-leg'],
  introMode: 'none',
  introVersion: 1,
  loading: {
    heading: 'Raising the big top...',
    messages: [
      'Fluffing the crash pads...',
      'Asking the wall to hold still...',
      'Chalking the trapeze. And the floor. And the cat...',
      'Painting on one tear, for balance...',
      'Checking the helmet for new dents. Found some...',
      'Pointing the cannon slightly more upward...',
      'Reminding Debbie that stairs also work...',
      'Tightening the rope. Loosening the rope...',
      'Counting the exits. Debbie made another...',
      'Rehearsing the bow, in case it goes well...',
      'Rehearsing the limp, in case it does not...',
      'Telling gravity it is on in five...',
    ],
  },
}
