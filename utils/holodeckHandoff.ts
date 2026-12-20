// Sign-in handoff from kindrobots.org to the private Holodeck client
// (silasfelinus/holodeck apps/client). The Holodeck runs on its own tailnet
// origin, so it cannot read this site's session; it opens /holodeck/connect
// as a popup and asks for it by postMessage. The session goes only to an
// exact HTTPS origin on a configured host (the owner's tailnet, or the
// holodeck.kindrobots.org name Traefik forwards to it), only to the window that
// opened the popup, and only for an admin.

export const HOLODECK_HELLO = 'kr-holodeck:hello'
export const HOLODECK_SESSION = 'kr-holodeck:session'
export const HOLODECK_DENIED = 'kr-holodeck:denied'

/**
 * Owner's tailnet, and the public Holodeck name (Traefik to the tailnet; holodeck
 * repo: holodeck-up --public-host). Each entry trusts that host and its
 * subdomains. Override with NUXT_PUBLIC_HOLODECK_TRUSTED_HOSTS (comma list).
 */
export const DEFAULT_HOLODECK_TRUSTED_HOSTS =
  'foxhound-chicken.ts.net,holodeck.kindrobots.org'

export function trustedHostSuffixes(config: unknown): string[] {
  const text =
    typeof config === 'string' && config.trim()
      ? config
      : DEFAULT_HOLODECK_TRUSTED_HOSTS
  return text
    .split(',')
    .map((part) => part.trim().toLowerCase().replace(/^\.+/, ''))
    .filter((part) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(part))
}

/** True only for an exact origin (no path) on HTTPS at or under a trusted host. */
export function isTrustedHolodeckOrigin(
  origin: unknown,
  suffixes: readonly string[],
  allowLoopback = false,
): boolean {
  if (typeof origin !== 'string' || !origin) return false
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return false
  }
  if (url.origin !== origin) return false
  const host = url.hostname.toLowerCase()
  if (
    allowLoopback &&
    url.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(host)
  )
    return true
  if (url.protocol !== 'https:') return false
  return suffixes.some(
    (suffix) => host === suffix || host.endsWith('.' + suffix),
  )
}

export type HolodeckHello = { type: typeof HOLODECK_HELLO; nonce: string }

export function readHolodeckHello(data: unknown): HolodeckHello | null {
  const row = data as Record<string, unknown> | null
  if (!row || typeof row !== 'object' || row.type !== HOLODECK_HELLO)
    return null
  const nonce = row.nonce
  if (typeof nonce !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(nonce))
    return null
  return { type: HOLODECK_HELLO, nonce }
}

export function isSessionToken(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 8192 &&
    /^[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}$/.test(value)
  )
}

/**
 * Return mode: where to send the session back. Only an exact trusted HTTPS
 * origin (no path) and a well-formed state nonce are accepted; the session and
 * state travel in the fragment, which browsers never send to a server.
 */
export function holodeckReturnUrl(
  returnTo: unknown,
  state: unknown,
  suffixes: readonly string[],
  allowLoopback = false,
): { origin: string; withSession: (token: string) => string } | null {
  if (typeof returnTo !== 'string' || typeof state !== 'string') return null
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(state)) return null
  if (!isTrustedHolodeckOrigin(returnTo, suffixes, allowLoopback)) return null
  return {
    origin: returnTo,
    withSession: (token: string) =>
      returnTo +
      '/#kr-session=' +
      encodeURIComponent(token) +
      '&state=' +
      encodeURIComponent(state),
  }
}
