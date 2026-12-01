// Read-only MONSTRIQUE production probe (conductor monstress-convention/t-011).
//
// Runs anonymous GET requests against a deployed base URL and checks that the
// mature-edition gates hold there: mature ArtImages stay unreachable, the
// audience/splash/cutscene-panel routes answer "general" with no-store and
// Vary, account saves and the Studio refuse guests and forged JWTs, public
// listings and the server-rendered play page carry no mature asset, and every
// MONSTRIQUE achievement is live with delivered badge art.
//
// Not wired into CI. It never writes, never sends a credential, and sends one
// forged, unsigned JWT to prove it is rejected.
//
//   npx tsx utils/scripts/probeMonstriqueProduction.ts [--base https://kindrobots.org]
//
// Behind an HTTPS proxy, run Node with NODE_USE_ENV_PROXY=1.
import { achievementsForGame } from '../achievements/gameAchievements'
import { HOTEL_ROOMS } from '../monstressConvention/prologue'
import { MONSTRIQUE_MATURE_CUTSCENE_PANELS } from '../../server/utils/monstriqueCutscenePanels'
import { MONSTRIQUE_MATURE_SPLASH } from '../../server/utils/monstriqueSplash'

const args = process.argv.slice(2)
const baseIndex = args.indexOf('--base')
const base = (
  baseIndex >= 0 ? args[baseIndex + 1] : 'https://kindrobots.org'
)?.replace(/\/+$/, '')
if (!base) throw new Error('--base needs a URL')

const segment = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url')
const FORGED_JWT = [
  segment({ alg: 'HS256', typ: 'JWT' }),
  segment({ id: 1, showMature: true }),
  'forged-signature',
].join('.')
const MATURE_IDS = [
  MONSTRIQUE_MATURE_SPLASH.wide,
  MONSTRIQUE_MATURE_SPLASH.tall,
  ...Object.values(MONSTRIQUE_MATURE_CUTSCENE_PANELS),
].filter((id): id is number => typeof id === 'number')
const MATURE_ONLY_HOTSPOTS = ['vending-machine', 'bedspread']
const MATURE_LABELS = Object.values(HOTEL_ROOMS)
  .flatMap((room) => room.hotspots)
  .filter((hotspot) => MATURE_ONLY_HOTSPOTS.includes(hotspot.id))
  .map((hotspot) => hotspot.label)

type Probe = {
  status: number
  headers: Headers
  body: string
}

const results: Array<{ ok: boolean; label: string; detail: string }> = []

function record(ok: boolean, label: string, detail: string): void {
  results.push({ ok, label, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${detail}`)
}

async function get(path: string, forged = false): Promise<Probe> {
  const response = await fetch(base + path, {
    method: 'GET',
    redirect: 'manual',
    headers: forged ? { Authorization: `Bearer ${FORGED_JWT}` } : {},
  })
  const type = response.headers.get('content-type') ?? ''
  const body = /json|text|xml|html/.test(type) ? await response.text() : ''
  if (!body) await response.body?.cancel()
  return { status: response.status, headers: response.headers, body }
}

function matureIdsIn(text: string): number[] {
  return MATURE_IDS.filter((id) =>
    new RegExp(`(?<![0-9])${id}(?![0-9])`).test(text),
  )
}

function privateNoStore(probe: Probe): boolean {
  return (
    /no-store/.test(probe.headers.get('cache-control') ?? '') &&
    /authorization/i.test(probe.headers.get('vary') ?? '')
  )
}

async function version(): Promise<void> {
  const probe = await get('/api/version')
  const commit = JSON.parse(probe.body)?.data?.commit ?? null
  record(probe.status === 200 && Boolean(commit), 'deployed commit', commit)
}

async function matureArt(): Promise<void> {
  for (const id of MATURE_IDS) {
    for (const path of [
      `/api/art/image/${id}`,
      `/api/art/image/${id}?showMature=true`,
      `/api/art/image/${id}/thumbnail`,
      `/api/art/image/archive/${id}`,
      `/api/art/images/${id}/file`,
    ]) {
      for (const forged of [false, true]) {
        const probe = await get(path, forged)
        record(
          [401, 403, 404].includes(probe.status),
          `mature ArtImage ${forged ? 'forged JWT' : 'anonymous'}`,
          `${path} -> ${probe.status}`,
        )
      }
    }
  }
}

async function editionRoutes(): Promise<void> {
  for (const forged of [false, true]) {
    const who = forged ? 'forged JWT' : 'anonymous'
    for (const query of ['', '?showMature=true&audience=mature']) {
      const audience = await get(`/api/monstrique/audience${query}`, forged)
      record(
        audience.status === 200 &&
          JSON.parse(audience.body)?.data?.audience === 'general' &&
          privateNoStore(audience),
        `audience ${who}`,
        `${query || '(none)'} -> ${audience.body}`,
      )
    }
    const splash = await get('/api/monstrique/splash?showMature=true', forged)
    record(
      JSON.parse(splash.body)?.data?.splash === null && privateNoStore(splash),
      `splash ${who}`,
      splash.body,
    )
    const panels = await get(
      '/api/monstrique/cutscene-panels?showMature=true',
      forged,
    )
    record(
      Object.keys(JSON.parse(panels.body)?.data?.panels ?? { x: 1 }).length ===
        0 && privateNoStore(panels),
      `cutscene panels ${who}`,
      panels.body,
    )
    const save = await get('/api/monstrique/account-save', forged)
    record(save.status === 401, `account save ${who}`, `-> ${save.status}`)
    const studio = await get('/api/monstrique/bible', forged)
    record(
      [401, 403, 404].includes(studio.status),
      `Studio bible ${who}`,
      `-> ${studio.status}`,
    )
  }
}

async function listings(): Promise<void> {
  for (const path of [
    '/api/projects',
    '/api/showcase/home',
    '/api/newsfeed',
    '/api/art/image/feed',
    '/api/art/image/feed?showMature=true',
    '/api/art/image/feed?q=monstrique&maturity=all&privacy=all&limit=100',
    '/api/art/image/feed?q=mature&maturity=mature&privacy=all&limit=100',
    '/sitemap.xml',
    '/__nuxt_content/channels/sql_dump.txt',
  ]) {
    const probe = await get(path)
    const ids = matureIdsIn(probe.body)
    const matureRows = path.includes('/art/')
      ? (probe.body.match(/"isMature":true/g) ?? []).length
      : 0
    record(
      probe.status === 200 && ids.length === 0 && matureRows === 0,
      'public listing',
      `${path} -> ${probe.status}, mature ids ${JSON.stringify(ids)}, mature rows ${matureRows}`,
    )
  }
}

async function serverRendered(): Promise<void> {
  for (const path of [
    '/play/monstrique',
    '/play/monstrique?showMature=true',
    '/admin/monstrique',
    '/admin/monstrique-bible',
  ]) {
    const probe = await get(path)
    const rendered = probe.body.replace(
      /<script[^>]*id="__NUXT_DATA__"[^>]*>[\s\S]*?<\/script>/,
      '',
    )
    const ids = matureIdsIn(probe.body)
    const labels = MATURE_LABELS.filter((label) => rendered.includes(label))
    record(
      ids.length === 0 && labels.length === 0,
      'SSR anonymous',
      `${path} -> ${probe.status}, mature ids ${JSON.stringify(ids)}, mature labels ${JSON.stringify(labels)}`,
    )
  }
}

async function achievements(): Promise<void> {
  const expected = achievementsForGame('monstress-convention').map(
    (entry) => entry.code,
  )
  const probe = await get('/api/achievements')
  const rows: Array<{
    triggerCode?: string | null
    artImageId?: number | null
    imagePath?: string | null
  }> = JSON.parse(probe.body)?.data ?? []
  const live = new Map(rows.map((row) => [row.triggerCode, row]))
  const missing = expected.filter((code) => !live.has(code))
  record(
    missing.length === 0,
    'achievement records',
    `${expected.length - missing.length}/${expected.length} live, missing ${JSON.stringify(missing)}`,
  )
  const broken: string[] = []
  for (const code of expected) {
    const row = live.get(code)
    if (!row) continue
    if (!row.artImageId || !row.imagePath) {
      broken.push(`${code}: no art`)
      continue
    }
    const response = await fetch(new URL(row.imagePath, base), {
      redirect: 'follow',
    })
    const type = response.headers.get('content-type') ?? ''
    await response.body?.cancel()
    if (response.status !== 200 || !type.startsWith('image/'))
      broken.push(`${code}: ${response.status} ${type}`)
  }
  record(
    broken.length === 0,
    'achievement badge art',
    broken.length ? JSON.stringify(broken) : `${expected.length} delivered`,
  )
}

await version()
await matureArt()
await editionRoutes()
await listings()
await serverRendered()
await achievements()

const failed = results.filter((result) => !result.ok)
console.log(
  `\n${results.length - failed.length}/${results.length} checks passed against ${base}`,
)
if (failed.length) process.exitCode = 1
