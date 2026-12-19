<!-- /components/screenfx/animation-layer.vue -->
<template>
  <Teleport to="body">
    <Transition name="animation-layer-fade">
      <div
        v-if="animationStore.isActive && animationStore.showBackdrop"
        class="animation-preview-backdrop"
        aria-hidden="true"
      />
    </Transition>

    <Transition name="animation-layer-fade">
      <div
        v-if="
          animationStore.isActive &&
          activeComponent &&
          !overrides.imposed.pauseScreenEffects
        "
        class="animation-effect-layer"
        :class="{
          'animation-effect-layer--preview': animationStore.showBackdrop,
          'animation-effect-layer--interactive':
            animationStore.showBackdrop &&
            animationStore.activeEffect?.blocksInput,
        }"
        aria-hidden="true"
      >
        <component
          :is="activeComponent"
          :key="animationStore.activeEffectId"
          class="animation-effect-layer__effect"
        />
      </div>
    </Transition>

    <Transition name="animation-layer-fade">
      <div
        v-if="animationStore.isActive"
        class="animation-status-layer pointer-events-none flex justify-center px-4"
        :class="{
          'animation-status-layer--preview': animationStore.showBackdrop,
        }"
        aria-live="polite"
      >
        <div
          class="kr-text-bold-sm pointer-events-auto flex max-w-full items-center gap-3 rounded-2xl px-4 py-3 text-base-content shadow-xl backdrop-blur-md"
        >
          <span class="kr-loading-primary-sm" />

          <Icon
            :name="animationStore.activeEffect?.icon || 'kind-icon:sparkles'"
            class="kr-icon-5 shrink-0 text-secondary"
          />

          <animation-interact class="pointer-events-auto shrink-0" />

          <span class="min-w-0 truncate">
            {{ animationStore.message || 'Generating art...' }}
          </span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { getAnimationEffectComponent } from '@/components/screenfx/effect-component-registry'
import { useAnimationStore } from '@/stores/animationStore'
import { useGlobalOverrideStore } from '@/stores/globalOverrideStore'

const animationStore = useAnimationStore()
const overrides = useGlobalOverrideStore()

const activeComponent = computed(() => {
  const effectId = animationStore.activeEffectId
  if (!effectId) return null
  return getAnimationEffectComponent(effectId)
})
</script>

<style scoped>
.animation-preview-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9990;
  background:
    radial-gradient(
      circle at 50% 15%,
      color-mix(in srgb, hsl(var(--p)) 10%, transparent),
      transparent 38rem
    ),
    color-mix(in srgb, hsl(var(--b3)) 94%, black 6%);
}

.animation-effect-layer {
  position: fixed;
  inset: 0;
  z-index: 80;
  overflow: hidden;
  pointer-events: none;
  isolation: isolate;
}

.animation-effect-layer--preview {
  z-index: 9991;
}

.animation-effect-layer--interactive {
  pointer-events: auto;
}

.animation-effect-layer__effect {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.animation-status-layer {
  position: fixed;
  inset-inline: 0;
  bottom: 1rem;
  z-index: 90;
}

.animation-status-layer--preview {
  z-index: 9992;
}

.animation-layer-fade-enter-active,
.animation-layer-fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.animation-layer-fade-enter-from,
.animation-layer-fade-leave-to {
  opacity: 0;
  transform: scale(0.985);
}

.animation-layer-fade-enter-to,
.animation-layer-fade-leave-from {
  opacity: 1;
  transform: scale(1);
}
</style>
