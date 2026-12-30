import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_FIGURE,
  buildFigureArtRequest,
  buildFigurePrompt,
  figureRefusal,
} from '../utils/figureForge'
import { buildKreaSemanticPrompt } from '../utils/kreaSemanticPrompt'

test('plain anatomy and adult ages are accepted', () => {
  for (const text of [
    '',
    'broad shoulders, soft belly, large nipples, uncircumcised penis',
    'wide hips, visible vulva, mastectomy scars',
    'a 62 year old body with loose skin',
    'aged 45',
    'erector spinae clearly defined',
  ])
    assert.equal(figureRefusal(text), null, text)
})

test('youth, sexual content and real people are refused', () => {
  for (const text of [
    'teenage body',
    '17 year old',
    '16yo',
    'aged 12',
    'sixteen years old',
    'school girl',
    'youthful look',
    'erotic pose',
    'fully erect',
    'looks like a famous actress',
    'my wife',
    'Jane Example',
  ])
    assert.ok(figureRefusal(text), text)
})

test('anatomy survives the Krea prompt cleaner for both bodies', () => {
  const female = buildKreaSemanticPrompt(buildFigurePrompt(DEFAULT_FIGURE))
  const male = buildKreaSemanticPrompt(
    buildFigurePrompt({ ...DEFAULT_FIGURE, body: 'male' }),
  )
  assert.match(female, /nude adult woman.*vulva/)
  assert.match(male, /nude adult man.*penis/)
})

test('every request is private and mature', () => {
  for (const engine of ['krea2', 'zimage', 'comfy'] as const) {
    const request = buildFigureArtRequest(
      { ...DEFAULT_FIGURE, engine },
      'figure-forge:1',
      1,
    )
    assert.equal(request.isMature, true)
    assert.equal(request.isPublic, false)
  }
})
