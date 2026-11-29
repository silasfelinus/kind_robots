// /utils/scripts/verifyClientOnlyPages.test.ts
//
// Browser-only pages are dropped from the server build (modules/
// clientOnlyPages.ts) to keep `nuxi build` inside the publish runner's memory:
// measured 2026-11-29, game and admin pages bundled a second time for server
// rendering were most of the build's peak. A page here still needs its server
// share card and tab title, which app.vue renders from the route meta. These
// checks keep the list honest: every listed file exists, every preview key is
// a real link preview, admin pages are covered, nothing public that needs
// server-rendered content is caught by the admin rule, and the module and
// app.vue wiring stay in place.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { GAME_LINK_PREVIEWS } from '../gameLinkPreview'
import {
  CLIENT_ONLY_PAGE_DIRS,
  CLIENT_ONLY_PAGES,
  clientOnlyPageFor,
} from '../clientOnlyPages'

for (const page of CLIENT_ONLY_PAGES) {
  assert.ok(existsSync(page.file), `${page.file} exists`)
  assert.ok(page.file.startsWith('pages/'), `${page.file} is a page`)
  if (page.preview) {
    assert.ok(
      GAME_LINK_PREVIEWS[page.preview],
      `${page.file} names a real link preview (${page.preview})`,
    )
  }
  if (!page.file.startsWith('pages/admin/')) {
    assert.ok(
      page.preview,
      `${page.file} is public, so it needs a link preview the server can render`,
    )
    const source = readFileSync(page.file, 'utf8')
    const own = /gameLinkPreviewMeta\(\s*'([^']+)'/.exec(source)?.[1]
    if (own) {
      assert.equal(
        page.preview,
        own,
        `${page.file}: server preview matches the page's own gameLinkPreviewMeta`,
      )
    }
  }
}

const files = CLIENT_ONLY_PAGES.map((page) => page.file)
assert.equal(new Set(files).size, files.length, 'no page is listed twice')

assert.deepEqual([...CLIENT_ONLY_PAGE_DIRS], ['pages/admin/'])
assert.ok(clientOnlyPageFor('pages/admin/lora-studio.vue'))
assert.ok(clientOnlyPageFor('pages\\admin\\tarot.vue'), 'Windows paths match')
assert.equal(clientOnlyPageFor('pages/[...slug].vue'), null)
assert.equal(clientOnlyPageFor('pages/index.vue'), null)
assert.equal(
  clientOnlyPageFor('pages/play/crystal-street.vue')?.preview,
  'crystal-street',
)

const moduleSource = readFileSync('modules/clientOnlyPages.ts', 'utf8')
assert.match(
  moduleSource,
  /page\.mode = 'client'/,
  'pages are marked client mode',
)
assert.match(
  moduleSource,
  /addVitePlugin\([\s\S]*\{ client: false \}/,
  'the stub runs in the server build only',
)
assert.match(
  moduleSource,
  /if \(id\.includes\('\?'\)/,
  'definePageMeta (?macro=true) and style requests reach the real file',
)
assert.match(
  moduleSource,
  /<style\\b/,
  'the stub keeps the page styles Nuxt inlines on the server',
)

const app = readFileSync('app.vue', 'utf8')
assert.match(
  app,
  /route\.meta\.ssrLinkPreview/,
  'app.vue renders the share card',
)
assert.match(app, /route\.meta\.ssrTitle/, 'app.vue renders the tab title')

console.log(
  `verifyClientOnlyPages: ok (${CLIENT_ONLY_PAGES.length} listed pages + ${CLIENT_ONLY_PAGE_DIRS.join(', ')})`,
)
