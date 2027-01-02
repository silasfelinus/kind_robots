import first from './ual1MotionPreviews.json'
import second from './ual2MotionPreviews.json'

export const studioMotionLibraries = [
  {
    id: 'quaternius-ual1-standard',
    title: 'Universal Animation Library',
    publisher: 'Quaternius',
    edition: 'Standard',
    license: 'CC0-1.0',
    rigFamily: 'humanoid',
    snapshot: 'March 2025',
    sourceUrl: 'https://opengameart.org/content/universal-animation-library',
    ...first,
  },
  {
    id: 'quaternius-ual2-standard',
    title: 'Universal Animation Library 2',
    publisher: 'Quaternius',
    edition: 'Standard',
    license: 'CC0-1.0',
    rigFamily: 'humanoid',
    snapshot: 'January 2026',
    sourceUrl: 'https://opengameart.org/content/universal-animation-library-2',
    ...second,
  },
]
