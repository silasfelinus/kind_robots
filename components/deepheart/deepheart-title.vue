<template>
  <section class="dh-title" data-testid="dh-title" aria-label="Deepheart title">
    <div class="dh-title-art">
      <PlaybookKitArt
        :art="spec.keyArt"
        tone="primary"
        icon="kind-icon:dungeon"
        class="h-full w-full"
      />
      <div class="dh-title-glow" aria-hidden="true" />
    </div>
    <!--
      Silas, 2026-12-06 PT: Versus first (CPU or friends are chosen on the
      next screen), then Solo Delve, then one Collections link for the
      scrapbook, achievements, quests and the rest. Settings live in the
      header icons, the admin tools only for an administrator, and no stats
      lines under the menu.
    -->
    <div class="dh-title-card">
      <img
        src="/deepheart/title/deepheart-title.webp"
        alt="Deepheart"
        class="dh-title-word"
        width="1200"
        height="271"
      />
      <p class="dh-title-tag pk-prose">{{ spec.tagline }}</p>
      <nav class="dh-title-menu" aria-label="Deepheart">
        <button
          type="button"
          class="dh-menu-btn dh-menu-main"
          data-testid="dh-versus"
          @click="emit('mode', 'versus')"
        >
          Versus
          <small>CPU rivals or friends</small>
        </button>
        <button
          type="button"
          class="dh-menu-btn"
          data-testid="dh-solo-delve"
          @click="emit('mode', 'solo')"
        >
          Solo Delve
          <small>You against the dungeon</small>
        </button>
        <button
          type="button"
          class="dh-menu-btn"
          data-testid="dh-collections"
          @click="dh.screen = 'collections'"
        >
          Collections
          <small>Scrapbook, achievements, quests</small>
        </button>
        <button
          v-if="user.isAdmin"
          type="button"
          class="dh-menu-admin"
          data-testid="dh-admin"
          @click="dh.screen = 'admin'"
        >
          <Icon name="kind-icon:settings" class="size-4" />
          Admin
        </button>
      </nav>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useDeepheartStore } from '~/stores/deepheartStore'
import { useUserStore } from '~/stores/userStore'
import { DEEPHEART as spec } from '~/utils/playbookKit/games/deepheart'

const emit = defineEmits<{ mode: [mode: 'solo' | 'versus'] }>()
const dh = useDeepheartStore()
const user = useUserStore()
</script>

<style scoped>
.dh-title {
  position: relative;
  display: grid;
  height: 100%;
  min-height: 0;
  overflow: clip;
  border-radius: var(--radius-box);
}
.dh-title-art {
  grid-area: 1 / 1;
  position: relative;
  min-height: 0;
}
.dh-title-glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      60% 50% at 50% 85%,
      color-mix(in oklch, var(--color-secondary) 35%, transparent),
      transparent 70%
    ),
    linear-gradient(
      180deg,
      transparent 30%,
      color-mix(in oklch, var(--color-base-200) 92%, transparent) 85%
    );
}
.dh-title-card {
  grid-area: 1 / 1;
  z-index: 1;
  align-self: end;
  display: grid;
  justify-items: center;
  gap: 0.85rem;
  padding: 1.25rem 1rem 1.75rem;
  text-align: center;
}
.dh-title-word {
  width: min(88%, 40rem);
  height: auto;
  filter: drop-shadow(0 4px 10px rgb(0 0 0 / 0.6));
}
.dh-title-tag {
  max-width: 36rem;
  opacity: 0.9;
}
.dh-title-menu {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 0.75rem;
  max-width: 48rem;
}
.dh-menu-btn {
  display: grid;
  min-width: 11rem;
  padding: 0.7rem 1.5rem 0.6rem;
  border: 1px solid #c99a5a;
  border-radius: 1rem;
  background: linear-gradient(#3a2620e6, #1d1214f2);
  color: #ffe6b0;
  font-family: var(--pf-display, ui-serif, Georgia, serif);
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  box-shadow:
    inset 0 1px 0 #ffffff1f,
    0 6px 18px -8px #000;
  transition:
    transform 0.12s ease,
    border-color 0.12s ease,
    box-shadow 0.12s ease;
}
.dh-menu-btn small {
  font-family: var(--pk-font, ui-serif, Georgia, serif);
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  text-transform: none;
  opacity: 0.75;
}
.dh-menu-main {
  border-color: #ffd27a;
  background: linear-gradient(#f6a43a, #b9461c);
  color: #2a1208;
  box-shadow:
    0 0 26px -6px #f08a3a,
    0 6px 18px -8px #000;
}
.dh-menu-btn:hover,
.dh-menu-btn:focus-visible {
  transform: translateY(-2px);
  border-color: #ffe09a;
  outline: none;
}
.dh-menu-admin {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.9rem;
  border: 1px dashed #c99a5a99;
  border-radius: 999px;
  color: #ffe6b0;
  font-size: 0.8rem;
  opacity: 0.8;
}
.dh-menu-admin:hover {
  opacity: 1;
}
</style>
