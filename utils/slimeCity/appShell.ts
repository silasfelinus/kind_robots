/**
 * The native Slime City apps bundle the game client and talk to the canonical
 * Kind Robots origin. These are the only page origins allowed to make
 * cross-origin calls: Capacitor's iOS (capacitor://localhost) and Android
 * (https://localhost) WebView origins. Requests carry a Bearer token, never
 * cookies, so no credentialed CORS is granted.
 */
export const SLIME_CITY_APP_ORIGINS = [
  'capacitor://localhost',
  'https://localhost',
] as const

export const SLIME_CITY_APP_API_ORIGIN = 'https://kindrobots.org'

export const SLIME_CITY_APP_ID = 'org.kindrobots.slimecity'

export const SLIME_CITY_APP_SCHEME = 'slimecity'

const CORS_PATH_PREFIXES = ['/api/', '/images/'] as const

export function isSlimeCityAppOrigin(origin: string | null | undefined) {
  return (
    typeof origin === 'string' &&
    (SLIME_CITY_APP_ORIGINS as readonly string[]).includes(origin)
  )
}

export function isSlimeCityAppCorsPath(pathname: string): boolean {
  return CORS_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export function slimeCityAppCorsHeaders(
  origin: string,
): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
}

/** Routes the bundled app keeps; everything else stays on the website. */
export const SLIME_CITY_APP_ROUTES = [
  '/',
  '/play/slime-city',
  '/play/slime-city-pvp',
  '/login',
] as const

export function isSlimeCityAppRoute(path: string): boolean {
  const normalized = path.replace(/\/+$/, '') || '/'
  return (SLIME_CITY_APP_ROUTES as readonly string[]).includes(normalized)
}

/**
 * Maps an incoming deep link (custom scheme or website link) to an in-app
 * route. Anything outside the game returns null and is opened externally.
 */
export function slimeCityDeepLinkRoute(link: string): string | null {
  let url: URL
  try {
    url = new URL(link)
  } catch {
    return null
  }
  let path: string
  if (url.protocol === `${SLIME_CITY_APP_SCHEME}:`) {
    path = '/' + `${url.hostname}${url.pathname}`.replace(/^\/+/, '')
  } else if (
    url.protocol === 'https:' &&
    url.origin === SLIME_CITY_APP_API_ORIGIN
  ) {
    path = url.pathname
  } else {
    return null
  }
  const normalized = path.replace(/\/+$/, '')
  if (
    normalized !== '/play/slime-city' &&
    normalized !== '/play/slime-city-pvp'
  )
    return null
  const query = new URLSearchParams()
  const duel = url.searchParams.get('duel')
  if (duel && /^[A-Za-z0-9-]{1,64}$/.test(duel)) query.set('duel', duel)
  query.set('app', 'slime-city')
  return `${normalized}?${query.toString()}`
}

/**
 * Inline head script for the app build only. Relative API and media requests
 * resolve against the bundled origin inside the WebView, so they are rewritten
 * to the canonical origin before any module code captures fetch.
 */
export function slimeCityAppFetchScript(apiOrigin: string): string {
  return `(() => {
  const origin = ${JSON.stringify(apiOrigin)}
  const rewrite = (url) =>
    typeof url === 'string' && /^\\/(api|images)\\//.test(url) ? origin + url : url
  const nativeFetch = window.fetch.bind(window)
  window.fetch = (input, init) => {
    if (typeof input === 'string') return nativeFetch(rewrite(input), init)
    if (input instanceof URL && input.origin === location.origin && /^\\/(api|images)\\//.test(input.pathname)) {
      return nativeFetch(origin + input.pathname + input.search, init)
    }
    return nativeFetch(input, init)
  }
  const open = XMLHttpRequest.prototype.open
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    return open.call(this, method, rewrite(url), ...rest)
  }
  const media = /url\\((['"]?)\\/(api|images)\\//g
  const srcRewrite = (el) => {
    if (!el.getAttribute) return
    const src = el.getAttribute('src')
    if (src && /^\\/(api|images)\\//.test(src)) el.setAttribute('src', origin + src)
    const style = el.getAttribute('style')
    if (style && media.test(style)) {
      media.lastIndex = 0
      el.setAttribute('style', style.replace(media, (_, q, dir) => 'url(' + q + origin + '/' + dir + '/'))
    }
    media.lastIndex = 0
  }
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') srcRewrite(record.target)
      for (const node of record.addedNodes || []) {
        if (node.nodeType !== 1) continue
        srcRewrite(node)
        node.querySelectorAll && node.querySelectorAll('[src],[style]').forEach(srcRewrite)
      }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'style'] })
})()`
}
