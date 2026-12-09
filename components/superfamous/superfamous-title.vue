<template>
  <section
    class="sf-launcher relative isolate h-full min-h-0 w-full overflow-hidden"
    data-testid="superfamous-title"
    aria-label="Superfamous game launcher"
  >
    <shell-console-theme theme="superfamous" />
    <img
      :src="splashArt"
      alt=""
      class="sf-launcher-art pointer-events-none absolute inset-0 size-full object-cover"
      fetchpriority="high"
    />
    <div class="sf-launcher-shade pointer-events-none absolute inset-0" />

    <NuxtLink
      v-if="userStore.isAdmin"
      to="/admin/superfamous"
      class="sf-launcher-admin absolute top-2 right-2 z-10"
      data-testid="superfamous-admin-link"
      aria-label="Admin NPC deck console"
      title="Admin NPC deck console"
    >
      <Icon name="kind-icon:lock" class="size-4" />
      <span>Admin</span>
    </NuxtLink>

    <div class="sf-launcher-menu relative z-0">
      <div class="sf-launcher-brand">
        <h1>Superfamous</h1>
        <p>With great power comes great publicity.</p>
      </div>

      <nav class="sf-launcher-actions" aria-label="Game menu">
        <button
          type="button"
          class="sf-launcher-primary"
          data-testid="superfamous-open-versus"
          @click="store.open('versus')"
        >
          <Icon name="kind-icon:swords" class="size-7 shrink-0" />
          <span>Versus</span>
        </button>
        <div class="sf-launcher-secondary">
          <button
            type="button"
            data-testid="superfamous-open-legacy"
            @click="store.open('legacy')"
          >
            <Icon name="kind-icon:map" class="size-5 shrink-0" />
            <span>Legacy</span>
          </button>
          <button
            type="button"
            data-testid="superfamous-open-settings"
            @click="store.open('settings')"
          >
            <Icon name="kind-icon:gear" class="size-5 shrink-0" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            data-testid="superfamous-open-quests"
            @click="store.open('quests')"
          >
            <Icon name="kind-icon:calendar" class="size-5 shrink-0" />
            <span>Quests</span>
          </button>
          <button
            type="button"
            data-testid="superfamous-open-achievements"
            @click="store.open('achievements')"
          >
            <Icon name="kind-icon:trophy" class="size-5 shrink-0" />
            <span>Achievements</span>
          </button>
          <button
            type="button"
            data-testid="superfamous-open-scrapbook"
            @click="store.open('scrapbook')"
          >
            <Icon name="kind-icon:book" class="size-5 shrink-0" />
            <span>Scrapbook</span>
          </button>
        </div>
      </nav>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useUserStore } from '~/stores/userStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { SF_INTERIM_CARD_ART } from '~/utils/superfamous/art'

const store = useSuperfamousStore()
const userStore = useUserStore()
const artStore = useSuperfamousArtStore()
const splashArt = computed(
  () =>
    artStore.src('splash-plain') ??
    artStore.src('splash') ??
    SF_INTERIM_CARD_ART,
)
</script>

<style scoped>
.sf-launcher {
  container-type: size;
  background: #170f27;
  color: #fff4df;
  font-family: 'Avenir Next', 'Segoe UI', system-ui, sans-serif;
}
.sf-launcher-art {
  object-position: 50% 42%;
}
.sf-launcher-shade {
  background: linear-gradient(
    0deg,
    rgb(15 8 27 / 0.96),
    rgb(15 8 27 / 0.78) 18%,
    rgb(15 8 27 / 0.18) 48%,
    transparent 74%
  );
}
.sf-launcher-menu {
  display: flex;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: clamp(0.3rem, 1.6cqh, 1rem);
  padding: clamp(0.5rem, 2cqh, 1.5rem) 0.75rem;
}
.sf-launcher-brand {
  text-align: center;
  text-shadow: 0 2px 8px #10091c;
}
.sf-launcher-brand h1 {
  color: #ffe5a5;
  font-family: Impact, 'Arial Narrow', system-ui, sans-serif;
  font-size: clamp(1.65rem, min(10cqw, 11cqh), 5.5rem);
  font-weight: 900;
  letter-spacing: 0.04em;
  line-height: 1;
  text-transform: uppercase;
}
.sf-launcher-brand p {
  margin-top: 0.2rem;
  font-size: clamp(0.7rem, 2.1cqh, 1rem);
  font-style: italic;
  font-weight: 600;
}
.sf-launcher-actions {
  display: grid;
  width: min(100%, 31rem);
  gap: clamp(0.35rem, 1cqh, 0.75rem);
}
.sf-launcher-actions button,
.sf-launcher-admin {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  border: 1px solid #d7af60;
  border-radius: 0.45rem;
  background: #221831;
  color: #fff4df;
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.45);
  font-weight: 800;
  text-align: center;
  text-decoration: none;
}
.sf-launcher-actions button {
  min-height: 44px;
  padding: 0.45rem 0.55rem;
}
.sf-launcher-actions .sf-launcher-primary {
  min-height: clamp(44px, 9cqh, 76px);
  border: 2px solid #ffe5a5;
  background: linear-gradient(180deg, #b74842, #67182f);
  font-size: clamp(1.15rem, 3.8cqh, 2.4rem);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.sf-launcher-secondary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  font-size: clamp(0.78rem, 2.4cqw, 1rem);
}
.sf-launcher-admin {
  min-height: 36px;
  padding: 0.35rem 0.55rem;
  font-size: 0.75rem;
}
.sf-launcher-actions button:hover,
.sf-launcher-admin:hover {
  border-color: #fff4df;
  background: #543051;
}
.sf-launcher-actions button:focus-visible,
.sf-launcher-admin:focus-visible {
  outline: 3px solid #fff4df;
  outline-offset: 2px;
}
@container (max-height: 245px) and (min-width: 480px) {
  .sf-launcher-menu {
    gap: 0.4rem;
  }
  .sf-launcher-actions {
    width: min(100%, 45rem);
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
  }
  .sf-launcher-secondary {
    gap: 0.35rem;
  }
}
</style>
