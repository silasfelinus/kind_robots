import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { ASHEN_BLACK_ROOK_ART } from '../checkmateChaos/ashenRookArt'
import path from 'node:path'
import sharp from 'sharp'
import { CHAOS_REQUIRED_ART_PATHS } from '../checkmateChaos/artPaths'
import { CHAOS_REUSED_ART_PATHS } from '../checkmateChaos/skinArt'
import {
  CHAOS_WORKSPACE_ART,
  CHAOS_WORKSPACE_DIMENSIONS,
  chaosWorkspaceVariant,
} from '../checkmateChaos/workspaceArt'

const origin = 'https://kindrobots.org'
const required = [...CHAOS_REQUIRED_ART_PATHS, ...CHAOS_REUSED_ART_PATHS]
const maxBytes = 20 * 1024 * 1024

function trustedSource(source: string, asset: string): URL {
  const url = new URL(source, origin)
  assert.equal(url.origin, origin, 'Unexpected media origin')
  assert.ok(!url.username && !url.password, 'Unexpected URL credentials')
  if (asset.startsWith('/images/chessweeper/')) {
    assert.equal(url.pathname, asset, 'Unexpected reused asset path')
    assert.equal(url.search, '', 'Unexpected reused asset query')
  } else {
    const variant = chaosWorkspaceVariant(asset)
    if (variant) {
      assert.equal(
        url.pathname,
        '/api/checkmate-chaos/workspace-art/' + variant,
        'Unexpected workspace derivative path',
      )
    } else {
      assert.match(
        url.pathname,
        /^\/api\/art\/image\/\d+\/thumbnail$/,
        'Expected signed thumbnail',
      )
    }
    assert.ok(url.searchParams.has('sig') && url.searchParams.has('exp'))
  }
  return url
}

function checkDimensions(asset: string, width: number, height: number) {
  const variant = chaosWorkspaceVariant(asset)
  if (variant) {
    assert.deepEqual([width, height], [...CHAOS_WORKSPACE_DIMENSIONS[variant]])
    return
  }
  const minimum = asset.endsWith('-piece-atlas.webp')
    ? [600, 200]
    : asset.endsWith('-board.webp')
      ? [256, 256]
      : [128, 128]
  assert.ok(width >= minimum[0]! && height >= minimum[1]!, 'Image too small')
  if (asset.startsWith('/images/checkmate-chaos/')) {
    assert.ok(Math.max(width, height) <= 480, 'Unexpected thumbnail dimensions')
  }
}

async function decode(asset: string, bytes: Buffer) {
  assert.ok(bytes.length > 0 && bytes.length <= maxBytes, 'Invalid image size')
  const image = sharp(bytes, { failOn: 'error' })
  const meta = await image.metadata()
  const width = meta.width ?? 0
  const height = meta.height ?? 0
  checkDimensions(asset, width, height)
  assert.equal(meta.pages ?? 1, 1, 'Unexpected animated asset')
  await image.resize(64, 64, { fit: 'inside' }).raw().toBuffer()
  return { width, height }
}

async function verifyCorrectedRook() {
  const bytes = Buffer.from(ASHEN_BLACK_ROOK_ART.split(',')[1]!, 'base64')
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    '47b71632fd161503acdd5015d0de242b7ced3e33827407455ecded14e3b727e6',
  )
  const image = sharp(bytes, { failOn: 'error' })
  const meta = await image.metadata()
  assert.equal(meta.format, 'webp')
  assert.deepEqual([meta.width, meta.height], [256, 512])
  await image.raw().toBuffer()
  console.log('Checkmate Chaos corrected Ashen rook decoded')
}

async function selfTest() {
  await verifyCorrectedRook()
  const asset = CHAOS_REQUIRED_ART_PATHS[0]!
  const signed = '/api/art/image/1/thumbnail?exp=1&sig=test'
  assert.equal(trustedSource(signed, asset).origin, origin)
  assert.throws(() => trustedSource('https://example.org' + signed, asset))
  assert.throws(() => trustedSource('/api/auth/login', asset))
  assert.throws(() => trustedSource('/api/art/image/1/thumbnail', asset))
  assert.throws(() => trustedSource(signed, CHAOS_REUSED_ART_PATHS[0]!))
  const icon = CHAOS_WORKSPACE_ART.icon
  assert.throws(() => trustedSource(signed, icon))
  assert.equal(
    trustedSource(
      '/api/checkmate-chaos/workspace-art/icon?exp=1&sig=test',
      icon,
    ).origin,
    origin,
  )
  checkDimensions(icon, 256, 256)
  assert.throws(() => checkDimensions(icon, 480, 480))
  checkDimensions(CHAOS_WORKSPACE_ART.card, 512, 768)
  checkDimensions(CHAOS_WORKSPACE_ART.hero, 1280, 720)
  assert.equal(new Set(required).size, required.length)
  const fixture = await sharp({
    create: {
      width: 320,
      height: 480,
      channels: 3,
      background: '#c68838',
    },
  })
    .webp()
    .toBuffer()
  assert.deepEqual(await decode(asset, fixture), { width: 320, height: 480 })
  await assert.rejects(() => decode(asset, Buffer.from('not an image')))
  assert.throws(() => checkDimensions(asset, 1, 1))
  assert.throws(() => checkDimensions(asset, 481, 320))
  assert.throws(() => checkDimensions('test-piece-atlas.webp', 599, 200))
  console.log('Checkmate Chaos media audit fixture passed')
}

async function audit() {
  const token = process.env.KR_API_TOKEN
  const output = process.env.CHAOS_MEDIA_REPORT
  assert.ok(token && output, 'Trusted main audit requires existing credentials')
  await mkdir(output, { recursive: true })
  const response = await fetch(origin + '/api/checkmate-chaos/preview-art', {
    headers: { Authorization: 'Bearer ' + token },
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
  })
  assert.ok(response.ok, 'Preview manifest HTTP ' + response.status)
  const payload = await response.json()
  assert.ok(payload.success && payload.data, 'Missing preview manifest')
  const sources: Record<string, string> = payload.data
  const report: {
    asset: string
    width?: number
    height?: number
    failure?: string
  }[] = []
  let cursor = 0
  async function worker() {
    while (cursor < required.length) {
      const asset = required[cursor++]!
      let phase = 'missing runtime source'
      try {
        const source = asset.startsWith('/images/chessweeper/')
          ? asset
          : sources[asset]
        assert.ok(source)
        phase = 'invalid runtime source'
        const url = trustedSource(source, asset)
        phase = 'media request failed'
        const media = await fetch(url, {
          redirect: 'error',
          signal: AbortSignal.timeout(30_000),
        })
        phase = 'HTTP ' + media.status
        assert.ok(media.ok)
        phase = 'invalid media response'
        assert.match(media.headers.get('content-type') ?? '', /^image\//)
        assert.ok(Number(media.headers.get('content-length')) <= maxBytes)
        const bytes = Buffer.from(await media.arrayBuffer())
        phase = 'decode or dimension check failed'
        const dimensions = await decode(asset, bytes)
        if (asset.endsWith('-piece-atlas.webp')) {
          await writeFile(path.join(output!, path.basename(asset)), bytes)
        }
        report.push({ asset, ...dimensions })
      } catch {
        // Never log bearer credentials, signed URLs, or raw fetch exceptions.
        report.push({ asset, failure: phase })
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, () => worker()))
  report.sort((a, b) => a.asset.localeCompare(b.asset))
  const failures = report.filter((entry) => entry.failure)
  await writeFile(
    path.join(output, 'report.json'),
    JSON.stringify({ required: required.length, report }, null, 2) + '\n',
  )
  console.log(
    'Checkmate Chaos: ' +
      (report.length - failures.length) +
      '/' +
      required.length +
      ' live images decoded',
  )
  for (const entry of failures)
    console.error(entry.asset + ': ' + entry.failure)
  assert.equal(failures.length, 0, 'Undelivered Checkmate Chaos media')
}

if (process.argv.includes('--self-test')) await selfTest()
else await audit()
