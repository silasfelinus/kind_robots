<template>
  <dialog
    ref="rivalDialog"
    class="rival-dialog"
    aria-label="Rival crew"
    @close="emit('close')"
  >
    <div v-if="rival" class="rival-dialog-body kr-scroll">
      <header>
        <h2>
          {{ name }} · {{ rival.score }} {{ trophies ? 'renown' : 'points' }}
        </h2>
        <button class="btn btn-sm" autofocus @click="rivalDialog?.close()">
          Close
        </button>
      </header>
      <div class="rival-crew">
        <figure v-for="id in rival.crew" :key="id">
          <img
            :src="art('cast:' + id)"
            :alt="CHARACTERS.find((entry) => entry.id === id)?.name ?? id"
          />
          <figcaption>
            {{ CHARACTERS.find((entry) => entry.id === id)?.name ?? id }}
          </figcaption>
        </figure>
      </div>
      <h3>Trophies</h3>
      <div class="rival-trophies">
        <figure
          v-for="(trophy, index) in rival.publicTrophies"
          :key="trophy.id + '-' + index"
        >
          <img :src="art(trophy.artKey)" :alt="trophy.name" />
          <figcaption>{{ trophy.name }} · {{ trophy.renown }}</figcaption>
        </figure>
        <p v-if="!rival.publicTrophies.length">No trophies yet.</p>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { CHARACTERS } from '~/utils/deepheart/roster'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'

const props = defineProps<{
  rival?: {
    id: string
    score: number
    crew: string[]
    publicTrophies: {
      id: string
      name: string
      artKey: string
      renown: number
    }[]
  }
  name: string
  trophies: boolean
}>()
const emit = defineEmits<{ close: [] }>()
const rivalDialog = ref<HTMLDialogElement | null>(null)
watch(
  [() => props.rival, rivalDialog],
  ([rival, dialog]) => {
    if (rival && dialog && !dialog.open) dialog.showModal()
    else if (!rival && dialog?.open) dialog.close()
  },
  { flush: 'post' },
)
</script>

<style scoped>
.rival-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(38rem, 94vw);
  max-height: 85%;
  padding: 0.75rem;
  color: #fff3d6;
  background: #160f1b;
  border: 1px solid #bc9160;
  border-radius: 0.75rem;
}
.rival-dialog::backdrop {
  background: #000b;
}
.rival-dialog-body {
  max-height: 75vh;
  overflow: auto;
}
.rival-dialog-body header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.rival-crew,
.rival-trophies {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 6rem), 1fr));
  gap: 0.4rem;
  margin: 0.4rem 0;
}
.rival-crew img,
.rival-trophies img {
  width: 100%;
  max-height: 9rem;
  object-fit: cover;
  object-position: center 25%;
  border-radius: 0.3rem;
}
.rival-dialog figcaption {
  font-size: 0.75rem;
}
</style>
