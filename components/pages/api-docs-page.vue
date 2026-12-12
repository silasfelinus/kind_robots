<template>
  <section
    class="kr-unbound flex h-full min-h-0 flex-col gap-3 p-3 sm:p-4"
    data-testid="api-docs-page"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center justify-end gap-2 px-1">
        <label
          class="input input-sm input-bordered flex w-full max-w-xs items-center gap-2 rounded-2xl"
        >
          <Icon name="kind-icon:search" class="h-4 w-4 opacity-70" />
          <input
            :value="docs.search"
            type="search"
            class="grow"
            placeholder="Search endpoints"
            aria-label="Search endpoints"
            data-testid="api-docs-search"
            @input="onSearch"
          />
        </label>
        <span class="badge badge-ghost hidden whitespace-nowrap sm:inline-flex">
          {{ docs.filteredEndpoints.length }} /
          {{ docs.catalog?.endpointCount ?? 0 }}
        </span>
      </div>
    </header-page-bar>

    <page-help
      label="How to read the API docs"
      @open="docs.setHelpOpen(true)"
    />

    <div class="kr-scroll min-h-0 flex-1 space-y-5 pr-1">
      <div
        class="grid gap-4 rounded-2xl border border-base-300 bg-base-200 p-4 md:grid-cols-[auto_1fr]"
      >
        <span class="kr-icon-tile h-16 w-16 self-start">
          <Icon name="kind-icon:robot" class="h-10 w-10" />
        </span>
        <div class="space-y-2">
          <p class="text-2xl font-black tracking-tight">The Kind Robots API</p>
          <p class="kr-text-dim-sm max-w-3xl">
            Every endpoint behind kindrobots.org, grouped by what it does. Each
            one is marked with who can call it, so you can see at a glance what
            is open to everyone, what needs an account, and what is kept for
            admins.
          </p>
          <div class="flex flex-wrap gap-2 pt-1 text-sm">
            <span class="badge badge-outline gap-1 rounded-2xl p-3">
              <Icon name="kind-icon:globe" class="h-4 w-4" />
              https://kindrobots.org
            </span>
            <span class="badge badge-outline gap-1 rounded-2xl p-3 font-mono">
              Authorization: Bearer &lt;your token&gt;
            </span>
            <span class="badge badge-outline gap-1 rounded-2xl p-3 font-mono">
              { success, message, statusCode, data }
            </span>
          </div>
          <div class="flex flex-wrap gap-2 pt-1">
            <a
              href="/api/v1/openapi"
              class="btn btn-sm btn-ghost rounded-2xl"
              target="_blank"
              rel="noopener"
            >
              <Icon name="kind-icon:code" class="h-4 w-4" />
              Agent API OpenAPI spec
            </a>
            <a
              href="/api/chatgpt/openapi"
              class="btn btn-sm btn-ghost rounded-2xl"
              target="_blank"
              rel="noopener"
            >
              <Icon name="kind-icon:code" class="h-4 w-4" />
              ChatGPT action spec
            </a>
            <a
              href="https://github.com/silasfelinus/kind_robots"
              class="btn btn-sm btn-ghost rounded-2xl"
              target="_blank"
              rel="noopener"
            >
              <Icon name="kind-icon:git-branch" class="h-4 w-4" />
              Source on GitHub
            </a>
          </div>
        </div>
      </div>

      <div
        class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5"
        role="group"
        aria-label="Filter by who can call it"
      >
        <button
          v-for="level in API_AUTH_LEVELS"
          :key="level"
          type="button"
          class="flex items-center gap-3 rounded-2xl border p-3 text-left transition"
          :class="
            docs.authFilter === level
              ? 'border-primary bg-primary/10'
              : 'border-base-300 bg-base-100 hover:border-primary/50'
          "
          :aria-pressed="docs.authFilter === level"
          :data-testid="`api-docs-auth-${level}`"
          @click="docs.setAuthFilter(level)"
        >
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            :class="authTone[level].tile"
          >
            <Icon :name="API_AUTH_LABELS[level].icon" class="h-5 w-5" />
          </span>
          <span class="min-w-0">
            <span class="block text-sm font-semibold leading-tight">
              {{ API_AUTH_LABELS[level].label }}
            </span>
            <span class="kr-text-dim-sm block">
              {{ docs.authCounts[level] }} endpoints
            </span>
          </span>
        </button>
      </div>

      <div
        class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        role="group"
        aria-label="Filter by area"
      >
        <button
          v-for="section in docs.sections"
          :key="section.key"
          type="button"
          class="group flex flex-col overflow-hidden rounded-2xl border text-left transition"
          :class="
            docs.sectionKey === section.key
              ? 'border-primary ring-2 ring-primary/40'
              : 'border-base-300 hover:border-primary/50'
          "
          :aria-pressed="docs.sectionKey === section.key"
          @click="docs.setSection(section.key)"
        >
          <span
            class="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-primary/20 via-secondary/10 to-accent/20"
          >
            <Icon
              :name="section.icon"
              class="h-12 w-12 transition group-hover:scale-110"
            />
          </span>
          <span class="space-y-1 bg-base-100 p-3">
            <span class="block font-semibold leading-tight">
              {{ section.label }}
            </span>
            <span class="kr-text-dim-sm block">
              {{ docs.sectionTotals[section.key] ?? 0 }} endpoints
            </span>
          </span>
        </button>
      </div>

      <div v-if="docs.loading && !docs.catalog" class="flex justify-center p-8">
        <span class="loading loading-dots loading-lg" />
      </div>

      <div v-else-if="docs.error" class="alert alert-error rounded-2xl">
        <span>{{ docs.error }}</span>
        <button class="btn btn-sm" @click="docs.fetchCatalog(true)">
          Try again
        </button>
      </div>

      <div
        v-else-if="docs.catalog && !docs.sectionViews.length"
        class="rounded-2xl border border-dashed border-base-300 p-8 text-center"
      >
        <p class="font-semibold">No endpoints match those filters.</p>
        <button class="btn btn-sm btn-ghost mt-2" @click="docs.clearFilters()">
          Clear filters
        </button>
      </div>

      <div
        v-for="section in docs.sectionViews"
        :key="section.key"
        class="space-y-3"
        :data-testid="`api-docs-section-${section.key}`"
      >
        <div class="flex items-center gap-3">
          <span class="kr-icon-tile">
            <Icon :name="section.icon" class="h-6 w-6" />
          </span>
          <div class="min-w-0">
            <h2 class="text-lg font-bold leading-tight">
              {{ section.label }}
              <span class="kr-text-dim-sm font-normal">
                · {{ section.count }}
              </span>
            </h2>
            <p class="kr-text-dim-sm">{{ section.blurb }}</p>
          </div>
        </div>

        <div class="grid gap-2">
          <div
            v-for="group in section.groups"
            :key="group.key"
            class="rounded-2xl border border-base-300 bg-base-100"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left hover:bg-base-200"
              :aria-expanded="docs.isGroupOpen(group.key)"
              @click="docs.toggleGroup(group.key)"
            >
              <span class="font-semibold">{{ group.label }}</span>
              <span class="flex items-center gap-2">
                <span class="badge badge-ghost">{{
                  group.endpoints.length
                }}</span>
                <Icon
                  :name="
                    docs.isGroupOpen(group.key)
                      ? 'kind-icon:chevron-up'
                      : 'kind-icon:chevron-down'
                  "
                  class="h-4 w-4"
                />
              </span>
            </button>
            <ul
              v-if="docs.isGroupOpen(group.key)"
              class="divide-y divide-base-200 border-t border-base-200"
            >
              <li
                v-for="endpoint in group.endpoints"
                :key="`${endpoint.method} ${endpoint.path}`"
                class="grid gap-1 px-4 py-2 sm:grid-cols-[4.5rem_1fr_auto] sm:items-center sm:gap-3"
              >
                <span
                  class="badge badge-sm w-16 justify-center font-mono font-bold"
                  :class="methodTone(endpoint.method)"
                >
                  {{ endpoint.method }}
                </span>
                <span class="min-w-0">
                  <code class="block break-all text-sm">{{
                    endpoint.path
                  }}</code>
                  <span class="kr-text-dim-sm block">{{
                    endpoint.summary
                  }}</span>
                </span>
                <span
                  class="badge badge-sm gap-1 whitespace-nowrap"
                  :class="authTone[endpoint.auth].badge"
                  :title="API_AUTH_LABELS[endpoint.auth].blurb"
                >
                  <Icon
                    :name="API_AUTH_LABELS[endpoint.auth].icon"
                    class="h-3 w-3"
                  />
                  {{ API_AUTH_LABELS[endpoint.auth].short }}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <p v-if="docs.catalog" class="kr-text-dim-sm pb-4 text-center">
        Built from the route files in {{ docs.catalog.source }}. Access labels
        are read from each route's code; the server always has the final word.
      </p>
    </div>

    <dialog class="modal" :open="docs.helpOpen">
      <div class="modal-box space-y-3 rounded-2xl">
        <h3 class="text-lg font-bold">How to read these docs</h3>
        <p>
          Pick an area or an access level to narrow the list, or search by path,
          word or method. Tap a group to open its endpoints.
        </p>
        <ul class="space-y-2">
          <li
            v-for="level in API_AUTH_LEVELS"
            :key="level"
            class="flex items-start gap-2"
          >
            <span class="badge badge-sm mt-0.5" :class="authTone[level].badge">
              {{ API_AUTH_LABELS[level].short }}
            </span>
            <span class="text-sm">{{ API_AUTH_LABELS[level].blurb }}</span>
          </li>
        </ul>
        <p class="text-sm">
          Signed-in calls send your session token as
          <code>Authorization: Bearer</code> or a personal API key as
          <code>x-api-key</code>. Responses share one shape:
          <code>success</code>, <code>message</code>,
          <code>statusCode</code> and <code>data</code>. Never paste a real
          token into a public place.
        </p>
        <div class="modal-action">
          <button
            class="btn btn-primary btn-sm"
            @click="docs.setHelpOpen(false)"
          >
            Got it
          </button>
        </div>
      </div>
      <button
        type="button"
        class="modal-backdrop"
        aria-label="Close"
        @click="docs.setHelpOpen(false)"
      />
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useApiDocsStore } from '@/stores/apiDocsStore'
import {
  API_AUTH_LABELS,
  API_AUTH_LEVELS,
  type ApiAuthLevel,
} from '@/utils/apiCatalog'

const docs = useApiDocsStore()

const authTone: Record<ApiAuthLevel, { tile: string; badge: string }> = {
  public: { tile: 'bg-success/20 text-success', badge: 'badge-success' },
  optional: { tile: 'bg-info/20 text-info', badge: 'badge-info' },
  user: { tile: 'bg-primary/20 text-primary', badge: 'badge-primary' },
  worker: { tile: 'bg-secondary/20 text-secondary', badge: 'badge-secondary' },
  admin: { tile: 'bg-warning/20 text-warning', badge: 'badge-warning' },
}

function methodTone(method: string): string {
  switch (method) {
    case 'GET':
      return 'badge-info badge-outline'
    case 'POST':
      return 'badge-success badge-outline'
    case 'PUT':
    case 'PATCH':
      return 'badge-warning badge-outline'
    case 'DELETE':
      return 'badge-error badge-outline'
    default:
      return 'badge-neutral badge-outline'
  }
}

function onSearch(event: Event) {
  docs.setSearch((event.target as HTMLInputElement).value)
}

onMounted(() => {
  docs.fetchCatalog()
})
</script>
