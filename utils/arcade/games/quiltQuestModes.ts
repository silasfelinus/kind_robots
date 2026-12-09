import { mulberry32 } from '../curve'
import { endlessBlock, QUILT_FRAMES, QUILT_PICTURES } from './quiltQuestBlocks'

export const QUILT_MEDALS = { over90: 1, clean: 2, swift: 4 } as const
export function quiltMedals(
  share: number,
  snapped: boolean,
  ticks: number,
  par: number,
) {
  return (
    (share >= 90 ? QUILT_MEDALS.over90 : 0) |
    (!snapped ? QUILT_MEDALS.clean : 0) |
    (ticks <= par ? QUILT_MEDALS.swift : 0)
  )
}

export function dailyQuiltPlan(day: string) {
  const seed = Number(day.replaceAll('-', '')) >>> 0
  const rng = mulberry32(seed)
  const difficulty = 3 + Math.floor(rng() * 19)
  return {
    day,
    seed,
    block: {
      ...endlessBlock(difficulty),
      frame: QUILT_FRAMES[Math.floor(rng() * QUILT_FRAMES.length)]!,
      picture: QUILT_PICTURES[Math.floor(rng() * QUILT_PICTURES.length)]!,
      unlock: null,
    },
  }
}

export const QUILT_MASTERY = [
  {
    id: 'quilt-war',
    title: 'Quilt War',
    hint: 'Finish a competitive two-needle match',
  },
  {
    id: 'two-needles',
    title: 'Two Needles',
    hint: 'Finish a quilt together in co-op',
  },
  {
    id: 'relay-stitch',
    title: 'Relay Stitch',
    hint: 'Join a partner thread into a complete seam',
  },
  { id: 'first-block', title: 'First Block', hint: 'Finish a quilt' },
  {
    id: 'over-ninety',
    title: 'Over Ninety',
    hint: 'Claim 90 percent of a quilt',
  },
  { id: 'no-snap', title: 'No Snap', hint: 'Finish without snapping' },
  {
    id: 'swift-stitch',
    title: 'Swift Stitch',
    hint: 'Finish before the original stitch clock budget',
  },
  {
    id: 'all-gold',
    title: 'Golden Thread',
    hint: 'Earn all five golden thimbles',
  },
  { id: 'heirloom', title: 'Heirloom', hint: 'Complete the story' },
  {
    id: 'grand-knot',
    title: 'Grand Knot',
    hint: 'Finish the secret frame',
    secret: true,
  },
  { id: 'daily-quilt', title: 'Daily Quilter', hint: 'Complete a Daily Quilt' },
  { id: 'endless-ten', title: 'Ten Quilts', hint: 'Finish ten Endless quilts' },
  {
    id: 'endless-twenty',
    title: 'Twenty Quilts',
    hint: 'Finish twenty Endless quilts',
  },
  {
    id: 'full-roster',
    title: 'Full Spool',
    hint: 'Finish an Endless quilt after meeting the entire foe roster',
  },
  {
    id: 'all-medals',
    title: 'Master Quilter',
    hint: 'Earn all three medals on every campaign block',
  },
] as const
