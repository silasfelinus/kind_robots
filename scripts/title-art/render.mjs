// Renders the stylized header wordmarks (channel frontmatter `titleArt`).
// Usage: node scripts/title-art/render.mjs [--frontmatter] [page-filter...]
// Fonts are Google Fonts (OFL) fetched at render time; output is committed.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { STYLES } from './styles.mjs'
import { SHARED_TITLE_ART, WORDMARKS, titleArtPath } from './wordmarks.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const MAX_HEIGHT = 200
const MAX_WIDTH = 1400
const MAIN_SIZE = 200

const escapeHtml = (text) =>
  text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

const lineHtml = (text, cls) =>
  `<div class="line ${cls}"><span class="back">${escapeHtml(text)}</span><span class="front">${escapeHtml(text)}</span></div>`

const pageHtml = (mark, style) => {
  const subFont = style.subFont || style.font
  const families = [
    ...new Set([
      style.google,
      subFont === style.font ? null : googleFor(subFont),
    ]),
  ]
    .filter(Boolean)
    .map((family) => `family=${family}`)
    .join('&')
  const transforms = [
    style.rotate ? `rotate(${style.rotate}deg)` : '',
    style.skew ? `skewX(${style.skew}deg)` : '',
  ].join(' ')
  const extrude = style.extrude
    ? `0.035em 0.045em 0 ${style.extrude}, 0.07em 0.09em 0 ${style.extrude}`
    : 'none'
  const plate = style.plate
    ? `.stack { padding: 0.12em 0.32em 0.16em; background:
        radial-gradient(circle, #ff2fa055 0.03em, transparent 0.035em) 0 0 / 0.12em 0.12em,
        #1a0f1e; border-top: 0.05em solid #ff2fa0; border-bottom: 0.05em solid #ff2fa0;
        box-shadow: 0 0.04em 0 #e9b6dd; }`
    : ''
  return `<!doctype html><html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families}&display=block">
<style>
html, body { margin: 0; background: transparent; }
#wm { display: inline-block; padding: 0.45em 0.6em; font-size: ${MAIN_SIZE}px; }
.stack { display: flex; flex-direction: column; align-items: center; transform: ${transforms || 'none'};
  filter: drop-shadow(0 0 0.05em ${style.glow}) drop-shadow(0 0 0.16em ${style.glow}99); }
.line { position: relative; width: fit-content; white-space: nowrap; line-height: 1.08;
  font-family: '${style.font}'; font-weight: ${style.weight}; font-style: ${style.italic ? 'italic' : 'normal'};
  letter-spacing: ${style.spacing || '0'}; text-transform: ${style.upper ? 'uppercase' : 'none'}; }
.line.small { font-size: 0.46em; font-family: '${subFont}'; text-transform: uppercase;
  letter-spacing: ${style.subSpacing || '0.1em'}; line-height: 1.2; }
.line.kicker { margin-bottom: 0.08em; }
.line.sub { margin-top: 0.06em; }
.back { display: inline-block; color: ${style.stroke}; -webkit-text-stroke: 0.13em ${style.stroke};
  paint-order: stroke fill; text-shadow: ${extrude}; }
.small .back { -webkit-text-stroke-width: 0.2em; }
.front { position: absolute; inset: 0; display: inline-block; color: transparent;
  background: ${style.fill}; -webkit-background-clip: text; background-clip: text; }
.small .front { background: ${style.subFill || style.fill}; -webkit-background-clip: text; background-clip: text; }
${plate}
</style></head><body><div id="wm"><div class="stack">
${mark.kicker ? lineHtml(mark.kicker, 'small kicker') : ''}
${lineHtml(mark.text, 'main')}
${mark.sub ? lineHtml(mark.sub, 'small sub') : ''}
</div></div></body></html>`
}

const googleFor = (family) =>
  Object.values(STYLES).find((style) => style.font === family)?.google ||
  family.replace(/ /g, '+')

const renderMark = async (page, mark) => {
  const style = STYLES[mark.style]
  if (!style) throw new Error(`${mark.page}: unknown style ${mark.style}`)
  await page.setContent(pageHtml(mark, style), { waitUntil: 'networkidle' })
  const missing = await page.evaluate(
    async ({ font, subFont, weight, text }) => {
      await document.fonts.load(`${weight} 100px "${font}"`, text)
      if (subFont) await document.fonts.load(`100px "${subFont}"`, text)
      await document.fonts.ready
      return [font, subFont]
        .filter(Boolean)
        .filter((family) => !document.fonts.check(`100px "${family}"`, text))
    },
    {
      font: style.font,
      subFont: style.subFont,
      weight: style.weight,
      text: [mark.kicker, mark.text, mark.sub].filter(Boolean).join(' '),
    },
  )
  if (missing.length)
    throw new Error(`${mark.page}: font not loaded ${missing}`)
  const shot = await page.locator('#wm').screenshot({ omitBackground: true })
  const trimmed = await sharp(shot).trim({ threshold: 2 }).toBuffer()
  const out = join(root, 'public', titleArtPath(mark.page))
  await mkdir(dirname(out), { recursive: true })
  await sharp(trimmed)
    .resize({
      height: MAX_HEIGHT,
      width: MAX_WIDTH,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 84, alphaQuality: 85, effort: 6 })
    .toFile(out)
  return out
}

const setFrontmatter = async (page, art) => {
  const file = join(root, 'content', 'channels', `${page}.md`)
  const source = await readFile(file, 'utf8')
  const end = source.indexOf('\n---', 4)
  let head = source.slice(0, end)
  const line = `titleArt: ${art}`
  if (/^titleArt:.*$/m.test(head)) head = head.replace(/^titleArt:.*$/m, line)
  else if (/^icon:.*$/m.test(head))
    head = head.replace(/^icon:.*$/m, (icon) => `${icon}\n${line}`)
  else head = `${head}\n${line}`
  await writeFile(file, head + source.slice(end))
}

const args = process.argv.slice(2)
const writeFrontmatter = args.includes('--frontmatter')
const filters = args.filter((arg) => !arg.startsWith('--'))
const marks = WORDMARKS.filter(
  (mark) => !filters.length || filters.some((f) => mark.page.includes(f)),
)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 4000, height: 1600 } })
for (const mark of marks) {
  const out = await renderMark(page, mark)
  if (writeFrontmatter) await setFrontmatter(mark.page, titleArtPath(mark.page))
  console.log(`${mark.page} -> ${out.slice(root.length + 1)}`)
}
await browser.close()
if (writeFrontmatter && !filters.length) {
  for (const [shared, art] of Object.entries(SHARED_TITLE_ART))
    await setFrontmatter(shared, art)
}
