import type { QuestBook } from '../types'

export const MEMORY_DUNGEON_QUESTS: QuestBook = {
  game: 'memory-dungeon',
  title: 'Memory Dungeon',
  daily: [
    { id: 'daily-descent', title: 'Into the Dark', description: 'Begin a Classic Match expedition.', metric: 'classic-started', target: 1, stars: 1 },
    { id: 'daily-pairs', title: 'Pieces of Yesterday', description: 'Match eight Classic pairs.', metric: 'classic-pair', target: 8, stars: 1 },
    { id: 'daily-floor', title: 'Down Another Stair', description: 'Clear one Classic floor.', metric: 'classic-floor', target: 1, stars: 1 },
    { id: 'daily-challenge', title: 'The Oracle Blinks', description: 'Win one Classic Oracle challenge.', metric: 'classic-challenge', target: 1, stars: 2 },
  ],
  weekly: [
    { id: 'weekly-descent', title: 'Old Familiar Shadows', description: 'Begin four Classic expeditions.', metric: 'classic-started', target: 4, stars: 3 },
    { id: 'weekly-pairs', title: 'Memory Collector', description: 'Match sixty Classic pairs.', metric: 'classic-pair', target: 60, stars: 3 },
    { id: 'weekly-floor', title: 'Stairs Without End', description: 'Clear six Classic floors.', metric: 'classic-floor', target: 6, stars: 4 },
    { id: 'weekly-challenge', title: 'Outwit the Oracle', description: 'Win four Classic Oracle challenges.', metric: 'classic-challenge', target: 4, stars: 4 },
  ],
  evergreen: [
    { id: 'ever-descent', title: 'First Footfall', description: 'Begin a Classic expedition.', metric: 'classic-started', target: 1, stars: 2 },
    { id: 'ever-pairs', title: 'A Hundred Fragments', description: 'Match one hundred Classic pairs.', metric: 'classic-pair', target: 100, stars: 5 },
    { id: 'ever-floor', title: 'A Mind Like a Maze', description: 'Clear twenty Classic floors.', metric: 'classic-floor', target: 20, stars: 6 },
    { id: 'ever-challenge', title: 'Oracle’s Equal', description: 'Win ten Classic Oracle challenges.', metric: 'classic-challenge', target: 10, stars: 5 },
    { id: 'ever-realities', title: 'Across All Realities', description: 'Complete all twelve distinct campaign realities through play.', metric: 'realm-completed', target: 12, stars: 12 },
  ],
}
