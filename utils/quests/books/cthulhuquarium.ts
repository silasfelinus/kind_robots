// Cthulhuquarium quest book: Charlotte's Errands, chalked on the shop slate.
// Metrics are reported by stores/cthulhuquariumTankStore.ts, each one only
// after the server confirms the deed (a feed, a summoning, a cleaning...).
// Loading the tank, settling offline time or replaying a scene never counts.
import type { QuestBook } from '../types'

export const CTHULHUQUARIUM_QUEST_GAME = 'cthulhuquarium'

export const CTHULHUQUARIUM_QUESTS: QuestBook = {
  game: CTHULHUQUARIUM_QUEST_GAME,
  title: 'Charlotte’s Errands',
  daily: [
    {
      id: 'daily-feed',
      title: 'Feeding Time',
      description: 'Feed the tank’s occupants five times. Mind the fingers.',
      metric: 'occupant-fed',
      target: 5,
      stars: 1,
    },
    {
      id: 'daily-clean',
      title: 'Scrub the Glass',
      description: 'Scrape thirty smears of ichor off the glass.',
      metric: 'glass-scrubbed',
      target: 30,
      stars: 1,
    },
    {
      id: 'daily-coins',
      title: 'Tithe of the Deep',
      description: 'Tap twenty coins up from the gravel before they sink.',
      metric: 'coin-gathered',
      target: 20,
      stars: 1,
    },
    {
      id: 'daily-summon',
      title: 'New Arrival',
      description: 'Bring one more creature home from the Market.',
      metric: 'creature-summoned',
      target: 1,
      stars: 2,
    },
    {
      id: 'daily-upgrade',
      title: 'Shore Up the Tank',
      description: 'Buy one upgrade for the tank. Something always cracks.',
      metric: 'tank-upgraded',
      target: 1,
      stars: 2,
    },
  ],
  weekly: [
    {
      id: 'weekly-feed',
      title: 'Bottomless Appetites',
      description: 'Feed the tank’s occupants forty times this week.',
      metric: 'occupant-fed',
      target: 40,
      stars: 3,
    },
    {
      id: 'weekly-summon',
      title: 'Full House',
      description: 'Bring five creatures home from the Market this week.',
      metric: 'creature-summoned',
      target: 5,
      stars: 3,
    },
    {
      id: 'weekly-clean',
      title: 'Spotless, Almost',
      description: 'Scrape three hundred smears off the glass this week.',
      metric: 'glass-scrubbed',
      target: 300,
      stars: 3,
    },
    {
      id: 'weekly-upgrade',
      title: 'Renovations',
      description: 'Buy three tank upgrades this week.',
      metric: 'tank-upgraded',
      target: 3,
      stars: 3,
    },
    {
      id: 'weekly-decor',
      title: 'Redecorate the Abyss',
      description: 'Place two pieces of decor in the tank this week.',
      metric: 'decor-placed',
      target: 2,
      stars: 2,
    },
  ],
  evergreen: [
    {
      id: 'ever-species',
      title: 'A Proper Collection',
      description: 'Summon ten species you have never kept before.',
      metric: 'species-discovered',
      target: 10,
      stars: 4,
    },
    {
      id: 'ever-floor',
      title: 'Down the Stairs',
      description: 'Buy a key from Charlotte and open a deeper floor.',
      metric: 'floor-opened',
      target: 1,
      stars: 3,
    },
    {
      id: 'ever-sets',
      title: 'Set Pieces',
      description: 'Install three set pieces in the tank.',
      metric: 'set-installed',
      target: 3,
      stars: 3,
    },
    {
      id: 'ever-release',
      title: 'Catch and Release',
      description: 'Sell one creature back to the Market. It will remember.',
      metric: 'creature-released',
      target: 1,
      stars: 2,
    },
    {
      id: 'ever-decor',
      title: 'Interior Design',
      description: 'Place ten pieces of decor in the tank.',
      metric: 'decor-placed',
      target: 10,
      stars: 3,
    },
    {
      id: 'ever-finale',
      title: 'The Last Aquarium',
      description: 'Buy the last aquarium. You know what lives in it.',
      metric: 'last-aquarium',
      target: 1,
      stars: 5,
    },
  ],
}
