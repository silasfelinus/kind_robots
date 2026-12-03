<!--
  FACTION LOCKS. Silas, 2026-12-03 PT: "We start with only the catgirls
  unlocked. Each time they win a game they unlock a new faction." The six
  crews in unlock order: open ones filter the binder to their cards, locked
  ones stay visible with how many wins they still need.
-->
<template>
  <section
    class="sfl"
    aria-label="Crews you have unlocked"
    data-testid="slime-faction-locks"
  >
    <header class="sfl-head">
      <b>CREWS · {{ open }}/{{ lab.teams.length }} UNLOCKED</b>
      <small v-if="lab.nextUnlockTeam"
        >NEXT WIN OPENS {{ teamName(lab.nextUnlockTeam) }}</small
      >
    </header>
    <div class="sfl-row">
      <button
        v-for="team in ordered"
        :key="team.id"
        type="button"
        class="sfl-crew"
        :class="{
          'is-locked': lab.factionLocked(team.id),
          'is-next': lab.nextUnlockTeam === team.id,
        }"
        :aria-pressed="focus === team.id"
        :aria-disabled="lab.factionLocked(team.id) || undefined"
        :title="
          lab.factionLocked(team.id)
            ? team.name + ' is locked. ' + lab.factionHint(team.id) + '.'
            : 'Show ' + team.name + ' cards'
        "
        :data-testid="'slime-faction-lock-' + team.id"
        @click="show(team.id)"
      >
        <SlimeCityArtwork
          :image-id="slimeArtId('crews', team.id)"
          alt=""
          :fallback="team.insignia"
          compact
        />
        <span class="sfl-name">{{ team.name }}</span>
        <small v-if="lab.factionLocked(team.id)" class="sfl-badge"
          >🔒 WIN {{ lab.factionWinsToGo(team.id) }}</small
        >
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { slimeArtId } from '~/utils/slimeCity/artManifest'
import {
  FACTION_UNLOCK_ORDER,
  STARTING_FACTION,
} from '~/utils/slimeCity/factionUnlocks'
import type { TeamId } from '~/utils/slimeCity/prototypes'

const lab = useSlimeCityStore()
const ordered = computed(() =>
  [STARTING_FACTION, ...FACTION_UNLOCK_ORDER].map((id) =>
    lab.teams.find((team) => team.id === id)!,
  ),
)
const open = computed(
  () => lab.teams.filter((team) => !lab.factionLocked(team.id)).length,
)
const focus = computed(() => lab.binderTeam ?? lab.activeTeam)
function teamName(id: TeamId): string {
  return lab.teams.find((team) => team.id === id)?.name ?? id
}
function show(id: TeamId): void {
  if (lab.factionLocked(id)) return
  lab.binderTeam = id
}
</script>

<style scoped>
.sfl {
  display: grid;
  gap: 0.35rem;
  padding: 0.45rem;
  border: 1px solid #ffd56b55;
  border-radius: 0.8rem;
  background: linear-gradient(135deg, #2a1f0b88, transparent 60%), #0c1318;
}
.sfl-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  font-size: 0.68rem;
  letter-spacing: 0.1em;
}
.sfl-head b {
  color: #ffd56b;
}
.sfl-head small {
  color: #c9d8d2;
  font-weight: 800;
}
.sfl-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.35rem;
}
.sfl-crew {
  position: relative;
  display: grid;
  gap: 0.15rem;
  min-width: 0;
  padding: 0.2rem;
  border: 2px solid #4d6a5f;
  border-radius: 0.55rem;
  background: #132227;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.sfl-crew[aria-pressed='true'] {
  border-color: #c5ff59;
}
.sfl-crew :deep(.slime-art) {
  width: 100%;
  height: clamp(1.8rem, 6vh, 3.4rem);
  overflow: hidden;
  border-radius: 0.35rem;
}
.sfl-crew :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.sfl-name {
  overflow: hidden;
  font-size: clamp(0.5rem, 1.1vw, 0.68rem);
  font-weight: 900;
  line-height: 1.1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sfl-crew.is-locked {
  border-style: dashed;
  cursor: not-allowed;
}
.sfl-crew.is-locked :deep(.slime-art) {
  filter: grayscale(0.9) brightness(0.5);
}
.sfl-crew.is-locked .sfl-name {
  color: #8fa29b;
}
.sfl-crew.is-next {
  border-color: #ffd56b;
}
.sfl-badge {
  position: absolute;
  top: 0.3rem;
  left: 50%;
  transform: translateX(-50%);
  padding: 0 0.3rem;
  border-radius: 0.3rem;
  background: #050a0cdd;
  color: #ffd56b;
  font-size: clamp(0.48rem, 1vw, 0.62rem);
  font-weight: 950;
  white-space: nowrap;
}
</style>
