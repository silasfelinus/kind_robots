// Contract for the shared painted-art layer (kr-arcade t-192): headless draws use the code-drawn
// fallback, and white-ground keying clears only edge-connected ground.
import assert from 'node:assert/strict'
import { arcadeArt, drawPainted, matteWhiteGround } from '../arcade/paintedArt'

assert.equal(
  arcadeArt('sink-suds', 'hero-scrubber'),
  '/images/arcade/sink-suds/hero-scrubber.webp',
)

// 5x5: white border, dark ring, white centre (an eye highlight) that must survive.
const W = 5
const H = 5
const data = new Uint8ClampedArray(W * H * 4)
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4
    const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1
    const centre = x === 2 && y === 2
    const v = edge || centre ? 250 : 40
    data[p] = v
    data[p + 1] = v
    data[p + 2] = v
    data[p + 3] = 255
  }
const cleared = matteWhiteGround(data, W, H)
assert.equal(cleared, 16, 'all sixteen border pixels are ground')
assert.equal(data[(0 * W + 0) * 4 + 3], 0, 'corner keyed out')
assert.equal(data[(2 * W + 2) * 4 + 3], 255, 'enclosed white survives')
assert.equal(data[(1 * W + 1) * 4 + 3], 255, 'dark sprite pixel stays opaque')

// A pale but coloured border (cream paper) is not keyed: saturation guard.
const cream = new Uint8ClampedArray([250, 238, 200, 255])
assert.equal(matteWhiteGround(cream, 1, 1), 0)
assert.equal(cream[3], 255)

// Headless: no Image/document, so the fallback runs and nothing is claimed as painted.
let fellBack = 0
const drew = drawPainted(
  {} as CanvasRenderingContext2D,
  arcadeArt('sink-suds', 'missing'),
  0,
  0,
  10,
  10,
  () => fellBack++,
  { sprite: true },
)
assert.equal(drew, false)
assert.equal(fellBack, 1)

console.log('arcade painted art: matte and fallback contract ok')
