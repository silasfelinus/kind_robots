<template>
  <div class="album" data-testid="abode-album">
    <p v-if="!abode.album.length" class="album-empty">
      Take photos in the designer with the camera button (or P, then Space).
      They are kept on this device.
    </p>
    <figure v-for="photo in abode.album" :key="photo.id" class="album-shot">
      <img :src="photo.src" :alt="'Photo of ' + photo.room" />
      <figcaption>
        <span>{{ photo.room }} · {{ when(photo.at) }}</span>
        <a :href="photo.src" :download="fileName(photo)" class="shot-btn"
          >Save</a
        >
        <button
          type="button"
          class="shot-btn is-danger"
          @click="abode.removePhoto(photo.id)"
        >
          Remove
        </button>
      </figcaption>
    </figure>
  </div>
</template>

<script setup lang="ts">
import {
  useBespokeAbodeStore,
  type AbodePhoto,
} from '@/stores/bespokeAbodeStore'

const abode = useBespokeAbodeStore()

function when(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function fileName(photo: AbodePhoto) {
  const slug = photo.room.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return `bespoke-abode-${slug || 'room'}-${photo.id}.jpg`
}
</script>

<style scoped>
.album {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  gap: 0.7rem;
}
.album-empty {
  grid-column: 1 / -1;
  margin: 0;
  font-size: calc(0.8rem * var(--abode-text, 1));
  opacity: 0.75;
}
.album-shot {
  margin: 0;
  border-radius: 1rem;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.album-shot img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}
.album-shot figcaption {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.5rem;
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.album-shot figcaption span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shot-btn {
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
  text-decoration: none;
}
.shot-btn.is-danger {
  background: rgba(255, 74, 92, 0.25);
}
</style>
