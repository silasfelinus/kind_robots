import assert from 'node:assert/strict'
import {
  WILDWATER_COURSE_CODES,
  optionalCourseAtNode,
} from '../../arcade/games/savePlumberLevels'
import {
  nodeGearCode,
  worldMap,
  worldCompletion,
} from '../../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../../arcade/games/savePlumberSave'
const nodes = worldMap(7).nodes
const gears = nodes.map(nodeGearCode).filter(Boolean) as string[]
const pearls = nodes
  .map((n) => n.stage ?? optionalCourseAtNode(n.id)?.code)
  .filter((c): c is string => !!c && WILDWATER_COURSE_CODES.includes(c))
const courses = nodes
  .map((n) => n.stage ?? optionalCourseAtNode(n.id)?.code)
  .filter(Boolean)
console.log(
  'World 7 courses',
  courses,
  'gear codes',
  gears,
  'pearl codes',
  pearls,
)
assert.equal(gears.length, 7)
const file = readPlumberFile({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 0,
      stage: 0,
      node: '7-castle',
      score: 0,
      lives: 3,
      tokens: 0,
      done: nodes.map((n) => n.id),
      secrets: ['7-3'],
      gears,
      pearls,
    },
  ],
})
const slot = file.slots[0]!
assert.deepEqual(
  [...slot.gears!].sort(),
  [...gears].sort(),
  'every World 7 Gear survives a save',
)
assert.deepEqual(
  [...slot.pearls!].sort(),
  [...pearls].sort(),
  'every World 7 Pearl survives a save',
)
console.log(
  'completion',
  JSON.stringify(
    worldCompletion(7, {
      done: slot.done!,
      secrets: slot.secrets,
      gears: slot.gears,
    }),
  ),
)
