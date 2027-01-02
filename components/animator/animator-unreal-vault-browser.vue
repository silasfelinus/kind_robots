<template>
  <section
    aria-label="Unreal Vault"
    class="space-y-2 rounded-xl border border-base-content/15 p-3"
  >
    <h3 class="font-bold">Unreal Vault · Ready for review</h3>
    <p class="text-xs">
      Review prepared, licensed models here before adding them privately. To
      browse or queue packs still on the PC, open Assets → 3D models → Unreal
      vault in Holodeck.
    </p>
    <a
      class="btn btn-outline btn-sm"
      href="https://holodeck.kindrobots.org/"
      target="_blank"
      rel="noopener"
    >
      Open Holodeck
    </a>
    <p v-if="vault.loading" role="status" class="text-sm">
      Checking prepared models…
    </p>
    <p v-else-if="vault.error" role="alert" class="text-sm text-error">
      {{ vault.error }}
    </p>
    <p v-else-if="!vault.items.length" class="text-sm">
      {{
        vault.cursor
          ? 'Nothing ready on this page.'
          : 'No unregistered models ready to review.'
      }}
    </p>
    <ul v-if="vault.items.length" class="grid gap-2 sm:grid-cols-2">
      <li
        v-for="item in vault.items"
        :key="item.id"
        class="min-w-0 rounded-lg border border-base-content/15 p-2"
      >
        <div
          class="grid aspect-video place-items-center rounded bg-base-200"
          aria-hidden="true"
        >
          <icon name="kind-icon:box" class="size-8 text-base-content/60" />
        </div>
        <p class="mt-1 break-words font-semibold">{{ item.title }}</p>
        <p class="text-xs">{{ item.triangles.toLocaleString() }} triangles</p>
        <button
          type="button"
          class="btn btn-primary btn-sm mt-1"
          :aria-label="`Review Unreal model: ${item.title}`"
          @click="emit('review', item.id)"
        >
          Review 3D model
        </button>
      </li>
    </ul>
    <button
      v-if="vault.cursor && !vault.error"
      type="button"
      class="btn btn-ghost btn-sm"
      :disabled="vault.loading"
      @click="vault.load(true)"
    >
      Load more Vault models
    </button>
    <button
      type="button"
      class="btn btn-ghost btn-sm"
      :disabled="vault.loading"
      @click="vault.load()"
    >
      Refresh Vault
    </button>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useStudioUnrealVaultStore } from '@/stores/studioUnrealVaultStore'

const emit = defineEmits<{ review: [id: string] }>()
const vault = useStudioUnrealVaultStore()
onMounted(() => void vault.load())
onBeforeUnmount(vault.clear)
</script>
