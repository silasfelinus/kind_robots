import type { GameExperience } from '../types'

export const KIND_BAND_EXPERIENCE: GameExperience = {
  key: 'kind-band',
  title: 'Kind Band',
  routes: ['/play/kind-band'],
  introMode: 'none',
  introVersion: 1,
  loading: {
    poster: '/images/kind-band/kind-band-splash.webp',
    heading: 'Tuning up the band...',
    messages: [
      'Polishing all three sides...',
      'Tuning a thing that cannot be tuned...',
      'Asking the violins to keep it down...',
      'Seating six hundred triangle enthusiasts...',
      'Pressing the cape...',
      'Explaining the cowbell to the oboes...',
      'Counting the rests. There are a great many rests...',
      'Someone requested more cowbell. Noted...',
      'Checking that the beater is not a teaspoon...',
      'Telling the spoons it is finally their turn...',
      'Asking the harmonica to breathe normally...',
    ],
  },
}
