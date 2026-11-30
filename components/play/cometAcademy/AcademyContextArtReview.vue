<template>
  <div v-if="user.isAdmin && artEnabled">
    <button
      type="button"
      class="btn btn-sm btn-outline"
      data-testid="academy-context-art-review"
      @click="openReview"
    >
      Review three contextual splashes
    </button>
    <dialog
      ref="dialog"
      class="modal"
      aria-label="Private contextual art review"
      @close="opened = false"
    >
      <div class="modal-box max-w-5xl max-h-[85dvh] overflow-y-auto kr-scroll">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-lg">Contextual splash review</h3>
          <button
            type="button"
            class="btn btn-sm btn-circle"
            aria-label="Close review"
            @click="dialog?.close()"
          >
            ✕
          </button>
        </div>
        <p class="text-sm opacity-80">
          Exact scene slots only. Private candidates are not canon-approved.
        </p>
        <div
          class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3"
        >
          <article
            v-for="slot in slots"
            :key="slot.key"
            class="rounded-xl border border-base-content/20 overflow-hidden"
          >
            <div class="aspect-[7/4] bg-base-300 grid place-items-center">
              <img
                v-if="picture(slot.key)"
                :src="picture(slot.key)!"
                :alt="slot.form + ' contextual splash'"
                class="size-full object-contain"
              />
              <span v-else class="text-sm px-2 text-center">{{
                slot.candidate
                  ? 'Private candidate not loaded'
                  : 'Exact art unavailable'
              }}</span>
            </div>
            <div class="p-2">
              <h4 class="font-semibold capitalize">{{ slot.form }}</h4>
              <p class="text-xs">
                {{
                  slot.candidate
                    ? 'Verified private candidate'
                    : slot.shipped
                      ? 'Shipped exact artwork'
                      : 'Missing or quarantined'
                }}
              </p>
              <p v-if="slot.candidate" class="text-xs opacity-70">
                ArtJob {{ slot.candidate.artJobId }} · ArtImage
                {{ slot.candidate.artImageId }}
              </p>
            </div>
          </article>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop">
        <button aria-label="Close review">close</button>
      </form>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { usePromPatrolArtStore } from '~/stores/promPatrolArtStore'
import { identityContextSlots } from '~/utils/cometAcademy/identityContextArt'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'

const props = defineProps<{
  signature: SignaturePowerId
  artEnabled: boolean
}>()
const user = useUserStore()
const art = usePromPatrolArtStore()
const dialog = ref<HTMLDialogElement | null>(null)
const opened = ref(false)
const slots = computed(() => identityContextSlots(props.signature))
const picture = (key: string) =>
  art.identityContextImageFor(key) ??
  slots.value.find((slot) => slot.key === key)?.shipped ??
  null

function openReview() {
  if (!user.isAdmin || !props.artEnabled) return
  dialog.value?.showModal()
  opened.value = true
}

watch(
  [opened, () => props.signature, () => user.isAdmin, () => props.artEnabled],
  ([open, , isAdmin, enabled]) => {
    if (!isAdmin || !enabled) {
      dialog.value?.close()
      opened.value = false
      return
    }
    if (open) void art.loadIdentityContexts(slots.value.map((slot) => slot.key))
  },
)
</script>
