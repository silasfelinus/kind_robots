import type { GameExperience } from '../types'

export const BOG_WITCH_EXPERIENCE: GameExperience = {
  key: 'bog-witch',
  title: 'Bog Witch',
  routes: ['/play/bog-witch'],
  introMode: 'none',
  introVersion: 1,
  loading: {
    heading: 'Lowering you into the bog...',
    messages: [
      'Counting the curses. Losing count...',
      'Asking the toad to move over...',
      'Checking the soup for boots...',
      'Finding the other boot...',
      'Letting the opossum finish dying...',
      'Telling the goose it is a guest here...',
      'Airing the hats...',
      'Waking the things that prefer to be asleep...',
    ],
  },
}
