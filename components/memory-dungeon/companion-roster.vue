<template>
  <div class="md-roster" role="group" aria-label="Companions">
    <button
      type="button"
      class="md-ally md-ally--alone"
      :aria-pressed="active === null"
      :disabled="disabled"
      data-testid="memory-companion-alone"
      @click="$emit('select', null)"
    >
      <span class="md-ally-portrait md-ally-portrait--empty" aria-hidden="true">
        <img src="/memory-dungeon/icons/compass.webp" alt="" @error="hide" />
      </span>
      <span class="md-ally-name">Travel alone</span>
      <span class="md-ally-perk">No ally, no shared glory</span>
    </button>
    <button
      v-for="ally in allies"
      :key="ally.id"
      type="button"
      class="md-ally"
      :class="{ 'md-ally--on': active === ally.id }"
      :aria-pressed="active === ally.id"
      :disabled="disabled"
      :data-testid="`memory-companion-${ally.id}`"
      @click="$emit('select', ally.id)"
    >
      <span class="md-ally-portrait">
        <img
          :src="`/memory-dungeon/companions/${ally.id}.webp`"
          :alt="ally.name"
          @error="hide"
        />
        <span class="md-ally-level" :aria-label="`Level ${levelOf(ally.id)}`">
          {{ levelOf(ally.id) }}
        </span>
      </span>
      <span class="md-ally-name">{{ ally.name }}</span>
      <span
        class="md-ally-xp"
        role="meter"
        :aria-label="`${ally.name} experience`"
        aria-valuemin="0"
        :aria-valuemax="progress(ally.id).span"
        :aria-valuenow="progress(ally.id).into"
      >
        <span :style="{ width: `${progress(ally.id).pct}%` }"></span>
      </span>
      <span class="md-ally-perk">{{ perkLine(ally.id) }}</span>
      <span class="md-ally-bond"
        >Trust {{ ally.trust }} · Debt {{ ally.debt }}</span
      >
    </button>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import type { CompanionId } from '~/utils/memoryDungeon/party'
import { useMemoryProfileStore } from '~/stores/memoryProfileStore'
import {
  COMPANION_MAX_LEVEL,
  COMPANION_PERKS,
  companionXpToNext,
} from '~/utils/memoryDungeon/profile'

/** Companions with painted portraits and levels (Silas, 2026-12-08 PT: "yes"). */
defineProps<{
  allies: readonly {
    id: CompanionId
    name: string
    trust: number
    debt: number
  }[]
  active: CompanionId | null
  disabled?: boolean
}>()
defineEmits<{ select: [id: CompanionId | null] }>()
const profile = useMemoryProfileStore()

function levelOf(id: CompanionId): number {
  return profile.levelFor(id)
}

function progress(id: CompanionId) {
  const next = companionXpToNext(profile.xpFor(id))
  if (!next) return { into: 1, span: 1, pct: 100 }
  return { ...next, pct: Math.round((next.into / next.span) * 100) }
}

function perkLine(id: CompanionId): string {
  const level = levelOf(id)
  if (level >= COMPANION_MAX_LEVEL)
    return `Max level: ${COMPANION_PERKS[COMPANION_MAX_LEVEL]}`
  return `Next: ${COMPANION_PERKS[level + 1]}`
}

function hide(event: Event): void {
  ;(event.target as HTMLImageElement).style.visibility = 'hidden'
}

onMounted(() => profile.hydrate())
</script>

<style scoped>
.md-roster {
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
  gap: 0.6rem;
}

.md-ally {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  padding: 0.55rem 0.4rem 0.6rem;
  border: 2px solid rgba(201, 165, 105, 0.45);
  border-radius: 0.9rem;
  background: radial-gradient(circle at 50% 20%, #2a3430, #12191a 70%);
  color: #fff1d2;
  text-align: center;
  transition:
    transform 160ms ease,
    border-color 160ms ease;
}

.md-ally:hover:not(:disabled),
.md-ally:focus-visible {
  transform: translateY(-2px);
  border-color: #f1d699;
}

.md-ally[aria-pressed='true'] {
  border-color: #f3d48d;
  box-shadow: 0 0 20px rgba(255, 196, 102, 0.4);
}

.md-ally:disabled {
  opacity: 0.55;
}

.md-ally-portrait {
  position: relative;
  width: 4.6rem;
  height: 4.6rem;
  border: 2px solid #c9a569;
  border-radius: 999px;
  background: #0b1013;
  box-shadow: inset 0 0 12px rgba(0, 0, 0, 0.8);
}

.md-ally-portrait img {
  width: 100%;
  height: 100%;
  border-radius: 999px;
  object-fit: cover;
}

.md-ally-portrait--empty img {
  opacity: 0.85;
}

.md-ally-level {
  position: absolute;
  right: -0.35rem;
  bottom: -0.25rem;
  display: grid;
  place-items: center;
  min-width: 1.6rem;
  height: 1.6rem;
  padding: 0 0.3rem;
  border: 1px solid #fde7b1;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #fbe2a4, #b67a2e);
  font-family: Georgia, serif;
  font-size: 0.85rem;
  font-weight: 900;
  color: #24180a;
}

.md-ally-name {
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  font-weight: 900;
  line-height: 1.1;
}

.md-ally-xp {
  display: block;
  width: 80%;
  height: 0.35rem;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 241, 210, 0.15);
}

.md-ally-xp span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #c48c3e, #f3d48d);
}

.md-ally-perk {
  font-size: 0.7rem;
  line-height: 1.2;
  color: #e9d6ae;
}

.md-ally-bond {
  font-size: 0.65rem;
  color: #b9a47a;
}
</style>
