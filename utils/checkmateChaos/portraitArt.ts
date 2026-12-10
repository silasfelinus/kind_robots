const root = '/images/checkmate-chaos/portraits/'
const cast = {
  'sugarbomb-kingdom': [
    { name: 'Licorice King', key: 'licorice-king' },
    { name: 'Glitter Rebel', key: 'glitter-rebel' },
  ],
  'ashen-checkmate': [
    { name: 'Iron Sentinel', key: 'iron-sentinel' },
    { name: 'Ember Keeper', key: 'ember-keeper' },
  ],
  'jackpot-apocalypse': [
    { name: 'Neon Overseer', key: 'neon-overseer' },
    { name: 'House Mechanic', key: 'house-mechanic' },
  ],
} as const

export function campaignPortraits(world: string) {
  const people = Object.hasOwn(cast, world)
    ? cast[world as keyof typeof cast]
    : []
  return people.map((person) => ({
    name: person.name,
    path: root + person.key + '.webp',
  }))
}

export const CHAOS_PORTRAIT_PATHS = Object.keys(cast).flatMap((world) =>
  campaignPortraits(world).map((person) => person.path),
)
