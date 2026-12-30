import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import sharp from 'sharp'
import {
  DEFAULT_FIGURE,
  isFigureSheetView,
  parseFigureArtDraft,
} from '../utils/figureForge'
import {
  FIGURE_EXPRESSION_RECEIPT,
  isFigureExpressionReceipt,
} from '../utils/figureExpressionSheet'
import { prepareFigureExpressionRequest } from '../server/utils/figureExpressionSheet'
import { buildKrea2WorkflowFromRequest } from '../server/api/comfy/krea2/utils/workflow'
import {
  decodeArtJobPayload,
  decodeClaimedArtJobPayload,
} from '../server/utils/artJobPayload'

const requestKey = 'figure-expression:ce6ffbf1-364a-4822-a5c8-231c68aef206'
const seed = 14
const prefix = 'data:image/jpeg;base64,'

async function reference() {
  const bytes = await sharp({
    create: { width: 64, height: 64, channels: 3, background: 'steelblue' },
  })
    .jpeg()
    .withMetadata({ orientation: 1 })
    .toBuffer()
  return prefix + bytes.toString('base64')
}

test('expression enqueue adapter makes one private normal sheet with all six positions', async () => {
  const prepared = await prepareFigureExpressionRequest({
    requestKey,
    seed,
    sourceImageBase64: await reference(),
  })
  assert.ok(prepared)
  assert.equal(prepared.engine, 'krea2')
  assert.equal(prepared.requestKey, requestKey)
  assert.equal(prepared.seed, seed)
  assert.equal(prepared.isPublic, false)
  assert.equal(prepared.isMature, false)
  assert.match(prepared.promptString, /three columns and two rows/)
  assert.match(
    prepared.promptString,
    /Top row, left to right: neutral, smile, laugh/,
  )
  assert.match(
    prepared.promptString,
    /Bottom row, left to right: angry, sad, surprised/,
  )
  const preparedRaster = await sharp(
    Buffer.from(prepared.sourceImageBase64.slice(prefix.length), 'base64'),
  ).metadata()
  assert.equal(preparedRaster.exif, undefined)
  assert.equal(preparedRaster.width, 960)
  assert.equal(preparedRaster.height, 640)
  const { workflow: graph } = buildKrea2WorkflowFromRequest({
    prompt: prepared.promptString,
    width: prepared.width,
    height: prepared.height,
    steps: prepared.steps,
    cfg: prepared.cfg,
    seed: prepared.seed,
    denoise: prepared.denoise,
    imageName: 'synthetic-portrait.jpg',
  })
  const workflow = Object.values(graph)
  assert.equal(
    workflow.filter((node) => node.class_type === 'SaveImage').length,
    1,
  )
  assert.ok(workflow.some((node) => node.class_type === 'LoadImage'))
  assert.ok(workflow.some((node) => node.class_type === 'VAEEncode'))
})

test('expression adapter rejects untrusted overrides, ordinary URLs and malformed JPEGs', async () => {
  const draft = { requestKey, seed, sourceImageBase64: await reference() }
  for (const value of [
    { ...draft, isPublic: true },
    { ...draft, isMature: true },
    { ...draft, promptString: 'untrusted instruction' },
    { ...draft, spec: { variant: 'anatomy' } },
    { ...draft, sourceImageBase64: 'https://example.test/private.jpg' },
    { ...draft, sourceImageBase64: prefix + 'AAA=' },
    {
      ...draft,
      requestKey: requestKey.replace('figure-expression', 'figure-forge'),
    },
    { ...draft, seed: -1 },
    { ...draft, view: 'front' },
  ])
    assert.equal(await prepareFigureExpressionRequest(value), null)
  assert.equal(
    parseFigureArtDraft({ ...draft, spec: DEFAULT_FIGURE, view: 'front' }),
    null,
  )
})

test('server receipt recognizes only expression jobs and redacts the private input on polling', () => {
  const payload = {
    requestKey,
    figureExpression: FIGURE_EXPRESSION_RECEIPT,
    images: [{ image: 'synthetic-input' }],
    save: { isPublic: false, isMature: false },
  }
  const job = {
    id: 41,
    artImageId: 42,
    userId: 43,
    status: 'DONE',
    payload: JSON.stringify(payload),
  }
  assert.equal(isFigureExpressionReceipt(payload), true)
  assert.equal(
    isFigureExpressionReceipt({
      ...payload,
      requestKey: 'figure-forge:legacy',
    }),
    false,
  )
  assert.equal(isFigureExpressionReceipt({ requestKey }), false)
  assert.equal(
    isFigureExpressionReceipt({
      requestKey,
      figureExpression: { kind: 'pose-sheet' },
    }),
    false,
  )
  const visible = decodeArtJobPayload(job)
  assert.equal(visible.payload.images, undefined)
  assert.deepEqual(visible.payload.figureExpression, FIGURE_EXPRESSION_RECEIPT)
  assert.deepEqual(
    decodeClaimedArtJobPayload(job).payload.images,
    payload.images,
  )
  assert.equal(
    isFigureSheetView(visible, {
      jobId: 41,
      imageId: 42,
      accountId: 43,
      view: 'front',
      classification: 'clothed',
    }),
    false,
  )
})

test('enqueue, generic replay, and mesh admission enforce distinct Studio receipts', () => {
  const read = (file: string) =>
    readFileSync(new URL(file, import.meta.url), 'utf8')
  const enqueue = read('../server/api/art/enqueue.post.ts')
  assert.match(
    enqueue,
    /Object\.hasOwn\(rawBody, 'figureExpression'\)\) \{\s*const auth = await requireChatMeshAdmin\(event\)/,
  )
  assert.match(
    enqueue,
    /expressionBody && \(!gate\.isAdmin \|\| gate\.user\.id !== expressionOwnerId\)/,
  )
  assert.match(
    enqueue,
    /if \(expressionBody\) payload\.figureExpression = FIGURE_EXPRESSION_RECEIPT/,
  )
  assert.match(
    enqueue,
    /isFigureExpressionKey\(requestKey\) && !expressionBody/,
  )
  for (const kind of ['edit', 'requeue', 'reenqueue']) {
    assert.match(
      read('../server/api/art/queue/[id]/' + kind + '.post.ts'),
      /if \(isFigureExpressionReceipt\(original\)\)/,
    )
  }
  const mesh = read('../server/utils/admitMesh3d.ts')
  assert.match(
    mesh,
    /artImageId: submission\.payload\.mesh3d\.referenceArtImageId,\s*payload: \{\s*contains:[^\n]*figureExpression/,
  )
  assert.match(
    mesh,
    /if \(isFigureExpressionReceipt\(parseArtJobPayload\(expressionSource\?\.payload\)\)\)/,
  )
})
