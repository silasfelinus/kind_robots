import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layoutLab } from '../utils/alchemyLabStage/layout'

const SCREENS = [
  [320, 560],
  [390, 700],
  [430, 860],
  [768, 940],
  [844, 330],
  [1024, 700],
  [1440, 820],
  [2560, 1300],
] as const

test('thirty globes stand apart, inside the shelves, on every screen', () => {
  for (const [width, height] of SCREENS) {
    const { places, shelf, cell } = layoutLab(width, height)
    const name = `${width}x${height}`
    assert.equal(places.length, 30, name)
    assert.ok(cell.width >= 44 && cell.height >= 44, `${name} places too small`)
    for (const [index, spot] of places.entries()) {
      assert.ok(spot.r >= 10, `${name} globe ${index} too small`)
      assert.ok(spot.x - spot.r > shelf.left && spot.x + spot.r < shelf.right)
      assert.ok(spot.y - spot.r > shelf.top && spot.y + spot.r < shelf.bottom)
      for (const other of places.slice(index + 1))
        assert.ok(
          Math.hypot(spot.x - other.x, spot.y - other.y) > spot.r + other.r,
          `${name} globes touch`,
        )
    }
  }
})

test('the cauldron, the words and the workbench never share space', () => {
  for (const [width, height] of SCREENS) {
    const { pot, words, bench, shelf, hearth, waiting, wide } = layoutLab(
      width,
      height,
    )
    const name = `${width}x${height}`
    assert.ok(pot.r >= 20, `${name} cauldron too small`)
    assert.ok(pot.y + pot.r * 1.36 <= words.top + 1, `${name} pot on words`)
    assert.ok(words.bottom <= bench.top + 1, `${name} words on bench`)
    assert.ok(bench.bottom <= height + 1, `${name} bench off screen`)
    assert.ok(pot.x + pot.r < hearth.right && pot.x - pot.r > hearth.left)
    for (const spot of waiting) {
      if (wide) assert.ok(spot.x - spot.r > shelf.right, `${name} on shelves`)
      else assert.ok(spot.y - spot.r > shelf.bottom - 24, `${name} on shelves`)
    }
  }
})
