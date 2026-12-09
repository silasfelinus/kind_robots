import { V6_DUNGEON, V6_ENCOUNTERS } from './v6Catalog'

export type DungeonLayer = string[][]
export const encounterId = (id: string) => 'encounter:' + id
export const encounterFor = (id: string) =>
  V6_ENCOUNTERS.find((entry) => encounterId(entry.id) === id)

/** Three independent piles per layer, with its boss buried in one. */
export function seedDungeon(
  shuffle: (ids: string[]) => string[],
): DungeonLayer[] {
  return V6_DUNGEON.map((layer) => {
    const boss = layer.monsters.find((entry) => entry.boss)!
    const cards = shuffle([
      ...layer.monsters.filter((entry) => !entry.boss).map((entry) => entry.id),
      ...layer.encounters.map(encounterId),
    ])
    const piles: DungeonLayer = [[], [], []]
    cards.forEach((id, index) => piles[index % 3]!.push(id))
    const pile = piles[Number(shuffle(['0', '1', '2'])[0])]!
    const first = Math.ceil(pile.length / 2)
    const slots = Array.from({ length: pile.length - first + 1 }, (_, index) =>
      String(first + index),
    )
    pile.splice(Number(shuffle(slots)[0]), 0, boss.id)
    return piles
  })
}

export function dungeonFront(piles: DungeonLayer) {
  return piles.flatMap((pile) => (pile.length ? [pile[0]!] : []))
}
