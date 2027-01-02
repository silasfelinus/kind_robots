<!-- /app.vue -->
<template>
  <div
    class="kr-shell relative h-dvh min-h-dvh min-w-0 overflow-clip text-base-content"
    :class="showLoader ? 'bg-black' : 'bg-base-100'"
    :style="shellVars"
    :data-kr-backdrop="hasPageBackdrop ? '' : undefined"
    :data-theme="consoleTheme || undefined"
    :data-kr-console="consoleTheme ? '' : undefined"
  >
    <a
      href="#kr-main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-120 focus:rounded-xl focus:border focus:border-primary focus:bg-base-100 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-base-content focus:shadow-xl focus:outline-2 focus:outline-offset-2 focus:outline-primary"
    >
      Skip to main content
    </a>
    <!--
      ai-art-academy/t-062+t-063: @vite-pwa/nuxt does not inject the
      <link rel="manifest"> tag automatically -- it only ships one via this
      renderless component (module source: dist/runtime/components/
      VitePwaManifest.js), which nuxt.config.ts's `pwa` block never mounted
      anywhere. Without a linked manifest, browsers never satisfy the
      installability criteria and `beforeinstallprompt` never fires, even
      though /manifest.webmanifest itself resolves fine. Renders nothing;
      mount once, root-level, so every route gets the link.
    -->
    <VitePwaManifest v-if="!slimeCityInstallRoute" />

    <!--
      FULL PAGE, not just the content well. Silas, 2026-08-06: "I'm more
      interested in why we aren't doing backgrounds from the full page spread,
      and instead still starting in main content, so the dashboard section and
      gutters are independent. I think it would look better if backgrounds were
      full page."

      This lives on .kr-shell rather than inside <main> for exactly that reason:
      <main> sits below the header and inside the shell's p-3/p-4, so a backdrop
      mounted there can never reach the nav bar or the gutters. Absolute
      inset-0 against the shell covers the viewport instead.

      First child, and unpositioned in the stack, so every later sibling — the
      header, the content, the overlays — paints above it.
    -->
    <kr-page-backdrop v-bind="pageBackdrop" />
    <div
      v-if="showLoader"
      class="pointer-events-none fixed inset-0 z-48 bg-black"
      aria-hidden="true"
    />

    <ClientOnly>
      <div v-if="loaderPending" class="pointer-events-none fixed inset-0 z-50">
        <kind-loader @pageReady="handlePageReady" />
      </div>
    </ClientOnly>

    <ClientOnly>
      <animation-layer />
      <butterfly-layer class="pointer-events-none fixed inset-0 z-60" />
      <fx-clear-all />
      <global-override-notice />
      <achievement-popup />
      <first-launch-intro v-if="!slimeCityStandalone" />
      <game-intro />
      <HolodeckGameReturn />
      <slime-city-app-offline v-if="slimeCityStandalone" />
    </ClientOnly>

    <section
      class="relative flex h-full min-h-0 w-full flex-col overflow-clip rounded-2xl p-3 sm:p-4"
    >
      <workspace-header
        class="relative z-30"
        :slime-city-standalone="slimeCityStandalone"
      />

      <section class="relative z-10 min-h-0 flex-1 overflow-clip">
        <!--
          The "?" that opened this sheet USED TO LIVE HERE, as `absolute left-0
          top-0 z-40`. It is now the left-most button in workspace-header.vue --
          see the long note beside it there.

          Short version: out of flow means over the page, always. Silas,
          2026-08-10: "It renders OUTSIDE the layout and overlaps content below
          the header." On /characters it landed on the Cards/Heroes/Icons bar,
          on /resources on gallery items, on /facets in dead space. No page can
          reserve room for an overlay it does not know about, so there is no
          per-page fix -- only moving it back into the one row that is already
          reserved for chrome.

          Nothing replaces it here. The close control inside the sheet below is
          still the sheet's own; the header button is what opens it.
        -->
        <Transition name="kr-sheet-slide">
          <aside
            v-if="workspaceSheetOpen"
            id="kr-workspace-sheet"
            ref="workspaceSheetRef"
            class="absolute inset-y-0 right-0 z-30 flex h-full min-h-0 w-full flex-col overflow-hidden kr-panel-flat shadow-xl md:w-(--sheet-w)"
            aria-label="Workspace tutorial"
            tabindex="-1"
            @keydown.esc.stop="closeWorkspaceSheet"
          >
            <fx-region region="sheet" />

            <div
              class="flex shrink-0 items-center justify-between gap-3 border-b border-base-300 bg-base-100 px-3 py-2"
            >
              <p
                class="kr-text-eyebrow truncate text-xs tracking-widest text-primary"
              >
                Tutorial
              </p>

              <button
                ref="workspaceSheetCloseButtonRef"
                type="button"
                class="btn btn-ghost btn-xs btn-square"
                aria-label="Close tutorial"
                @click="closeWorkspaceSheet"
              >
                <Icon name="kind-icon:close" class="kr-icon-4" />
              </button>
            </div>

            <div class="kr-scroll p-3">
              <ClientOnly>
                <LazyWorkspaceSheet />

                <template #fallback>
                  <div
                    class="kr-text-dim-sm rounded-2xl border border-dashed border-base-300 p-4"
                  >
                    Loading tutorial...
                  </div>
                </template>
              </ClientOnly>
            </div>
          </aside>
        </Transition>

        <!--
          `data-kr-backdrop` now lives on .kr-shell, not here — the header and
          the gutters need the translucent tokens too, and they are outside
          <main>. It flips the surface tokens (assets/css/tailwind.css) for
          everything inside, so panels go translucent and the art reads through.
          Present ONLY when the page actually declares art; otherwise every
          surface resolves to the same opaque theme colour it always had.
        -->
        <!--
          NO BACKGROUND AT ALL. This is a structural container, not a surface —
          the page root inside it is the surface, and every page root already
          reads a translucent token.
          
          Giving <main> a token too stacked two translucent layers over the art:
          66% and then 66% of what was left is ~88% opaque, which is why the
          first full-page attempt looked like no backdrop at all. Opacity
          multiplies down a stack; only one layer in it may paint.
          
          Pages with no backdrop are unaffected — .kr-shell paints base-100
          behind this, and the page root resolves to the same colour it always
          had.
        -->
        <main
          id="kr-main-content"
          tabindex="-1"
          class="kr-main relative z-10 h-full min-h-0 overflow-hidden rounded-2xl transition-[padding] duration-300 ease-out focus:outline-none"
          :class="workspaceSheetOpen ? 'hidden md:block' : 'block'"
        >
          <fx-region region="page" />

          <div
            class="relative z-10 h-full min-h-0 w-full overflow-x-visible overflow-hidden"
          >
            <NuxtPage />
          </div>
        </main>
      </section>
    </section>

    <ClientOnly>
      <!--
        z-20, BELOW the header's z-30. Silas, 2026-08-11: "if it comes to it,
        the login manager menu should be higher z than the hand."

        It came to it. The account hub's panel is z-50, but that is z-50
        *inside* workspace-header, and the header is z-30 — so the panel
        competed with the hand as a z-30 thing against a z-40 one and lost
        outright. Raising the panel could not have fixed it; the header's own
        index is the ceiling for everything it contains.

        The footer drops instead of the header rising, because the header
        rising would put it over the startup loader (z-48/z-50) too. z-20 still
        clears <main> and the workspace sheet, both of which live inside the
        z-10 content section.
      -->
      <section
        class="kr-footer pointer-events-none fixed bottom-0 z-20 flex flex-col gap-2 px-2 sm:px-3 lg:flex-row lg:items-end"
        :style="footerVars"
      >
        <Transition name="kr-hand-slide">
          <div
            v-if="footerOpen"
            class="pointer-events-auto min-w-0 w-full flex-1"
            :style="{ height: 'var(--hand-panel-h)' }"
          >
            <LazyWorkspaceHand @resting-height="handRestingHeight = $event" />
          </div>
        </Transition>
      </section>

      <!--
        THE FLOATING CARD DOCK USED TO LIVE HERE, as a `fixed bottom-3 right-3`
        circle that toggled the hand. Silas, 2026-08-11: "remove the front end
        toggle for the card view, and put it in the login-manager menu ... no
        other conditionals, just a toggle that controls whether the user sees
        our hand navigation menu on the bottom of the page".

        It was the last floating control on the page, and it cost more than its
        own footprint: the hand had to stop short of it horizontally (see the
        note on `right` in footerVars below), so a button that only ever said
        "show cards / hide cards" was permanently eating a corner of the cards
        it toggled. Moving it into the account hub gives the hand the full
        width back and puts the switch where every other app-level preference
        already lives.
      -->

      <template #fallback>
        <div
          v-if="!startupStore.skipStartupPresentation"
          class="kr-text-eyebrow fixed inset-x-0 bottom-0 z-40 border-t border-base-300 bg-base-100/90 p-3 text-center text-xs tracking-widest text-primary shadow-xl backdrop-blur"
        >
          Loading workspace tools...
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { CSSProperties } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute } from 'vue-router'
import { useNavStore } from '@/stores/navStore'
import { usePageStore } from '@/stores/pageStore'
import { useUserStore } from '@/stores/userStore'
import { useIntroStore } from '@/stores/introStore'
import { useStartupAnimationStore } from '@/stores/startupAnimationStore'
import { useGameExperienceStore } from '@/stores/gameExperienceStore'
import { restoreFocus } from '@/utils/focusTrap'
import { retireBootCover } from '@/utils/startupLaunch'
import { watchLayoutViewportHeight } from '@/utils/layoutViewport'
import {
  SITE_NAME,
  siteTabTitle,
  absoluteSiteUrl,
  buildWebsiteJsonLd,
  findSharePreview,
  normalizeSharePath,
  sharePreviewImageUrl,
} from '@/utils/sharePreview'
import { gameLinkPreviewMeta } from '@/utils/gameLinkPreview'
import { personalDashboardTitle } from '@/utils/personalDashboardTitle'
import {
  isSlimeCityAppLaunch,
  isSlimeCityInstallRoute,
  SLIME_CITY_MANIFEST,
  SLIME_CITY_TOUCH_ICON,
} from '@/utils/slimeCity/installIdentity'

import { useSlimeCityInstallStore } from '@/stores/slimeCityInstall'

const pageStore = usePageStore()

/**
 * Whether the current page declares any backdrop art.
 *
 * Mirrors kr-page-backdrop's own `hasBackdrop` rather than reading it off the
 * child, because the attribute it drives belongs on <main> — the cards that
 * inherit the surface tokens are siblings of the backdrop, not its children.
 */
/*
 * Gated on mount (global-ui/t-027). During SSR this root renders before
 * pages/[...slug].vue fills pageStore, so the server always emitted no
 * backdrop, while hydration read the serialized store and expected one: a
 * node mismatch on every content route. Holding the art until mount keeps
 * server and client identical; the startup cover hides that first frame.
 */
const shellMounted = ref(false)
const pageBackdrop = computed(() =>
  shellMounted.value
    ? {
        mobile: pageStore.backgroundMobile,
        tablet: pageStore.backgroundTablet,
        desktop: pageStore.backgroundDesktop,
      }
    : { mobile: '', tablet: '', desktop: '' },
)
const hasPageBackdrop = computed(() =>
  Boolean(
    pageBackdrop.value.mobile ||
    pageBackdrop.value.tablet ||
    pageBackdrop.value.desktop,
  ),
)
const navStore = useNavStore()
const userStore = useUserStore()
const introStore = useIntroStore()
const startupStore = useStartupAnimationStore()
const gameExperienceStore = useGameExperienceStore()
const route = useRoute()
startupStore.setActiveGamePath(route.path)
gameExperienceStore.setActivePath(route.path)
const slimeCityInstallRoute = computed(() =>
  isSlimeCityInstallRoute(route.path),
)
const installStore = useSlimeCityInstallStore()
const appLaunch = computed(() =>
  isSlimeCityAppLaunch(route.path, route.query.app),
)
const slimeCityStandalone = computed(
  () => slimeCityInstallRoute.value && (appLaunch.value || installStore.active),
)
watch(
  appLaunch,
  (launch) => {
    if (launch) installStore.activate()
  },
  { immediate: true },
)

useHead(
  computed(() => ({
    link: [
      {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: slimeCityInstallRoute.value
          ? SLIME_CITY_TOUCH_ICON
          : '/apple-touch-icon.png',
      },
      ...(slimeCityInstallRoute.value
        ? [{ rel: 'manifest', href: SLIME_CITY_MANIFEST }]
        : []),
    ],
  })),
)

const { workspaceSheetOpen, consoleTheme } = storeToRefs(navStore)

const loaderPending = ref(true)
const showLoader = computed(
  () => loaderPending.value && !startupStore.skipStartupPresentation,
)

let failsafeTimeoutId: ReturnType<typeof setTimeout> | null = null

function handlePageReady(): void {
  loaderPending.value = false

  if (failsafeTimeoutId) {
    clearTimeout(failsafeTimeoutId)
    failsafeTimeoutId = null
  }
}

/*
 * ARMED IN SETUP, NOT onMounted -- and that distinction is the whole bug.
 *
 * Silas, 2026-08-09: "Whenever I load the site from a non-root address of
 * kind-robots.vercel.app/ we are seeing our loading animation on loop."
 *
 * The z-48 black base below is SSR-rendered and gated on `showLoader`, and only
 * two things ever clear it: kind-loader's `pageReady` (inside <ClientOnly>, so
 * it needs a mounted app) and this timer. Parking the timer in `onMounted` put
 * BOTH escapes behind the same door.
 *
 * pages/[...slug].vue -- the page component for nearly every route, including
 * `/` -- has a top-level `await useAsyncData(...)` in <script setup>. Nuxt
 * wraps a page in `Suspense` with `suspensible: true`, which propagates to the
 * root Suspense that `deferHydration()` is waiting on. So while that content
 * query is outstanding the root never finishes hydrating, `onMounted` never
 * fires, the failsafe is never armed, and the black cover has no upper bound at
 * all. Production has been logging exactly that outstanding query since
 * 2026-08-06: `[performFetch] Failed after 1 attempt(s): AbortError` on the
 * `/[...slug]` route, alongside 40s function timeouts.
 *
 * setup() DOES run in that state -- hydration walks the root before it reaches
 * the suspended child -- so a timer started here survives a page that never
 * settles. A failsafe downstream of the thing it exists to catch is not a
 * failsafe.
 *
 * The delay still clears the graceful path: loading-messages fades by ~3.7s
 * after mount worst case (INTRO_MAX_MS + the 650ms fade), so at 9s this only ever fires
 * when the normal handoff did not.
 */
if (import.meta.client && !startupStore.skipStartupPresentation) {
  failsafeTimeoutId = setTimeout(() => {
    loaderPending.value = false
    failsafeTimeoutId = null

    /*
     * The server cover normally retires on its own 6s keyframe, or early via
     * markAppReady() once kind-loader runs. Neither is guaranteed here -- this
     * branch exists precisely for the case where the app never reached
     * kind-loader, and the keyframe shares an inline <style> block that has
     * been observed not to apply. Removing the node needs neither.
     */
    retireBootCover()
  }, 9000)
}

const isMd = ref(false)
const isXl = ref(false)

let mdMedia: MediaQueryList | null = null
let xlMedia: MediaQueryList | null = null
let stopLayoutViewport: (() => void) | undefined

/*
 * The narrator is no longer part of the global chrome. It used to render on
 * every page with Ami as a default voice, which was distracting, and it made
 * app.vue import narratorStore — which pulls dreamStore, chatStore, serverStore
 * and sceneChoices into the eager first-paint bundle for every visitor. It now
 * belongs to the dream interact surface, which loads it on demand.
 *
 * The hand is a plain two-state preference: cards shown, or cards hidden. It
 * reads from navStore rather than a local ref because the switch that flips it
 * now lives in the account hub -- a sibling several levels down, not an
 * ancestor -- and because the preference is remembered across reloads.
 */
const { workspaceHandOpen: handOpen } = storeToRefs(navStore)

function syncBreakpoints(): void {
  if (mdMedia) isMd.value = mdMedia.matches
  if (xlMedia) isXl.value = xlMedia.matches
}

const SHEET_W_MD = '20rem'
const SHEET_W_XL = '24rem'
const HAND_PANEL_H = '11.5rem'

const sheetWidth = computed(() => {
  if (!workspaceSheetOpen.value || !isMd.value) return '0px'

  return isXl.value ? SHEET_W_XL : SHEET_W_MD
})

const footerOpen = computed(() => handOpen.value && !slimeCityStandalone.value)

/**
 * What the hand reports it actually needs. HAND_PANEL_H is only the fallback
 * for the frame or two before the first measurement lands — reserving a
 * constant outright left a 67px dead band between the page content and the
 * cards (measured at 428px: 129px of cards inside a 184px reservation), which
 * is the empty space Silas photographed.
 */
const handRestingHeight = ref<number | null>(null)

const footerHeight = computed(() => {
  if (!footerOpen.value) return '0px'
  if (!handOpen.value) return '0px'

  return handRestingHeight.value ? `${handRestingHeight.value}px` : HAND_PANEL_H
})

const shellVars = computed<CSSProperties>(() => {
  return {
    '--sheet-w': sheetWidth.value,
    '--footer-h': footerHeight.value,
    // Same measured height as --footer-h: the slot the hand sits in and the
    // padding the page reserves for it must be the same number, or the
    // difference shows up as dead space.
    '--hand-panel-h': footerHeight.value,
    '--footer-gap': '0px',
  } as CSSProperties
})

const footerVars = computed<CSSProperties>(() => {
  return {
    left: '0px',
    /*
     * FULL WIDTH AGAIN. This used to read
     * `calc(var(--dock-circle) + 0.75rem + 0.5rem)` so the hand would stop
     * short of the floating card dock rather than run underneath it — measured
     * at 390px, 88px of cards sat under the button and the last card could not
     * be reached. That dock is gone (Silas moved the toggle into the account
     * hub, 2026-08-11), so there is nothing in the bottom-right corner left to
     * dodge and the cards get the width back.
     */
    right: 'var(--sheet-w)',
    height: 'var(--footer-h)',
  } as CSSProperties
})

const workspaceSheetRef = ref<HTMLElement | null>(null)
const workspaceSheetCloseButtonRef = ref<HTMLButtonElement | null>(null)
const navReady = ref(false)
let sheetReturnFocus: HTMLElement | null = null
let shouldRestoreSheetFocus = false

function setWorkspaceSheetOpen(value: boolean): void {
  navStore.setWorkspaceSheetOpen(value)
}

function closeWorkspaceSheet(): void {
  shouldRestoreSheetFocus = true
  setWorkspaceSheetOpen(false)
}

watch(workspaceSheetOpen, async (open, wasOpen) => {
  if (!navReady.value || !import.meta.client) return
  if (open && !wasOpen) {
    sheetReturnFocus = document.activeElement as HTMLElement | null
    shouldRestoreSheetFocus = false
    await nextTick()
    ;(workspaceSheetCloseButtonRef.value ?? workspaceSheetRef.value)?.focus()
  } else if (!open && wasOpen) {
    const returnTarget = shouldRestoreSheetFocus ? sheetReturnFocus : null
    shouldRestoreSheetFocus = false
    sheetReturnFocus = null
    if (returnTarget) {
      await nextTick()
      restoreFocus(returnTarget)
    }
  }
})

watch(
  () => route.fullPath,
  (path, previousPath) => {
    navStore.recordVisit(path)
    startupStore.setActiveGamePath(path)
    gameExperienceStore.setActivePath(path)

    if (previousPath !== undefined) {
      void import('@/stores/achievementStore').then(({ useAchievementStore }) =>
        useAchievementStore().rewardAchievementForPath(path),
      )
    }
  },
  { immediate: true },
)

watch(
  () => [userStore.user?.id, userStore.isGuest, route.path] as const,
  () => {
    if (!slimeCityInstallRoute.value) introStore.maybeAutoOpen(route.path)
  },
  { immediate: true },
)

const sharePreview = computed(() => findSharePreview(route.path))
/*
 * Only trust the page store's title/description when it describes THIS route.
 * Dedicated pages (/build-bench, /login, /shared-with-me) never call setPage,
 * so the store either still holds the previous content page or falls back to
 * "Robots" -- both showed up as the browser tab title.
 */
const routePageTitle = computed(() =>
  pageStore.describesPath(route.path) ? pageStore.title : '',
)
const dashboardPageTitle = computed(() =>
  personalDashboardTitle(
    route.path,
    shellMounted.value && userStore.isLoggedIn && !userStore.loading
      ? userStore.user
      : null,
  ),
)
const routePageDescription = computed(() =>
  pageStore.describesPath(route.path) ? pageStore.description : '',
)
// The store's subtitle falls back to "Welcome to Kind Robots" (or a previous
// page's subtitle) on dedicated pages that never call setPage, which made
// /play/chessweeper share as "Welcome to Kind Robots" (2026-11-20 PT).
const routePageSubtitle = computed(() =>
  pageStore.describesPath(route.path) ? pageStore.subtitle : '',
)
const shareTitle = computed(
  () => sharePreview.value?.title || routePageTitle.value || SITE_NAME,
)
const shareDescription = computed(
  () =>
    (sharePreview.value?.route === normalizeSharePath(route.path)
      ? sharePreview.value.description
      : undefined) ||
    routePageDescription.value ||
    sharePreview.value?.description ||
    routePageSubtitle.value ||
    'Free handmade games and stories. No ads, no account needed.',
)
const shareUrl = computed(() => absoluteSiteUrl(route.path))
const shareImage = computed(() => sharePreviewImageUrl(route.path))

// Every tab, bookmark and search result names the site; siteTabTitle skips
// titles that already include it, such as "Sign in to open ... | Kind Robots".
useHead({
  titleTemplate: (title) => siteTabTitle(title),
  // One canonical address per page (no query strings, no trailing slash), so
  // aliases like /play and ?game= links don't split search results.
  link: [{ rel: 'canonical', href: () => shareUrl.value }],
  script: computed(() =>
    route.path === '/'
      ? [
          {
            key: 'website-jsonld',
            type: 'application/ld+json',
            innerHTML: buildWebsiteJsonLd(),
          },
        ]
      : [],
  ),
})

useSeoMeta({
  title: () => dashboardPageTitle.value ?? (routePageTitle.value || SITE_NAME),
  description: () => shareDescription.value,
  ogType: 'website',
  ogSiteName: SITE_NAME,
  ogTitle: () => shareTitle.value,
  ogDescription: () => shareDescription.value,
  ogUrl: () => shareUrl.value,
  ogImage: () => shareImage.value,
  ogImageAlt: () => shareTitle.value,
  twitterCard: 'summary_large_image',
  twitterTitle: () => shareTitle.value,
  twitterDescription: () => shareDescription.value,
  twitterImage: () => shareImage.value,
  twitterImageAlt: () => shareTitle.value,
})

/*
 * Browser-only pages (utils/clientOnlyPages.ts) never run their own
 * useSeoMeta on the server, so their share card and tab title come from the
 * route meta that modules/clientOnlyPages.ts attaches: the same
 * gameLinkPreviewMeta the page sets once it mounts.
 */
const appBaseUrl = String(useRuntimeConfig().public.appBaseUrl ?? '')
const clientOnlyPreview = computed(() => {
  const key = route.meta.ssrLinkPreview
  if (typeof key !== 'string') return null
  // One page can hold more than one show, each with a card of its own.
  const own = gameLinkPreviewMeta(`${key}-${route.query.show}`, appBaseUrl)
  return own ?? gameLinkPreviewMeta(key, appBaseUrl)
})
useHead(
  computed(() => {
    const preview = clientOnlyPreview.value
    const title =
      typeof route.meta.ssrTitle === 'string'
        ? route.meta.ssrTitle
        : preview?.title
    if (!preview) return title ? { title } : {}
    return {
      title,
      meta: [
        { name: 'description', content: preview.description },
        { property: 'og:title', content: preview.ogTitle },
        { property: 'og:description', content: preview.ogDescription },
        { property: 'og:url', content: preview.ogUrl },
        { property: 'og:image', content: preview.ogImage },
        { name: 'twitter:title', content: preview.twitterTitle },
        { name: 'twitter:description', content: preview.twitterDescription },
        { name: 'twitter:image', content: preview.twitterImage },
      ],
    }
  }),
)

onMounted(async () => {
  shellMounted.value = true
  installStore.hydrate()
  stopLayoutViewport = watchLayoutViewportHeight(window)
  pageStore.initialize()
  await navStore.initialize()
  navReady.value = true

  mdMedia = window.matchMedia('(min-width: 768px)')
  xlMedia = window.matchMedia('(min-width: 1280px)')

  syncBreakpoints()

  mdMedia.addEventListener('change', syncBreakpoints)
  xlMedia.addEventListener('change', syncBreakpoints)

  /*
   * The loader failsafe used to be armed HERE. It moved into setup() -- see the
   * note beside `showLoader` -- because reaching this hook is precisely what a
   * stalled page prevents.
   */
})

onBeforeUnmount(() => {
  stopLayoutViewport?.()
  mdMedia?.removeEventListener('change', syncBreakpoints)
  xlMedia?.removeEventListener('change', syncBreakpoints)

  if (failsafeTimeoutId) {
    clearTimeout(failsafeTimeoutId)
    failsafeTimeoutId = null
  }
})
</script>

<style scoped>
/*
 * Width is plain 100%, never a measured px value: on an iPad rotated to
 * landscape the measurement could stay at the portrait width (2026-12-04).
 */
.kr-shell {
  width: 100%;
  top: var(--kr-layout-top, 0px);
  height: min(var(--kr-layout-height, 100vh), 100vh);
  min-height: min(var(--kr-layout-height, 100vh), 100vh);
}

@supports (height: 100dvh) {
  .kr-shell {
    height: min(var(--kr-layout-height, 100dvh), 100dvh);
    min-height: min(var(--kr-layout-height, 100dvh), 100dvh);
  }
}

.kr-main {
  padding-left: 0;
  padding-bottom: var(--footer-h);
}

@media (min-width: 768px) {
  .kr-main {
    padding-right: var(--sheet-w);
  }
}

.kr-sheet-slide-enter-active,
.kr-sheet-slide-leave-active {
  transition:
    opacity 240ms ease,
    transform 240ms ease;
}

.kr-sheet-slide-enter-from,
.kr-sheet-slide-leave-to {
  opacity: 0;
  transform: translateX(1rem);
}

/*
 * This rule used to be a dangling selector list — `.kr-hand-slide-enter-active,
 * .kr-hand-slide-leave-active,` with a comma running straight into the
 * @media below and no declaration block of its own. The parser swallowed
 * both selectors into the at-rule's prelude, so the hand had no transition at
 * all and the reduced-motion guard had nothing to guard. The guard existing is
 * the evidence motion was intended here; this restores it, matching the
 * sheet's timing above.
 */
.kr-hand-slide-enter-active,
.kr-hand-slide-leave-active {
  transition:
    opacity 240ms ease,
    transform 240ms ease;
}

.kr-hand-slide-enter-from,
.kr-hand-slide-leave-to {
  opacity: 0;
  transform: translateY(1rem);
}

@media (prefers-reduced-motion: reduce) {
  .kr-hand-slide-enter-active,
  .kr-hand-slide-leave-active {
    transition: none;
  }
}
</style>
