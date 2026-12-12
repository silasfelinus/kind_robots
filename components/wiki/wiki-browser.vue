<template>
  <div ref="root" class="@container" :data-testid="`wiki-${audience}`">
    <div>
      <header-page-bar compact>
        <div class="flex min-w-0 flex-1 items-center justify-end gap-2 px-1">
          <NuxtLink
            v-if="activeSlug"
            :to="{ path: homePath }"
            class="btn btn-ghost btn-sm"
            data-testid="wiki-home-link"
          >
            <icon name="kind-icon:arrow-left" class="size-4" />
            All guides
          </NuxtLink>
          <NuxtLink
            v-if="switchLink"
            :to="switchLink.to"
            class="btn btn-sm"
            :class="isAdminWiki ? 'btn-ghost' : 'btn-secondary'"
            data-testid="wiki-switch-link"
          >
            <icon :name="switchLink.icon" class="size-4" />
            {{ switchLink.label }}
          </NuxtLink>
        </div>
      </header-page-bar>

      <div v-if="!ready" class="grid min-h-64 place-items-center">
        <span class="loading loading-spinner loading-lg text-primary" />
      </div>

      <div
        v-else-if="isAdminWiki && !userStore.isAdmin"
        class="mt-6 rounded-2xl border border-error/50 p-8 text-center"
        data-testid="wiki-admin-required"
      >
        <p class="text-lg font-black">Administrator access required</p>
        <NuxtLink to="/wiki" class="btn btn-primary btn-sm mt-4">
          Open the visitor wiki
        </NuxtLink>
      </div>

      <article
        v-else-if="activeSlug && activePage"
        class="mx-auto flex w-full max-w-3xl flex-col gap-5"
        data-testid="wiki-guide"
      >
        <header
          class="flex items-start gap-4 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm"
        >
          <div
            class="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary"
          >
            <icon :name="activePage.icon" class="size-8" />
          </div>
          <div class="min-w-0 space-y-1">
            <p class="text-xs font-bold tracking-wide text-secondary uppercase">
              {{ activePage.section }}
            </p>
            <h1 class="text-2xl font-black tracking-tight md:text-3xl">
              {{ activePage.title }}
            </h1>
            <p
              v-if="activePage.summary"
              class="text-sm leading-relaxed text-base-content/75"
            >
              {{ activePage.summary }}
            </p>
          </div>
        </header>

        <div
          class="kr-wiki-article rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm md:p-7"
        >
          <MDCRenderer :body="activePage.body" />
        </div>

        <nav
          class="grid gap-3 @md:grid-cols-2"
          aria-label="More guides"
          data-testid="wiki-guide-nav"
        >
          <NuxtLink
            v-if="activePage.previous"
            :to="guideLink(activePage.previous.slug)"
            class="flex items-center gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 transition hover:-translate-y-0.5 hover:border-primary"
          >
            <icon name="kind-icon:chevron-left" class="size-5 shrink-0" />
            <span class="min-w-0">
              <span class="block text-xs text-base-content/60">Previous</span>
              <span class="block truncate font-bold">
                {{ activePage.previous.title }}
              </span>
            </span>
          </NuxtLink>
          <span v-else class="hidden sm:block" />
          <NuxtLink
            v-if="activePage.next"
            :to="guideLink(activePage.next.slug)"
            class="flex items-center justify-end gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 text-right transition hover:-translate-y-0.5 hover:border-primary"
          >
            <span class="min-w-0">
              <span class="block text-xs text-base-content/60">Next</span>
              <span class="block truncate font-bold">
                {{ activePage.next.title }}
              </span>
            </span>
            <icon name="kind-icon:chevron-right" class="size-5 shrink-0" />
          </NuxtLink>
        </nav>
      </article>

      <div
        v-else-if="activeSlug && !wiki.loading"
        class="mx-auto mt-6 max-w-xl rounded-2xl border border-warning/50 p-8 text-center"
        data-testid="wiki-guide-missing"
      >
        <icon name="kind-icon:alert" class="mx-auto size-10 text-warning" />
        <p class="mt-2 text-lg font-black">We could not find that guide</p>
        <p class="mt-1 text-sm text-base-content/70">
          {{ wiki.error || 'The link may be old or mistyped.' }}
        </p>
        <NuxtLink :to="{ path: homePath }" class="btn btn-primary btn-sm mt-4">
          See all guides
        </NuxtLink>
      </div>

      <div v-else-if="activeSlug" class="grid min-h-64 place-items-center">
        <span class="loading loading-spinner loading-lg text-primary" />
      </div>

      <div v-else class="flex flex-col gap-6" data-testid="wiki-home">
        <section
          class="flex flex-col gap-4 rounded-2xl border border-base-300 bg-gradient-to-br from-primary/15 via-base-100 to-secondary/15 p-5 shadow-sm md:flex-row md:items-center md:p-7"
        >
          <div
            class="grid size-16 shrink-0 place-items-center rounded-2xl bg-base-100 text-primary shadow"
          >
            <icon :name="intro.icon" class="size-9" />
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <h1 class="text-2xl font-black tracking-tight md:text-3xl">
              {{ intro.title }}
            </h1>
            <p class="text-sm leading-relaxed text-base-content/75">
              {{ intro.body }}
            </p>
          </div>
          <label
            class="input input-bordered flex w-full items-center gap-2 md:w-72"
          >
            <icon name="kind-icon:search" class="size-4 opacity-60" />
            <input
              v-model="search"
              type="search"
              class="grow"
              placeholder="Search guides"
              aria-label="Search guides"
              data-testid="wiki-search"
            />
          </label>
        </section>

        <p
          v-if="wiki.error && !index"
          class="rounded-2xl border border-error/50 px-4 py-2 text-sm text-error"
        >
          {{ wiki.error }}
        </p>

        <div
          v-else-if="!index"
          class="grid min-h-40 place-items-center"
          aria-busy="true"
        >
          <span class="loading loading-spinner loading-lg text-primary" />
        </div>

        <p
          v-else-if="!visibleSections.length"
          class="rounded-2xl border border-base-300 p-6 text-center text-sm text-base-content/70"
        >
          No guides match “{{ search }}”.
        </p>

        <section
          v-for="section in visibleSections"
          :key="section.title"
          class="flex flex-col gap-3"
          :data-testid="`wiki-section-${sectionKey(section.title)}`"
        >
          <h2 class="text-lg font-black tracking-tight">
            {{ section.title }}
          </h2>
          <div class="grid grid-cols-1 gap-3 @md:grid-cols-2 @4xl:grid-cols-3">
            <NuxtLink
              v-for="page in section.pages"
              :key="page.slug"
              :to="guideLink(page.slug)"
              class="group flex items-start gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
              :data-testid="`wiki-card-${page.slug}`"
            >
              <span
                class="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-content"
              >
                <icon :name="page.icon" class="size-6" />
              </span>
              <span class="min-w-0">
                <span class="block font-bold">{{ page.title }}</span>
                <span
                  v-if="page.summary"
                  class="mt-0.5 block text-sm leading-snug text-base-content/70"
                >
                  {{ page.summary }}
                </span>
              </span>
            </NuxtLink>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onServerPrefetch,
  ref,
  watch,
} from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '~/stores/userStore'
import { useWikiStore } from '~/stores/wikiStore'
import {
  normalizeWikiSlug,
  type WikiAudience,
  type WikiSection,
} from '~/utils/wiki'

const props = defineProps<{ audience: WikiAudience }>()

const route = useRoute()
const wiki = useWikiStore()
const userStore = useUserStore()

const isAdminWiki = computed(() => props.audience === 'admin')
const homePath = computed(() => (isAdminWiki.value ? '/admin/wiki' : '/wiki'))
const ready = ref(!isAdminWiki.value)
const search = ref('')
// The page that mounts this component owns the kr-surface + kr-scroll region
// (layout contract: root-surface / zero-scroll), so scroll that ancestor.
const root = ref<HTMLElement | null>(null)

const activeSlug = computed(() => normalizeWikiSlug(route.query.guide))
const index = computed(() => wiki.indexes[props.audience] ?? null)
const activePage = computed(() =>
  activeSlug.value ? wiki.cachedPage(props.audience, activeSlug.value) : null,
)

const intro = computed(() =>
  isAdminWiki.value
    ? {
        icon: 'kind-icon:lock',
        title: 'Admin Wiki',
        body: 'How Kind Robots is run: deploys, the database, art generation, moderation and how to add pages. Only administrators can open these guides.',
      }
    : {
        icon: 'kind-icon:book-open',
        title: 'Kind Robots Wiki',
        body: 'Friendly guides to what Kind Robots is, how to play, make and share, and how your visit helps fight malaria.',
      },
)

const switchLink = computed(() => {
  if (isAdminWiki.value) {
    return {
      to: '/wiki',
      label: 'Visitor guides',
      icon: 'kind-icon:book-open',
    }
  }
  if (!userStore.isAdmin) return null
  return { to: '/admin/wiki', label: 'Admin guides', icon: 'kind-icon:lock' }
})

const visibleSections = computed<WikiSection[]>(() => {
  const sections = index.value?.sections ?? []
  const query = search.value.trim().toLowerCase()
  if (!query) return sections
  return sections
    .map((section) => ({
      title: section.title,
      pages: section.pages.filter((page) =>
        [page.title, page.summary, section.title]
          .join(' ')
          .toLowerCase()
          .includes(query),
      ),
    }))
    .filter((section) => section.pages.length)
})

const pageTitle = computed(() => {
  const base = isAdminWiki.value ? 'Admin Wiki' : 'Wiki'
  return activePage.value ? `${activePage.value.title} · ${base}` : base
})

useHead({ title: pageTitle })

function guideLink(slug: string) {
  return { path: homePath.value, query: { guide: slug } }
}

function sectionKey(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

async function load(): Promise<void> {
  const slug = activeSlug.value
  await Promise.all([
    wiki.fetchIndex(props.audience),
    slug ? wiki.fetchPage(props.audience, slug) : Promise.resolve(true),
  ])
}

onServerPrefetch(async () => {
  if (!isAdminWiki.value) await load()
})

onMounted(async () => {
  if (isAdminWiki.value) {
    await userStore.initialize().catch(() => undefined)
    ready.value = true
    if (!userStore.isAdmin) return
  }
  await load()
})

watch(activeSlug, async () => {
  if (!ready.value) return
  if (isAdminWiki.value && !userStore.isAdmin) return
  await load()
  await nextTick()
  root.value?.closest('.kr-scroll')?.scrollTo({ top: 0 })
})
</script>

<style scoped>
.kr-wiki-article {
  line-height: 1.75;
}
.kr-wiki-article :deep(> :first-child) {
  margin-top: 0;
}
.kr-wiki-article :deep(h2) {
  margin: 1.75rem 0 0.5rem;
  font-size: 1.25rem;
  font-weight: 900;
  letter-spacing: -0.01em;
}
.kr-wiki-article :deep(h3) {
  margin: 1.25rem 0 0.4rem;
  font-size: 1.05rem;
  font-weight: 800;
}
.kr-wiki-article :deep(h2 a),
.kr-wiki-article :deep(h3 a) {
  color: inherit;
  text-decoration: none;
}
.kr-wiki-article :deep(p) {
  margin: 0.6rem 0;
}
.kr-wiki-article :deep(ul),
.kr-wiki-article :deep(ol) {
  margin: 0.6rem 0;
  padding-left: 1.4rem;
}
.kr-wiki-article :deep(ul) {
  list-style: disc;
}
.kr-wiki-article :deep(ol) {
  list-style: decimal;
}
.kr-wiki-article :deep(li) {
  margin: 0.25rem 0;
}
.kr-wiki-article :deep(a) {
  color: var(--color-primary);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.kr-wiki-article :deep(strong) {
  font-weight: 800;
}
.kr-wiki-article :deep(code) {
  border-radius: 0.375rem;
  background: var(--color-base-200);
  padding: 0.1rem 0.35rem;
  font-size: 0.9em;
}
.kr-wiki-article :deep(pre) {
  margin: 0.8rem 0;
  overflow-x: auto;
  border-radius: 1rem;
  background: var(--color-base-200);
  padding: 0.9rem 1rem;
  font-size: 0.85rem;
  line-height: 1.6;
}
.kr-wiki-article :deep(pre code) {
  background: transparent;
  padding: 0;
}
.kr-wiki-article :deep(blockquote) {
  margin: 0.8rem 0;
  border-left: 4px solid var(--color-secondary);
  border-radius: 0 1rem 1rem 0;
  background: var(--color-base-200);
  padding: 0.6rem 1rem;
}
.kr-wiki-article :deep(table) {
  margin: 0.8rem 0;
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
.kr-wiki-article :deep(th),
.kr-wiki-article :deep(td) {
  border-bottom: 1px solid var(--color-base-300);
  padding: 0.45rem 0.6rem;
  text-align: left;
  vertical-align: top;
}
.kr-wiki-article :deep(th) {
  font-weight: 800;
}
</style>
