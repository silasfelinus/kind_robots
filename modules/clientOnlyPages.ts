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
        load(id) {
          const [path = '', query = ''] = id.split('?')
          if (!stubbed.has(normalize(path))) return null
          if (!query) return SERVER_STUB
          // Nuxt still asks for the page's own <style> blocks to inline them in
          // the server render; the stub has none, and the browser loads the
          // real ones with the page.
          if (/(^|&)type=style(&|$)/.test(query)) return ''
          return null
        },
      },
      { client: false },
    )
  },
})
