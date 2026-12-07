import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import {
  SHARED_TITLE_ART,
  WORDMARKS,
  titleArtPath,
} from '../../scripts/title-art/wordmarks.mjs'

const channelsRoot = 'content/channels'

const markdownFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return markdownFiles(path)
    return name.endsWith('.md') ? [path] : []
  })

const frontmatterValue = (source: string, key: string) =>
  source
    .split('\n---')[0]
    ?.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'))?.[1]
    ?.trim()
    .replace(/^['"]|['"]$/g, '') ?? ''

const livePages = markdownFiles(channelsRoot)
  .filter((file) => !file.includes('/retired/'))
  .map((file) => ({
    page: relative(channelsRoot, file).replace(/\.md$/, ''),
    source: readFileSync(file, 'utf8'),
  }))
  .filter(
    ({ source }) =>
      frontmatterValue(source, 'contentType') === 'tab' &&
      frontmatterValue(source, 'route'),
  )

assert.ok(livePages.length > 90, 'every live channel tab is checked')

const rendered = new Map(
  WORDMARKS.map((mark) => [mark.page, titleArtPath(mark.page)]),
)
const sharedArt = SHARED_TITLE_ART as Record<string, string>

for (const { page, source } of livePages) {
  const titleArt = frontmatterValue(source, 'titleArt')
  assert.ok(titleArt, `${page}: live page has a header wordmark (titleArt)`)
  assert.equal(
    titleArt,
    rendered.get(page) ?? sharedArt[page],
    `${page}: titleArt matches scripts/title-art/wordmarks.mjs`,
  )
  assert.ok(
    existsSync(join('public', titleArt)),
    `${page}: ${titleArt} exists in public/`,
  )
}

const livePageNames = new Set(livePages.map(({ page }) => page))
for (const mark of WORDMARKS) {
  assert.ok(
    livePageNames.has(mark.page),
    `${mark.page}: wordmark belongs to a live channel tab`,
  )
}

for (const file of readdirSync('public/title-art')) {
  assert.ok(
    WORDMARKS.some((mark) => titleArtPath(mark.page) === `/title-art/${file}`),
    `public/title-art/${file} has a wordmark spec`,
  )
}

console.log(`header title art: ${livePages.length} live pages verified`)
