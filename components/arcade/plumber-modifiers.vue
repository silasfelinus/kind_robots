<template>
  <section class="plumber-mods" aria-labelledby="plumber-mods-heading">
    <header class="plumber-mods-head">
      <div>
        <p class="plumber-mods-eyebrow">GOLDEN GEAR MODIFIERS</p>
        <h2 id="plumber-mods-heading" class="plumber-mods-title">MODIFIERS</h2>
      </div>
      <p class="plumber-mods-gears">
        <span aria-hidden="true">⚙</span>
        {{ plumber.uniqueGears }} UNIQUE GEARS
      </p>
    </header>
    <p
      class="plumber-mods-status"
      :class="{ 'plumber-mods-status--on': plumber.modsActive }"
      role="status"
      data-mods-status
    >
      <strong>{{ plumber.modsActive ? 'UNRANKED' : 'RANKED' }}</strong>
      <span>
        {{
          plumber.modsActive
            ? plumber.modNames.join(' · ') + ' · saves nothing'
            : 'All modifiers off'
        }}
      </span>
    </p>
    <div class="plumber-mods-grid">
      <button
        v-for="mod in plumber.modifiers"
        :key="mod.key"
        type="button"
        class="plumber-mod"
        :class="{
          'plumber-mod--on': mod.on,
          'plumber-mod--locked': !mod.unlocked,
        }"
        :disabled="!mod.unlocked"
        :aria-pressed="mod.on"
        :data-mod="mod.key"
        @click="plumber.toggleMod(mod.key)"
      >
        <span class="plumber-mod-top">
          <strong>{{ mod.name }}</strong>
          <span class="plumber-mod-state">
            {{ mod.unlocked ? (mod.on ? 'ON' : 'OFF') : 'LOCKED' }}
          </span>
        </span>
        <small>{{ mod.blurb }}</small>
        <span class="plumber-mod-need">
          {{
            mod.unlocked
              ? mod.gears + ' GEARS'
              : mod.gears +
                ' GEARS · ' +
                (mod.gears - plumber.uniqueGears) +
                ' TO GO'
          }}
        </span>
      </button>
    </div>
    <footer class="plumber-mods-foot">
      <button
        type="button"
        class="plumber-mods-button"
        :disabled="!plumber.modsActive"
        data-mods-reset
        @click="plumber.resetMods()"
      >
        RESET
      </button>
      <button
        type="button"
        class="plumber-mods-button plumber-mods-button--accent"
        @click="emit('play')"
      >
        PLAY ▶
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { useSavePlumberStore } from '~/stores/savePlumberStore'

const emit = defineEmits<{ play: [] }>()
const plumber = useSavePlumberStore()
</script>

<style scoped>
.plumber-mods {
  width: min(100%, 52rem);
  display: flex;
  flex-direction: column;
  gap: clamp(0.4rem, 1.2vh, 0.8rem);
  color: #fff8e9;
}
.plumber-mods-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
}
.plumber-mods-eyebrow {
  font-size: clamp(0.6rem, 1.1vw, 0.78rem);
  font-weight: 900;
  letter-spacing: 0.18em;
  color: #fbd090;
}
.plumber-mods-title {
  font-size: clamp(1.5rem, min(4vw, 7vh), 3.4rem);
  font-weight: 1000;
  line-height: 0.95;
  letter-spacing: -0.04em;
  color: #fff5dd;
}
.plumber-mods-gears {
  flex: 0 0 auto;
  padding: 0.3rem 0.6rem;
  border: 1px solid #ffc977;
  border-radius: 0.45rem;
  font-size: clamp(0.65rem, 1vw, 0.85rem);
  font-weight: 900;
  letter-spacing: 0.08em;
  color: #ffdf9c;
}
.plumber-mods-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.7rem;
  border: 1px solid #437c89;
  border-radius: 0.6rem;
  background: #132c3d;
  font-size: clamp(0.72rem, 1vw, 0.9rem);
  color: #c7e0df;
}
.plumber-mods-status strong {
  padding: 0.1rem 0.45rem;
  border-radius: 0.3rem;
  background: #235e68;
  color: #fff8e9;
  letter-spacing: 0.1em;
}
.plumber-mods-status--on {
  border-color: #e98aa3;
}
.plumber-mods-status--on strong {
  background: #7a1c34;
  color: #ffe3ea;
}
.plumber-mods-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(0.4rem, 1vw, 0.75rem);
}
.plumber-mod {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
  padding: clamp(0.5rem, 1.2vw, 0.95rem);
  border: 1px solid #437c89;
  border-radius: 0.75rem;
  background: #132c3d;
  color: inherit;
  text-align: left;
  transition: background-color 0.15s ease;
}
.plumber-mod:hover:not(:disabled),
.plumber-mod:focus-visible {
  background: #1d4152;
}
.plumber-mod--on {
  border: 2px solid #ffd18b;
  background: #2a4a3a;
}
.plumber-mod--locked {
  cursor: not-allowed;
  opacity: 0.62;
}
.plumber-mod-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}
.plumber-mod-top strong {
  font-size: clamp(0.82rem, 1.1vw, 1.05rem);
}
.plumber-mod-state {
  flex: 0 0 auto;
  padding: 0.05rem 0.4rem;
  border: 1px solid currentColor;
  border-radius: 0.3rem;
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.1em;
}
.plumber-mod--on .plumber-mod-state {
  color: #092334;
  background: #ffd18b;
  border-color: #ffd18b;
}
.plumber-mod small {
  font-size: clamp(0.7rem, 0.9vw, 0.85rem);
  line-height: 1.35;
  color: #c7e0df;
}
.plumber-mod-need {
  margin-top: auto;
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: #ffdf9c;
}
.plumber-mods-foot {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
}
.plumber-mods-button {
  min-height: 2.4rem;
  padding: 0.45rem 1rem;
  border: 1px solid #91c8c9;
  border-radius: 0.45rem;
  background: rgba(8, 30, 44, 0.8);
  color: #fdf6df;
  font-size: 0.8rem;
  font-weight: 900;
  letter-spacing: 0.08em;
}
.plumber-mods-button:hover:not(:disabled),
.plumber-mods-button:focus-visible {
  background: #28626e;
}
.plumber-mods-button:disabled {
  opacity: 0.32;
  cursor: not-allowed;
}
.plumber-mods-button--accent {
  color: #092334;
  background: #ffd18b;
  border-color: #fff3d5;
}
.plumber-mods-button--accent:hover:not(:disabled) {
  background: #fff0cb;
  color: #092334;
}
</style>
