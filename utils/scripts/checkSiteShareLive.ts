import { appendFileSync } from 'node:fs'
import {
  CRAWLER_AGENTS,
  readShareTags,
  unfurlProblems,
} from '../arcade/shareCheck'
import {
  DEFAULT_SHARE_IMAGE,
  NAV_SHARE_PREVIEWS,
  SHARE_PREVIEWS,
  SITE_ORIGIN,
  STANDALONE_GAME_PATHS,
} from '../sharePreview'
import { GAME_LINK_PREVIEWS } from '../gameLinkPreview'

const base = (process.env.SHARE_BASE_URL || SITE_ORIGIN).replace(/\/+$/, '')
const targets = new Map(
  [...SHARE_PREVIEWS, ...NAV_SHARE_PREVIEWS].map((preview) => [
    preview.route,
    { title: preview.title ?? '', image: preview.image },
  ]),
)
for (const [slug, preview] of Object.entries(GAME_LINK_PREVIEWS)) {
  const route = preview.path ?? `/play/${slug}`
  if (
    targets.has(route) ||
    STANDALONE_GAME_PATHS.includes(route) ||
    route === '/play/video-generator'
  ) {
    targets.set(route, preview)
  }
}
const images = new Map<string, Promise<string>>()
function checkImage(url: string) {
  const cached = images.get(url)
  if (cached) return cached
  const check = (async () => {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) })
      if (!res.ok) return `image HTTP ${res.status}`
      if (!res.headers.get('content-type')?.startsWith('image/')) {
        return 'image URL did not serve image data'
      }
      const bytes = (await res.arrayBuffer()).byteLength
      return bytes > 250_000 ? `image too heavy (${bytes} bytes)` : ''
    } catch {
      return 'image unreachable'
    }
  })()
  images.set(url, check)
  return check
}

async function checkRoute(route: string, title: string, expectedImage: string) {
  const problems = new Set<string>()
  for (const agent of CRAWLER_AGENTS) {
    const bot = agent.includes('facebookexternalhit')
      ? 'Meta'
      : agent.includes('Discordbot')
        ? 'Discord'
        : 'X'
    try {
      const res = await fetch(base + route, {
        headers: { 'user-agent': agent },
        signal: AbortSignal.timeout(15_000),
      })
      if (!res.ok) {
        problems.add(`${bot}: HTTP ${res.status}`)
        continue
      }
      const tags = readShareTags(await res.text())
      for (const problem of unfurlProblems(tags)) {
        problems.add(`${bot}: ${problem}`)
      }
      const expected = title.split(' | ')[0]!.toLowerCase()
      if (!tags['og:title']?.toLowerCase().includes(expected)) {
        problems.add(`${bot}: unexpected title ${tags['og:title'] ?? ''}`)
      }
      const image = tags['og:image']
      if (image && /^https?:\/\//.test(image)) {
        if (route !== '/' && new URL(image).pathname === DEFAULT_SHARE_IMAGE) {
          problems.add(`${bot}: generic artwork`)
        }
        if (new URL(image).pathname !== expectedImage) {
          problems.add(`${bot}: unexpected artwork ${new URL(image).pathname}`)
        }
        const problem = await checkImage(image)
        if (problem) problems.add(`${bot}: ${problem}`)
      }
    } catch {
      problems.add(`${bot}: unreachable`)
    }
  }
  return [...problems]
}

const rows: string[] = []
let failures = 0
const entries = [...targets]
for (let i = 0; i < entries.length; i += 5) {
  const batch = await Promise.all(
    entries.slice(i, i + 5).map(async ([route, preview]) => {
      const problems = await checkRoute(route, preview.title, preview.image)
      if (problems.length) failures++
      return `| ${route} | ${problems.join('; ').replaceAll('|', '\\|') || 'OK'} |`
    }),
  )
  rows.push(...batch)
}
const report = [
  `## Site share audit: ${base}`,
  '',
  `${entries.length} destinations · ${failures} with preview problems`,
  '',
  '| Route | Result |',
  '| --- | --- |',
  ...rows,
  '',
].join('\n')
console.log(report)
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, report)
}
if (failures) process.exitCode = 1
