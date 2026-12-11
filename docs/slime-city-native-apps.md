# Slime City native apps

Android, iOS/iPadOS and Windows apps for Slime City (conductor slime-city/t-113 to t-119). All three ship the same bundled game client and talk to the canonical backend at `https://kindrobots.org`. There is one account, one save, one Meat wallet and one PvP server; the apps add no second economy or game engine.

## How it fits together

| Piece                | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bundled client build | `KR_APP_BUILD=slime-city` switches `nuxt.config.ts` through `utils/slimeCity/appBuildConfig.ts`: client-only, only `/play/slime-city`, `/play/slime-city-pvp` and `/login`, a curated public folder (`utils/scripts/prepareSlimeCityAppPublic.mjs`, about 1 MB), no service worker. Output: `.output/public`, about 10 MB.                                                                                                                                                                              |
| API origin           | An inline head script (`slimeCityAppFetchScript`) rewrites relative `/api/` and `/images/` requests, `src` attributes and inline `url()` styles to `https://kindrobots.org`. Auth is the existing Bearer token; no cookies cross origins.                                                                                                                                                                                                                                                               |
| CORS                 | `server/middleware/slime-city-app-cors.ts` answers only `capacitor://localhost` (iOS) and `https://localhost` (Android and Windows), only for `/api/` and `/images/`, never with credentials.                                                                                                                                                                                                                                                                                                           |
| Native lifecycle     | `plugins/slime-city-native.client.ts` (app build only): Android back button, pause radio and synth in the background, refresh an open duel on resume or reconnect, `slimecity://` deep links limited to the game routes, safe-area padding, themed offline sign (`components/slime-city-app-offline.vue`).                                                                                                                                                                                              |
| Android and iOS      | Capacitor 9 project in `apps/slime-city` (`org.kindrobots.slimecity`). No `server.url`: the WebView loads the bundled files, and any other origin opens in the system browser.                                                                                                                                                                                                                                                                                                                          |
| Windows              | `apps/slime-city/windows`: a WebView2 host that serves the bundle at `https://localhost` with a single-page fallback, packaged as MSIX. F11 toggles full screen; `slimecity://` links open the game route.                                                                                                                                                                                                                                                                                              |
| Downloads            | Settings > GET THE APP (`components/slime-city-downloads.vue`), website only: links the Android APK and the portable Windows zip from the `slime-city-apps` GitHub release (read from the public GitHub API, `utils/slimeCity/appDownloads.ts`) and shows Add to Home Screen steps for iPhone and iPad. Says "not out yet" while the release or an asset is missing.                                                                                                                                    |
| Store readiness      | `ios/App/App/PrivacyInfo.xcprivacy` declares no tracking and the data the account and game need (email, user ID, gameplay, PvP moves; UserDefaults reason CA92.1); the iOS smoke test checks it is in the bundle. Settings > ACCOUNT & SAVE > DELETE ACCOUNT deletes the signed-in account in the app (Apple 5.1.1(v), Google Play) through `DELETE /api/users/:id` after the player types their username (`utils/slimeCity/accountDeletion.ts`). The bundled app has no fundraising or donation links. |
| Art                  | Icons, adaptive icons, tiles and splash screens are crops of the generated title key art (ArtImage 272640).                                                                                                                                                                                                                                                                                                                                                                                             |

## Building

From the repository root:

```bash
npm ci
DATABASE_URL=mysql://root:root@127.0.0.1:3306/kindrobots npm run app:slime-city:web
cd apps/slime-city && npm ci && npx cap sync
```

- Android: `cd apps/slime-city/android && ./gradlew assembleDebug bundleRelease` (JDK 21, Android SDK 36+). The debug APK installs by sideloading; the release AAB is unsigned.
- iOS: open `apps/slime-city/ios/App/App.xcodeproj` in Xcode 26 on a Mac, or build for the simulator with `xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator CODE_SIGNING_ALLOWED=NO build`.
- Windows: `pwsh apps/slime-city/windows/package.ps1 -Web .output/public -Out out` on Windows with the .NET 8 SDK and Windows SDK. The MSIX is signed with a throwaway self-signed certificate for internal installs only.

The Capacitor CLI needs Node 24.

## Continuous builds

`.github/workflows/slime-city-apps.yml` runs on pull requests that touch the app files and on manual dispatch. It uploads, for 14 days:

- `slime-city-web`: the bundled client.
- `slime-city-android`: `app-debug.apk` and unsigned `app-release.aab`, plus emulator screenshots and logcat from launch, deep link and resume.
- `slime-city-ios-simulator`: the simulator `.app` and iPhone and iPad screenshots from launch and deep link.
- `slime-city-windows`: the test-signed MSIX, its `.cer`, the portable `SlimeCity-windows-x64.zip`, and screenshots and a log from install, launch, resize, full screen, protocol launch, uninstall and a portable launch.

Nothing is uploaded to a store. Settings > GET THE APP expects these public release assets:

- `SlimeCity-android.apk`: the debug APK (debug-signed, so an update needs the old install removed first).
- `SlimeCity-windows-x64.zip`: the portable Windows build.

On main, the workflow's publish job refreshes them in the `slime-city-apps` prerelease after the Android and Windows smoke tests pass (Silas approved auto-publish on merge, 2026-12-06 PT).

## Owner gates (not agent work)

- Release signing: Android upload key and Play App Signing, Apple Developer Program team and provisioning, a Windows code-signing certificate or Microsoft Store association.
- Store accounts, listings, age ratings, privacy labels and review submission.
- Android App Links and iOS Universal Links for `https://kindrobots.org/play/slime-city*` need the release signing fingerprint and Apple team ID in `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`; until then invite links use `slimecity://`.
- Real-money Meat purchases: see `docs/slime-city-meat-purchase-sandbox.md`.

## Known limits

- Google sign-in redirects back to the website, not the app; username and password sign-in works in the app.
- The Windows host opens a second window if a `slimecity://` link arrives while the game is already running.
- Physical-device testing has not been done; CI covers emulators and simulators only.
