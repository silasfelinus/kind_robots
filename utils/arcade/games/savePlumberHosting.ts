/** Save the Plumber maker courses on an account: what both sides agree on (t-027). */
export const PLUMBER_COURSE_TAGS = [
  'speed',
  'puzzle',
  'explore',
  'gentle',
  'tough',
  'swim',
  'glide',
  'space',
  'boss',
  'story',
] as const
export type PlumberCourseTag = (typeof PLUMBER_COURSE_TAGS)[number]

export const PLUMBER_COURSE_REPORT_REASONS = [
  { id: 'words', label: 'Hurtful or adult words' },
  { id: 'unfair', label: 'Cannot be finished' },
  { id: 'copy', label: 'Copies someone’s course' },
  { id: 'other', label: 'Something else' },
] as const

export const PLUMBER_COURSE_SORTS = [
  { id: 'new', label: 'Newest' },
  { id: 'top', label: 'Best rated' },
  { id: 'played', label: 'Most played' },
  { id: 'hard', label: 'Hardest' },
] as const
export type HostedCourseSort = (typeof PLUMBER_COURSE_SORTS)[number]['id']

export type HostedCourse = {
  code: string
  title: string
  summary: string
  theme: number
  tags: string[]
  builder: string
  mine: boolean
  spoiler: boolean
  forkable: boolean
  version: number
  published: boolean
  removed: boolean
  removedNote?: string
  /** The server has replayed a clear of this version. */
  proven: boolean
  clearTicks: number | null
  /** The viewer has a checked clear of this version. */
  cleared: boolean
  forkedFrom: { code: string; title: string } | null
  updatedAt: string
  rating: number
  ratings: number
  /** Runs and checked clears by signed-in players other than the builder. */
  attempts: number
  clears: number
  bestTicks: number | null
  /** Its share code, or null while a spoiler course is unopened. */
  level: string | null
}

export type OpenedCourse = Omit<HostedCourse, 'level'> & {
  level: string
  opened: number
  versions: { version: number; savedAt: string; proven: boolean }[]
}

export type CourseReport = {
  id: number
  reason: string
  detail: string
  status: string
  createdAt: string
  reporter: string
  course: { code: string; title: string; builder: string; removed: boolean }
}
