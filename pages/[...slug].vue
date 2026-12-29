<template>
  <div class="kr-unbound h-full min-h-0">
    <LoginPage v-if="isLoginPath" />

    <!-- A redirecting page must not paint its own body first; the prose in a
         legacy stub is a description of the redirect, not content. -->
    <div v-else-if="adminContentLocked" />

    <div
      v-else-if="activePage?.body && !redirectTarget"
      class="content-host flex h-full min-h-0 w-full flex-col overflow-y-auto overscroll-contain rounded-2xl"
      :class="{ 'memory-dungeon-host': contentPath === '/play/memory' }"
      :style="
        contentPath === '/artjob' ||
        contentPath === '/admin/daily-dream-studio' ||
        contentPath === '/admin/serendipity'
          ? { overflow: 'clip', overscrollBehaviorY: 'auto' }
          : undefined
      "
    >
      <SerendipityPage v-if="contentPath === '/admin/serendipity'" />
      <ContentRenderer v-else :value="activePage" />
    </div>

    <div
      v-else-if="isPageLoading"
      class="flex h-full min-h-64 flex-col items-center justify-center gap-3 kr-panel text-center"
    >
      <Icon name="kind-icon:spinner" class="h-10 w-10 animate-spin text-info" />

      <p class="text-base font-bold text-info">Loading page…</p>

      <p class="kr-text-dim-sm max-w-xl">Looking for {{ contentPath }}</p>
    </div>

    <div
      v-else-if="error"
      class="flex h-full min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-error/40 bg-error/5 p-6 text-center"
    >
      <Icon name="kind-icon:alert" class="h-10 w-10 text-error" />

      <p class="text-base font-bold text-error">Content query failed</p>

      <p class="kr-text-dim-sm-70 max-w-xl">
        Nuxt Content could not load {{ contentPath }}.
      </p>
    </div>

    <div
      v-else
      class="flex h-full min-h-64 flex-col items-center justify-center gap-3 kr-panel text-center"
      data-testid="page-not-found"
    >
      <Icon name="kind-icon:alert" class="h-10 w-10 text-warning" />

      <p class="text-base font-bold text-warning">Page not found</p>

      <p class="kr-text-dim-sm max-w-xl">
        There is nothing at {{ contentPath }}. The link may be old or mistyped.
        The games, stories and mission are all still here.
      </p>

      <nav
        class="flex flex-wrap justify-center gap-2"
        aria-label="Ways back into Kind Robots"
      >
        <NuxtLink to="/play/arcade" class="btn btn-primary btn-sm">
          Play free games
        </NuxtLink>
        <NuxtLink to="/" class="btn btn-ghost btn-sm">Home</NuxtLink>
        <NuxtLink to="/giving" class="btn btn-ghost btn-sm">
          Support the mission
        </NuxtLink>
      </nav>
    </div>

    <ClientOnly>
      <error-popup />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  navigateTo,
  useNuxtApp,
  useRequestEvent,
  useRoute,
  useSeoMeta,
} from '#app'
import { setResponseStatus } from 'h3'
import type { ContentCollectionItem } from '@nuxt/content'
import { preloadModelCards } from '@/stores/helpers/modelCards'
import { usePageStore } from '@/stores/pageStore'
import { useUserStore } from '@/stores/userStore'

type PagePayload = {
  path: string
  page: ContentCollectionItem | null
}

type NarratedContentPage = ContentCollectionItem & {
  narrator?: unknown
  narratorSlug?: unknown
}

type RedirectingContentPage = ContentCollectionItem & {
  redirect?: unknown
}

type CardContentPage = ContentCollectionItem & {
  cards?: unknown
}

const route = useRoute()
const pageStore = usePageStore()
const userStore = useUserStore()

/** False until the server's HTML has been taken over in the browser. */
const settled = ref(!useNuxtApp().isHydrating)
onMounted(() => {
  settled.value = true
})

const contentPath = computed(() => {
  const path = route.path.replace(/\/+$/, '')

  return path || '/'
})

const isLoginPath = computed(() => contentPath.value === '/login')

const asyncKey = computed(() => `content:${contentPath.value}`)

const {
  data: pagePayload,
  status,
  error,
} = await useAsyncData<PagePayload>(
  asyncKey,
  async () => {
    const path = contentPath.value

    if (path === '/login') {
      return {
        path,
        page: null,
      }
    }

    const page = await queryCollection('content').path(path).first()

    return {
      path,
      page: page as ContentCollectionItem | null,
    }
  },
  {
    default: () => ({
      path: '',
      page: null,
    }),
    watch: [contentPath],
    server: true,
    lazy: false,
    immediate: true,
    dedupe: 'defer',
  },
)

const hasResolvedCurrentPath = computed(() => {
  return pagePayload.value?.path === contentPath.value
})

function normalizePageNarrator(
  page: ContentCollectionItem | null,
): ContentCollectionItem | null {
  if (!page) return null

  const narratedPage = page as NarratedContentPage
  if (narratedPage.narrator) return page

  const narratorSlug =
    typeof narratedPage.narratorSlug === 'string'
      ? narratedPage.narratorSlug.trim()
      : ''

  if (!narratorSlug) return page

  return {
    ...page,
    narrator: {
      type: 'bot',
      slug: narratorSlug,
    },
  } as ContentCollectionItem
}

const activePage = computed(() => {
  if (isLoginPath.value) return null
  if (!hasResolvedCurrentPath.value) return null

  return normalizePageNarrator(pagePayload.value?.page ?? null)
})

/*
 * The server never knows who is signed in, so it sends an admin page locked, as
 * a bare <div>. When sign-in finished before the page was taken over, Vue put
 * the unlocked page inside that same <div> without its classes, and the page
 * lost its height and its scrolling. So it stays locked until then.
 */
const adminContentLocked = computed(
  () =>
    contentPath.value.startsWith('/admin/') &&
    activePage.value?.requiredRole === 'ADMIN' &&
    !(settled.value && userStore.isAdmin),
)

/*
 * Honour a `redirect:` frontmatter key on a legacy route.
 *
 * content/facet-gallery.md has carried `redirect: /facets` since the Facet
 * browser was made canonical, and utils/scripts/verifyFacetGallery.ts accepts
 * that key as one of the two valid states for the file -- but nothing ever read
 * it, so the route rendered its own "this legacy route redirects to..." prose
 * instead of redirecting. The contract described an intent the app did not
 * implement.
 *
 * Guarded to same-origin paths only: a content file is data, and following an
 * arbitrary absolute URL from it would turn any future content edit into an
 * open redirect.
 */
const redirectTarget = computed(() => {
  const raw = (activePage.value as RedirectingContentPage | null)?.redirect
  if (typeof raw !== 'string') return ''

  const target = raw.trim()
  if (!target.startsWith('/') || target.startsWith('//')) return ''
  return target === contentPath.value ? '' : target
})

// Redirect during SSR so the legacy URL never paints, and again on client-side
// navigation into it.
if (redirectTarget.value) {
  await navigateTo(redirectTarget.value, { replace: true })
}

watch(redirectTarget, (target) => {
  if (target) void navigateTo(target, { replace: true })
})

const isPageLoading = computed(() => {
  if (isLoginPath.value) return false

  return (
    status.value === 'pending' ||
    status.value === 'idle' ||
    !hasResolvedCurrentPath.value
  )
})

function syncPageStore(): void {
  if (isLoginPath.value) {
    pageStore.clearPage()
    pageStore.setLoading(false)
    return
  }

  if (isPageLoading.value) {
    pageStore.setLoading(true)
    return
  }

  pageStore.setLoading(false)

  if (error.value) return

  if (activePage.value) {
    pageStore.setPage(activePage.value)
    return
  }

  pageStore.clearPage()
}

async function preloadAndSyncPageStore(): Promise<void> {
  if (isLoginPath.value || isPageLoading.value || error.value) {
    syncPageStore()
    return
  }

  const page = activePage.value
  if (!page) {
    syncPageStore()
    return
  }

  const resolvedPath = contentPath.value
  const cards = (page as CardContentPage).cards

  if (typeof cards === 'string') {
    await preloadModelCards(cards)
  }

  if (contentPath.value !== resolvedPath || !hasResolvedCurrentPath.value)
    return

  syncPageStore()
}

/*
 * An unknown URL is a real 404, not a 200 "page".
 *
 * Before this, /play, /projects, /donate and any mistyped link answered 200
 * with the generic site title, so crawlers indexed empty "Kind Robots" pages
 * and shared links unfurled as if they worked. The status is set during SSR
 * only (the client cannot change it), and the page is kept out of search.
 */
const isNotFound = computed(
  () =>
    !isLoginPath.value &&
    !isPageLoading.value &&
    !error.value &&
    !activePage.value,
)

if (import.meta.server && isNotFound.value) {
  const event = useRequestEvent()
  if (event) setResponseStatus(event, 404, 'Page not found')
}

useSeoMeta({
  title: () => (isNotFound.value ? 'Page not found | Kind Robots' : undefined),
  robots: () => (isNotFound.value ? 'noindex' : undefined),
})

/*
 * Populate the store during SETUP, not only on mount.
 *
 * activePage comes from an awaited useAsyncData, so the content is already
 * resolved on the server — but syncPageStore only ran inside onMounted, which
 * never fires there. The store stayed empty through SSR, so anything driven by
 * it rendered nothing until hydration.
 *
 * Title and description come from this store. The page backdrop does not use
 * it during SSR: app.vue renders before this setup runs, so it holds the art
 * until mount to keep hydration consistent (global-ui/t-027).
 *
 * Workspace card catalogs are preloaded before this setup-scope synchronization.
 * That keeps the card hand synchronous for SSR while allowing each deck to stay
 * a route-local chunk instead of pinning every catalog into app startup.
 */
if (activePage.value) {
  const initialCards = (activePage.value as CardContentPage).cards
  if (typeof initialCards === 'string') {
    await preloadModelCards(initialCards)
  }
}
syncPageStore()

onMounted(() => {
  pageStore.initialize()
  void preloadAndSyncPageStore()

  watch(
    [activePage, status, error, contentPath, pagePayload, isLoginPath],
    () => {
      void preloadAndSyncPageStore()
    },
    { flush: 'post' },
  )
})
</script>

<style scoped>
.content-host > :deep(:first-child) {
  flex: 1 1 0%;
  min-height: 0;
}
.memory-dungeon-host {
  overflow: hidden;
}
.memory-dungeon-host > :deep(:first-child) {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
