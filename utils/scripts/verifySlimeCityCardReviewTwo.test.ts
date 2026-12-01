// Silas's card-review notes #1388-#1417 (2026-12-01 PT, admin card review
// portal; slime-city/t-088): the numeric notes, checked through the real
// Clash engine. #1358-#1387 are covered by kind_robots#6313 (t-087).
import assert from 'node:assert/strict'
import { cardById } from '../slimeCity/prototypes'
import {
  clashBalance,
  clashCardText,
  clashVolatileBurst,
} from '../slimeCity/clash'

const levels = [1, 2, 3] as const
const stats = (id: string) =>
  levels.map((lv) => {
    const b = clashBalance(cardById(id), lv)
    return [b.attack, b.hp]
  })
const power = (id: string) =>
  levels.map((lv) => clashBalance(cardById(id), lv).power)

// Shared-curve numbers these cards had before the notes (balance v2).
const beforeStats: Record<string, number[][]> = {
  's1-riot-choir': [
    [3, 2],
    [4, 5],
    [6, 10],
  ],
  's1-scrap-welder': [
    [2, 7],
    [3, 9],
    [5, 15],
  ],
  's1-bolt-clamp': [
    [2, 5],
    [3, 8],
    [5, 14],
  ],
  's1-blue-ink-deadfall': [
    [2, 6],
    [3, 8],
    [5, 14],
  ],
}
// "Stat boosts across all levels" / "Slight increases at each level" /
// "Stats should be higher": nothing goes down, and levels two and three get
// stronger (level ones are held for the CPU balance guards; see
// clashCardNotes.ts).
for (const [id, old] of Object.entries(beforeStats)) {
  const now = stats(id)
  for (const i of [0, 1, 2]) {
    assert.ok(now[i]![0]! >= old[i]![0]! && now[i]![1]! >= old[i]![1]!, id)
    if (i > 0)
      assert.ok(
        now[i]![0]! + now[i]![1]! > old[i]![0]! + old[i]![1]!,
        id + ' L' + (i + 1) + ' is stronger',
      )
  }
}
// "Should have more attack at each level" (level one held).
assert.deepEqual(
  stats('s1-scrap-welder').map((r) => r[0]),
  [2, 4, 6],
)
// "Stats should be higher on level 3" / "on two and three" (Relic Reaper's
// raise lands at level three; see clashCardNotes.ts).
assert.deepEqual(stats('s1-basement-ghost')[2], [8, 14])
assert.deepEqual(stats('s1-executive-repo')[2], [7, 13])
assert.deepEqual(stats('s1-mime-fuse')[2], [7, 14])

// Spells: higher than the shared curve at every level.
const beforePower: Record<string, number[]> = {
  's1-nine-lives': [4, 5, 7],
  's1-confetti-cannon': [2, 3, 5],
  's1-stage-dive': [4, 5, 7],
  's1-hydraulic-shift': [4, 5, 7],
  's1-forge-spark': [2, 3, 5],
  's1-no-witnesses': [2, 3, 5],
}
for (const [id, old] of Object.entries(beforePower))
  power(id).forEach((p, i) =>
    assert.ok(p > old[i]!, id + ' L' + (i + 1) + ': ' + p + ' > ' + old[i]),
  )
// "This is drastically too low at all levels."
power('s1-forge-spark').forEach((p, i) =>
  assert.ok(p >= [2, 3, 5][i]! * 1.8, 'Forge Lightning L' + (i + 1)),
)

// Volatile bursts, shown on the card.
const bursts: Record<string, number[]> = {
  's1-mime-fuse': [2, 4, 6],
  's1-fuse-alley': [3, 7, 15], // "Make it like 15 on level 3"
}
for (const [id, want] of Object.entries(bursts))
  levels.forEach((lv, i) => {
    assert.equal(clashVolatileBurst(cardById(id), lv), want[i])
    assert.ok(
      clashCardText(cardById(id), lv).includes(
        'Volatile ' + want[i] + ': deals ' + want[i],
      ),
      id + ' L' + lv + ' text',
    )
  })

// Pocket-Sized Problem: "Swarm bonus should get higher each level. +1+2+3"
for (const lv of levels)
  assert.ok(
    clashCardText(cardById('s1-pocket-punk'), lv).includes(
      'Swarm ' + lv + ': +' + lv + ' beside an ally.',
    ),
    'Pocket-Sized Problem L' + lv + ' swarm',
  )
assert.ok(clashCardText(cardById('sprite'), 3).includes('Swarm 3: +3'))

// Balance version 1 (saved older matches) keeps the old numbers.
assert.equal(clashBalance(cardById('s1-forge-spark'), 3, 1).power, 5)

console.log('slime-city card review #1388-#1417: ok')
