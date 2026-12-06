import type { NuxtConfig } from 'nuxt/schema'
import {
  isSlimeCityAppRoute,
  SLIME_CITY_APP_API_ORIGIN,
  slimeCityAppFetchScript,
} from './appShell'

export const SLIME_CITY_APP_BUILD_ENV = 'KR_APP_BUILD'
export const SLIME_CITY_APP_PUBLIC_DIR = '.app-public/slime-city'

interface PageLike {
  path: string
  redirect?: string
  children?: PageLike[]
}

export function keepSlimeCityAppPages(pages: PageLike[]): void {
  const kept = pages.filter(
    (page) => page.path !== '/' && isSlimeCityAppRoute(page.path),
  )
  pages.splice(0, pages.length, ...kept, {
    path: '/',
    redirect: '/play/slime-city?app=slime-city',
  })
}

/**
 * Turns the website config into the bundled Slime City client used by the
 * Android, iOS and Windows apps: client-only, game routes only, a curated
 * public folder, no service worker, and API calls aimed at the canonical
 * origin. The website build never calls this.
 */
export function slimeCityAppConfig(
  base: NuxtConfig,
  apiOrigin = process.env.KR_APP_API_ORIGIN || SLIME_CITY_APP_API_ORIGIN,
): NuxtConfig {
  const head = base.app?.head ?? {}
  return {
    ...base,
    ssr: false,
    modules: (base.modules ?? []).filter(
      (entry) => entry !== '@vite-pwa/nuxt' && entry !== '@nuxt/eslint',
    ),
    pwa: undefined,
    icon: {
      ...(base.icon || {}),
      clientBundle: {
        ...((base.icon || {}) as { clientBundle?: object }).clientBundle,
        sizeLimitKb: 1024,
      },
    },
    dir: { ...(base.dir ?? {}), public: SLIME_CITY_APP_PUBLIC_DIR },
    routeRules: {},
    app: {
      ...base.app,
      head: {
        ...head,
        title: 'Slime City',
        meta: [
          ...(head.meta ?? []).filter((meta) => meta?.name !== 'theme-color'),
          { name: 'theme-color', content: '#18121e' },
        ],
        link: [],
        script: [
          {
            innerHTML: slimeCityAppFetchScript(apiOrigin),
            tagPosition: 'head',
          },
          ...(head.script ?? []),
        ],
      },
    },
    runtimeConfig: {
      ...base.runtimeConfig,
      public: {
        ...base.runtimeConfig?.public,
        appBaseUrl: apiOrigin,
        slimeCityApp: true,
      },
    },
    hooks: {
      ...base.hooks,
      'pages:extend'(pages) {
        keepSlimeCityAppPages(pages as PageLike[])
      },
    },
    nitro: {
      ...base.nitro,
      preset: 'static',
      prerender: { crawlLinks: false, routes: ['/'] },
    },
  }
}
