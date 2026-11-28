<template>
  <span class="sc-meat-icon" aria-hidden="true">
    <img
      v-if="record?.status === 'loaded' && record.src"
      :src="record.src"
      alt=""
      draggable="false"
    />
  </span>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useSlimeCityArtStore } from '~/stores/slimeCityArt'
import { useUserStore } from '~/stores/userStore'
import { slimeArtId } from '~/utils/slimeCity/artManifest'

const art = useSlimeCityArtStore()
const user = useUserStore()
const meatId = slimeArtId('rewards', 'meat')
const record = computed(() => (meatId ? art.images[meatId] : null))

watch(
  () => user.token,
  () => void art.ensure(meatId),
  { immediate: true },
)
</script>

<style scoped>
.sc-meat-icon {
  display: inline-block;
  flex: none;
  width: 1.25em;
  height: 1.25em;
  border-radius: 28%;
  overflow: hidden;
  background: radial-gradient(circle at 40% 40%, #ff5a5a, #9b1022 70%);
  box-shadow: inset 0 0 0 2px #00000055;
}
.sc-meat-icon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.18);
}
</style>
