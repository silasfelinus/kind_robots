<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2"
    data-testid="startup-manager-screensavers"
  >
    <div
      class="flex flex-wrap items-center gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
    >
      <div class="min-w-0 flex-1">
        <h2 class="text-base font-bold">Startup screensavers</h2>
        <p class="kr-text-dim-sm">
          {{ enabledCount }} of {{ effects.length }} play behind the launch
          screen and in Pause &amp; explore. Turning one off keeps it in Screen
          FX.
        </p>
      </div>
      <input
        v-model="query"
        type="search"
        class="input input-bordered input-sm w-full rounded-xl sm:w-56"
        placeholder="Find a screensaver"
        aria-label="Find a screensaver"
      />
      <NuxtLink
        to="/build/animation-manager"
        class="btn btn-ghost btn-sm rounded-xl"
      >
        <Icon name="kind-icon:sparkles" class="kr-icon-4" />
        Animation Manager
      </NuxtLink>
    </div>

    <ul
      class="kr-scroll grid min-h-0 flex-1 content-start gap-2 sm:grid-cols-2 xl:grid-cols-3"
    >
      <li
        v-for="effect in filteredEffects"
        :key="effect.id"
        class="flex flex-col gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
        :class="{ 'opacity-60': !store.startupEnabled(effect.id) }"
      >
        <div class="flex items-center gap-2">
          <span
            class="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white"
            :style="{ backgroundColor: effect.color }"
          >
            <Icon :name="effect.icon" class="kr-icon-4" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold">{{ effect.label }}</p>
            <p class="kr-text-dim-sm truncate">{{ effect.tooltip }}</p>
          </div>
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-square"
            :aria-label="`Preview ${effect.label}`"
            @click="animationManager.previewEffect(effect.id)"
          >
            <Icon
              :name="
                animationManager.isPreviewing(effect.id)
                  ? 'kind-icon:pause'
                  : 'kind-icon:play'
              "
              class="kr-icon-4"
            />
          </button>
          <input
            type="checkbox"
            class="toggle toggle-success toggle-sm"
            :checked="store.startupEnabled(effect.id)"
            :disabled="store.saving || effect.blocksInput === true"
            :aria-label="`Use ${effect.label} at startup`"
            @change="toggleStartup(effect.id, $event)"
          />
        </div>
        <p v-if="effect.blocksInput" class="kr-text-dim-sm">
          Blocks input, so it never plays at startup.
        </p>
        <div class="flex gap-1">
          <input
            v-model="comments[effect.id]"
            type="text"
            class="input input-bordered input-xs min-w-0 flex-1 rounded-lg"
            maxlength="4000"
            placeholder="Comment"
            :aria-label="`Comment on ${effect.label}`"
          />
          <button
            v-if="commentChanged(effect.id)"
            type="button"
            class="btn btn-primary btn-xs rounded-lg"
            :disabled="store.saving"
            @click="saveComment(effect.id)"
          >
            Save
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useStartupManagerStore } from '@/stores/startupManagerStore'
import { useAnimationManagerStore } from '@/stores/animationManagerStore'

const store = useStartupManagerStore()
const animationManager = useAnimationManagerStore()
const query = ref('')
const comments = reactive<Record<string, string>>({})

const effects = computed(() => animationManager.galleryItems)

const filteredEffects = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) return effects.value
  return effects.value.filter((effect) =>
    `${effect.label} ${effect.id} ${effect.tooltip}`
      .toLowerCase()
      .includes(needle),
  )
})

const enabledCount = computed(
  () =>
    effects.value.filter(
      (effect) => !effect.blocksInput && store.startupEnabled(effect.id),
    ).length,
)

watch(
  () => store.screenFx,
  () => {
    for (const effect of effects.value) {
      comments[effect.id] = store.screenFxSetting(effect.id)?.comment ?? ''
    }
  },
  { immediate: true },
)

function commentChanged(effectId: string): boolean {
  return (
    (comments[effectId] ?? '').trim() !==
    (store.screenFxSetting(effectId)?.comment ?? '')
  )
}

async function toggleStartup(effectId: string, event: Event): Promise<void> {
  const target = event.target as HTMLInputElement
  const saved = await store.saveScreenFx(effectId, {
    startupEnabled: target.checked,
  })
  if (!saved) target.checked = !target.checked
}

async function saveComment(effectId: string): Promise<void> {
  await store.saveScreenFx(effectId, { comment: comments[effectId] ?? '' })
}
</script>
