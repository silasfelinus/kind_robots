// /utils/scripts/generateApiCatalog.ts
//
// Writes utils/apiCatalog.generated.json from the route files in server/api,
// for the public API docs page (/api-docs). Runs before every production build
// so the deployed page matches the deployed routes; run it by hand with
// `npm run docs:api` to refresh the committed copy.
//
// --check exits 1 when the committed copy is out of date.
// --build never fails the build: on an error it keeps the committed copy.
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import {
  apiCatalogBaseGuards,
  apiCatalogBuild,
  apiCatalogExtendGuards,
  type ApiCatalog,
} from '../apiCatalog'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const apiRoot = join(root, 'server', 'api')
const helperRoots = [join(root, 'server', 'utils'), join(root, 'server', 'lib')]
export const API_CATALOG_OUTPUT = join(
  root,
  'utils',
  'apiCatalog.generated.json',
)

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => [],
  )
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const full = join(directory, entry.name)
      if (entry.isDirectory()) return listFiles(full)
      return /\.(ts|js|mjs)$/.test(entry.name) ? [full] : []
    }),
  )
  return nested.flat().sort()
}

export async function generateApiCatalog(): Promise<ApiCatalog> {
  const routeFiles = await listFiles(apiRoot)
  const routes = await Promise.all(
    routeFiles.map(async (file) => ({
      file: relative(apiRoot, file).split('\\').join('/'),
      source: await readFile(file, 'utf8'),
    })),
  )
  const helperFiles = (
    await Promise.all(helperRoots.map((directory) => listFiles(directory)))
  ).flat()
  const helperSources = await Promise.all(
    helperFiles.map((file) => readFile(file, 'utf8')),
  )
  const routeHelpers = routes
    .filter(({ source }) => !/export\s+default\b/.test(source))
    .map(({ source }) => source)
  const guards = apiCatalogExtendGuards(apiCatalogBaseGuards(), [
    ...helperSources,
    ...routeHelpers,
  ])
  return apiCatalogBuild(routes, guards)
}

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2))
  try {
    const catalog = await generateApiCatalog()
    if (args.has('--check')) {
      const committed = JSON.parse(await readFile(API_CATALOG_OUTPUT, 'utf8'))
      if (!isDeepStrictEqual(committed, catalog)) {
        console.error(
          'utils/apiCatalog.generated.json is out of date. Run `npm run docs:api`.',
        )
        process.exitCode = 1
        return
      }
      console.log(
        `API catalog is current (${catalog.endpointCount} endpoints).`,
      )
      return
    }
    await writeFile(API_CATALOG_OUTPUT, `${JSON.stringify(catalog, null, 2)}\n`)
    console.log(
      `Wrote ${catalog.endpointCount} endpoints to utils/apiCatalog.generated.json`,
    )
  } catch (error) {
    if (args.has('--build')) {
      console.warn('API catalog generation failed; keeping the committed copy.')
      console.warn(error)
      return
    }
    throw error
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main()
}
