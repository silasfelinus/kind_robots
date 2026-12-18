import type { GameExperience } from '../types'

export const SLIME_CITY_EXPERIENCE: GameExperience = {
  key: 'slime-city',
  title: 'Slime City',
  routes: ['/play/slime-city'],
  introMode: 'page',
  introVersion: 1,
  pageOwnsHelp: true,
  loading: {
    heading: 'Entering Slime City...',
    messages: [
      'Auditor Prime Gilt is reviewing your paperwork...',
      'Mopping the alleys. The alleys are mopping back...',
      'Counting the Exchange’s money twice, then once more for luck...',
      'Asking Ironjaw nicely to stop chewing the streetlights...',
      'Shuffling a deck that is slightly damp...',
      'The Bloodfairies are doing their eyeliner. Please hold...',
      'Negotiating a ceasefire between two vending machines...',
      'Checking the Undertow for anything that bites...',
      'Topping up the neon with something festive and radioactive...',
      'Gilt has found a typo in your soul. It will be invoiced...',
      'Peeling yesterday’s goo off the bus stop...',
      'Catgirls have claimed the warm side of the server rack...',
      'Reminding the Riot that the lanes are not snacks...',
      'Polishing the slimes until they are legally translucent...',
      'Teaching a slime to hold a fork. Briefly.',
      'Reading the fine print. The fine print is reading back...',
    ],
  },
}
