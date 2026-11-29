// Pages that render only in the browser, and so are left out of the server
// build entirely (modules/clientOnlyPages.ts).
//
// Why: the production build peaked at 13.1 GB, and with server-side rendering
// switched off it peaked at 8.6 GB (measured 2026-11-29). Most of that 4.5 GB
// is game and admin code being bundled a second time for the server, then
// again by Nitro. A page here keeps its route, middleware and definePageMeta;
// the server renders the layout around an empty slot, and the page mounts in
// the browser. Every admin page qualifies (no search or share preview), and
// so do game screens, whose play needs JavaScript anyway.
//
// A public page names its link preview (utils/gameLinkPreview.ts) and title,
// so app.vue can still render the share card and tab title on the server.

export type ClientOnlyPage = {
  file: string
  preview?: string
  title?: string
}

export const CLIENT_ONLY_PAGE_DIRS = ['pages/admin/'] as const

export const CLIENT_ONLY_PAGES: readonly ClientOnlyPage[] = []

export function clientOnlyPageFor(file: string): ClientOnlyPage | null {
  const path = file.replaceAll('\\', '/').replace(/^\.\//, '')
  const listed = CLIENT_ONLY_PAGES.find((page) => page.file === path)
  if (listed) return listed
  if (CLIENT_ONLY_PAGE_DIRS.some((dir) => path.startsWith(dir))) {
    return { file: path }
  }
  return null
}
