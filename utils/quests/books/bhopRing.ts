import type { QuestBook } from '../types'

export const BHOP_RING_QUESTS: QuestBook = {
  game: 'bhop-ring',
  title: 'Bhop Ring',
  daily: [
    {
      id: 'daily-rounds',
      title: 'Warm-Up Laps',
      description: 'Reach the middle five times.',
      metric: 'round-cleared',
      target: 5,
      stars: 1,
    },
    {
      id: 'daily-clean',
      title: 'Not a Scratch',
      description: 'Clear three rounds without being hit.',
      metric: 'clean-round',
      target: 3,
      stars: 1,
    },
    {
      id: 'daily-fast',
      title: 'Wind in Your Ears',
      description: 'Reach 20 speed in three rounds.',
      metric: 'fast-round',
      target: 3,
      stars: 2,
    },
    {
      id: 'daily-draft',
      title: 'Asking for Trouble',
      description: 'Draft four enemies.',
      metric: 'enemy-drafted',
      target: 4,
      stars: 1,
    },
  ],
  weekly: [
    {
      id: 'weekly-rounds',
      title: 'Ring Regular',
      description: 'Reach the middle forty times.',
      metric: 'round-cleared',
      target: 40,
      stars: 3,
    },
    {
      id: 'weekly-clean',
      title: 'Untouchable Week',
      description: 'Clear twenty rounds without being hit.',
      metric: 'clean-round',
      target: 20,
      stars: 4,
    },
    {
      id: 'weekly-fast',
      title: 'Speed Habit',
      description: 'Reach 20 speed in fifteen rounds.',
      metric: 'fast-round',
      target: 15,
      stars: 3,
    },
  ],
  evergreen: [
    {
      id: 'evergreen-rounds',
      title: 'Centered',
      description: 'Reach the middle two hundred times.',
      metric: 'round-cleared',
      target: 200,
      stars: 5,
    },
    {
      id: 'evergreen-draft',
      title: 'Your Own Worst Enemy',
      description: 'Draft one hundred enemies.',
      metric: 'enemy-drafted',
      target: 100,
      stars: 5,
    },
  ],
}
