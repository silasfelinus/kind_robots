import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import {
  isSlimeCityAppCorsPath,
  isSlimeCityAppOrigin,
  isSlimeCityAppRoute,
  SLIME_CITY_APP_ID,
  slimeCityAppCorsHeaders,
  slimeCityAppFetchScript,
  slimeCityDeepLinkRoute,
} from '../slimeCity/appShell'
import { keepSlimeCityAppPages } from '../slimeCity/appBuildConfig'

assert.equal(isSlimeCityAppOrigin('capacitor://localhost'), true)
assert.equal(isSlimeCityAppOrigin('https://localhost'), true)
for (const origin of [
  'http://localhost',
  'https://localhost:3000',
  'https://kindrobots.org',
  'https://evil.example',
  'null',
  '',
  undefined,
  null,
]) {
  assert.equal(isSlimeCityAppOrigin(origin), false, String(origin))
}
assert.equal(isSlimeCityAppCorsPath('/api/slime-city/progress'), true)
assert.equal(isSlimeCityAppCorsPath('/images/generated/a.webp'), true)
assert.equal(isSlimeCityAppCorsPath('/admin/slime-city'), false)
assert.equal(isSlimeCityAppCorsPath('/apix'), false)
const headers = slimeCityAppCorsHeaders('https://localhost')
assert.equal(headers['Access-Control-Allow-Origin'], 'https://localhost')
assert.equal(headers.Vary, 'Origin')
assert.ok(!('Access-Control-Allow-Credentials' in headers))
console.log(
  'Slime City app CORS allowlist verified: two WebView origins, no credentials.',
)

assert.equal(
  slimeCityDeepLinkRoute('slimecity://play/slime-city-pvp?duel=abc-123'),
  '/play/slime-city-pvp?duel=abc-123&app=slime-city',
)
assert.equal(
  slimeCityDeepLinkRoute('https://kindrobots.org/play/slime-city-pvp?duel=d1'),
  '/play/slime-city-pvp?duel=d1&app=slime-city',
)
assert.equal(
  slimeCityDeepLinkRoute('slimecity://play/slime-city'),
  '/play/slime-city?app=slime-city',
)
assert.equal(
  slimeCityDeepLinkRoute('slimecity://play/slime-city-pvp?duel=<script>'),
  '/play/slime-city-pvp?app=slime-city',
)
for (const link of [
  'https://evil.example/play/slime-city',
  'http://kindrobots.org/play/slime-city',
  'slimecity://admin/slime-city',
  'https://kindrobots.org/admin/slime-city-review',
  'javascript:alert(1)',
  'not a url',
]) {
  assert.equal(slimeCityDeepLinkRoute(link), null, link)
}
console.log('Slime City app deep links verified: game routes only.')

const pages = [
  { path: '/' },
  { path: '/play/slime-city' },
  { path: '/play/slime-city-pvp' },
  { path: '/login' },
  { path: '/admin/slime-city' },
  { path: '/admin/slime-city-review' },
  { path: '/gallery' },
]
keepSlimeCityAppPages(pages)
assert.deepEqual(
  pages.map((page) => page.path),
  ['/play/slime-city', '/play/slime-city-pvp', '/login', '/'],
)
assert.equal(
  (pages.at(-1) as { redirect?: string }).redirect,
  '/play/slime-city?app=slime-city',
)
assert.equal(isSlimeCityAppRoute('/admin/slime-city'), false)
console.log('Slime City app bundle keeps only game, duel and login routes.')

const seen: string[] = []
const window = {
  fetch: (input: unknown) => {
    seen.push(String(input))
    return Promise.resolve()
  },
}
class FakeXhr {
  url = ''
  open(_method: string, url: string) {
    this.url = url
  }
}
runInNewContext(slimeCityAppFetchScript('https://kindrobots.org'), {
  window,
  location: { origin: 'https://localhost' },
  URL,
  XMLHttpRequest: FakeXhr,
  MutationObserver: class {
    observe() {}
  },
  document: { documentElement: {} },
})
await window.fetch('/api/slime-city/progress')
await window.fetch('/images/kindart.webp')
await window.fetch('/slime-city/icons/icon-192.png')
await window.fetch('https://other.example/api/x')
assert.deepEqual(seen, [
  'https://kindrobots.org/api/slime-city/progress',
  'https://kindrobots.org/images/kindart.webp',
  '/slime-city/icons/icon-192.png',
  'https://other.example/api/x',
])
const xhr = new FakeXhr()
xhr.open('GET', '/api/notifications')
assert.equal(xhr.url, 'https://kindrobots.org/api/notifications')
console.log(
  'Slime City app fetch rewrite sends API and media calls to the canonical origin.',
)

const config = JSON.parse(
  await readFile('apps/slime-city/capacitor.config.json', 'utf8'),
)
assert.equal(config.appId, SLIME_CITY_APP_ID)
assert.equal(config.server.url, undefined, 'no live-reload server.url')
assert.equal(config.server.androidScheme, 'https')
assert.equal(config.android.allowMixedContent, false)
assert.equal(config.android.webContentsDebuggingEnabled, false)
console.log(
  'Slime City Capacitor config verified: bundled client, no remote server URL.',
)

// GET THE APP downloads (slime-city/t-119).
const downloads = await import('../slimeCity/appDownloads')
const ua = {
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
}
assert.equal(downloads.detectSlimeCityPlatform(ua.android), 'android')
assert.equal(downloads.detectSlimeCityPlatform(ua.iphone), 'ios')
assert.equal(downloads.detectSlimeCityPlatform(ua.ipad, 5), 'ios')
assert.equal(downloads.detectSlimeCityPlatform(ua.ipad, 0), 'other')
assert.equal(downloads.detectSlimeCityPlatform(ua.windows), 'windows')
assert.equal(
  downloads.safeDownloadUrl(
    'https://github.com/silasfelinus/kind_robots/releases/download/slime-city-apps/SlimeCity-android.apk',
  ),
  'https://github.com/silasfelinus/kind_robots/releases/download/slime-city-apps/SlimeCity-android.apk',
)
for (const bad of [
  'http://github.com/x.apk',
  'https://evil.example/x.apk',
  'javascript:alert(1)',
  undefined,
])
  assert.equal(downloads.safeDownloadUrl(bad), null, String(bad))
assert.deepEqual(
  downloads.SLIME_CITY_DOWNLOADS.map((d) => d.asset),
  ['SlimeCity-android.apk', 'SlimeCity-windows-x64.zip', null],
)
assert.equal(downloads.formatDownloadSize(31 * 1048576), '31 MB')
console.log(
  'Slime City GET THE APP downloads verified: platform detection, safe links.',
)

// slime-city/t-119 store readiness: in-app account deletion and the iOS
// privacy manifest.
const deletion = await import('../slimeCity/accountDeletion')
assert.equal(
  deletion.slimeCityAccountDeletionConfirmed('ratking', 'ratking'),
  true,
)
assert.equal(
  deletion.slimeCityAccountDeletionConfirmed(' ratking ', 'ratking'),
  true,
)
for (const [typed, name] of [
  ['RATKING', 'ratking'],
  ['rat', 'ratking'],
  ['', ''],
  ['DELETE', null],
] as const)
  assert.equal(
    deletion.slimeCityAccountDeletionConfirmed(typed, name),
    false,
    `${typed}/${name}`,
  )
assert.equal(deletion.slimeCityAccountDeletionPath(42), '/api/users/42')
for (const bad of [0, -1, 1.5, Number.NaN, null, undefined])
  assert.equal(deletion.slimeCityAccountDeletionPath(bad), null, String(bad))
const settingsSource = await readFile(
  'components/slime-city-quick-settings.vue',
  'utf8',
)
assert.match(settingsSource, /data-testid="slime-settings-delete-account"/)
assert.match(settingsSource, /method: 'DELETE'/)

const privacy = await readFile(
  'apps/slime-city/ios/App/App/PrivacyInfo.xcprivacy',
  'utf8',
)
assert.match(privacy, /<key>NSPrivacyTracking<\/key>\s*<false\/>/)
assert.match(privacy, /NSPrivacyAccessedAPICategoryUserDefaults/)
const pbxproj = await readFile(
  'apps/slime-city/ios/App/App.xcodeproj/project.pbxproj',
  'utf8',
)
assert.match(pbxproj, /PrivacyInfo\.xcprivacy in Resources \*\/,/)
console.log(
  'Slime City store readiness verified: account deletion, privacy manifest.',
)
