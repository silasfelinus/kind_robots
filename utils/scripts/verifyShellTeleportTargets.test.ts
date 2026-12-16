// /utils/scripts/verifyShellTeleportTargets.test.ts
/*
 * Server-rendered shell components must teleport to Nuxt's #teleports
 * container, never to <body>.
 *
 * server/plugins/00-startup-composition-shell.ts prepends the boot cover
 * (<style> plus cover markup) to <body>. Vue hydrates a body teleport from
 * body.firstChild, so it met that <style> instead of the teleport's own
 * placeholder comments, reported "Hydration completed but contains
 * mismatches." and deleted the boot-cover stylesheet on every kindrobots.org
 * page (global-ui t-034, 2026-12-16). Nuxt only supports SSR teleports to
 * #teleports; client-only teleports (inside <ClientOnly>) are unaffected.
 *
 *   npx tsx utils/scripts/verifyShellTeleportTargets.test.ts
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(import.meta.url), '../../..')

// Shell surfaces rendered on the server for every page (header, home).
const SHELL_DIRS = [
  'components/navigation',
  'components/kind-radio',
  'components/home',
]

function vueFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...vueFiles(path))
    else if (name.endsWith('.vue')) out.push(path)
  }
  return out
}

const offenders: string[] = []
for (const dir of SHELL_DIRS) {
  for (const file of vueFiles(join(ROOT, dir))) {
    const source = readFileSync(file, 'utf8')
    if (/<Teleport\b[^>]*\bto=["']body["']/.test(source))
      offenders.push(relative(ROOT, file))
  }
}

assert.deepEqual(
  offenders,
  [],
  `Shell components must use <Teleport to="#teleports">, not body: ${offenders.join(', ')}`,
)

for (const file of [
  'components/kind-radio/kind-radio-dial.vue',
  'components/home/home-visitor-directory.vue',
]) {
  const source = readFileSync(join(ROOT, file), 'utf8')
  assert.match(
    source,
    /<Teleport to="#teleports">/,
    `${file} teleports to #teleports`,
  )
}

console.log('Shell teleports target #teleports, not the boot-cover body')
