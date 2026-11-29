// Leave browser-only pages (utils/clientOnlyPages.ts) out of the server build.
//
// Nuxt's own client-only page mode (`mode: 'client'`, what a `.client.vue`
// page gets) renders a placeholder on the server, but the server bundle still
// imports the page and everything it pulls in. Here the page is marked client
// mode without renaming its file, and in the server build only its module is
// replaced by an empty component, so its code, stores and game data never
// reach the server bundle or Nitro. Its `?macro=true` import (definePageMeta)
// is a different module id and is left alone, so middleware and meta still
// work on the server.
import { readFile } from 'node:fs/promises'
import { normalize, relative } from 'node:path'
import { addVitePlugin, defineNuxtModule } from '@nuxt/kit'
import type { NuxtPage } from '@nuxt/schema'
import { clientOnlyPageFor } from '../utils/clientOnlyPages'

const SERVER_STUB = '<template><div /></template>\n'

export default defineNuxtModule({
  meta: { name: 'kr-client-only-pages' },
  setup(_options, nuxt) {
    const stubbed = new Set<string>()

    nuxt.hook('pages:extend', (pages) => {
      const visit = (list: NuxtPage[]) => {
        for (const page of list) {
          if (page.file) {
            const file = relative(nuxt.options.rootDir, page.file)
            const entry = clientOnlyPageFor(file)
            if (entry) {
              page.mode = 'client'
              stubbed.add(normalize(page.file))
              if (entry.preview || entry.title) {
                page.meta = {
                  ...page.meta,
                  ssrLinkPreview: entry.preview,
                  ssrTitle: entry.title,
                }
              }
            }
          }
          if (page.children?.length) visit(page.children)
        }
      }
      visit(pages)
    })

    addVitePlugin(
      {
        name: 'kr:client-only-page-stub',
        enforce: 'pre',
        async load(id: string) {
          if (id.includes('?') || !stubbed.has(normalize(id))) return null
          // Keep the page's <style> blocks: Nuxt still compiles and inlines
          // them for the server render, and only the template and script, the
          // code that pulls in stores, engines and data, are dropped.
          const source = await readFile(id, 'utf8')
          const styles = source.match(/<style\b[^>]*>[\s\S]*?<\/style>/g) ?? []
          return [SERVER_STUB, ...styles].join('\n')
        },
      },
      { client: false },
    )
  },
})
