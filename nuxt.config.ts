// /nuxt.config.ts
import { fileURLToPath } from 'node:url'
import { DEFAULT_STARTUP_ANIMATION_SRC } from './utils/startupAnimations'
import { SKIP_STARTUP_COOKIE } from './utils/startupLaunch'
import { graphReleasingTailwind } from './utils/releaseBuildGraphs'
import { loadFirstFolderAliases } from './utils/routing/firstFolderAliases'
import { FRONT_DOOR_ALIASES } from './utils/routing/frontDoorAliases'
import {
  SLIME_CITY_APP_BUILD_ENV,
  slimeCityAppConfig,
} from './utils/slimeCity/appBuildConfig'

const buildId =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.VERCEL_DEPLOYMENT_ID ||
  process.env.NUXT_PUBLIC_BUILD_ID ||
  'development'

const startupAnimationSrc = DEFAULT_STARTUP_ANIMATION_SRC

/*
 * The build targets 'esnext', so nothing lowers syntax and nothing polyfills
 * missing APIs. On engines that predate the newer array/object methods the
 * entry chunk throws during module evaluation — the observed production
 * failure was "e.split(...).at is not a function" from
 * effect-component-registry's pascalFromPath, thrown at ~1.9s, after which
 * Vue never mounts: the startup animation loops forever and its control tray
 * responds to hover (CSS) but not clicks (needs a mounted handler).
 *
 * This inline classic script runs during head parsing, before any deferred
 * module script, so every chunk (and node_modules) sees the patched builtins.
 * Covered: everything the built entry chunk actually references beyond ES2020
 * (verified by grepping the bundle): .at, Object.hasOwn, structuredClone,
 * String.replaceAll, and the ES2023 change-by-copy array methods.
 */
const legacyEnginePolyfillScript = `(() => {
  const def = (obj, name, value) => {
    try {
      Object.defineProperty(obj, name, { value, writable: true, configurable: true })
    } catch {}
  }

  const at = function at(n) {
    n = Math.trunc(n) || 0
    if (n < 0) n += this.length
    return n < 0 || n >= this.length ? undefined : this[n]
  }
  if (!Array.prototype.at) def(Array.prototype, 'at', at)
  if (!String.prototype.at) def(String.prototype, 'at', at)

  if (!Object.hasOwn) {
    def(Object, 'hasOwn', (obj, key) => Object.prototype.hasOwnProperty.call(obj, key))
  }

  if (!String.prototype.replaceAll) {
    def(String.prototype, 'replaceAll', function replaceAll(search, replacement) {
      if (search instanceof RegExp) return this.replace(search, replacement)
      const escaped = String(search).replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&')
      return this.replace(new RegExp(escaped, 'g'), replacement)
    })
  }

  if (!Array.prototype.toSorted) {
    def(Array.prototype, 'toSorted', function toSorted(cmp) { return this.slice().sort(cmp) })
  }
  if (!Array.prototype.toReversed) {
    def(Array.prototype, 'toReversed', function toReversed() { return this.slice().reverse() })
  }
  if (!Array.prototype.toSpliced) {
    def(Array.prototype, 'toSpliced', function toSpliced(...args) {
      const copy = this.slice()
      copy.splice(...args)
      return copy
    })
  }
  if (!Array.prototype.with) {
    def(Array.prototype, 'with', function withItem(index, value) {
      const copy = this.slice()
      const n = Math.trunc(index) || 0
      copy[n < 0 ? n + copy.length : n] = value
      return copy
    })
  }

  if (typeof structuredClone !== 'function') {
    const clone = (value, seen) => {
      if (value === null || typeof value !== 'object') return value
      if (seen.has(value)) return seen.get(value)
      if (value instanceof Date) return new Date(value.getTime())
      if (value instanceof RegExp) return new RegExp(value.source, value.flags)
      if (value instanceof Map) {
        const out = new Map()
        seen.set(value, out)
        value.forEach((v, k) => out.set(clone(k, seen), clone(v, seen)))
        return out
      }
      if (value instanceof Set) {
        const out = new Set()
        seen.set(value, out)
        value.forEach((v) => out.add(clone(v, seen)))
        return out
      }
      if (Array.isArray(value)) {
        const out = []
        seen.set(value, out)
        for (const item of value) out.push(clone(item, seen))
        return out
      }
      const out = {}
      seen.set(value, out)
      for (const key of Object.keys(value)) out[key] = clone(value[key], seen)
      return out
    }
    def(window, 'structuredClone', (value) => clone(value, new Map()))
  }
})()`

const startupPrehydrateScript = `(() => {
  // Preload only. This used to also stamp a cover class on <html> and manage
  // sessionStorage handoff state for a pre-hydration launch screen that no
  // longer exists; the boot cover is plain markup + CSS, and kind-loader owns
  // the decision about whether to play the intro.
  if (document.cookie.split(';').some((cookie) => cookie.trim() === ${JSON.stringify(`${SKIP_STARTUP_COOKIE}=true`)})) return
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'image'
  link.href = ${JSON.stringify(startupAnimationSrc)}
  link.fetchPriority = 'high'
  document.head.appendChild(link)
})()`

const websiteConfig = defineNuxtConfig({
  compatibilityDate: '2026-06-01',
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, viewport-fit=cover',
        },
        // Matches the light theme's primary (terracotta) in assets/css/tailwind.css;
        // also set as pwa.manifest.theme_color below for the install-prompt chrome.
        { name: 'theme-color', content: '#b4653a' },
      ],
      script: [
        // Must stay first: patches builtins the rest of the bundle assumes.
        {
          innerHTML: legacyEnginePolyfillScript,
          tagPosition: 'head',
        },
        {
          innerHTML: startupPrehydrateScript,
          tagPosition: 'head',
        },
      ],
    },
  },
  content: {
    experimental: {
      sqliteConnector: 'native',
    },
  },
  sourcemap: {
    server: false,
    client: false,
  },

  vite: {
    plugins: [graphReleasingTailwind()],
    vue: {
      template: {
        transformAssetUrls: {
          // `/images/...` is served by the external media origin at runtime.
          includeAbsolute: false,
        },
      },
    },
    build: {
      target: 'es2020',
      minify: 'esbuild',
      chunkSizeWarningLimit: 500,
    },
    optimizeDeps: {
      include: ['vue', 'vue-router', 'canvas-confetti'],
    },
  },

  modules: [
    '@pinia/nuxt',
    '@nuxt/content',
    '@nuxt/eslint',
    '@nuxt/icon',
    '@nuxt/image',
    '@vite-pwa/nuxt',
  ],

  // ai-art-academy/t-066: installability foundation for t-062/t-063's mobile
  // delivery path. This is intentionally not a full offline application: pages
  // are SSR/API-driven, so precaching hundreds of route-local JS chunks does
  // not make an offline refresh work. It only makes every install/update fetch
  // the whole product. Keep the service worker + manifest for installability
  // and precache only the small, stable install chrome.
  pwa: {
    registerType: 'autoUpdate',
    // ruler-hooked/t-015: `installPrompt` gates the entire custom-install-flow
    // block in @vite-pwa/nuxt's client plugin (dist/runtime/plugins/
    // pwa.client.js) -- without it set, `beforeinstallprompt` is never
    // listened for and `$pwa.showInstallPrompt` / `$pwa.install()` are
    // permanently inert no-ops, regardless of the VitePwaManifest fix from
    // ai-art-academy/t-062+t-063. Turning it on is what makes the shared
    // `usePWA()` composable's install affordance usable anywhere in the app;
    // ruler-hooked-page.vue is the first (and so far only) place that wires
    // up UI for it. String value names the localStorage key the module uses
    // to remember a user's "don't ask again" dismissal.
    client: {
      installPrompt: 'kr-pwa-install-dismissed',
    },
    manifest: {
      name: 'Kind Robots',
      short_name: 'Kind Robots',
      description:
        'Free handmade browser games, illustrated stories and a robot-made art gallery. No ads, no account needed.',
      theme_color: '#b4653a',
      background_color: '#f7f1e3',
      display: 'standalone',
      start_url: '/',
      icons: [
        { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
        {
          src: '/icon-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },
    workbox: {
      // No JS/CSS glob here on purpose. Route-local assets should be fetched
      // when their feature is visited, not downloaded during PWA installation.
      globPatterns: [
        'icon-192x192.png',
        'icon-512x512.png',
        'apple-touch-icon.png',
        'favicon.ico',
      ],
      navigateFallback: null,
      // ruler-hooked/t-015: the game already plays fully offline once loaded
      // (its state lives in localStorage, see components/ruler-hooked) --
      // the gap was the *document* itself not surviving an offline reload.
      // Nitro doesn't put long-lived cache headers on SSR HTML the way it
      // does on hashed build output, so a hard reload with no network fails
      // even after a first visit. Cache just this one route's rendered
      // document (network-first, so a return visit still gets fresh content
      // when online) rather than widening the install-chrome-only precache
      // policy above -- see that budget note for why the rest of the site
      // stays install-only. This does not attempt to cover client-side SPA
      // navigation *into* the route from elsewhere while offline, only a
      // full reload/open of a URL that has been fully loaded before.
      runtimeCaching: [
        {
          urlPattern: /^https?:\/\/[^/]+\/play\/ruler-hooked\/?$/,
          handler: 'NetworkFirst',
          options: {
            cacheName: 'ruler-hooked-document',
            networkTimeoutSeconds: 3,
            expiration: {
              maxEntries: 1,
              maxAgeSeconds: 60 * 60 * 24 * 30,
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
      ],
    },
  },

  components: [
    {
      path: '~/components',
      pathPrefix: false,
      extensions: ['.vue'],
    },
  ],

  icon: {
    customCollections: [
      {
        prefix: 'kind-icon',
        dir: './assets/icons',
      },
    ],
  },

  typescript: {
    tsConfig: {
      vueCompilerOptions: {
        plugins: [],
      },
    },
  },

  css: [
    '~/assets/css/startup-cover.css',
    '~/assets/css/tailwind.css',
    '~/assets/css/memory-dungeon.css',
    '~/assets/css/global-override.css',
  ],

  runtimeConfig: {
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
    ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    githubId: process.env.GITHUB_ID || '',
    githubSecret: process.env.GITHUB_SECRET || '',
    githubToken: process.env.GITHUB_TOKEN || '',
    // AppMaker GitHub App (appmaker/t-007/t-008, GITHUB-APP-DESIGN.md).
    appmakerGhAppId: process.env.APPMAKER_GH_APP_ID || '',
    appmakerGhAppKey: process.env.APPMAKER_GH_APP_KEY || '',
    appmakerGhWebhookSecret: process.env.APPMAKER_GH_WEBHOOK_SECRET || '',
    googleId: process.env.GOOGLE_ID || '',
    googleSecret: process.env.GOOGLE_SECRET || '',
    authSecret: process.env.AUTH_SECRET || '',
    jwtSecret: process.env.JWT_SECRET || '',
    serverSecretKey: process.env.SERVER_SECRET_KEY || '',
    // Brevo (Sendinblue) transactional email + newsletter contact sync.
    brevoApiKey: process.env.BREVO_API_KEY || '',
    brevoSenderEmail: process.env.BREVO_SENDER_EMAIL || 'hello@kindrobots.org',
    brevoSenderName: process.env.BREVO_SENDER_NAME || 'Kind Robots',
    brevoNewsletterListId: process.env.BREVO_NEWSLETTER_LIST_ID || '',
    // Optional comma-separated internal copy recipients for stylist receipts.
    stylistReceiptCopyRecipients:
      process.env.STYLIST_RECEIPT_COPY_RECIPIENTS || '',
    public: {
      appBaseUrl: process.env.APP_BASE_URL || 'https://kindrobots.org',
      // Holodeck's private media service, read with the viewer's own sign-in
      // (stores/serendipityMediaStore.ts). NUXT_PUBLIC_HOLODECK_MEDIA_ORIGIN
      // overrides it.
      holodeckMediaOrigin: 'https://holodeck.kindrobots.org',
      // Hosts (and their subdomains) the Holodeck sign-in popup may answer
      // (utils/holodeckHandoff.ts). NUXT_PUBLIC_HOLODECK_TRUSTED_HOSTS overrides.
      holodeckTrustedHosts: 'foxhound-chicken.ts.net,holodeck.kindrobots.org',
      k8PortalUrl:
        process.env.NUXT_PUBLIC_K8_PORTAL_URL ||
        'https://critical-mass.acrocatranch.com',
      buildId,
    },
  },

  devtools: {
    enabled: false,
  },

  /*
   * Keep retired public entry points useful instead of turning bookmarks into
   * dead ends. Memory Dungeon moved from /memory to /play/memory when Lab was
   * dissolved. WonderLab was retired on 2026-08-11, so its legacy entry point
   * now falls back to the broader Plan channel rather than keeping the museum
   * implementation alive.
   *
   * Storymaker was renamed to Storybook on 2026-08-02 (interface-vision t-002).
   *
   * Da Vinci was a separate life-and-legacy game at /play/davinci until
   * 2026-09-09, when Silas merged it into Storybook: "we care about having a
   * solid *single* interface that is a stylish and effective storymaker with
   * many endings." Its engine is intact -- it is the 'life' shape on the
   * storymaker's setup screen -- so the old path is a permanent alias to the
   * one interface rather than a dead end.
   *
   * Taskmaster was a separate task-story product at /taskmaster until
   * 2026-09-14, when it became Storybook's fourth MODE (storybook/t-044..047).
   * Silas, 2026-09-12: "we should work taskmaster into this project as well,
   * removing the taskmaster route when done." Its checkpoint engine, its
   * write-back proposal rules and its quest ledger all moved to the server and
   * are intact -- pick 'taskmaster' on the storymaker's setup screen -- so, like
   * Da Vinci, the old path is a permanent alias rather than a dead end.
   *
   * 301 redirects are intentional because these legacy paths are permanent
   * compatibility aliases, not temporary routing experiments.
   */
  routeRules: {
    ...loadFirstFolderAliases(fileURLToPath(new URL('.', import.meta.url))),
    '/tzaddikim': { redirect: { to: '/tzaddik-gallery', statusCode: 302 } },
    '/memory': { redirect: { to: '/play/memory', statusCode: 301 } },
    '/wonderlab': { redirect: { to: '/plan', statusCode: 301 } },
    '/user-admin': { redirect: { to: '/admin/user-admin', statusCode: 302 } },
    '/storymaker': { redirect: { to: '/storybook', statusCode: 301 } },
    '/admin/alchemy-lab': {
      redirect: { to: '/play/alchemy-lab', statusCode: 302 },
    },
    '/play/davinci': { redirect: { to: '/storybook', statusCode: 301 } },
    '/taskmaster': { redirect: { to: '/storybook', statusCode: 301 } },
    '/admin/music-video': {
      redirect: { to: '/play/video-generator?studio=music', statusCode: 301 },
    },
    // Silas, 2026-10-24: The Ruler Is Hooked is now a Play game.
    // Retain old deep links without maintaining an Admin-only duplicate.
    '/admin/ruler-hooked': {
      redirect: { to: '/play/ruler-hooked', statusCode: 301 },
    },
    '/plan/projects/ruler-hooked': {
      redirect: { to: '/play/ruler-hooked', statusCode: 301 },
    },
    // Silas, 2026-12-01: Bespoke Abode is public on Play ("Public release!").
    '/admin/bespoke-abode': {
      redirect: { to: '/play/bespoke-abode', statusCode: 301 },
    },
    // Silas, 2026-11-14: the Brainstorm riff-board replaced the retired admin
    // idea workbench at /brainstorm, its home as a Projects tab.
    '/play/brainstorm': { redirect: { to: '/brainstorm', statusCode: 301 } },
    // Front-door hubs and guessable URLs (2026-11-17 PT live audit): each of
    // these answered 200 with "Page not found". 302 so a hub can move later.
    ...FRONT_DOOR_ALIASES,
  },

  hooks: {
    // @nuxt/content marks each public collection's sql_dump.txt for prerender.
    // Those two routes were the only prerender targets, and prerendering them
    // made Nitro bundle the whole server a second time: "Prerendered 2 routes
    // in 74.258 seconds" of a ~5 minute `npm run build` (publish run
    // 41379466994, 2026-11-02). The node preset already registers a runtime
    // handler for the same route that returns the dump bundled into the server,
    // so serve it from there instead -- the same thing Content's own
    // aws-amplify preset does by setting these rules to `prerender: false`.
    'nitro:config'(nitroConfig) {
      for (const [route, rule] of Object.entries(
        nitroConfig.routeRules ?? {},
      )) {
        if (
          route.startsWith('/__nuxt_content/') &&
          route.endsWith('/sql_dump.txt')
        ) {
          rule.prerender = false
        }
      }
    },
  },

  nitro: {
    // WizBattle's matches among people (server/routes/wizbattle/live.ts).
    experimental: { websocket: true },
    // The production image build ran out of its 12 GB heap right after "Nuxt
    // Nitro server built" (main #6129/#6131/#6132, 2026-11-29): Nitro then
    // reads and gzips every file in .output/server, node_modules included, just
    // to print gzip sizes. Plain sizes are still printed; skipping the gzip
    // pass keeps that step from tipping a near-full heap over.
    logging: { compressedSizes: false },
    prerender: {
      crawlLinks: false,
      routes: [],
    },
  },
})

export default process.env[SLIME_CITY_APP_BUILD_ENV] === 'slime-city'
  ? slimeCityAppConfig(websiteConfig)
  : websiteConfig
