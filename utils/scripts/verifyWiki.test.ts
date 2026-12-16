// /utils/scripts/verifyWiki.test.ts
//
// Contract for the Kind Robots wiki: every guide has usable front matter and
// a real icon, links between guides resolve, visitor guides never point into
// the admin wiki, no guide carries anything shaped like a secret, admin
// guides stay out of the public Nuxt Content collections, and the admin API
// routes check for an administrator before reading a guide.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

import {
  WIKI_AUDIENCES,
  groupWikiSections,
  normalizeWikiSlug,
  wikiNeighbors,
  wikiPageMeta,
  wikiSlugFromKey,
  type WikiAudience,
  type WikiPageMeta,
} from '../wiki'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

assert.equal(normalizeWikiSlug('Getting-Around'), 'getting-around')
assert.equal(normalizeWikiSlug('../secrets'), '')
assert.equal(normalizeWikiSlug('a--b'), '')
assert.equal(normalizeWikiSlug(42), '')
assert.equal(wikiSlugFromKey('wiki:admin:deploying.md'), 'deploying')
assert.equal(wikiSlugFromKey('wiki:admin:notes.txt'), '')

const sample: WikiPageMeta[] = [
  wikiPageMeta('visitor', 'b', { title: 'B', section: 'Two', order: 20 }),
  wikiPageMeta('visitor', 'a', { title: 'A', section: 'One', order: 10 }),
  wikiPageMeta('visitor', 'c', { title: 'C', section: 'One', order: 30 }),
]
assert.deepEqual(
  groupWikiSections(sample).map((section) => [
    section.title,
    section.pages.map((page) => page.slug),
  ]),
  [
    ['One', ['a', 'c']],
    ['Two', ['b']],
  ],
  'sections keep the order of their first guide',
)
assert.equal(wikiNeighbors(sample, 'b').previous?.slug, 'a')
assert.equal(wikiNeighbors(sample, 'b').next?.slug, 'c')
assert.equal(wikiNeighbors(sample, 'missing').next, null)

const SECRET_PATTERNS: [string, RegExp][] = [
  ['JWT', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./],
  ['long hex secret', /\b[A-Fa-f0-9]{32,}\b/],
  ['credentialed URL', /[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{20,}/],
  [
    'API key prefix',
    /\b(?:sk|pk|rk)[-_](?:live|test|proj|ant)?[-_]?[A-Za-z0-9]{16,}/,
  ],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  [
    'assigned secret',
    /\b(?:password|passwd|secret|token|api[_-]?key)\s*[:=]\s*['"]?[A-Za-z0-9/+_-]{8,}/i,
  ],
]

const guides = new Map<WikiAudience, Map<string, string>>()

for (const audience of WIKI_AUDIENCES) {
  const dir = resolve(root, 'server/assets/wiki', audience)
  const files = readdirSync(dir).filter((file) => file.endsWith('.md'))
  assert.ok(files.length >= 3, `${audience}: expected a first set of guides`)
  const bySlug = new Map<string, string>()

  for (const file of files) {
    const slug = file.slice(0, -3)
    const label = `${audience}/${file}`
    assert.equal(normalizeWikiSlug(slug), slug, `${label}: kebab-case name`)
    const source = readFileSync(resolve(dir, file), 'utf8')
    const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]+)$/)
    assert.ok(match, `${label}: needs front matter and a body`)
    const data = parse(match?.[1] ?? '') as Record<string, unknown>
    for (const key of ['title', 'summary', 'icon', 'section']) {
      assert.ok(
        typeof data[key] === 'string' && (data[key] as string).trim(),
        `${label}: front matter needs ${key}`,
      )
    }
    assert.ok(Number.isFinite(Number(data.order)), `${label}: numeric order`)
    const icon = String(data.icon).replace(/^kind-icon:/, '')
    assert.ok(
      existsSync(resolve(root, 'assets/icons', `${icon}.svg`)),
      `${label}: icon ${data.icon} must exist in assets/icons`,
    )
    for (const [name, pattern] of SECRET_PATTERNS) {
      assert.ok(
        !pattern.test(source),
        `${label}: looks like it holds a ${name}`,
      )
    }
    bySlug.set(slug, source)
  }
  guides.set(audience, bySlug)
}

for (const [audience, bySlug] of guides) {
  for (const [slug, source] of bySlug) {
    const label = `${audience}/${slug}.md`
    if (audience === 'visitor') {
      assert.ok(
        !/\/admin\/wiki/.test(source),
        `${label}: visitor guides must not link into the admin wiki`,
      )
    }
    for (const link of source.matchAll(
      /\((\/admin\/wiki|\/wiki)\?guide=([^)\s]+)\)/g,
    )) {
      const target: WikiAudience =
        link[1] === '/admin/wiki' ? 'admin' : 'visitor'
      assert.ok(
        guides.get(target)?.has(link[2]!),
        `${label}: link to ${link[1]}?guide=${link[2]} has no guide`,
      )
    }
  }
}

const contentWiki = readdirSync(resolve(root, 'content'), {
  recursive: true,
}).filter((entry) => /(^|[/\\])wiki([/\\]|$)/.test(String(entry)))
assert.deepEqual(
  contentWiki,
  [],
  'wiki guides must not live under content/: its collections are public',
)

for (const route of [
  'server/api/admin/wiki/index.get.ts',
  'server/api/admin/wiki/[slug].get.ts',
]) {
  const source = read(route)
  const guard = source.indexOf('await requireAdminApiUser(event)')
  const load = source.search(/loadWiki(Index|Page)\('admin'/)
  assert.ok(guard > 0, `${route}: must call requireAdminApiUser`)
  assert.ok(load > guard, `${route}: admin check must run before reading`)
}

for (const route of [
  'server/api/wiki/index.get.ts',
  'server/api/wiki/[slug].get.ts',
]) {
  const source = read(route)
  assert.ok(
    !source.includes("'admin'"),
    `${route}: public routes only read visitor guides`,
  )
}

assert.ok(
  read('content/channels/admin/wiki.md').includes('requiredRole: ADMIN'),
  'the admin wiki tab is admin-only',
)

assert.match(read('content/channels/admin/wiki.md'), /^navigation: false$/m)
assert.doesNotMatch(
  read('components/wiki/wiki-browser.vue'),
  /to: '\/admin\/wiki'/,
  'the visitor wiki must not advertise the admin wiki',
)

console.log('Wiki contract passed.')
