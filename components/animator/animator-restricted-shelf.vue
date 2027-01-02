<template>
  <section
    v-if="shelf.eligible"
    class="flex min-h-0 flex-1 flex-col gap-3 p-3"
    aria-label="Private mature models"
  >
    <div class="flex flex-wrap items-baseline gap-2">
      <h2 class="text-xl font-bold">Private mature catalog</h2>
      <span class="badge badge-outline">Preview only</span>
    </div>
    <p class="text-sm">
      Private previews only. No publishing, purchases, or room placement.
    </p>
    <p v-if="shelf.loading" role="status">Loading private models…</p>
    <p v-if="shelf.error" role="alert" class="text-error">{{ shelf.error }}</p>
    <div class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto">
      <section
        v-if="shelf.accessConfirmed"
        aria-labelledby="studio-external-marketplaces"
        class="space-y-2 rounded-xl border border-base-content/15 p-3"
      >
        <h3 id="studio-external-marketplaces" class="font-semibold">
          External marketplaces
        </h3>
        <p class="text-sm">
          Renderosity’s Adult filter is controlled on its site. Studio does not
          import or display marketplace listings.
        </p>
        <a
          class="btn btn-outline btn-sm"
          href="https://www.renderosity.com/marketplace"
          target="_blank"
          rel="noopener noreferrer"
          referrerpolicy="no-referrer"
        >
          Open Renderosity (new tab)
        </a>
      </section>
      <h3 class="font-semibold">My mature models</h3>
      <div
        v-if="shelf.preview"
        class="relative h-56 overflow-hidden rounded-2xl border border-base-content/15 bg-base-200 sm:h-72"
      >
        <animator-stage
          :key="shelf.preview.url"
          :src="shelf.preview.url"
          :label="shelf.preview.title"
          preview-only
          clip="idle"
          :speed="1"
          :face="{}"
          @failed="shelf.failPreview()"
        />
        <button
          type="button"
          class="btn btn-sm absolute top-1 right-1"
          @click="shelf.clearPreview()"
        >
          Close preview
        </button>
      </div>
      <p v-if="shelf.opening" role="status">Opening preview…</p>
      <p v-if="!shelf.loading && !shelf.error && !shelf.items.length">
        No eligible private mature models are registered to this account.
      </p>
      <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <li
          v-for="model in shelf.items"
          :key="model.jobId"
          class="rounded-xl border border-base-content/15 p-3"
        >
          <p class="break-words font-semibold">{{ model.title }}</p>
          <p class="text-sm">
            {{ model.profile }} ·
            {{ model.rigRecorded ? 'Rig request recorded' : 'No verified rig' }}
          </p>
          <button
            type="button"
            class="btn btn-outline btn-sm mt-2"
            :aria-label="'Preview ' + model.title"
            @click="shelf.show(model.jobId)"
          >
            Preview original
          </button>
        </li>
      </ul>
      <button
        v-if="shelf.next"
        type="button"
        class="btn btn-ghost"
        :disabled="shelf.loading"
        @click="shelf.list(true)"
      >
        Load more
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useAnimatorRestrictedShelfStore } from '@/stores/animatorRestrictedShelfStore'

const shelf = useAnimatorRestrictedShelfStore()
onMounted(() => shelf.open())
onBeforeUnmount(() => shelf.close())
</script>
