// The twelve achievements, judged from progress alone so that the browser and
// the Holodeck agree on them.
import { COLLECTIONS, ELEMENTS } from './catalog'
import { type LabProgress, totals } from './progress'

export interface LabAchievement {
  /** Also the last part of the site achievement's trigger code. */
  id: string
  name: string
  requirement: string
  goal: number
  progress: (progress: LabProgress) => number
}

/** The starters were given, not discovered. */
export const discoveries = (progress: LabProgress): number =>
  Object.values(progress.found).filter(({ by }) => by !== null).length

/** The four starters count here, so 300 means a full laboratory. */
export const onShelf = (progress: LabProgress): number =>
  Object.keys(progress.found).length

const tagged = (tag: 'feline') =>
  ELEMENTS.filter(({ tags }) => tags.includes(tag)).map(({ id }) => id)

const collected = (ids: readonly string[]) => (progress: LabProgress) =>
  ids.filter((id) => id in progress.found).length

const collection = (id: string) =>
  COLLECTIONS.find((entry) => entry.id === id)?.elementIds ?? []

const FELINES = tagged('feline')
const PRIMORDIAL = collection('primordial')
const MAGIC = collection('magic')

export const LAB_ACHIEVEMENTS: readonly LabAchievement[] = [
  {
    id: 'first-spark',
    name: 'First Spark',
    requirement: 'Discover your first element',
    goal: 1,
    progress: discoveries,
  },
  {
    id: 'apprentice',
    name: 'Apprentice',
    requirement: 'Discover 25 elements',
    goal: 25,
    progress: onShelf,
  },
  {
    id: 'cauldron-connoisseur',
    name: 'Cauldron Connoisseur',
    requirement: 'Discover 100 elements',
    goal: 100,
    progress: onShelf,
  },
  {
    id: 'philosophers-stone',
    name: "Philosopher's Stone",
    requirement: 'Discover 200 elements',
    goal: 200,
    progress: onShelf,
  },
  {
    id: 'master-of-matter',
    name: 'Master of Matter',
    requirement: 'Discover all 300 elements',
    goal: 300,
    progress: onShelf,
  },
  {
    id: 'breaking-bad',
    name: 'Breaking Bad',
    requirement: 'Smash 50 globes',
    goal: 50,
    progress: (progress) => totals(progress).smashes,
  },
  {
    id: 'nine-lives',
    name: 'Nine Lives',
    requirement: 'Discover all nine cats',
    goal: FELINES.length,
    progress: collected(FELINES),
  },
  {
    id: 'witch-please',
    name: 'Witch, Please',
    requirement: 'Complete Magic & Mythology',
    goal: MAGIC.length,
    progress: collected(MAGIC),
  },
  {
    id: 'thanks-for-all-the-fish',
    name: 'Thanks for All the Fish',
    requirement: 'Discover 42',
    goal: 1,
    progress: collected(['forty-two']),
  },
  {
    id: 'mad-scientist',
    name: 'Mad Scientist',
    requirement: 'Attempt 100 recipes that make nothing',
    goal: 100,
    progress: (progress) => totals(progress).failures,
  },
  {
    id: 'elementary-my-dear',
    name: 'Elementary, My Dear',
    requirement: 'Complete Primordial Elements',
    goal: PRIMORDIAL.length,
    progress: collected(PRIMORDIAL),
  },
  {
    id: 'no-spoilers',
    name: 'No Spoilers',
    requirement: 'Discover 50 elements without using their hints',
    goal: 50,
    progress: (progress) =>
      Object.entries(progress.found).filter(
        ([id, { by }]) => by !== null && !(id in progress.hints),
      ).length,
  },
]

export const earnedAchievements = (progress: LabProgress): string[] =>
  LAB_ACHIEVEMENTS.filter(
    (entry) => entry.progress(progress) >= entry.goal,
  ).map(({ id }) => id)
