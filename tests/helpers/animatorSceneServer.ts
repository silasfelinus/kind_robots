import { once } from 'node:events'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { build, type Plugin } from 'esbuild'
import { createApp, createRouter, toNodeListener, type EventHandler } from 'h3'

const require = createRequire(import.meta.url)

/** A real module, bundled with only the named server modules replaced. */
export async function loadModule<T>(
  file: string,
  stubs: Record<string, string>,
): Promise<T> {
  const stubPlugin: Plugin = {
    name: 'server-stubs',
    setup(bundler) {
      bundler.onResolve({ filter: /^(\.|~|@\/)/ }, ({ path }) => {
        const name = path.split('/').at(-1)!
        return Object.hasOwn(stubs, name)
          ? { path: name, namespace: 'stub' }
          : undefined
      })
      bundler.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({
        contents: stubs[path],
        resolveDir: process.cwd(),
      }))
    },
  }
  const compiled = await build({
    entryPoints: [file],
    write: false,
    bundle: true,
    format: 'cjs',
    platform: 'node',
    external: ['h3', 'vue', 'pinia'],
    tsconfigRaw: '{}',
    define: { 'import.meta.url': '"file:///module.cjs"' },
    alias: { '~': process.cwd(), '@': process.cwd() },
    plugins: [stubPlugin],
  })
  const module = { exports: {} as T }
  new Function('require', 'module', 'exports', compiled.outputFiles[0]!.text)(
    require,
    module,
    module.exports,
  )
  return module.exports
}

/** The real routes over HTTP. */
export async function serveRoutes(
  routes: [
    method: 'get' | 'post' | 'put' | 'delete',
    url: string,
    file: string,
  ][],
  stubs: Record<string, string>,
) {
  const router = createRouter()
  await Promise.all(
    routes.map(async ([method, url, file]) => {
      const route = await loadModule<{ default: EventHandler }>(file, stubs)
      router.add(url, route.default, method)
    }),
  )
  const server = createServer(toNodeListener(createApp().use(router)))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address() as { port: number }
  return {
    base: `http://127.0.0.1:${address.port}`,
    close: () => server.close(),
  }
}
