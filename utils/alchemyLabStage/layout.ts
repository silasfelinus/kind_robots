// Where everything in the laboratory stands. The drawing and the buttons both
// read this, so a globe is always under the finger that taps it.
import { type Familiar, FIGURES } from '../alchemyLab/secrets'
import type { Box, RoomPlan, Spot } from './stage'

export interface LabLayout {
  wide: boolean
  columns: number
  /** One place on the shelves for each globe of an alcove, left to right. */
  places: Spot[]
  /** Size of the button around each place, name plate included. */
  cell: { width: number; height: number }
  /** Distance from the middle of a globe to the top of its name plate. */
  plate: number
  shelf: Box
  /** Bar over the shelves: which alcove, and the way to the next. */
  sign: Box
  /** Room around the cauldron, where globes wait and answers appear. */
  hearth: Box
  pot: Spot
  /** Where the first and the second ingredient hang. */
  waiting: [Spot, Spot]
  /** The line that says what just happened. */
  words: Box
  /** What was found lately and what is close at hand. */
  bench: Box
  room: Omit<RoomPlan, 'tint' | 'seed'>
  /** What hangs on the wall and who sits about, once they have moved in. */
  portrait: Box
  company: Record<Familiar, Spot>
  /** One place for each figure of the ceiling. */
  sky: Spot[]
}

const EDGE = 10

export function layoutLab(width: number, height: number): LabLayout {
  const wide = width > height * 1.05
  // A phone on its side has no height to spare.
  const short = height < 460
  const signHeight = short ? 40 : 48
  const benchHeight = short ? 54 : 72
  const wordsHeight = short ? 44 : 58
  const columns = 6
  const lines = 5

  const shelfWidth = wide
    ? Math.min(width * 0.6, (height - signHeight) * 1.35)
    : Math.min(width, 760)
  const left = wide ? EDGE : (width - shelfWidth) / 2 + 6
  const right = wide ? EDGE + shelfWidth : (width + shelfWidth) / 2 - 6
  const top = signHeight + (wide ? 6 : 0)
  const tallest = wide
    ? height - top - EDGE
    : (height - top - benchHeight) * 0.61
  const across = (right - left - 20) / columns
  const down = Math.min((tallest - 14) / lines, across * 1.32)
  const bottom = top + down * lines + 14
  const shelf: Box = { left, top, right, bottom }

  // A tall phone has room to wrap long names onto a second line.
  const plate =
    across < 80 && down > 64 ? 24 : Math.max(14, Math.min(24, down * 0.23))
  const r = Math.min(across * 0.42, (down - plate - 8) / 2.42)
  const rows: number[] = []
  const places: Spot[] = []
  for (let line = 0; line < lines; line++) {
    const board = top + 8 + down * (line + 1) - plate
    rows.push(board)
    for (let column = 0; column < columns; column++)
      places.push({
        x: left + 10 + across * (column + 0.5),
        y: board - r * 1.34,
        r,
      })
  }

  const hearth: Box = wide
    ? {
        left: right + EDGE,
        top: signHeight,
        right: width - EDGE,
        bottom: height,
      }
    : { left: 0, top: bottom, right: width, bottom: height }
  const middle = (hearth.left + hearth.right) / 2
  const ground = hearth.bottom - benchHeight - wordsHeight
  const room = ground - hearth.top
  const potRadius = Math.min(
    (hearth.right - hearth.left) * 0.27,
    room / (wide ? 4.1 : 3.15),
    150,
  )
  const pot: Spot = {
    x: middle,
    y: ground - potRadius * 1.46,
    r: potRadius,
  }
  const hang = Math.min(potRadius * 0.42, 46)
  const waitAt = pot.y - potRadius * 0.62 - hang
  const windowHalf = Math.min(potRadius * 1.15, room * 0.3)

  const candles: RoomPlan['candles'] = [-1, 1].flatMap((side) => [
    {
      x: middle + side * Math.min(potRadius * 1.75, middle - hearth.left - 22),
      y: pot.y + potRadius * 1.05,
      size: potRadius * 0.36,
      floating: false,
    },
    {
      x: middle + side * Math.min(potRadius * 1.5, middle - hearth.left - 30),
      y: hearth.top + room * (side < 0 ? 0.24 : 0.17),
      size: potRadius * 0.2,
      floating: true,
    },
  ])

  const pet = Math.max(18, Math.min(42, potRadius * 0.42))
  const half = (hearth.right - hearth.left) / 2
  const beside = Math.min(potRadius * (wide ? 1.42 : 2.5), half - pet - 4)
  const sideRoom = wide ? half - windowHalf : 0
  /** Beside the two globes that wait over the cauldron. */
  const free = half - hang * 2.25
  const portraitWide = wide
    ? Math.max(34, Math.min(sideRoom - 18, 104, room * 0.31))
    : Math.max(32, Math.min(potRadius * 0.95, 76, free - 14))
  const portraitLeft = wide
    ? middle - windowHalf - sideRoom / 2 - portraitWide / 2
    : hearth.right - 8 - portraitWide
  const portrait: Box = {
    left: portraitLeft,
    top: hearth.top + 10,
    right: portraitLeft + portraitWide,
    bottom: hearth.top + 10 + portraitWide * 1.26,
  }
  /** Those on the wall have to fit beside the window. */
  const small = wide
    ? Math.max(13, Math.min(pet, sideRoom / 2 - 3))
    : Math.min(pet, free / 2 - 6)
  const beak = Math.max(
    13,
    Math.min(pet, (portrait.left - middle - hang * 2.25) / 2 - 4),
  )
  const company: LabLayout['company'] = {
    cat: { x: middle - beside, y: ground - pet * 1.05, r: pet },
    frog: { x: middle + beside, y: ground - pet * 1.05, r: pet },
    bat: {
      x: wide ? middle + windowHalf + sideRoom / 2 : hearth.left + small + 8,
      y: hearth.top + small + 2,
      r: small,
    },
    // Under the portrait, or next to it where there is no height to spare.
    bird:
      wide || ground - portrait.bottom > pet * 2.05 + small * 2 + 6
        ? {
            x: (portrait.left + portrait.right) / 2,
            y: portrait.bottom + small + 6,
            r: small,
          }
        : { x: portrait.left - beak - 4, y: hearth.top + beak + 6, r: beak },
  }

  // Beside the window where there is one, and in two rows where there is none.
  const skyTop = hearth.top + 8
  const skyHigh = waitAt - hang - skyTop
  const sky = FIGURES.map((_, index): Spot => {
    const side = index % 2
    const step = Math.floor(index / 2)
    if (wide) {
      const r = Math.min(sideRoom / 4.6, skyHigh / 9)
      const column = step % 2
      const row = Math.floor(step / 2) + (column ? 0.5 : 0)
      return {
        x:
          middle +
          (side ? 1 : -1) * (windowHalf + sideRoom * (0.28 + column * 0.46)),
        y: skyTop + skyHigh * (0.14 + row * 0.235),
        r,
      }
    }
    const across = (hearth.right - hearth.left) / 7
    return {
      x: hearth.left + across * (step + (side ? 0.28 : 0.72)),
      y: skyTop + skyHigh * (side ? 0.3 : 0.78),
      r: Math.min(across * 0.34, skyHigh * 0.24),
    }
  })

  return {
    portrait,
    company,
    sky,
    wide,
    columns,
    places,
    cell: { width: across, height: down },
    plate: r * 1.34 + 3,
    shelf,
    sign: { left, top: 0, right, bottom: signHeight },
    hearth,
    pot,
    waiting: [
      { x: middle - hang * 1.25, y: waitAt, r: hang },
      { x: middle + hang * 1.25, y: waitAt, r: hang },
    ],
    words: {
      left: hearth.left,
      top: ground,
      right: hearth.right,
      bottom: ground + wordsHeight,
    },
    bench: {
      left: hearth.left,
      top: hearth.bottom - benchHeight,
      right: hearth.right,
      bottom: hearth.bottom,
    },
    room: {
      shelf,
      rows,
      board: plate,
      window: wide
        ? {
            left: middle - windowHalf,
            top: hearth.top + 14,
            right: middle + windowHalf,
            bottom: pot.y - potRadius * 0.35,
          }
        : null,
      floor: pot.y + potRadius * 0.95,
      pot,
      candles,
    },
  }
}
