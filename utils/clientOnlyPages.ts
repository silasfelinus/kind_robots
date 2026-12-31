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

export const CLIENT_ONLY_PAGES: readonly ClientOnlyPage[] = [
  {
    file: 'pages/holodeck/connect.vue',
    title: 'Holodeck sign-in | Kind Robots',
  },
  {
    file: 'pages/play/game-of-captains.vue',
    preview: 'game-of-captains',
    title: 'Space Couch | Kind Robots',
  },
  {
    file: 'pages/play/comet-city-academy.vue',
    preview: 'comet-city-academy',
    title: 'Prom of Doom | Capes & Tassels | Kind Robots',
  },
  {
    file: 'pages/play/shifting-desks.vue',
    preview: 'shifting-desks',
    title: 'Downward Mobility',
  },
  {
    file: 'pages/play/zuzu-gamebook.vue',
    preview: 'zuzu-gamebook',
    title: 'Zuzu: Koala Assassin · The Bell That Never Rang',
  },
  {
    file: 'pages/play/save-the-plumber.vue',
    preview: 'save-the-plumber',
    title: 'Save the Plumber · Kind Robots Arcade',
  },
  {
    file: 'pages/play/rainbow-bullet-hell-space-princess.vue',
    preview: 'rainbow-bullet-hell-space-princess',
    title: 'Rainbow Bullet Hell Space Princess · Work in progress',
  },
  {
    file: 'pages/play/emperor-of-dust.vue',
    preview: 'emperor-of-dust',
    title: 'Emperor of Dust',
  },
  {
    file: 'pages/play/crystal-street.vue',
    preview: 'crystal-street',
    title: 'Terrors on Crystal Street',
  },
  {
    file: 'pages/play/zuzu-shifting-lands.vue',
    preview: 'zuzu-shifting-lands',
  },
  { file: 'pages/play/monstrique.vue', preview: 'monstrique' },
  { file: 'pages/play/zuzu-pinball.vue', preview: 'zuzu-pinball' },
  {
    file: 'pages/play/alien-midwife.vue',
    preview: 'alien-midwife',
    title: 'Alien Midwife',
  },
  {
    file: 'pages/play/alchemy-lab.vue',
    preview: 'alchemy-lab',
    title: 'Alchemy Lab',
  },
  { file: 'pages/play/bog-witch.vue', title: 'Bog Witch' },
  {
    file: 'pages/play/wizbattle.vue',
    preview: 'wizbattle',
    title: 'WizBattle',
  },
  {
    file: 'pages/play/kind-band.vue',
    preview: 'kind-band',
    title: 'Kind Band',
  },
  {
    file: 'pages/play/zuzu-ghost-trail.vue',
    preview: 'zuzu-ghost-trail',
    title: 'Zuzu · Ghost Trail',
  },
  {
    file: 'pages/play/zuzu-showdown.vue',
    preview: 'zuzu-showdown',
    title: 'Zuzu Showdown',
  },
  { file: 'pages/play/slime-city.vue', preview: 'slime-city' },
  {
    file: 'pages/play/slime-city-pvp.vue',
    preview: 'slime-city-pvp',
    title: 'Slime City Duels | Kind Robots',
  },
  { file: 'pages/play/hybridizer.vue', preview: 'hybridizer' },
  { file: 'pages/play/ecotone.vue', preview: 'ecotone', title: 'Ecotone' },
  {
    file: 'pages/play/sliding-tile-gallery.vue',
    preview: 'sliding-tile-gallery',
  },
  {
    file: 'pages/play/holodeck/gallery.vue',
    title: 'Holodeck 3D Gallery | Kind Robots',
  },
]

export function clientOnlyPageFor(file: string): ClientOnlyPage | null {
  const path = file.replaceAll('\\', '/').replace(/^\.\//, '')
  const listed = CLIENT_ONLY_PAGES.find((page) => page.file === path)
  if (listed) return listed
  if (CLIENT_ONLY_PAGE_DIRS.some((dir) => path.startsWith(dir))) {
    return { file: path }
  }
  return null
}
