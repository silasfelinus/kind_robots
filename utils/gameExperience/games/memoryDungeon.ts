import type { GameExperience } from '../types'

export const MEMORY_DUNGEON_EXPERIENCE: GameExperience = {
  key: 'memory-dungeon',
  title: 'Memory Dungeon',
  routes: ['/play/memory'],
  introMode: 'page',
  introVersion: 1,
  loading: {
    heading: 'Descending into the Memory Dungeon...',
    messages: [
      'Lighting the lanterns one floor at a time...',
      'Pip is sorting the mail by how loudly it rattles...',
      'Teaching the cards to lie face down and keep a secret...',
      'Counting the moons. There are still too many...',
      'The briars are rearranging the map again...',
      'Asking the Oracle’s Eye to blink less dramatically...',
      'Hammering a fresh shield out of an old promise...',
      'Rowan is taking notes. Rowan is always taking notes...',
      'Unlocking a door that was not there a moment ago...',
      'Asking the stairwell why it smells like wet leaves...',
      'Shuffling memories until two of them match...',
      'Convincing your reflection to make the same face as you...',
      'Leaving a light on in the crooked House on the hill...',
      'Hiding the loot under a rug that is clearly a trapdoor...',
      'Reminding the dungeon that a pair is, legally, two...',
      'Morrow is reading your spreadsheet. Morrow is delighted...',
    ],
  },
}
