import type { GameExperience } from '../types'

export const BHOP_RING_EXPERIENCE: GameExperience = {
  key: 'bhop-ring',
  title: 'Bhop Ring',
  routes: ['/play/bhop-ring'],
  introMode: 'none',
  introVersion: 1,
  loading: {
    heading: 'Raking the ring...',
    messages: [
      'Lighting the middle...',
      'Measuring the circle. Still round...',
      'Waking the Dust Hounds...',
      'Asking the Shy One to look away...',
      'Greasing the Sweepers...',
      'Counting mines. Counting again...',
      'Tying your shoes, both of them...',
      'Charging the Magnet. Hide your keys...',
      'Teaching the Stomper to count to three...',
      'Handing the Lobber more orbs...',
      'Oiling the Spinner until it stops squeaking...',
      'Sweeping up after the Sweepers...',
      'Painting the finish line. It is a circle...',
      'Checking the wind. There will be more...',
      'Feeding the hounds. They are still hungry...',
      'Removing friction where possible...',
    ],
  },
}
