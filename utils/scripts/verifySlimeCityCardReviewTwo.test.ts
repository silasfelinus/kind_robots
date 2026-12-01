// Silas's second card-review batch (2026-12-01 PT, admin card review portal,
// Todos #1358-#1417): the numeric notes, checked through the real Clash
// engine. Rules reworks, renames and repaints from the same batch are a
// separate follow-up.
import assert from 'node:assert/strict'
import { cardById } from '../slimeCity/prototypes'
import {
  clashBalance,
  clashCardText,
  clashVolatileBurst,
} from '../slimeCity/clash'
import {
  CLASH_NOTE_BURST,
  CLASH_NOTE_FIGHTERS,
  CLASH_NOTE_POWER,
} from '../slimeCity/clashCardNotes'

const levels = [1, 2, 3] as const

// Every noted number reaches the engine and its card chip.
for (const [id, row] of Object.entries(CLASH_NOTE_FIGHTERS)) {
  for (const lv of levels) {
    const b = clashBalance(cardById(id), lv)
    assert.equal(b.attack, row.attack[lv - 1], id + ' L' + lv + ' attack')
    assert.equal(b.hp, row.hp[lv - 1], id + ' L' + lv + ' life')
  }
}
for (const [id, row] of Object.entries(CLASH_NOTE_POWER))
  for (const lv of levels)
    assert.equal(
      clashBalance(cardById(id), lv).power,
      row[lv - 1],
      id + ' L' + lv + ' power',
    )
for (const [id, row] of Object.entries(CLASH_NOTE_BURST))
  for (const lv of levels) {
    assert.equal(clashVolatileBurst(cardById(id), lv), row[lv - 1])
    assert.match(
      clashCardText(cardById(id), lv),
      new RegExp('Volatile ' + row[lv - 1] + ': deals ' + row[lv - 1]),
    )
  }

// Silas's own numbers.
assert.deepEqual(
  levels.map((lv) => clashVolatileBurst(cardById('spark-diver'), lv)),
  [3, 6, 9],
  'Flaming High Diver: "Volatile should be higher at all levels 3/6/9"',
)
assert.equal(
  clashVolatileBurst(cardById('s1-fuse-alley'), 3),
  15,
  'Thunder Sheet: "Make it like 15 on level 3"',
)
const splice = clashBalance(cardById('splice-runner'), 2)
assert.deepEqual(
  [splice.attack, splice.hp],
  [5, 8],
  'Splice Runner: "Second level should be beefier. 5/8"',
)
// Pocket-Sized Problem: "Swarm bonus should get higher each level. +1+2+3"
for (const lv of levels)
  assert.ok(
    clashCardText(cardById('s1-pocket-punk'), lv).includes(
      'Swarm ' + lv + ': +' + lv + ' beside an ally.',
    ),
    'Pocket-Sized Problem L' + lv + ' swarm',
  )

// "Higher" means strictly higher than the shared curve it replaced.
const before: Record<string, [number, number, number]> = {
  firestorm: [2, 3, 5],
  confetti: [2, 3, 5],
  collection: [2, 3, 5],
  hushmoney: [5, 6, 8],
  's1-nine-lives': [4, 5, 7],
  's1-confetti-cannon': [2, 3, 5],
  's1-stage-dive': [4, 5, 7],
  's1-hydraulic-shift': [4, 5, 7],
  's1-forge-spark': [2, 3, 5],
  's1-no-witnesses': [2, 3, 5],
}
for (const [id, old] of Object.entries(before))
  for (const lv of levels)
    assert.ok(
      clashBalance(cardById(id), lv).power > old[lv - 1]!,
      id + ' L' + lv + ' is higher than ' + old[lv - 1],
    )

// Balance version 1 (saved older matches) keeps the old numbers.
assert.equal(clashBalance(cardById('s1-forge-spark'), 3, 1).power !== 12, true)

console.log('slime-city card review batch two: ok')
