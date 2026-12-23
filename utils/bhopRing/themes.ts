export type RingTheme = {
  id: string
  name: string
  sky: string
  horizon: string
  floor: string
  line: string
  goal: string
}

export const RING_THEMES: readonly RingTheme[] = [
  {
    id: 'dusk',
    name: 'Desert dusk',
    sky: '#2a1748',
    horizon: '#f08a5d',
    floor: '#a8664f',
    line: '#ffd9a0',
    goal: '#ffe66d',
  },
  {
    id: 'midnight',
    name: 'Midnight neon',
    sky: '#04040f',
    horizon: '#24135f',
    floor: '#12122b',
    line: '#4de3ff',
    goal: '#ff5cf4',
  },
  {
    id: 'aurora',
    name: 'Frozen aurora',
    sky: '#08263a',
    horizon: '#7fe0c3',
    floor: '#7fa9b8',
    line: '#ffffff',
    goal: '#b6ff7a',
  },
]

export const ringTheme = (id: string) =>
  RING_THEMES.find((theme) => theme.id === id) ?? RING_THEMES[0]!
