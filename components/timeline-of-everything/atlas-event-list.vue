<template>
  <ul class="atlas-cards">
    <li v-for="event in events" :key="event.id">
      <button type="button" @click="emit('open', event.id)">
        <span class="atlas-thumb">
          <atlas-picture
            v-if="event.image"
            :src="event.thumb ?? event.image"
            alt=""
          />
          <Icon
            v-else
            :name="layerFor(event.layer)?.icon ?? ''"
            class="m-auto size-8"
          />
          <atlas-stamp v-if="event.fake" class="atlas-thumb-stamp" />
        </span>
        <strong>{{ event.title }}</strong>
        <small>{{ event.when }}</small>
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { AtlasEvent } from '~/utils/timelineOfEverything/events'
import { layerFor } from '~/utils/timelineOfEverything/fakeNews'

defineProps<{ events: AtlasEvent[] }>()
const emit = defineEmits<{ open: [id: string] }>()
</script>

<style scoped>
.atlas-cards {
  display: grid;
  gap: 0.6rem;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
}
button {
  display: grid;
  width: 100%;
  gap: 0.15rem;
  text-align: left;
}
.atlas-thumb {
  position: relative;
  display: block;
  overflow: hidden;
  aspect-ratio: 3 / 2;
  margin-bottom: 0.2rem;
  border-radius: 0.7rem;
  background: #d8c79c;
  color: #2a1c14;
}
.atlas-thumb-stamp {
  position: absolute;
  bottom: 0.45rem;
  left: 0.4rem;
  font-size: 0.625rem;
}
strong {
  font-size: 0.875rem;
  line-height: 1.25;
}
small {
  font-size: 0.75rem;
  opacity: 0.8;
}
button:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
