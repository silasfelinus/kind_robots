<template>
  <main class="kr-surface plumber-page">
    <div
      class="plumber-console"
      aria-label="Save the Plumber handheld game menu"
    >
      <header-page-bar compact>
        <div class="plumber-bar" title="Kind Robots ◆ Adventure System">
          <span class="plumber-progress" aria-live="polite">
            {{
              plumber.chosen ? 'SAVE ' + plumber.percent + '%' : 'NEW ADVENTURE'
            }}
          </span>
          <span class="plumber-progress" aria-live="polite">
            {{
              arcade.plumberCloudStatus === 'conflict'
                ? 'SAVE CONFLICT: OPEN SETTINGS'
                : arcade.plumberCloudStatus === 'synced'
                  ? 'ACCOUNT SYNCED'
                  : arcade.plumberCloudStatus === 'checking' ||
                      arcade.plumberCloudStatus === 'saving'
                    ? 'SYNCING'
                    : 'DEVICE SAVE'
            }}
          </span>
          <span
            v-if="plumber.modsActive"
            class="plumber-progress plumber-unranked"
            data-unranked
          >
            MODS ON · UNRANKED
          </span>
        </div>
      </header-page-bar>
      <page-help label="Save the Plumber controls" @open="go('guide')" />

      <div
        ref="viewport"
        class="plumber-viewport kr-scroll"
        tabindex="-1"
        @keydown="onScreenKey"
      >
        <div
          v-if="
            screen !== 'play' &&
            screen !== 'maker' &&
            screen !== 'guide' &&
            screen !== 'achievements' &&
            screen !== 'quests'
          "
          class="plumber-motion"
          :class="{
            'plumber-motion--title': clipRoot === PLUMBER_TITLE_PERFORMANCE,
            'plumber-motion--downstream': plumber.downstream,
          }"
          aria-hidden="true"
        >
          <img
            :src="poster"
            alt=""
            decoding="async"
            class="plumber-motion-image"
          />
          <video
            v-if="!reducedMotion && !arcade.stillCamera"
            :key="clipRoot"
            autoplay
            loop
            muted
            playsinline
            preload="metadata"
            class="plumber-motion-video"
            :poster="poster"
            :class="{ 'opacity-0': playingClip !== clipRoot }"
            @loadstart="playingClip = null"
            @playing="playingClip = clipRoot"
            @error="playingClip = null"
          >
            <source :src="clipRoot + '.webm'" type="video/webm" />
            <source :src="clipRoot + '.mp4'" type="video/mp4" />
          </video>
        </div>

        <Transition name="plumber-screen" mode="out-in">
          <section
            v-if="screen === 'title'"
            key="title"
            class="plumber-view plumber-title-view"
            aria-labelledby="plumber-name"
          >
            <div class="plumber-title-content">
              <p class="plumber-eyebrow">THE RIVERS ARE RUNNING UPHILL</p>
              <h2 id="plumber-name" class="plumber-logo">
                <span>SAVE THE</span>
                <strong>PLUMBER!</strong>
              </h2>
              <p class="plumber-tagline">
                Eight worlds. One fearless heroine. A missing boyfriend. A very
                badly behaved waterworks corporation.
              </p>
              <nav class="plumber-main-menu" aria-label="Game menu">
                <button
                  v-if="hasSavedFile"
                  type="button"
                  class="plumber-option plumber-option--primary"
                  @click="launchPlumber('continue')"
                >
                  <span class="plumber-option-icon">▶</span>
                  CONTINUE
                  <span class="plumber-option-arrow" aria-hidden="true">›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  :class="{ 'plumber-option--primary': !hasSavedFile }"
                  :disabled="!hasEmptyFile"
                  @click="launchPlumber('new')"
                >
                  NEW GAME <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('play')"
                >
                  FILES / ENDLESS <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  data-open-trials
                  @click="go('trials')"
                >
                  <span class="plumber-option-icon">⏱</span>
                  TIME TRIALS <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  data-open-mods
                  @click="go('mods')"
                >
                  MODIFIERS
                  <span>{{
                    plumber.modsActive
                      ? plumber.modNames.length + ' ON · UNRANKED ›'
                      : '⚙ ' + plumber.uniqueGears + ' ›'
                  }}</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('maker')"
                >
                  <span class="plumber-option-icon">▦</span>
                  LEVEL MAKER <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('story')"
                >
                  THE STORY <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('worlds')"
                >
                  WORLD SCRAPBOOK <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('achievements')"
                >
                  ACHIEVEMENTS <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('quests')"
                >
                  QUESTS <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('crew')"
                >
                  THE HEROINES <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('guide')"
                >
                  CONTROLS <span>›</span>
                </button>
                <button
                  type="button"
                  class="plumber-option"
                  @click="go('settings')"
                >
                  SETTINGS <span>›</span>
                </button>
              </nav>
            </div>
            <span class="plumber-title-count"
              >08 WORLDS · 32 STAGES · 08 BOSSES</span
            >
          </section>

          <section
            v-else-if="screen === 'story'"
            key="story"
            class="plumber-view plumber-story-view"
            aria-labelledby="story-heading"
          >
            <div class="plumber-story-panel">
              <p class="plumber-eyebrow">
                PROLOGUE / {{ storyIndex + 1 }} OF {{ storySlides.length }}
              </p>
              <h2 id="story-heading" class="plumber-section-title">
                {{ storySlides[storyIndex]!.title }}
              </h2>
              <p class="plumber-story-copy">
                {{ storySlides[storyIndex]!.description }}
              </p>
              <div class="plumber-inline-controls">
                <button
                  type="button"
                  class="plumber-control"
                  :disabled="storyIndex === 0"
                  @click="stepStory(-1)"
                >
                  ‹ PREVIOUS
                </button>
                <button
                  type="button"
                  class="plumber-control plumber-control--accent"
                  @click="
                    storyIndex === storySlides.length - 1
                      ? go('play')
                      : stepStory(1)
                  "
                >
                  {{
                    storyIndex === storySlides.length - 1 ? 'PLAY ▶' : 'NEXT ›'
                  }}
                </button>
              </div>
              <div class="plumber-progress-dots" aria-hidden="true">
                <span
                  v-for="(_, index) in storySlides"
                  :key="index"
                  :class="{ active: storyIndex === index }"
                />
              </div>
            </div>
            <p class="plumber-scene-mark">CHAPTER ZERO · THE GREAT UPHILL</p>
          </section>

          <section
            v-else-if="screen === 'worlds'"
            key="worlds"
            class="plumber-view plumber-world-view"
            aria-labelledby="world-heading"
          >
            <nav class="plumber-album-nav" aria-label="Scrapbook sections">
              <button
                v-for="section in scrapbookSections"
                :key="section.id"
                type="button"
                class="plumber-control"
                :class="{
                  'plumber-control--accent': scrapbookView === section.id,
                }"
                :aria-pressed="scrapbookView === section.id"
                @click="scrapbookView = section.id"
              >
                {{ section.label }}
              </button>
            </nav>
            <div v-if="scrapbookView === 'worlds'" class="plumber-world-panel">
              <p class="plumber-eyebrow">
                SCRAPBOOK · WORLD {{ currentWorld.id }} / 08
              </p>
              <h2 id="world-heading" class="plumber-section-title">
                {{ currentWorld.name }}
              </h2>
              <p class="plumber-world-tag">{{ currentWorld.tagline }}</p>
              <p class="plumber-world-mechanic">{{ currentWorld.mechanic }}</p>
              <p class="plumber-world-tag" aria-live="polite">
                {{ worldClearedCount }} /
                {{ currentWorld.stages.length }} stages cleared ·
                {{ worldGearCount }} / {{ currentWorld.stages.length }} Golden
                Gears
              </p>
              <div class="plumber-stage-grid" aria-label="World stages">
                <button
                  v-for="stage in currentWorld.stages"
                  :key="stage.code"
                  type="button"
                  class="plumber-stage-tile"
                  :aria-label="'Time trial of ' + stage.name"
                  @click="openTrial(stage.code)"
                >
                  <small>{{ stage.code }} · {{ stage.beat }}</small>
                  <strong>{{ stage.name }}</strong>
                  <small>{{ stageStatus(stage.code) }}</small>
                  <small>⏱ {{ stageBest(stage.code) }}</small>
                </button>
              </div>
              <div class="plumber-world-nav">
                <button
                  type="button"
                  class="plumber-control"
                  aria-label="Previous world"
                  @click="stepWorld(-1)"
                >
                  ‹
                </button>
                <span>{{ currentWorld.boss.name }} · BOSS</span>
                <button
                  type="button"
                  class="plumber-control"
                  aria-label="Next world"
                  @click="stepWorld(1)"
                >
                  ›
                </button>
              </div>
              <button
                type="button"
                class="plumber-control plumber-control--accent plumber-enter-world"
                @click="go('play')"
              >
                ENTER GAME ▶
              </button>
            </div>
            <PlumberCollection
              v-else
              :view="albumView"
              :album="plumber.album"
              :slots="plumber.file.slots"
            />
          </section>

          <section
            v-else-if="screen === 'crew'"
            key="crew"
            class="plumber-view plumber-crew-view"
            aria-labelledby="crew-heading"
          >
            <div class="plumber-crew-portrait" aria-hidden="true">
              <PlumberHeroineFace
                :heroine="heroine"
                class="plumber-crew-face"
              />
            </div>
            <div class="plumber-crew-panel">
              <p class="plumber-eyebrow">PLAYER CHARACTER</p>
              <h2 id="crew-heading" class="plumber-section-title">
                {{ heroine.name }}
              </h2>
              <p class="plumber-world-tag">
                {{
                  plumber.chosen
                    ? 'Your current heroine'
                    : 'Your adventure begins with a heroine select'
                }}
              </p>
              <p class="plumber-crew-copy">
                Eight heroines, each with a different special ability. Pick your
                fighter inside the game. Saved progress follows the heroine you
                chose.
              </p>
              <div class="plumber-crew-info">
                <span>CAST</span><strong>8 PLAYABLE HEROINES</strong>
                <span>STORY</span><strong>RESCUE TEO</strong>
                <span>PROGRESS</span
                ><strong>{{ plumber.percent }}% COMPLETE</strong>
              </div>
              <button
                type="button"
                class="plumber-control plumber-control--accent"
                @click="go('play')"
              >
                CHOOSE HEROINE IN GAME ▶
              </button>
            </div>
          </section>

          <section
            v-else-if="screen === 'guide'"
            key="guide"
            class="plumber-view plumber-guide-view"
            aria-labelledby="guide-heading"
          >
            <div class="plumber-guide-inner">
              <p class="plumber-eyebrow">CONTROL GUIDE</p>
              <h2 id="guide-heading" class="plumber-section-title">
                HOW TO PLAY
              </h2>
              <p class="plumber-guide-intro">
                Keyboard and gamepad bindings, side by side.
              </p>
              <div class="plumber-guide-grid">
                <div
                  v-for="control in controls"
                  :key="control.label"
                  class="plumber-guide-action"
                >
                  <div class="plumber-guide-bindings">
                    <span class="plumber-guide-binding">
                      <small>KEYBOARD</small>
                      <kbd>{{ control.keyboard }}</kbd>
                    </span>
                    <span class="plumber-guide-binding">
                      <small>GAMEPAD</small>
                      <kbd>{{ control.pad }}</kbd>
                    </span>
                  </div>
                  <span class="plumber-guide-description">
                    <strong>{{ control.label }}</strong>
                    <small>{{ control.does }}</small>
                  </span>
                </div>
              </div>
              <div class="plumber-guide-bottom">
                <p>
                  Find secrets, collect Golden Gears and clear the goal valve.
                  Your three local save slots live inside the game.
                </p>
                <button
                  type="button"
                  class="plumber-control plumber-control--accent"
                  @click="go('play')"
                >
                  START GAME ▶
                </button>
              </div>
            </div>
          </section>

          <section
            v-else-if="screen === 'achievements'"
            key="achievements"
            class="plumber-view plumber-guide-view plumber-achievements-view"
            aria-labelledby="achievements-heading"
          >
            <div class="plumber-guide-inner">
              <p class="plumber-eyebrow">ADVENTURE TROPHIES</p>
              <h2 id="achievements-heading" class="plumber-section-title">
                ACHIEVEMENTS
              </h2>
              <div class="rounded-xl bg-base-100 p-3 text-base-content">
                <GameAchievementStrip game="save-the-plumber" layout="row" />
              </div>
            </div>
          </section>

          <section
            v-else-if="screen === 'quests'"
            key="quests"
            class="plumber-view plumber-guide-view plumber-achievements-view"
            aria-labelledby="quests-heading"
          >
            <div class="plumber-guide-inner">
              <p class="plumber-eyebrow">THE WORK ORDER</p>
              <h2 id="quests-heading" class="plumber-section-title">QUESTS</h2>
              <p
                v-if="
                  arcade.plumberCloudStatus === 'checking' ||
                  arcade.plumberCloudStatus === 'conflict'
                "
                role="status"
              >
                Sync your adventure or resolve its save conflict in Settings.
              </p>
              <div v-else class="rounded-xl bg-base-100 p-3 text-base-content">
                <kr-quest-board
                  game="save-the-plumber"
                  @claimed="arcade.savePlumberQuests()"
                />
              </div>
            </div>
          </section>

          <section
            v-else-if="screen === 'settings'"
            key="settings"
            class="plumber-view plumber-guide-view"
            aria-labelledby="settings-heading"
          >
            <div class="plumber-guide-inner">
              <p class="plumber-eyebrow">CABINET PREFERENCES</p>
              <h2 id="settings-heading" class="plumber-section-title">
                SETTINGS
              </h2>
              <p class="plumber-guide-intro">
                These sound and accessibility options apply across the Arcade
                and are saved on this device.
              </p>
              <GameHeaderPin class="plumber-control" />
              <div
                v-if="saveOwner.authenticatedUserId"
                class="plumber-guide-action flex-col items-stretch"
              >
                <strong>Copy guest progress</strong>
                <p>
                  Copy guest files into empty account slots and combine
                  souvenirs. Existing account files and the guest copy stay
                  intact.
                </p>
                <button
                  type="button"
                  class="plumber-control"
                  :disabled="arcade.plumberGuestImportBusy"
                  @click="arcade.importPlumberGuest()"
                >
                  COPY GUEST PROGRESS
                </button>
                <p v-if="arcade.plumberGuestImportMessage" role="status">
                  {{ arcade.plumberGuestImportMessage }}
                </p>
              </div>
              <div
                v-if="arcade.plumberCloudStatus === 'conflict'"
                class="plumber-guide-action flex-col items-stretch"
                aria-label="Account save conflict"
              >
                <strong>Account save conflict</strong>
                <p>
                  Choose which conflicting files to keep. This replaces the
                  conflicting versions on the other copy. Independent files and
                  collected souvenirs are combined.
                </p>
                <template v-if="arcade.plumberConflict">
                  <p v-if="arcade.plumberConflict.revision === null">
                    The account copy is missing.
                  </p>
                  <div
                    v-for="index in arcade.plumberConflict.slots"
                    :key="index"
                  >
                    <strong>File {{ index + 1 }}</strong>
                    <p>
                      Device:
                      {{
                        describeConflictSlot(
                          arcade.plumberConflict.device.slots[index],
                        )
                      }}
                    </p>
                    <p>
                      Account:
                      {{
                        describeConflictSlot(
                          arcade.plumberConflict.account.slots[index],
                        )
                      }}
                    </p>
                  </div>
                  <button
                    type="button"
                    class="plumber-control"
                    @click="arcade.resolvePlumberConflict('device')"
                  >
                    KEEP DEVICE FILES
                  </button>
                  <button
                    type="button"
                    class="plumber-control"
                    @click="arcade.resolvePlumberConflict('account')"
                  >
                    KEEP ACCOUNT FILES
                  </button>
                </template>
                <button
                  type="button"
                  class="plumber-control"
                  @click="arcade.syncPlumberCareer()"
                >
                  REFRESH ACCOUNT COPY
                </button>
              </div>
              <div class="plumber-guide-grid">
                <div class="plumber-guide-action justify-between">
                  <span class="plumber-guide-description">
                    <strong>Sound</strong>
                    <small>Music and gameplay effects</small>
                  </span>
                  <button
                    type="button"
                    class="plumber-control"
                    :aria-pressed="!arcade.muted"
                    @click="arcade.setMuted(!arcade.muted)"
                  >
                    {{ arcade.muted ? 'OFF' : 'ON' }}
                  </button>
                </div>
                <label class="plumber-guide-action flex-col items-stretch">
                  <span class="plumber-guide-description">
                    <strong>
                      Volume · {{ Math.round(arcade.volume * 100) }}%
                    </strong>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    :value="arcade.volume"
                    :disabled="arcade.muted"
                    aria-label="Arcade volume"
                    @input="changeVolume"
                  />
                </label>
                <div class="plumber-guide-action justify-between">
                  <span class="plumber-guide-description">
                    <strong>Still camera</strong>
                    <small>Disable forward camera look-ahead</small>
                  </span>
                  <button
                    type="button"
                    class="plumber-control"
                    :aria-pressed="arcade.stillCamera"
                    @click="arcade.setStillCamera(!arcade.stillCamera)"
                  >
                    {{ arcade.stillCamera ? 'ON' : 'OFF' }}
                  </button>
                </div>
                <div class="plumber-guide-action justify-between">
                  <span class="plumber-guide-description">
                    <strong>High contrast</strong>
                    <small>Brighten platform edges and dim scenery</small>
                  </span>
                  <button
                    type="button"
                    class="plumber-control"
                    :aria-pressed="arcade.highContrast"
                    @click="arcade.setHighContrast(!arcade.highContrast)"
                  >
                    {{ arcade.highContrast ? 'ON' : 'OFF' }}
                  </button>
                </div>
                <div class="plumber-guide-action justify-between">
                  <span class="plumber-guide-description">
                    <strong>Large text</strong>
                    <small>Bigger story, banner and boss lines</small>
                  </span>
                  <button
                    type="button"
                    class="plumber-control"
                    :aria-pressed="arcade.largeText"
                    @click="arcade.setLargeText(!arcade.largeText)"
                  >
                    {{ arcade.largeText ? 'ON' : 'OFF' }}
                  </button>
                </div>
                <div class="plumber-guide-action justify-between">
                  <span class="plumber-guide-description">
                    <strong>Slow reading</strong>
                    <small>Story panels and boss lines stay up longer</small>
                  </span>
                  <button
                    type="button"
                    class="plumber-control"
                    :aria-pressed="arcade.slowReading"
                    @click="arcade.setSlowReading(!arcade.slowReading)"
                  >
                    {{ arcade.slowReading ? 'ON' : 'OFF' }}
                  </button>
                </div>
                <div class="plumber-guide-action justify-between">
                  <span class="plumber-guide-description">
                    <strong>Calm motion</strong>
                    <small
                      >Story scenes hold still and bosses stop shaking</small
                    >
                  </span>
                  <button
                    type="button"
                    class="plumber-control"
                    :aria-pressed="arcade.stillCamera"
                    @click="arcade.setStillCamera(!arcade.stillCamera)"
                  >
                    {{ arcade.stillCamera ? 'ON' : 'OFF' }}
                  </button>
                </div>
              </div>
              <div class="plumber-guide-bottom">
                <p>Settings take effect when you enter the game.</p>
                <button
                  type="button"
                  class="plumber-control"
                  aria-label="Restore default sound and accessibility settings"
                  @click="arcade.resetCabinetSettings(reducedMotion)"
                >
                  RESTORE DEFAULTS
                </button>
                <button
                  type="button"
                  class="plumber-control plumber-control--accent"
                  @click="go('play')"
                >
                  PLAY ▶
                </button>
              </div>
            </div>
          </section>

          <section
            v-else-if="screen === 'mods'"
            key="mods"
            class="plumber-view plumber-guide-view"
            aria-label="Golden Gear modifiers"
          >
            <ArcadePlumberModifiers @play="go('play')" />
          </section>

          <section
            v-else-if="screen === 'trials'"
            key="trials"
            class="plumber-view plumber-trials-view"
            aria-label="Time trials"
          >
            <ArcadePlumberTrials @start="startTrial" />
          </section>

          <section
            v-else-if="screen === 'maker'"
            key="maker"
            class="plumber-view plumber-game-view"
            aria-label="Save the Plumber Level Maker"
          >
            <ArcadePlumberLevelMaker
              :share-code="shareCode"
              :course-code="courseCode"
            />
          </section>

          <section
            v-else
            key="play"
            class="plumber-view plumber-game-view"
            aria-label="Save the Plumber playable game"
          >
            <ArcadeCabinet
              slug="save-the-plumber"
              contained
              :plumber-launch="plumberLaunch"
              :plumber-trial="trials.setup"
              @trial="trials.finish"
            />
          </section>
        </Transition>
      </div>

      <footer class="plumber-console-bottom">
        <span
          v-if="
            screen === 'story' ||
            (screen === 'worlds' && scrapbookView === 'worlds')
          "
        >
          <span class="plumber-dpad">← →</span> CHANGE SCENE
        </span>
        <span v-else-if="screen === 'worlds'"
          >SCRAPBOOK · SAVED ON THIS DEVICE</span
        >
        <span v-else-if="screen === 'play' || screen === 'maker'">
          GAME CONTROLS ACTIVE
        </span>
        <span v-else>CLICK / TAP TO SELECT</span>
        <div class="plumber-footer-actions">
          <button
            v-if="screen === 'play' && trials.setup"
            type="button"
            class="plumber-footer-back"
            @click="go('trials')"
          >
            <span aria-hidden="true">⏱</span> TIME TRIALS
          </button>
          <button
            v-if="screen !== 'title'"
            type="button"
            class="plumber-footer-back"
            aria-label="Return to Save the Plumber title menu"
            @click="go('title')"
          >
            <span aria-hidden="true">←</span> TITLE MENU
          </button>
          <span
            v-if="
              screen === 'guide' ||
              screen === 'story' ||
              screen === 'worlds' ||
              screen === 'crew' ||
              screen === 'settings' ||
              screen === 'mods' ||
              screen === 'trials' ||
              screen === 'achievements' ||
              screen === 'quests'
            "
            class="plumber-footer-esc"
            >ESC BACK</span
          >
          <span v-else-if="screen === 'play' || screen === 'maker'">
            ENTER START · P PAUSE
          </span>
        </div>
      </footer>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import ArcadePlumberLevelMaker from '~/components/arcade/plumber-level-maker.vue'
import ArcadePlumberModifiers from '~/components/arcade/plumber-modifiers.vue'
import ArcadePlumberTrials from '~/components/arcade/plumber-trials.vue'
import { useSavePlumberStore } from '~/stores/savePlumberStore'
import { useSavePlumberTrialStore } from '~/stores/savePlumberTrialStore'
import { useArcadeStore } from '~/stores/arcadeStore'
import { useUserStore } from '~/stores/userStore'
import { PLUMBER_WORLDS } from '~/utils/arcade/games/savePlumberWorlds'
import { stageNode } from '~/utils/arcade/games/savePlumberOverworld'
import { formatMakerTime } from '~/utils/arcade/games/savePlumberMakerTrial'
import { bestPlumberTime } from '~/utils/arcade/games/savePlumberTimes'
import {
  PLUMBER_TITLE_PERFORMANCE,
  plumberMenuMotion,
} from '~/utils/arcade/games/savePlumberCinematics'

type Screen =
  | 'title'
  | 'story'
  | 'worlds'
  | 'crew'
  | 'guide'
  | 'settings'
  | 'mods'
  | 'trials'
  | 'achievements'
  | 'quests'
  | 'maker'
  | 'play'
const route = useRoute()
const shareCode = computed(() =>
  typeof route.query.level === 'string' ? route.query.level : undefined,
)
const courseCode = computed(() =>
  typeof route.query.course === 'string' ? route.query.course : undefined,
)
const screen = ref<Screen>(
  shareCode.value || courseCode.value ? 'maker' : 'title',
)
const plumber = useSavePlumberStore()
const arcade = useArcadeStore()
const saveOwner = useUserStore()
const plumberLaunch = ref<'new' | 'continue'>()
const trials = useSavePlumberTrialStore()
const hasSavedFile = computed(() => plumber.file.slots.some(Boolean))
const hasEmptyFile = computed(() => plumber.file.slots.some((slot) => !slot))
const heroine = computed(() => plumber.heroine)
const viewport = ref<HTMLElement | null>(null)
const storyIndex = ref(0)
const worldIndex = ref(0)
const scrapbookSections = [
  { id: 'worlds', label: 'WORLDS' },
  { id: 'collection', label: 'COLLECTION' },
  { id: 'endings', label: 'ENDINGS' },
] as const
const scrapbookView = ref<(typeof scrapbookSections)[number]['id']>('worlds')
const albumView = computed(() =>
  scrapbookView.value === 'endings' ? 'endings' : 'collection',
)
const reducedMotion = ref(false)
const currentWorld = computed(() => PLUMBER_WORLDS[worldIndex.value]!)
const clearedNodes = computed(() => new Set(plumber.progress?.done ?? []))
const secretNodes = computed(() => new Set(plumber.progress?.secrets ?? []))
const worldClearedCount = computed(
  () =>
    currentWorld.value.stages.filter((stage) => {
      const node = stageNode(stage.code)?.id
      return (
        node && (clearedNodes.value.has(node) || secretNodes.value.has(node))
      )
    }).length,
)
const worldGearCount = computed(
  () =>
    currentWorld.value.stages.filter((stage) => plumber.gears.has(stage.code))
      .length,
)
function stageStatus(code: string): string {
  const node = stageNode(code)?.id
  if (!node) return 'UNDISCOVERED'
  const labels: string[] = []
  if (clearedNodes.value.has(node)) labels.push('CLEARED')
  if (secretNodes.value.has(node)) labels.push('SECRET EXIT')
  if (plumber.gears.has(code)) labels.push('GEAR FOUND')
  return labels.join(' · ') || 'UNDISCOVERED'
}
function stageBest(code: string): string {
  const best = bestPlumberTime(plumber.file.times, stageNode(code)?.id ?? '')
  return best ? formatMakerTime(best) : 'NO TIME YET'
}
const playingClip = ref<string | null>(null)
const clipRoot = computed(() =>
  plumberMenuMotion(
    screen.value,
    screen.value === 'trials' ? trials.world : currentWorld.value.id,
    storyIndex.value,
  ),
)
const poster = computed(() => clipRoot.value + '.webp')

const storySlides = [
  {
    title: 'THE WATER WENT THE WRONG WAY.',
    description:
      'One morning the rivers of Bluebell began flowing uphill. No rain, no warning, and no explanation. The town needed someone brave enough to investigate.',
  },
  {
    title: 'TEO DID NOT COME HOME.',
    description:
      'Teo, a local plumber, followed the reversed current to its source. The trail ended at the abandoned pumping works, and so did his last message.',
  },
  {
    title: 'SHE HAS EIGHT WORLDS TO CROSS.',
    description:
      'Lady Spigot has taken Teo to the sky-pump. The valves are turning, the worlds are changing, and now the rescue belongs to you.',
  },
]

const controls = [
  {
    keyboard: '← → / A D',
    pad: 'D-PAD / STICK',
    label: 'MOVE',
    does: 'Walk and change direction',
  },
  {
    keyboard: 'SPACE / ↑',
    pad: 'A',
    label: 'JUMP',
    does: 'Hold to jump higher; W works too. With Gurgle, press again in midair to spend stored water on an extra hop.',
  },
  {
    keyboard: 'SHIFT',
    pad: 'B',
    label: 'SPRINT / SLIDE',
    does: 'Hold while moving to run; hold still to duck. With Tidecoat, press underwater for a kick burst.',
  },
  {
    keyboard: 'E / C',
    pad: 'X',
    label: 'WRENCH',
    does: 'Strike enemies, crates and valves. Down + Wrench mounts or parks Gurgle on dry ground, or lifts a stunned Rivet Roller. Mounted Wrench slurps a nearby roller, then spits it on the next press. Small bugs and crabs give a token, leaping minnows refill the spout hop, and Gurgle also pulls in pickups or sips water. Spit before parking.',
  },
  {
    keyboard: 'F / V',
    pad: 'Y',
    label: 'SPECIAL',
    does: 'Use your heroine’s unique power',
  },
  {
    keyboard: '↓ / S',
    pad: '↓',
    label: 'DUCK / PIPE',
    does: 'Crouch, drop or enter a door or pipe',
  },
]

function describeConflictSlot(
  slot:
    | { name?: string; node?: string; score: number; time?: number }
    | null
    | undefined,
) {
  if (!slot) return 'Empty'
  const name = slot.name ?? 'Heroine'
  const path = slot.node ?? 'Starting trail'
  return `${name} · ${path} · ${slot.score} pts · ${Math.floor((slot.time ?? 0) / 60)} min`
}

function changeVolume(event: Event) {
  arcade.setVolume((event.target as HTMLInputElement).valueAsNumber)
}

function go(next: Screen) {
  plumberLaunch.value = undefined
  trials.leave()
  screen.value = next
}
function openTrial(code: string) {
  if (trials.chooseNode(stageNode(code)?.id)) go('trials')
}
function startTrial(course: string) {
  go('play')
  trials.begin(course)
}
function launchPlumber(intent: 'new' | 'continue') {
  if (intent === 'new' ? !hasEmptyFile.value : !hasSavedFile.value) return
  plumberLaunch.value = intent
  screen.value = 'play'
}
function stepStory(direction: number) {
  storyIndex.value = Math.max(
    0,
    Math.min(storySlides.length - 1, storyIndex.value + direction),
  )
}
function stepWorld(direction: number) {
  worldIndex.value =
    (worldIndex.value + direction + PLUMBER_WORLDS.length) %
    PLUMBER_WORLDS.length
}
function onScreenKey(event: KeyboardEvent) {
  if (
    screen.value === 'play' ||
    screen.value === 'maker' ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return
  const target = event.target
  if (
    target instanceof HTMLElement &&
    target.closest('button, a, input, select, textarea')
  )
    return
  if (
    screen.value === 'story' ||
    (screen.value === 'worlds' && scrapbookView.value === 'worlds')
  ) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const step = event.key === 'ArrowLeft' ? -1 : 1
      if (screen.value === 'story') stepStory(step)
      else stepWorld(step)
    }
  }
}
function onEscape(event: KeyboardEvent) {
  if (
    event.key !== 'Escape' ||
    screen.value === 'play' ||
    screen.value === 'maker' ||
    screen.value === 'title'
  )
    return
  event.preventDefault()
  go('title')
}

watch(screen, async () => {
  await nextTick()
  if (viewport.value) viewport.value.scrollTop = 0
  viewport.value?.focus({ preventScroll: true })
})
onMounted(() => {
  reducedMotion.value = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches
  arcade.loadPreferences(reducedMotion.value)
  void arcade.syncPlumberCareer()
  window.addEventListener('keydown', onEscape)
})
watch(
  () => [saveOwner.authenticatedUserId, saveOwner.token] as const,
  () => {
    if (screen.value !== 'play') void arcade.syncPlumberCareer()
  },
)
onUnmounted(() => window.removeEventListener('keydown', onEscape))
useSeoMeta(
  gameLinkPreviewMeta(
    'save-the-plumber',
    useRuntimeConfig().public.appBaseUrl,
  ) ?? {},
)
useHead({ title: 'Save the Plumber · Kind Robots Arcade' })
</script>

<style scoped>
.plumber-page {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: #080f1b;
  color: #fff6df;
}
.plumber-console {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: max(0.4rem, env(safe-area-inset-top))
    max(0.4rem, env(safe-area-inset-right))
    max(0.4rem, env(safe-area-inset-bottom))
    max(0.4rem, env(safe-area-inset-left));
  background: linear-gradient(120deg, #222b38, #111a29);
  font-family: ui-sans-serif, system-ui, sans-serif;
}
.plumber-console-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  min-height: 2.5rem;
  padding: 0.35rem clamp(0.45rem, 1.5vw, 1.25rem);
  font-size: clamp(0.6rem, 1.1vw, 0.8rem);
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #d0e6e8;
}
.plumber-console-bottom {
  background: #121f2d;
  border-radius: 0 0 0.8rem 0.8rem;
}
.plumber-bar {
  display: flex;
  flex: 1;
  min-width: 0;
  justify-content: flex-end;
}
.plumber-progress {
  padding: 0.2rem 0.7rem;
  border: 1px solid
    color-mix(in oklch, var(--color-base-content) 18%, transparent);
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  white-space: nowrap;
  color: var(--color-base-content);
}
.plumber-unranked {
  border-color: var(--color-error);
  color: var(--color-error);
}
.plumber-footer-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 1rem;
  white-space: nowrap;
}
/* Touch devices have no Escape key; the TITLE MENU button is the way back. */
@media (hover: none) and (pointer: coarse) {
  .plumber-footer-esc {
    display: none;
  }
}
.plumber-footer-actions b,
.plumber-dpad {
  display: inline-grid;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  padding: 0 0.25rem;
  border-radius: 0.4rem;
  margin-right: 0.3rem;
  color: #142335;
  background: #fbd090;
}
.plumber-footer-back {
  display: inline-flex;
  align-items: center;
  min-height: 2rem;
  color: inherit;
}
.plumber-viewport {
  position: relative;
  isolation: isolate;
  overflow-x: hidden;
  overflow-y: auto;
  min-height: 0;
  background: radial-gradient(ellipse at 65% 40%, #235b65, #081b2e 80%);
  border: 2px solid #a5c9c5;
  border-radius: 0.8rem 0.8rem 0 0;
  outline-offset: -4px;
}
.plumber-motion,
.plumber-motion-image,
.plumber-motion-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.plumber-motion {
  z-index: 0;
  overflow: hidden;
}
.plumber-motion-image,
.plumber-motion-video {
  object-fit: cover;
  object-position: center center;
}
/* The rivers run home: the title keeps the Downstream morning. */
.plumber-motion--downstream .plumber-motion-image,
.plumber-motion--downstream .plumber-motion-video {
  filter: sepia(0.32) hue-rotate(-18deg) saturate(1.3) brightness(1.08);
}
.plumber-motion::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      90deg,
      rgba(6, 19, 30, 0.94) 0%,
      rgba(6, 19, 30, 0.83) 32%,
      rgba(6, 19, 30, 0.25) 78%
    ),
    linear-gradient(0deg, rgba(6, 19, 30, 0.85), transparent 45%);
}
.plumber-view {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  overflow: hidden;
  min-width: 0;
  min-height: 0;
}
.plumber-title-view,
.plumber-guide-view {
  position: relative;
  min-height: 100%;
  overflow: visible;
}
.plumber-title-view {
  align-items: center;
  padding: clamp(0.8rem, 3vw, 3rem);
}
.plumber-title-content {
  width: min(43rem, 76%);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: clamp(0.35rem, 1.4vh, 1rem);
}
.plumber-eyebrow {
  font-size: clamp(0.63rem, 1.1vw, 0.8rem);
  font-weight: 900;
  letter-spacing: 0.18em;
  color: #fbd090;
}
.plumber-logo {
  display: flex;
  flex-direction: column;
  font-weight: 1000;
  font-size: clamp(2.2rem, min(7vw, 10vh), 6.2rem);
  line-height: 0.88;
  letter-spacing: -0.05em;
  text-transform: uppercase;
  text-shadow:
    0 4px #12313e,
    0 8px 24px #07101a;
}
.plumber-logo strong {
  color: #ffd18b;
  font-size: 1.12em;
}
.plumber-tagline {
  max-width: 33rem;
  font-size: clamp(0.74rem, 1.2vw, 1.08rem);
  line-height: 1.4;
  color: #ecf5f0;
}
.plumber-main-menu {
  display: flex;
  flex-direction: column;
  width: min(24rem, 100%);
  flex-shrink: 0;
  gap: clamp(0.2rem, 0.7vh, 0.55rem);
}
.plumber-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: clamp(2rem, 5vh, 3.2rem);
  width: 100%;
  padding: 0.32rem 0.9rem;
  background: rgba(9, 28, 42, 0.74);
  border: 1px solid rgba(216, 243, 235, 0.35);
  border-radius: 0.45rem;
  color: #fff8e9;
  font-size: clamp(0.72rem, 1vw, 0.96rem);
  font-weight: 900;
  letter-spacing: 0.1em;
  text-align: left;
  transition:
    background-color 0.15s ease,
    transform 0.15s ease;
}
.plumber-option:hover,
.plumber-option:focus-visible {
  background: #235e68;
  transform: translateX(0.2rem);
}
.plumber-option:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.plumber-option--primary {
  color: #082437;
  background: #ffd18b;
  border-color: #fff3d5;
}
.plumber-option--primary:hover,
.plumber-option--primary:focus-visible {
  color: #081b2e;
  background: #fff0cb;
}
.plumber-option-icon {
  margin-right: 0.3rem;
}
.plumber-option-arrow {
  margin-left: auto;
  border: 1px solid currentColor;
  border-radius: 0.3rem;
  padding: 0.05rem 0.4rem;
}
.plumber-title-count,
.plumber-scene-mark {
  position: absolute;
  bottom: clamp(0.7rem, 2vw, 1.6rem);
  right: clamp(0.7rem, 2vw, 2rem);
  color: #ffebc8;
  font-weight: 800;
  letter-spacing: 0.18em;
  font-size: clamp(0.6rem, 1vw, 0.8rem);
}
.plumber-story-view {
  align-items: center;
  padding: clamp(0.8rem, 4vw, 4rem);
}
.plumber-story-panel,
.plumber-world-panel,
.plumber-crew-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: clamp(0.5rem, 1.5vh, 1.3rem);
  width: min(31rem, 75%);
  max-height: 100%;
}
.plumber-section-title {
  font-size: clamp(1.7rem, min(4.5vw, 8vh), 4.6rem);
  font-weight: 1000;
  line-height: 0.95;
  letter-spacing: -0.04em;
  color: #fff5dd;
}
.plumber-story-copy,
.plumber-crew-copy {
  font-size: clamp(0.84rem, 1.5vw, 1.22rem);
  line-height: 1.5;
  color: #e5f3ef;
}
.plumber-inline-controls,
.plumber-world-nav {
  display: flex;
  align-items: center;
  gap: 0.7rem;
}
.plumber-control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.4rem;
  padding: 0.45rem 1rem;
  border-radius: 0.45rem;
  border: 1px solid #91c8c9;
  background: rgba(8, 30, 44, 0.8);
  color: #fdf6df;
  font-weight: 900;
  font-size: 0.8rem;
  letter-spacing: 0.08em;
}
.plumber-control:hover:not(:disabled),
.plumber-control:focus-visible {
  background: #28626e;
}
.plumber-control:disabled {
  opacity: 0.32;
  cursor: not-allowed;
}
.plumber-control--accent {
  color: #092334;
  background: #ffd18b;
  border-color: #fff3d5;
}
.plumber-control--accent:hover:not(:disabled) {
  background: #fff0cb;
  color: #092334;
}
.plumber-progress-dots {
  display: flex;
  gap: 0.5rem;
}
.plumber-progress-dots span {
  display: block;
  width: 0.65rem;
  height: 0.65rem;
  border-radius: 50%;
  border: 1px solid #ffdf9c;
}
.plumber-progress-dots span.active {
  background: #ffdf9c;
}
.plumber-world-view {
  justify-content: flex-end;
}
.plumber-album-nav {
  position: absolute;
  top: 0.5rem;
  left: 0.6rem;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.plumber-album-nav .plumber-control {
  min-height: 2rem;
  padding: 0.3rem 0.6rem;
}
.plumber-world-panel {
  width: min(33rem, 49%);
  height: 100%;
  max-height: none;
  justify-content: center;
  gap: clamp(0.25rem, 1.1vh, 0.85rem);
  padding: clamp(0.75rem, 2vw, 2.5rem);
  padding-top: max(3.7rem, 0.75rem);
  background: linear-gradient(
    90deg,
    rgba(6, 20, 32, 0.85),
    rgba(6, 20, 32, 0.95)
  );
  border-left: 2px solid #4e8d91;
}
.plumber-world-tag {
  font-size: clamp(0.9rem, 1.3vw, 1.1rem);
  color: #ffe3b4;
  font-weight: 800;
}
.plumber-world-mechanic {
  color: #d4e9e9;
  font-size: clamp(0.73rem, 1vw, 0.96rem);
}
.plumber-stage-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.45rem;
}
.plumber-stage-tile {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
  padding: clamp(0.4rem, 1vw, 0.8rem);
  border: 1px solid #527981;
  background: #132e3e;
  border-radius: 0.4rem;
}
.plumber-stage-tile small {
  font-size: clamp(0.55rem, 0.75vw, 0.7rem);
  color: #fbd090;
}
.plumber-stage-tile strong {
  font-size: clamp(0.65rem, 1vw, 0.88rem);
  line-height: 1.2;
}
.plumber-world-nav {
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.72rem;
  color: #fbd090;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-align: center;
}
.plumber-enter-world {
  align-self: flex-start;
}
.plumber-crew-view {
  align-items: center;
  justify-content: center;
  padding: clamp(0.8rem, 3vw, 3rem);
  gap: clamp(1rem, 4vw, 5rem);
}
.plumber-crew-portrait {
  flex: 0 1 34%;
  display: grid;
  place-items: center;
  align-self: stretch;
  min-width: 0;
  max-width: 24rem;
}
.plumber-crew-face {
  width: 100%;
  max-height: 100%;
  filter: drop-shadow(0 20px 18px rgba(0, 0, 0, 0.5));
}
.plumber-crew-panel {
  flex: 1;
  max-width: 30rem;
  width: auto;
}
.plumber-crew-info {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.5rem 1rem;
  font-size: clamp(0.65rem, 0.9vw, 0.85rem);
}
.plumber-crew-info span {
  color: #ffdf9c;
}
.plumber-guide-view {
  align-items: center;
  justify-content: center;
  padding: clamp(0.6rem, 2vw, 2rem);
  background: radial-gradient(ellipse at center, #174357, #071521);
}
.plumber-achievements-view {
  align-items: flex-start;
}
.plumber-guide-inner {
  width: min(100%, 80rem);
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: clamp(0.4rem, 1.3vh, 0.9rem);
}
.plumber-guide-intro {
  color: #d7e8e6;
  font-size: clamp(0.85rem, 1.2vw, 1.1rem);
}
.plumber-guide-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(0.4rem, 1vw, 0.85rem);
}
.plumber-guide-action {
  display: flex;
  align-items: center;
  gap: clamp(0.5rem, 1vw, 1rem);
  min-width: 0;
  padding: clamp(0.6rem, 1.2vw, 1.15rem);
  border: 1px solid #437c89;
  border-radius: 0.75rem;
  background: #132c3d;
}
.plumber-guide-bindings {
  display: flex;
  flex: 0 0 auto;
  gap: 0.4rem;
}
.plumber-guide-binding {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}
.plumber-guide-binding small {
  font-size: 0.57rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: #a9d1d1;
}
.plumber-guide-binding kbd {
  display: grid;
  place-items: center;
  min-width: 3.2rem;
  min-height: 2.5rem;
  padding: 0.4rem 0.55rem;
  border: 2px solid #ffc977;
  border-radius: 0.4rem;
  text-align: center;
  font-size: clamp(0.65rem, 0.8vw, 0.85rem);
  font-weight: 900;
  white-space: nowrap;
  color: #ffdf9c;
}
.plumber-guide-description {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
}
.plumber-guide-description strong {
  font-size: clamp(0.85rem, 1.1vw, 1.12rem);
}
.plumber-guide-description small {
  font-size: clamp(0.72rem, 0.9vw, 0.9rem);
  line-height: 1.4;
  color: #c7e0df;
}
.plumber-guide-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  font-size: clamp(0.75rem, 1vw, 0.95rem);
}
.plumber-trials-view {
  padding: clamp(0.5rem, 1.5vw, 1.4rem);
  background: rgba(6, 19, 30, 0.72);
}
.plumber-game-view {
  background: #070c19;
}
.plumber-game-view :deep(.arcade-cabinet) {
  height: 100%;
  max-width: none;
}
.plumber-screen-enter-active,
.plumber-screen-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.plumber-screen-enter-from {
  opacity: 0;
  transform: translateX(1.5%);
}
.plumber-screen-leave-to {
  opacity: 0;
  transform: translateX(-1.5%);
}

@media (max-width: 640px) and (orientation: portrait) {
  .plumber-motion::after {
    background: linear-gradient(
      0deg,
      rgba(6, 19, 30, 0.98) 0%,
      rgba(6, 19, 30, 0.87) 48%,
      rgba(6, 19, 30, 0.22) 100%
    );
  }
  .plumber-motion-image,
  .plumber-motion-video {
    object-position: 62% center;
  }
  .plumber-title-view {
    align-items: flex-end;
    padding: 1rem 1rem 1.5rem;
  }
  .plumber-title-content {
    width: 100%;
  }
  .plumber-logo {
    font-size: clamp(2rem, 11vw, 3.9rem);
  }
  .plumber-main-menu {
    width: 100%;
  }
  .plumber-option {
    min-height: 2.8rem;
  }
  .plumber-tagline {
    max-width: 22rem;
  }
  .plumber-title-count,
  .plumber-scene-mark {
    display: none;
  }
  .plumber-story-view {
    align-items: flex-end;
    padding: 1.3rem;
  }
  .plumber-story-panel {
    width: 100%;
  }
  .plumber-world-view {
    align-items: flex-end;
  }
  .plumber-world-panel {
    width: 100%;
    height: auto;
    max-height: 71%;
    justify-content: flex-start;
    border-left: 0;
    border-top: 2px solid #4e8d91;
  }
  .plumber-world-panel .plumber-section-title {
    font-size: clamp(1.5rem, 7vw, 2.5rem);
  }
  .plumber-crew-view {
    flex-direction: column;
    justify-content: flex-end;
    gap: 0.4rem;
  }
  .plumber-crew-portrait {
    flex: 1 1 0;
    min-height: 0;
    width: min(65%, 17rem);
  }
  .plumber-crew-panel {
    flex: 0 0 auto;
    width: 100%;
    gap: 0.4rem;
  }
  .plumber-crew-panel .plumber-section-title {
    font-size: 2rem;
  }
  .plumber-crew-copy {
    font-size: 0.8rem;
  }
  .plumber-guide-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .plumber-guide-action {
    padding: 0.5rem;
  }
  .plumber-guide-binding kbd {
    min-width: 3rem;
    min-height: 2rem;
    padding: 0.3rem;
    font-size: 0.7rem;
  }
  .plumber-guide-binding small {
    font-size: 0.53rem;
  }
  .plumber-guide-bottom {
    flex-direction: column;
    align-items: flex-start;
    font-size: 0.75rem;
  }
}
@media (max-height: 520px) and (orientation: landscape) {
  /* Keep Pip's face and wrench in the short phone-landscape title crop. */
  .plumber-motion--title .plumber-motion-image,
  .plumber-motion--title .plumber-motion-video {
    object-position: center 12%;
  }
  .plumber-console-bottom {
    min-height: 1.8rem;
    padding-top: 0.1rem;
    padding-bottom: 0.1rem;
  }
  .plumber-title-content {
    width: min(37rem, 67%);
    gap: 0.22rem;
  }
  .plumber-logo {
    font-size: clamp(1.6rem, 6vh, 3rem);
  }
  .plumber-tagline {
    font-size: 0.7rem;
    line-height: 1.1;
  }
  .plumber-main-menu {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: min(34rem, 100%);
  }
  .plumber-option--primary {
    grid-column: 1 / -1;
  }
  .plumber-option {
    min-height: 1.45rem;
    padding: 0.15rem 0.6rem;
    font-size: 0.65rem;
  }
  .plumber-title-count {
    display: none;
  }
  .plumber-guide-action {
    padding: 0.35rem;
  }
  .plumber-guide-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .plumber-guide-bottom {
    font-size: 0.7rem;
  }
  .plumber-world-panel {
    gap: 0.22rem;
  }
  .plumber-world-panel .plumber-section-title {
    font-size: 1.55rem;
  }
  .plumber-stage-tile {
    padding: 0.26rem;
  }
  .plumber-world-tag,
  .plumber-world-mechanic {
    font-size: 0.68rem;
  }
  .plumber-crew-copy {
    font-size: 0.73rem;
  }
  .plumber-crew-info {
    gap: 0.2rem 0.7rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .plumber-screen-enter-active,
  .plumber-screen-leave-active {
    transition: none;
  }
  .plumber-option {
    transition: none;
  }
}
</style>
