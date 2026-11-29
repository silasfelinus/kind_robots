<template>
  <div v-if="abode.room" class="share" data-testid="abode-share-panel">
    <div class="share-preview">
      <abode-stage :room="abode.room" still />
    </div>
    <label class="field">
      <span>Title in the gallery</span>
      <input
        v-model="title"
        maxlength="48"
        :placeholder="abode.room.name"
        data-testid="abode-share-title"
      />
    </label>
    <p class="note">
      Sharing puts a copy of this room in the gallery for other decorators to
      visit and like. Later changes to your room stay private until you share
      again.
    </p>
    <div class="actions">
      <button
        type="button"
        class="send"
        :disabled="busy || !abode.room.items.length"
        data-testid="abode-share-send"
        @click="send"
      >
        {{ busy ? 'Sharing…' : 'Share to the gallery' }}
      </button>
      <span v-if="community.message" class="note" role="status">{{
        community.message
      }}</span>
    </div>
    <div v-if="shared" class="after">
      <span>Shared! </span>
      <button
        type="button"
        class="chip-btn"
        @click="abode.openSheet('gallery')"
      >
        See it in the gallery
      </button>
      <button
        type="button"
        class="chip-btn"
        @click="abode.openSheet('contest')"
      >
        Enter this week's contest
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import { useBespokeAbodeCommunityStore } from '@/stores/bespokeAbodeCommunityStore'

const abode = useBespokeAbodeStore()
const community = useBespokeAbodeCommunityStore()
const title = ref(abode.home?.name ?? '')
const busy = ref(false)
const shared = ref(false)

async function send() {
  if (!abode.room) return
  busy.value = true
  const result = await community.publish(
    title.value || abode.room.name,
    JSON.parse(JSON.stringify(abode.room)),
  )
  busy.value = false
  shared.value = !!result
}
</script>

<style scoped>
.share {
  display: grid;
  gap: 0.7rem;
  max-width: 34rem;
}
.share-preview {
  height: 14rem;
  border-radius: 1rem;
  overflow: hidden;
  background: radial-gradient(circle, #3b2552, #140d1f);
}
.field {
  display: grid;
  gap: 0.25rem;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.field input {
  padding: 0.45rem 0.6rem;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: inherit;
  font-family: Georgia, serif;
  font-size: calc(1rem * var(--abode-text, 1));
}
.note {
  margin: 0;
  font-size: calc(0.75rem * var(--abode-text, 1));
  opacity: 0.75;
}
.actions,
.after {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: calc(0.8rem * var(--abode-text, 1));
}
.send {
  padding: 0.5rem 1.1rem;
  border-radius: 999px;
  background: linear-gradient(135deg, #ff8fc8, #a77bd6);
  color: #1d1028;
  font-weight: 700;
}
.send:disabled {
  opacity: 0.5;
}
.chip-btn {
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: inherit;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
</style>
