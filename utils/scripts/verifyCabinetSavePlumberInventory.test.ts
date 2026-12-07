import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  PLUMBER_POWERS,
  readPlumberFile,
  readPlumberSlot,
} from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const slot = {
  heroine: 7,
  stage: 0,
  node: '1-1',
  score: 100,
  lives: 3,
  tokens: 0,
}
const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const file = {
  v: 3,
  active: 0,
  slots: [
    { ...slot, power: 'springstep', reserve: 'tidecoat' },
    { ...slot, power: 'ballast', reserve: 'sailwing' },
    null,
  ],
  endlessBest: 0,
}

function press(run: PlumberRun, button: ArcadeButton) {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}

function continueFile(resume: unknown, next = false) {
  const run = new PlumberRun(options(resume))
  press(run, 'start')
  if (next) press(run, 'down')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  return run
}

for (const power of PLUMBER_POWERS) {
  const decoded = readPlumberSlot({ ...slot, power, reserve: power })!
  assert.equal(decoded.power, power)
  assert.equal(decoded.reserve, power)
}
const old = readPlumberSlot(slot)!
assert.equal(old.power, undefined)
assert.equal(old.reserve, undefined)
const invalid = readPlumberSlot({
  ...slot,
  power: 'unknown-power',
  reserve: { kind: 'tidecoat' },
})!
assert.equal(invalid.power, undefined)
assert.equal(invalid.reserve, undefined)

const run = continueFile(file)
assert.equal(run.power, 'springstep')
assert.equal(run.reserve, 'tidecoat')
press(run, 'y')
assert.equal(run.power, 'tidecoat')
assert.equal(run.reserve, 'springstep')
const saved = readPlumberFile(run.save)
assert.equal(saved.slots[0]!.power, 'tidecoat')
assert.equal(saved.slots[0]!.reserve, 'springstep')
assert.equal(saved.slots[1]!.power, 'ballast')
assert.equal(saved.slots[1]!.reserve, 'sailwing')

const restored = continueFile(JSON.parse(JSON.stringify(saved)))
assert.equal(restored.power, 'tidecoat')
assert.equal(restored.reserve, 'springstep')
press(restored, 'y')
assert.equal(restored.power, 'springstep')
assert.equal(restored.reserve, 'tidecoat')
press(restored, 'a')
assert.equal(restored.mode, 'intro')
press(restored, 'a')
assert.equal(restored.mode, 'play')
assert.equal(restored.power, 'springstep')
assert.equal(restored.reserve, 'tidecoat')

const second = continueFile(saved, true)
assert.equal(second.power, 'ballast')
assert.equal(second.reserve, 'sailwing')
const spareOnly = continueFile({
  ...file,
  slots: [{ ...slot, reserve: 'tidecoat' }, null, null],
})
press(spareOnly, 'y')
assert.equal(spareOnly.power, 'tidecoat')
assert.equal(spareOnly.reserve, null)
press(spareOnly, 'y')
assert.equal(spareOnly.power, 'tidecoat')
assert.equal(spareOnly.reserve, null)
assert.equal(readPlumberFile(spareOnly.save).slots[0]!.reserve, undefined)

const fresh = new PlumberRun(options(file))
press(fresh, 'start')
press(fresh, 'down')
press(fresh, 'down')
press(fresh, 'a')
assert.equal(fresh.mode, 'select')
press(fresh, 'a')
press(fresh, 'a')
press(fresh, 'start')
assert.equal(fresh.mode, 'map')
assert.equal(fresh.power, null)
assert.equal(fresh.reserve, null)
assert.equal(readPlumberFile(fresh.save).slots[0]!.power, 'springstep')

const endless = new PlumberRun(options(file), { endless: true })
assert.equal(endless.power, null)
assert.equal(endless.reserve, null)
assert.equal(readPlumberFile(endless.save).slots[0]!.power, 'springstep')
const demo = new PlumberRun(options(file), { autopilot: true, stage: 0 })
assert.equal(demo.power, null)
assert.equal(demo.reserve, null)

// Chandler's optional shop uses the existing map inventory and save slots.
const shopSlot = {
  ...slot,
  stage: 4,
  node: '2-2',
  done: ['1-castle', '2-1', '2-2'],
  tokens: 70,
}
const shop = continueFile({ v: 3, active: 0, slots: [shopSlot, null, null] })
press(shop, 'up')
for (let i = 0; i < 120; i++) shop.update(emptyInput())
assert.equal(shop.mapNodeId, '2-s')
press(shop, 'a')
assert.equal(shop.mode, 'shop')
assert.equal(shop.shopkeeper, 'Chandler')
press(shop, 'a')
press(shop, 'down')
press(shop, 'a')
press(shop, 'down')
press(shop, 'a')
press(shop, 'down')
press(shop, 'a')
assert.equal(shop.tokens, 0)
assert.deepEqual(shop.toolRoll, [
  'tidecoat',
  'springstep',
  'gurgle-whistle',
  'spare-heart',
])
press(shop, 'a')
assert.equal(shop.tokens, 0)
assert.equal(shop.toolRoll.length, 4)
press(shop, 'b')
assert.equal(shop.mode, 'map')
const bought = continueFile(JSON.parse(JSON.stringify(shop.save)))
assert.equal(bought.mapNodeId, '2-s')
assert.deepEqual(bought.toolRoll, shop.toolRoll)
press(bought, 'x')
assert.equal(bought.power, 'tidecoat')
press(bought, 'x')
assert.equal(bought.power, 'springstep')
press(bought, 'x')
assert.equal(readPlumberFile(bought.save).slots[0]!.gurgle, true)
press(bought, 'x')
assert.equal(bought.spareHeart, true)
const equipped = continueFile(JSON.parse(JSON.stringify(bought.save)))
assert.equal(equipped.spareHeart, true)
press(equipped, 'down')
for (let i = 0; i < 120; i++) equipped.update(emptyInput())
assert.equal(equipped.mapNodeId, '2-2')
press(equipped, 'a')
assert.equal(equipped.mode, 'intro')
assert.equal(equipped.hearts, 4)
assert.equal(equipped.spareHeart, false)
const full = continueFile({
  v: 3,
  active: 0,
  slots: [
    {
      ...shopSlot,
      node: '2-s',
      done: [...shopSlot.done, '2-castle'],
      toolRoll: Array(6).fill('tidecoat'),
    },
    null,
    null,
  ],
})
press(full, 'a')
assert.equal(full.shopkeeper, 'Captain Barnaclejack')
press(full, 'a')
assert.equal(full.tokens, 70)
assert.equal(full.toolRoll.length, 6)
press(full, 'b')
assert.equal(full.mode, 'map')

console.log('Save the Plumber map inventory and Chandler shop: OK')
