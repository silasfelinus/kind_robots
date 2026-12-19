/*
 * The boot cover, and nothing else.
 *
 * This used to render a full pre-hydration launch experience: an animated
 * background, loading messages, an interactive control tray, a click bridge
 * with an action queue, lifecycle tracing, and a JS watchdog — all of which
 * then had to hand off to the Vue components that render the same things.
 * Every startup bug we chased lived in that seam, never in the intro itself.
 *
 * The failure it kept producing: the pre-hydration screen covers the app, and
 * everything that could remove it (watchdog, handoff classes, control clicks)
 * depends on JS that may never run or may run too late. Once it had covered
 * the page, nothing underneath could rescue it.
 *
 * So the cover now does exactly one job — hide the server-rendered site until
 * the app is ready — and it does it without a single line of JavaScript:
 *
 *   - Vue adds `kr-app-ready` to <html> when it mounts, fading the cover out.
 *   - If that never happens, a CSS animation releases it anyway.
 *
 * A CSS animation cannot be starved by a busy main thread, blocked hydration,
 * or a failed chunk, so there is no state in which this traps the user. The
 * intro itself (messages, animation, control tray) is owned entirely by Vue
 * and starts only once the app is actually running.
 */

import { getCookie, getRequestURL } from 'h3'
import { SKIP_STARTUP_COOKIE } from '../../utils/startupLaunch'
import {
  DEFAULT_STARTUP_ANIMATION_SRC,
  STARTUP_ANIMATION_META_NAME,
  startupAnimationSourcesForPath,
  startupStillForPath,
} from '../../utils/startupAnimations'
import {
  SKIP_GAME_STARTUP_COOKIE,
  gameExperienceForPath,
  parseSkippedGameKeys,
} from '../../utils/gameExperience/registry'
import { readStartupBootConfig } from '../utils/startupManager'
import {
  DEFAULT_DECK_KEY,
  STARTUP_BOOT_DECK_ID,
  type StartupBootDeck,
} from '../../utils/startupManager'

function inlineJson(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const RELEASE_DELAY_MS = 6000
const RELEASE_FADE_MS = 500

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', async (html, { event }) => {
    if (getCookie(event, SKIP_STARTUP_COOKIE) === 'true') return

    const path = getRequestURL(event).pathname
    const game = gameExperienceForPath(path)
    if (
      game &&
      parseSkippedGameKeys(getCookie(event, SKIP_GAME_STARTUP_COOKIE)).includes(
        game.key,
      )
    ) {
      return
    }

    const boot = await readStartupBootConfig()
    const gameKey = game?.key ?? DEFAULT_DECK_KEY
    const approvedLoops = game ? (boot.loopsByGame.get(game.key) ?? []) : []
    const loop = approvedLoops.length
      ? approvedLoops[Math.floor(Math.random() * approvedLoops.length)]
      : null
    const sources = startupAnimationSourcesForPath(path)
    const launchSrc = escapeHtml(
      loop?.sources[0] ??
        sources[Math.floor(Math.random() * sources.length)] ??
        DEFAULT_STARTUP_ANIMATION_SRC,
    )
    const stillSrc = escapeHtml(loop?.poster ?? startupStillForPath(path))
    const deckMessages = boot.decks.get(gameKey)
    const deck: StartupBootDeck = {
      gameKey,
      messages: deckMessages?.length ? deckMessages : null,
      disabledEffects: boot.disabledEffects,
      returnSrc: loop?.sources[1] ?? null,
      durationMs: loop?.durationMs ?? 2000,
    }
    const coverTitle = escapeHtml(
      game?.loading.heading || 'Building Kind Robots...',
    )

    // Nuxt has already rendered the Vue intro with the deterministic default.
    // Replace it in the completed response and publish the same choice in a
    // meta tag so hydration initializes with the identical image. The preload,
    // boot cameo, and Vue intro therefore never disagree or flash two launches.
    const useSelectedLaunch = (markup: string) =>
      markup.replaceAll(DEFAULT_STARTUP_ANIMATION_SRC, launchSrc)

    html.head = html.head.map(useSelectedLaunch)
    html.body = html.body.map(useSelectedLaunch)
    html.bodyAppend = html.bodyAppend.map(useSelectedLaunch)
    html.bodyPrepend = html.bodyPrepend.map(useSelectedLaunch)
    html.head.push(
      `<meta name="${STARTUP_ANIMATION_META_NAME}" content="${launchSrc}">`,
    )
    html.bodyAppend.push(
      `<script type="application/json" id="${STARTUP_BOOT_DECK_ID}">${inlineJson(deck)}</script>`,
    )

    /*
     * THE LAYOUT-CRITICAL DECLARATIONS ARE ALSO INLINE BELOW, and the
     * duplication is deliberate.
     *
     * Silas, 2026-08-09, on /bots: "Building Kind Robots" stays above the
     * webp, unadorned -- the title in the page's own serif on the page's own
     * background, the image at natural width, and the app pushed DOWN below it
     * rather than covered by it. That is this element with none of the <style>
     * block applied: no fixed positioning, no black ground, no title plate. It
     * reproduced on both the full startup and the fast refresh, so it is not a
     * sequence-selection bug.
     *
     * Cause found 2026-12-16 (global-ui t-034): a server-rendered
     * <Teleport to="body"> hydrates from body.firstChild, met this <style>,
     * and Vue deleted it as a hydration mismatch. Shell teleports now target
     * #teleports (utils/scripts/verifyShellTeleportTargets.test.ts). History:
     * Why that block did not take effect was long unexplained. The served
     * HTML is correct (verified against production: <body>, then the <style>,
     * then the cover), there is no CSP, and unlayered CSS in <body> outranks
     * the app's layered Tailwind anyway. So rather than keep guessing at the
     * cause, the handful of declarations that decide whether this thing COVERS
     * the page or SITS IN IT also ride on a style attribute, where they cannot
     * be lost to stylesheet parsing or cascade at all.
     *
     * opacity/visibility/animation stay in the block alone, on purpose: a
     * style attribute would outrank the html.kr-app-ready rule and pin the
     * cover open. The escape hatches have to stay beatable.
     */
    html.bodyPrepend.unshift(`
      <style>
        .kr-boot-cover {
          position: fixed;
          inset: 0;
          z-index: 30;
          display: grid;
          place-items: center;
          padding: 1rem;
          background: #000;
          color: #fff;
          opacity: 1;
          pointer-events: none;
          animation: kr-boot-cover-release ${RELEASE_FADE_MS}ms ease ${RELEASE_DELAY_MS}ms forwards;
        }

        /*
         * The app mounted and is rendering its own intro on top, so retire the
         * cover early. Whichever of these two happens first wins; neither can
         * prevent the other.
         */
        html.kr-app-ready .kr-boot-cover {
          opacity: 0;
          visibility: hidden;
          transition:
            opacity 300ms ease,
            visibility 0s linear 300ms;
          animation: none;
        }

        /*
         * Match loading-messages.vue closely enough that the boot-cover cameo
         * and the real Vue intro occupy the same visual slots. On a normal
         * launch the handoff should read as one continuous logo, not a second
         * logo loading at a new size or position. On browser refresh, where the
         * full intro is intentionally skipped, this is the brief logo cameo.
         */
        .kr-boot-cover__content {
          display: grid;
          width: min(98vw, 64rem);
          height: min(92vh, 52rem);
          grid-template-rows: minmax(3.75rem, auto) minmax(0, 1fr) 8rem;
          place-items: center;
        }

        .kr-boot-cover__title {
          display: flex;
          width: fit-content;
          max-width: min(90vw, 44rem);
          min-height: 3.75rem;
          align-items: center;
          justify-content: center;
          padding: 0.65rem 1.2rem;
          background: rgba(0, 0, 0, 0.78);
          color: #fff;
          font-size: clamp(1.2rem, 2.25vw, 2rem);
          font-weight: 800;
          letter-spacing: 0.02em;
          text-align: center;
          box-shadow: 0 0.75rem 2rem rgba(0, 0, 0, 0.42);
        }

        .kr-boot-cover__media-frame {
          display: grid;
          width: 100%;
          height: 100%;
          min-height: 0;
          place-items: center;
        }

        .kr-boot-cover__media {
          width: clamp(16rem, 58vw, 34rem);
          max-height: 100%;
          height: auto;
          object-fit: contain;
          filter: drop-shadow(0 1.5rem 3rem rgba(255, 255, 255, 0.2));
          -webkit-mask-image: radial-gradient(
            ellipse 50% 47% at 52% 49%,
            #000 42%,
            rgba(0, 0, 0, 0.86) 58%,
            rgba(0, 0, 0, 0.34) 76%,
            transparent 96%
          );
          mask-image: radial-gradient(
            ellipse 50% 47% at 52% 49%,
            #000 42%,
            rgba(0, 0, 0, 0.86) 58%,
            rgba(0, 0, 0, 0.34) 76%,
            transparent 96%
          );
        }

        .kr-boot-cover__status-spacer {
          width: 100%;
          min-height: 8rem;
        }

        @keyframes kr-boot-cover-release {
          to {
            opacity: 0;
            visibility: hidden;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          html.kr-app-ready .kr-boot-cover {
            transition: none;
          }
        }
      </style>

      <div
        class="kr-boot-cover"
        aria-hidden="true"
        style="position: fixed; inset: 0; z-index: 30; display: grid; place-items: center; padding: 1rem; background: #000; color: #fff; pointer-events: none"
      >
        <div class="kr-boot-cover__content">
          <p
            class="kr-boot-cover__title"
            style="background: rgba(0, 0, 0, 0.78); color: #fff; padding: 0.65rem 1.2rem; text-align: center"
          >
            ${coverTitle}
          </p>

          <div class="kr-boot-cover__media-frame">
            <picture>
              <source
                srcset="${stillSrc}"
                media="(prefers-reduced-motion: reduce)"
              />
              <img
                src="${launchSrc}"
                alt=""
                class="kr-boot-cover__media"
                width="720"
                height="720"
                fetchpriority="high"
                decoding="async"
              />
            </picture>
          </div>

          <div class="kr-boot-cover__status-spacer"></div>
        </div>
      </div>
    `)
  })
})
