import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { bogArt } from '../utils/bogWitch/art'
import { BOG_STYLES, bogSamplesOf } from '../utils/bogWitch/styles'

test('the painted bog deck back is a registered WebP and art-room sample', () => {
  const path = bogArt('back/bog')
  assert.equal(path, '/bog-witch/art/back/bog.webp')
  const bytes = readFileSync(new URL('../public' + path, import.meta.url))
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  const live = BOG_STYLES.find((style) => style.verdict === 'live')!
  assert.ok(bogSamplesOf(live).some((sample) => sample.file === 'back/bog'))
})
