import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import tailwindcss from '@tailwindcss/vite'
import type * as Vite from 'vite'
import { graphReleasingTailwind } from '../utils/releaseBuildGraphs'

setFlagsFromString('--expose_gc')
const collectGarbage = runInNewContext('gc') as () => void

const requireFromNuxt = createRequire(
  createRequire(import.meta.url).resolve('nuxt/package.json'),
)
const requireFromBuilder = createRequire(
  requireFromNuxt.resolve('@nuxt/vite-builder'),
)

const modules: Record<string, string> = {
  'virtual:entry.js':
    'import "virtual:main.css"; export default import.meta.glob("/nothing/*.js")',
  'virtual:main.css':
    '@import "tailwindcss" source(none);\n@source inline("p-4");',
}

async function buildWith(tailwind: Vite.PluginOption) {
  const vite = (await import(
    pathToFileURL(requireFromBuilder.resolve('vite')).href
  )) as typeof Vite
  let graph: WeakRef<object> | undefined
  let config: Vite.ResolvedConfig | undefined
  const fixture: Vite.Plugin = {
    name: 'fixture',
    enforce: 'pre',
    configResolved: (resolved) => void (config = resolved),
    resolveId: (id) => (id in modules ? id : null),
    load: (id) => modules[id] ?? null,
    buildEnd() {
      graph = new WeakRef(this.getModuleInfo('virtual:entry.js')!)
    },
  }
  const built = await vite.build({
    configFile: false,
    logLevel: 'silent',
    plugins: [fixture, tailwind],
    build: { write: false, rollupOptions: { input: 'virtual:entry.js' } },
  })
  const css = [built]
    .flat()
    .flatMap((result) => ('output' in result ? result.output : []))
    .find((file) => file.fileName.endsWith('.css'))

  await new Promise((resolve) => setTimeout(resolve, 50))
  collectGarbage()
  return {
    config,
    css: css?.type === 'asset' ? String(css.source) : '',
    graphKept: Boolean(graph?.deref()),
  }
}

test('a finished build gives up its module graph while its config is still held', async () => {
  const plain = await buildWith(tailwindcss())
  const releasing = await buildWith(graphReleasingTailwind())

  assert.match(releasing.css, /\.p-4\{/)
  assert.equal(releasing.css, plain.css)
  assert.ok(releasing.config && plain.config)
  assert.equal(releasing.graphKept, false)
})
