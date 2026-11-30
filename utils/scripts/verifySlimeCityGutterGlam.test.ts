import assert from 'node:assert/strict'
import {
  chooseGutterScene,
  GUTTER_SCENES,
  gutterBackgroundUrl,
} from '../slimeCity/gutterGlam'

assert.equal(GUTTER_SCENES.length, 10)
const urls = new Set<string>()
for (const [index, scene] of GUTTER_SCENES.entries()) {
  assert.equal(
    chooseGutterScene(() => (index + 0.5) / 10),
    scene,
  )
  for (const device of ['mobile', 'tablet', 'desktop'] as const) {
    const url = gutterBackgroundUrl(scene, device)
    assert.equal(url, `/images/slime-city/slime-city-${scene}-${device}.webp`)
    urls.add(url)
  }
}
assert.equal(urls.size, 30)
console.log('Gutter Glam: ten scenes, thirty unique responsive URLs')
