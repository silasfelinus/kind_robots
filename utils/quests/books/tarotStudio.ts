import type { QuestBook } from '../types'

export const TAROT_QUESTS: QuestBook = {
  game: 'tarot-studio',
  title: 'Kind Tarot',
  daily: [
    {
      id: 'daily-companion',
      title: 'A Moment of Reflection',
      description: 'Choose a tarot reading.',
      metric: 'reading-visited',
      target: 1,
      stars: 1,
    },
    {
      id: 'daily-shuffle',
      title: 'A New Perspective',
      description: 'Draw a fresh spread.',
      metric: 'spread-drawn',
      target: 1,
      stars: 1,
    },
    {
      id: 'daily-sky',
      title: 'Look to the Stars',
      description: 'Visit your birth chart.',
      metric: 'chart-visited',
      target: 1,
      stars: 1,
    },
  ],
  weekly: [
    {
      id: 'weekly-spreads',
      title: 'Many Paths',
      description: 'Choose seven readings.',
      metric: 'reading-visited',
      target: 7,
      stars: 3,
    },
    {
      id: 'weekly-study',
      title: 'The Arcana Archive',
      description: 'Study three tarot cards.',
      metric: 'card-studied',
      target: 3,
      stars: 3,
    },
    {
      id: 'weekly-sky',
      title: 'A Week of Stars',
      description: 'Visit your birth chart three times.',
      metric: 'chart-visited',
      target: 3,
      stars: 3,
    },
  ],
  evergreen: [
    {
      id: 'ever-chart',
      title: 'A Sky of Your Own',
      description: 'Create a birth profile.',
      metric: 'profile-created',
      target: 1,
      stars: 3,
    },
    {
      id: 'ever-arcana',
      title: 'Keeper of the Arcana',
      description: 'Explore the meanings of twenty-two tarot cards.',
      metric: 'card-studied',
      target: 22,
      stars: 8,
    },
    {
      id: 'ever-collection',
      title: 'A Little Treasure',
      description: 'Open your first collectible pack.',
      metric: 'pack-opened',
      target: 1,
      stars: 2,
    },
  ],
}
