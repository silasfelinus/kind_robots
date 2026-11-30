// Deterministic authored surprise distribution. Grumpy neighbours arrive in slice 2.
export type WindowSurprise =
  | 'snack'
  | 'toolbox'
  | 'cake'
  | 'sparky-wire'
  | 'grandpa'
  | 'leaky-pipe'
  | 'beehive'
  | 'balloon'
  | 'radio'
  | 'rascal-toolkit'
  | 'grumpy'
  | null
export function windowSurprise(
  city: number,
  tower: number,
  index: number,
): WindowSurprise {
  const roll = (city * 37 + tower * 19 + index * 11) % 41
  if (roll <= 1) return 'toolbox'
  if (roll <= 3) return 'cake'
  if (roll <= 9) return 'snack'
  if (roll <= 11) return 'sparky-wire'
  if (roll <= 13) return 'grandpa'
  if (roll <= 15) return 'leaky-pipe'
  if (roll <= 17) return 'beehive'
  if (roll <= 19) return 'balloon'
  if (roll <= 21) return 'radio'
  if (roll <= 23) return 'rascal-toolkit'
  if (city >= 6 && city <= 10 && roll <= 25) return 'grumpy'
  return null
}
export const WINDOW_SURPRISE_REWARDS = {
  snack: { charge: 8, points: 100, label: 'SNACK!', symbol: '+' },
  toolbox: { charge: 18, points: 150, label: 'TOOLBOX!', symbol: 'T' },
  cake: { charge: 4, points: 500, label: 'PARTY!', symbol: 'C' },
  'sparky-wire': { charge: -12, points: 250, label: 'SPARK!', symbol: '!' },
  grandpa: { charge: 0, points: 350, label: 'THANK YOU!', symbol: 'G' },
  'leaky-pipe': { charge: 0, points: 180, label: 'PIPE FIXED!', symbol: 'P' },
  beehive: { charge: 12, points: 200, label: 'HONEY!', symbol: 'H' },
  balloon: { charge: 0, points: 100, label: 'CATCH IT ON TOP!', symbol: 'B' },
  radio: { charge: 0, points: 200, label: 'RADIO ON!', symbol: 'R' },
  'rascal-toolkit': {
    charge: 0,
    points: 250,
    label: 'RASCAL SHOOED!',
    symbol: 'X',
  },
  grumpy: { charge: 0, points: 180, label: 'NEIGHBOUR CHEERS!', symbol: 'N' },
} as const
