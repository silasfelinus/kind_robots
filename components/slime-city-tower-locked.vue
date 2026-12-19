<!-- /components/slime-city-tower-locked.vue -->
<!--
  Silas, 2026-12-18 PT: "Tower mode should be unlocked after 10 vs games."
  Until then the Tower's stage shows the gate and how far along the player is.
-->
<template>
  <section
    class="sc-stage stl"
    aria-labelledby="slime-tower-locked-title"
    data-testid="slime-alliance-tower"
    data-locked
  >
    <SlimeCityArtwork
      class="stl-poster"
      :image-id="TOWER_MAP_ART"
      :fallback-image-id="slimeArtId('districts', 'crown')"
      alt="The Grand Pit tower, its gate chained shut"
      fallback="♜"
    />
    <div class="stl-shade" aria-hidden="true"></div>
    <div class="stl-gate">
      <span class="stl-lock" aria-hidden="true">🔒</span>
      <small>THE GRAND PIT</small>
      <h2 id="slime-tower-locked-title">THE TOWER IS CHAINED</h2>
      <p data-testid="slime-tower-locked-note">
        Play {{ lab.towerGamesLeft }} more VS
        {{ lab.towerGamesLeft === 1 ? 'game' : 'games' }} to open it. Win or
        lose, against the computer or a player.
      </p>
      <ol
        class="stl-pips"
        :aria-label="played + ' of ' + TOWER_UNLOCK_GAMES + ' VS games played'"
      >
        <li
          v-for="n in TOWER_UNLOCK_GAMES"
          :key="n"
          :class="{ done: n <= played }"
        ></li>
      </ol>
      <button
        type="button"
        class="stl-go"
        data-testid="slime-tower-locked-vs"
        @click="lab.showVs()"
      >
        PLAY VS ›
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { TOWER_UNLOCK_GAMES, useSlimeCityStore } from '~/stores/slimeCity'
import { slimeArtId } from '~/utils/slimeCity/artManifest'
import { TOWER_MAP_ART } from '~/utils/slimeCity/towerArt'

const lab = useSlimeCityStore()
const played = computed(() => TOWER_UNLOCK_GAMES - lab.towerGamesLeft)
</script>

<style scoped>
.stl {
  position: relative;
  display: grid;
  place-items: center;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: #fff6e0;
}
.stl-poster {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  filter: saturate(0.55) brightness(0.6);
}
.stl-shade {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 45%, #0a0f1680 0%, #05080ce6 75%);
}
.stl-gate {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  width: min(26rem, calc(100% - 1.5rem));
  padding: 1.1rem 1rem 1.2rem;
  border: 2px solid #f7c968;
  border-radius: 1.1rem;
  background: #10161fe6;
  text-align: center;
  box-shadow: 0 14px 40px #000c;
}
.stl-lock {
  font-size: 2.6rem;
  line-height: 1;
}
.stl-gate small {
  color: #f7c968;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.16em;
}
.stl-gate h2 {
  font-size: clamp(1.3rem, 5.5vw, 1.9rem);
  font-weight: 900;
  font-style: italic;
  line-height: 1.05;
}
.stl-gate p {
  font-size: 1rem;
  line-height: 1.35;
  text-wrap: balance;
}
.stl-pips {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 0.3rem;
  width: 100%;
  margin: 0.2rem 0;
  padding: 0;
  list-style: none;
}
.stl-pips li {
  height: 0.7rem;
  border: 1px solid #f7c96899;
  border-radius: 0.3rem;
  background: #ffffff14;
}
.stl-pips li.done {
  border-color: #b9f151;
  background: #b9f151;
  box-shadow: 0 0 8px #b9f15199;
}
.stl-go {
  min-height: 3rem;
  padding: 0.5rem 1.6rem;
  border: 2px solid #10161f;
  border-radius: 0.9rem;
  background: #b9f151;
  color: #10161f;
  font: inherit;
  font-size: 1.05rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  box-shadow: 0 0 0 2px #b9f151;
  cursor: pointer;
}
.stl-go:focus-visible {
  outline: 3px solid #fff6e0;
  outline-offset: 2px;
}
</style>
