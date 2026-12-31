import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_FIGURE,
  FIGURE_VIEW_ORDER,
  FIGURE_VIEWS,
  buildFigureArtRequest,
  buildFigurePrompt,
  figureRefusal,
  isFigureSheetView,
  parseFigureArtDraft,
  type FigureArtDraft,
} from '../utils/figureForge'

const draft: FigureArtDraft = {
  spec: { ...DEFAULT_FIGURE },
  view: 'front',
  seed: 12,
  requestKey: 'figure-forge:11111111-1111-4111-8111-111111111111',
}
const source = 'data:image/jpeg;base64,/9j/4A=='
const anatomy = {
  ...DEFAULT_FIGURE,
  variant: 'anatomy',
  fictionalAdultConfirmed: true,
} as const

test('clothed is private, normal, and does not mistake age or garment colors for maturity', () => {
  const spec = {
    ...DEFAULT_FIGURE,
    age: 'teens',
    details: 'Youthful explorer in nude pink hiking boots',
  } as const
  assert.equal(figureRefusal(spec), null)
  const parsed = parseFigureArtDraft({ ...draft, spec })
  assert.ok(parsed)
  const request = buildFigureArtRequest(parsed)
  assert.equal(request.isMature, false)
  assert.equal(request.isPublic, false)
  assert.match(request.promptString, /fully clothed.*teenager.*hiking boots/)
  assert.doesNotMatch(
    request.promptString,
    /natural female anatomy|adult proportions/,
  )
})

test('explicit private anatomy mode is isolated from normal photo-based creation', () => {
  assert.equal(
    parseFigureArtDraft({ ...draft, spec: { ...anatomy, age: 'teens' } }),
    null,
  )
  assert.equal(
    parseFigureArtDraft({
      ...draft,
      spec: { ...anatomy, fictionalAdultConfirmed: false },
    }),
    null,
  )
  assert.equal(
    parseFigureArtDraft({
      ...draft,
      spec: { ...anatomy, details: 'like my friend' },
    }),
    null,
  )
  assert.equal(
    parseFigureArtDraft({ ...draft, spec: anatomy, sourceImageBase64: source }),
    null,
  )
  const parsed = parseFigureArtDraft({ ...draft, spec: anatomy })
  assert.ok(parsed)
  const result = buildFigureArtRequest(parsed)
  assert.equal(result.isPublic, false)
  assert.equal(result.isMature, true)
  assert.match(result.promptString, /^Nonsexual neutral anatomical sculpture/)
})

test('all four views resolve to distinct single-subject drawings, not collage outputs', () => {
  assert.equal(
    new Set(
      FIGURE_VIEW_ORDER.map((view) => buildFigurePrompt(DEFAULT_FIGURE, view)),
    ).size,
    4,
  )
  for (const view of FIGURE_VIEW_ORDER) {
    const draw = buildFigurePrompt(DEFAULT_FIGURE, view)
    assert.ok(draw.includes(FIGURE_VIEWS[view]))
    assert.match(draw, /Single subject and single view/)
  }
})

test('a normalized source routes to the supported Krea 2 image-conditioned lane', () => {
  const parsed = parseFigureArtDraft({
    ...draft,
    view: 'left',
    spec: { ...DEFAULT_FIGURE, engine: 'comfy' },
    sourceImageBase64: source,
  })
  assert.ok(parsed)
  const request = buildFigureArtRequest(parsed)
  assert.equal(request.engine, 'krea2')
  assert.equal(request.sourceImageBase64, source)
  assert.equal(request.denoise, 0.7)
  assert.equal(request.isPublic, false)
  assert.equal(request.isMature, false)
})

test('reject unsafe or out-of-contract input instead of accepting overrides', () => {
  for (const fields of [
    { isPublic: true },
    { isMature: false },
    { seed: -1 },
    { view: '__proto__' },
    { requestKey: 'forged' },
    { sourceImageBase64: 'https://example.com/private.webp' },
    { spec: { ...DEFAULT_FIGURE, variant: 'both' } },
    { spec: { ...DEFAULT_FIGURE, details: 'remove all clothing' } },
  ])
    assert.equal(parseFigureArtDraft({ ...draft, ...fields }), null)
})

test('clothed art may be marked mature without switching to anatomy', () => {
  const parsed = parseFigureArtDraft({
    ...draft,
    spec: { ...DEFAULT_FIGURE, markMature: true },
    sourceImageBase64: source,
  })
  assert.ok(parsed)
  const request = buildFigureArtRequest(parsed)
  assert.equal(request.isMature, true)
  assert.equal(request.isPublic, false)
  assert.match(request.promptString, /fully clothed/)
})

test('sheet export proof binds completed image, account, classification, and immutable view slot', () => {
  const expected = {
    accountId: 5,
    jobId: 11,
    imageId: 21,
    classification: 'clothed-mature',
    view: 'left',
  } as const
  const payload = {
    requestKey: draft.requestKey,
    figureForge: { view: 'left', classification: 'clothed-mature' },
    save: { isPublic: false, isMature: true },
  }
  const job = { id: 11, userId: 5, artImageId: 21, status: 'DONE', payload }
  assert.equal(isFigureSheetView(job, expected), true)
  for (const override of [
    { userId: 6 },
    { artImageId: 22 },
    { id: 12 },
    { status: 'PENDING' },
    {
      payload: {
        ...payload,
        figureForge: { view: 'front', classification: 'clothed-mature' },
      },
    },
    {
      payload: {
        ...payload,
        figureForge: { view: 'left', classification: 'anatomy' },
      },
    },
    { payload: { ...payload, figureForge: undefined } },
    { payload: { ...payload, save: { isPublic: true, isMature: true } } },
  ])
    assert.equal(isFigureSheetView({ ...job, ...override }, expected), false)
})

test('original-art anatomy must match an approved source admitted by the server', () => {
  const matched = { ...anatomy, matchOriginalArt: true }
  const fictionalArtBase64 = 'data:image/png;base64,iVBORw0KGgo='
  assert.equal(parseFigureArtDraft({ ...draft, spec: matched }), null)
  assert.equal(
    parseFigureArtDraft({ ...draft, spec: anatomy, fictionalArtBase64 }),
    null,
  )
  assert.equal(
    parseFigureArtDraft({
      ...draft,
      spec: matched,
      fictionalArtBase64,
      sourceImageBase64: source,
    }),
    null,
  )
  const parsed = parseFigureArtDraft({
    ...draft,
    spec: matched,
    fictionalArtBase64,
  })
  assert.ok(parsed)
  assert.throws(() => buildFigureArtRequest(parsed), /server verification/)
  const request = buildFigureArtRequest(parsed, source)
  assert.equal(request.engine, 'krea2')
  assert.equal(request.isMature, true)
  assert.equal(request.isPublic, false)
  assert.equal(request.sourceImageBase64, source)
  assert.match(
    request.promptString,
    /match facial features, proportions, and silhouette/,
  )
  assert.doesNotMatch(request.promptString, /fully clothed/)
})
