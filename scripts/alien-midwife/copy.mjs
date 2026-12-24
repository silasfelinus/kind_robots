// Copies the game itself, and the sound engine it plays on, out of a Holodeck checkout, where it is written:
//   node scripts/alien-midwife/copy.mjs ../holodeck
// Change it there and copy it again; `prepare.ts` here is Kind Robots' own.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { format, resolveConfig } from 'prettier'

const source = resolve(process.argv[2] ?? '../holodeck', 'packages')
const target = resolve(import.meta.dirname, '../../utils')
const PACKAGES = {
  'alien-midwife': 'alienMidwife',
  'organic-orchestra': 'organicOrchestra',
}
for (const [from, to] of Object.entries(PACKAGES)) {
  const folder = join(target, to)
  const style = await resolveConfig(join(folder, 'index.ts'))
  mkdirSync(folder, { recursive: true })
  for (const name of readdirSync(join(source, from))) {
    // The pretend players only work in Holodeck's tests.
    if (!name.endsWith('.ts') || name === 'trainee.ts') continue
    // Nuxt would hand everything in an index to every page.
    if (name === 'index.ts') continue
    const code = readFileSync(join(source, from, name), 'utf8').replace(
      /(from ')(\.\.?\/[^']+)\.ts'/g,
      (_, start, path) =>
        `${start}${path.replace('../organic-orchestra/', '../organicOrchestra/')}'`,
    )
    // Twice: a few of its long lines only settle the second time.
    const pretty = (text) => format(text, { ...style, parser: 'typescript' })
    writeFileSync(join(folder, name), await pretty(await pretty(code)))
  }
}
