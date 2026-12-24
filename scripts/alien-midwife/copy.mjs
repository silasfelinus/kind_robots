// Copies the game itself out of a Holodeck checkout, where it is written:
//   node scripts/alien-midwife/copy.mjs ../holodeck
// Change it there and copy it again; `prepare.ts` here is Kind Robots' own.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { format, resolveConfig } from 'prettier'

const from = resolve(process.argv[2] ?? '../holodeck', 'packages/alien-midwife')
const to = resolve(import.meta.dirname, '../../utils/alienMidwife')
const style = await resolveConfig(join(to, 'game.ts'))
mkdirSync(to, { recursive: true })
for (const name of readdirSync(from)) {
  // The pretend players only work in Holodeck's tests.
  if (!name.endsWith('.ts') || name === 'trainee.ts') continue
  const source = readFileSync(join(from, name), 'utf8').replace(
    /(from '\.\/[^']+)\.ts'/g,
    "$1'",
  )
  // Twice: a few of its long lines only settle the second time.
  const pretty = (code) => format(code, { ...style, parser: 'typescript' })
  writeFileSync(join(to, name), await pretty(await pretty(source)))
}
