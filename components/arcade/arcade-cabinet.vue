<template>
  <!-- While locked for touch play the cabinet moves to <body>, so it can sit
       above the site header and shell (their stacking contexts would trap it). -->
  <Teleport to="body" :disabled="!locked">
    <div
      ref="cabinetRef"
      class="arcade-cabinet"
      :class="{
        'arcade-cabinet--locked': locked,
        'arcade-cabinet--fullscreen': fullscreen,
        'arcade-cabinet--contained': contained,
        'arcade-cabinet--paddle': paddleMode,
        'arcade-cabinet--compact': compactPanel,
        'arcade-cabinet--side-panel': sidePanel,
      }"
      :style="{ '--arcade-accent': meta?.accent ?? '#f472b6' }"
      @contextmenu="onContextMenu"
    >
      <div
        v-if="(locked || fullscreen) && meta?.titleArt"
        class="cabinet-splash"
        :style="{ backgroundImage: `url(${meta.titleArt})` }"
        aria-hidden="true"
      />
      <div class="cabinet-marquee">
        <img
          v-if="marqueeArt"
          :src="marqueeArt"
          alt=""
          class="cabinet-marquee-art"
          @error="marqueeArt = ''"
        />
      </div>
      <div class="cabinet-title-plate">
        <span class="cabinet-marquee-title">{{ meta?.title ?? 'Arcade' }}</span>
        <span
          v-if="props.slug === 'superkate-spectrum'"
          class="text-xs font-medium tracking-wide opacity-80"
          role="status"
          aria-live="polite"
        >
          {{
            store.spectrumCloudStatus === 'synced'
              ? '☁ Career synced'
              : store.spectrumCloudStatus === 'checking' ||
                  store.spectrumCloudStatus === 'saving'
                ? '☁ Syncing'
                : store.spectrumCloudStatus === 'offline'
                  ? '⚠ Saved on device'
                  : '◈ Device save'
          }}
        </span>
        <span
          v-if="props.slug === 'save-the-plumber'"
          class="text-xs font-medium tracking-wide opacity-80"
          role="status"
          aria-live="polite"
        >
          {{
            store.plumberCloudStatus === 'conflict'
              ? 'Save conflict: device copy kept'
              : store.plumberCloudStatus === 'synced'
                ? 'Account save synced'
                : store.plumberCloudStatus === 'checking' ||
                    store.plumberCloudStatus === 'saving'
                  ? 'Syncing account save'
                  : 'Saved on device'
          }}
        </span>
      </div>

      <div
        v-if="clearStageWanted"
        ref="safeProbeRef"
        class="cabinet-safe-probe"
        aria-hidden="true"
      />
      <div
        ref="wrapRef"
        class="cabinet-screen-wrap"
        :style="{ ...wrapStyle, '--cabinet-game-width': screenMaxWidth }"
      >
        <template v-if="showExterior">
          <div
            class="cabinet-exterior cabinet-exterior--left"
            aria-hidden="true"
          >
            <img
              v-if="exterior.panels.left"
              :src="exterior.panels.left"
              alt=""
              @error="exterior.unavailable('left')"
            />
          </div>
          <div
            class="cabinet-exterior cabinet-exterior--right"
            aria-hidden="true"
          >
            <img
              v-if="exterior.panels.right"
              :src="exterior.panels.right"
              alt=""
              @error="exterior.unavailable('right')"
            />
          </div>
        </template>
        <div
          class="cabinet-bezel"
          :class="{ 'cabinet-bezel--fill': fillsScreen }"
          :style="{ maxWidth: screenMaxWidth }"
        >
          <div ref="screenRef" class="cabinet-screen" :style="screenStyle">
            <canvas
              v-if="isWebGLCabinet"
              ref="stageRef"
              class="cabinet-stage"
              :style="{
                imageRendering: renderStyle === 'pixel' ? 'pixelated' : 'auto',
              }"
              aria-hidden="true"
            />
            <canvas
              ref="canvasRef"
              class="cabinet-canvas"
              :style="canvasStyle"
              :aria-label="`${meta?.title ?? 'Arcade'} game screen`"
              role="img"
              tabindex="0"
              @pointerdown="onScreenPointer"
              @pointermove="onPaddlePointerMove"
              @pointerup="releasePaddlePointer"
              @pointercancel="releasePaddlePointer"
              @lostpointercapture="releasePaddlePointer"
            />
            <div v-if="crt" class="cabinet-crt" aria-hidden="true" />
            <div
              v-if="
                spectrumIntegrated &&
                (phase === 'playing' || phase === 'initials')
              "
              class="spectrum-controls"
              :style="{ width: canvasStyle.width, height: canvasStyle.height }"
              aria-label="Spectrum controls"
            >
              <button
                v-if="phase === 'playing'"
                type="button"
                class="spectrum-control spectrum-control--pause"
                aria-label="Pause and leave fullscreen"
                @click="leaveGame"
              >
                ❚❚
              </button>
              <template
                v-if="phase === 'playing' && paddleActions.a === 'FIRE'"
              >
                <button
                  v-for="control in spectrumPlayButtons"
                  :key="control.button"
                  type="button"
                  class="spectrum-control"
                  :class="`spectrum-control--${control.button}`"
                  :aria-label="control.label"
                  @pointerdown.prevent="holdButton($event, control.button)"
                  @pointerup.prevent="press(control.button, false)"
                  @pointercancel="press(control.button, false)"
                  @lostpointercapture="press(control.button, false)"
                >
                  {{ control.glyph }}
                </button>
              </template>
              <div v-if="phase === 'initials'" class="spectrum-initials">
                <button
                  v-for="control in spectrumInitialButtons"
                  :key="control.button"
                  type="button"
                  class="spectrum-control"
                  :aria-label="control.label"
                  @pointerdown.prevent="holdButton($event, control.button)"
                  @pointerup.prevent="press(control.button, false)"
                  @pointercancel="press(control.button, false)"
                  @lostpointercapture="press(control.button, false)"
                >
                  {{ control.glyph }}
                </button>
              </div>
            </div>
            <p v-if="loadError || snag" class="cabinet-error">
              {{ loadError || snag }}
            </p>
          </div>
        </div>
      </div>

      <div
        v-if="locked && !spectrumIntegrated"
        class="cabinet-overlay"
        :class="[
          `cabinet-overlay--seats-${players}`,
          {
            'cabinet-overlay--duo': duo,
            'cabinet-overlay--twin': aiming,
            'cabinet-overlay--paddle': paddleMode,
            'cabinet-overlay--clear': touchPlan !== null,
          },
        ]"
        :style="
          touchPlan
            ? {
                '--key': `${touchPlan.key}px`,
                '--ball': `${touchPlan.ball}px`,
              }
            : undefined
        "
        aria-label="Touch controls"
      >
        <ArcadePinballTouch
          v-if="pinballPad"
          ref="pinballPadRef"
          :hints="pinballHints"
          @press="(button, down) => press(button, down)"
          @plunger="(depth) => (pinballPull = depth)"
        />
        <div
          v-if="paddleMode"
          class="cabinet-paddle-track"
          role="group"
          aria-label="Slide left or right to steer the Brick Bloom paddle"
          @pointerdown.prevent="beginPaddleDrag"
          @pointermove.prevent="onPaddlePointerMove"
          @pointerup.prevent="releasePaddlePointer"
          @pointercancel="releasePaddlePointer"
          @lostpointercapture="releasePaddlePointer"
        >
          <span class="cabinet-paddle-track-label" aria-hidden="true">
            ◀ SLIDE TO STEER ▶
          </span>
        </div>
        <div
          v-if="paddleMode && (paddleActions.a || paddleActions.b)"
          class="cabinet-paddle-actions"
          role="group"
          aria-label="Brick Bloom special actions"
        >
          <button
            v-if="paddleActions.a"
            type="button"
            class="cabinet-paddle-action"
            :aria-label="paddleActions.a"
            @pointerdown.prevent="holdButton($event, 'a')"
            @pointerup.prevent="press('a', false)"
            @pointercancel="press('a', false)"
            @lostpointercapture="press('a', false)"
          >
            {{ paddleActions.a }}
          </button>
          <button
            v-if="paddleActions.b"
            type="button"
            class="cabinet-paddle-action"
            :aria-label="paddleActions.b"
            @pointerdown.prevent="holdButton($event, 'b')"
            @pointerup.prevent="press('b', false)"
            @pointercancel="press('b', false)"
            @lostpointercapture="press('b', false)"
          >
            {{ paddleActions.b }}
          </button>
        </div>
        <button
          type="button"
          class="cabinet-pause-chip"
          aria-label="Pause"
          :style="placedAt(touchPlan?.pauseChip)"
          @click="togglePause"
        >
          <span aria-hidden="true">❚❚</span>
        </button>
        <dl
          v-if="touchPlan?.readout && readout?.length"
          class="cabinet-readout"
          aria-label="Run status"
          :style="placedAt(touchPlan.readout, true)"
        >
          <template v-for="(row, index) in readoutRows" :key="index">
            <div
              class="cabinet-readout-row"
              :class="{ 'cabinet-readout-row--head': index === 0 }"
              :style="row.color ? { color: row.color } : undefined"
            >
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </div>
            <div
              v-if="index === 0"
              class="cabinet-readout-spoken"
              aria-live="polite"
              aria-atomic="true"
            >
              <template v-if="readoutSpoken">
                <dt>{{ readoutSpoken.label }}</dt>
                <dd>{{ readoutSpoken.value }}</dd>
              </template>
            </div>
          </template>
        </dl>
        <p
          v-if="touchPlan?.hint"
          class="cabinet-rotate-hint"
          :style="placedAt(touchPlan.hint, true)"
        >
          <span aria-hidden="true">⟳</span> Turn sideways for a bigger view
        </p>
        <!-- Always on screen while locked: the way out, and fullscreen. -->
        <div
          class="cabinet-corner-chips"
          :style="placedAt(touchPlan?.cornerChips)"
        >
          <button
            type="button"
            class="cabinet-corner-chip"
            aria-label="Leave the game (pauses it)"
            title="Leave"
            @click="leaveGame"
          >
            <span aria-hidden="true">✕</span>
          </button>
          <button
            v-if="canFullscreen"
            type="button"
            class="cabinet-corner-chip"
            :aria-label="fullscreen ? 'Exit fullscreen' : 'Fullscreen'"
            :aria-pressed="fullscreen"
            :title="fullscreen ? 'Exit fullscreen' : 'Fullscreen'"
            @click="toggleFullscreen"
          >
            <span aria-hidden="true">{{ fullscreen ? '⤡' : '⤢' }}</span>
          </button>
        </div>
        <div
          v-for="seat in pinballPad || paddleMode ? [] : seatList"
          :key="seat"
          class="cabinet-cluster"
          :class="`cabinet-cluster-${seat + 1}`"
        >
          <div
            :ref="(el) => setDpadRef(seat, el)"
            class="cabinet-dpad"
            :class="{ 'cabinet-dpad--compact': compactDpad }"
            :style="placedAt(touchPlan?.clusters[seat]?.dpad)"
            role="group"
            :aria-label="
              duo ? `Player ${seat + 1} direction pad` : 'Direction pad'
            "
            @pointerdown.prevent="onDpad($event, seat)"
            @pointermove.prevent="onDpad($event, seat)"
            @pointerup.prevent="releaseDpad(seat, $event.pointerId)"
            @pointercancel="releaseDpad(seat, $event.pointerId)"
            @lostpointercapture="releaseDpad(seat, $event.pointerId)"
          >
            <span
              v-for="pad in dpad"
              :key="pad.button"
              class="cabinet-key"
              :class="[
                pad.class,
                { 'cabinet-key-held': dpadHeld[seat]?.[pad.button] },
              ]"
              aria-hidden="true"
            >
              {{ pad.glyph }}
            </span>
          </div>
          <div
            class="cabinet-buttons"
            :class="{
              'cabinet-buttons--four': fourTouch,
              'cabinet-buttons--labelled': labelled,
            }"
            :style="placedAt(touchPlan?.clusters[seat]?.buttons)"
          >
            <template v-if="fourTouch">
              <button
                type="button"
                class="cabinet-ball cabinet-ball-x"
                :aria-label="duo ? `Player ${seat + 1} X button` : 'X button'"
                @pointerdown.prevent="holdButton($event, 'x', seat)"
                @pointerup.prevent="press('x', false, seat)"
                @pointercancel="press('x', false, seat)"
                @lostpointercapture="press('x', false, seat)"
              >
                X
                <span v-if="labelled" class="cabinet-ball-label">
                  {{ buttonLabels.x }}
                </span>
              </button>
              <button
                type="button"
                class="cabinet-ball cabinet-ball-y"
                :aria-label="duo ? `Player ${seat + 1} Y button` : 'Y button'"
                @pointerdown.prevent="holdButton($event, 'y', seat)"
                @pointerup.prevent="press('y', false, seat)"
                @pointercancel="press('y', false, seat)"
                @lostpointercapture="press('y', false, seat)"
              >
                Y
                <span v-if="labelled" class="cabinet-ball-label">
                  {{ buttonLabels.y }}
                </span>
              </button>
            </template>
            <button
              type="button"
              class="cabinet-ball cabinet-ball-b"
              :aria-label="duo ? `Player ${seat + 1} B button` : 'B button'"
              @pointerdown.prevent="holdButton($event, 'b', seat)"
              @pointerup.prevent="press('b', false, seat)"
              @pointercancel="press('b', false, seat)"
              @lostpointercapture="press('b', false, seat)"
            >
              B
              <span v-if="labelled" class="cabinet-ball-label">
                {{ buttonLabels.b }}
              </span>
            </button>
            <button
              type="button"
              class="cabinet-ball cabinet-ball-a"
              :aria-label="duo ? `Player ${seat + 1} A button` : 'A button'"
              @pointerdown.prevent="holdButton($event, 'a', seat)"
              @pointerup.prevent="press('a', false, seat)"
              @pointercancel="press('a', false, seat)"
              @lostpointercapture="press('a', false, seat)"
            >
              A
              <span v-if="labelled" class="cabinet-ball-label">
                {{ buttonLabels.a }}
              </span>
            </button>
          </div>
          <div
            v-if="aiming && seat === 0"
            :ref="setAimRef"
            class="cabinet-aim"
            role="group"
            aria-label="Aim stick"
            @pointerdown.prevent="onAim"
            @pointermove.prevent="onAim"
            @pointerup.prevent="releaseAim"
            @pointercancel="releaseAim"
            @lostpointercapture="releaseAim"
          >
            <span
              class="cabinet-aim-knob"
              :style="{
                transform: `translate(${aimKnob.x * 60}%, ${aimKnob.y * 60}%)`,
              }"
              aria-hidden="true"
            />
          </div>
          <span
            v-if="duo"
            class="cabinet-seat-tag"
            :style="placedAt(touchPlan?.clusters[seat]?.tag)"
            aria-hidden="true"
          >
            {{ seat + 1 }}P
          </span>
        </div>
      </div>

      <div
        v-else-if="!locked && (!spectrumIntegrated || phase !== 'playing')"
        class="cabinet-panel"
      >
        <p v-if="!touchControls && duo" class="cabinet-hint">
          1P: WASD · Space or F = A · G or X = B
          <template v-if="fourButtons">· R = X · T = Y</template>
          &nbsp;·&nbsp; 2P: arrows · / = A · . or right Shift = B
          <template v-if="fourButtons">· ; = X · ' = Y</template>
          &nbsp;·&nbsp;
          <template v-if="players > 2">
            {{ players === 3 ? '3P' : '3P and 4P' }}: a gamepad each
            &nbsp;·&nbsp;
          </template>
          Enter = Start · P pauses · a gamepad each works too
        </p>
        <p v-else-if="!touchControls && twinStick" class="cabinet-hint">
          WASD move · arrows aim and spray · Space or Z = A · X or Shift = B ·
          Enter = Start · P pauses · gamepads: right stick aims
        </p>
        <p
          v-else-if="!touchControls && meta?.touchLayout === 'pinball'"
          class="cabinet-hint"
        >
          Left / right = flippers · hold Down, release to launch · Up nudges
          (nudge too often and it TILTs) · Enter = Start · P pauses · gamepads
          work too
        </p>
        <p
          v-else-if="!touchControls && props.slug === 'save-the-plumber'"
          class="cabinet-hint"
        >
          WASD / arrows move · Space / Up jump · Shift sprint · E wrench · F
          special · Down duck / pipe · Enter start · P pause
        </p>
        <p v-else-if="!touchControls && fourButtons" class="cabinet-hint">
          Arrows or WASD move · Space or Z = A · X or Shift = B · C = X · V = Y
          · Enter = Start · P pauses · gamepads work too
        </p>
        <p v-else-if="!touchControls" class="cabinet-hint">
          Arrows or WASD move · Space or Z = A · X or Shift = B · Enter = Start
          · P pauses · gamepads work too
        </p>
        <div class="cabinet-switches">
          <label
            v-if="props.slug === 'zuzu-ghost-trail' && choosingPlayers"
            class="flex items-center gap-1 text-xs"
          >
            Trail slot
            <select
              class="select select-xs"
              aria-label="Ghost Trail campaign save slot"
              :value="store.ghostSlot"
              @focus="releaseInterruptedInput"
              @keydown.stop
              @keyup.stop
              @change="chooseGhostSlot"
            >
              <option
                v-for="(save, index) in store.ghostSlotSaves()"
                :key="index"
                :value="index"
              >
                {{ index + 1 }} · {{ ghostSlotSummary(save) }}
              </option>
            </select>
          </label>
          <button
            type="button"
            class="cabinet-switch cabinet-start"
            @pointerdown.prevent="holdButton($event, 'start')"
            @pointerup.prevent="press('start', false)"
            @pointercancel="press('start', false)"
            @lostpointercapture="press('start', false)"
          >
            {{ phase === 'paused' ? 'Resume' : 'Start' }}
          </button>
          <button
            v-if="meta?.touchLayout === 'pinball'"
            type="button"
            class="cabinet-switch"
            title="Bump the cabinet to shake a ball loose (Up key). Nudge again before it settles and it warns; a third time and the table TILTs."
            @pointerdown.prevent="holdButton($event, 'up')"
            @pointerup.prevent="press('up', false)"
            @pointercancel="press('up', false)"
            @lostpointercapture="press('up', false)"
          >
            Nudge
          </button>
          <button
            v-if="maxPlayers > 1"
            type="button"
            class="cabinet-switch"
            :disabled="!canChangePlayers"
            :title="
              canChangePlayers
                ? 'Same-device co-op: adjust seats here'
                : props.slug === 'rainbow-bullet-hell-space-princess'
                  ? 'Pause to change local pilots'
                  : 'Pick players on the title screen'
            "
            @click="onPlayersClick"
          >
            {{ players === 1 ? '1 player' : `${players} players` }}
          </button>
          <button
            v-if="!touchControls"
            type="button"
            class="cabinet-switch"
            :aria-pressed="phase === 'paused'"
            @click="togglePause"
          >
            {{ phase === 'paused' ? 'Resume' : 'Pause' }}
          </button>
          <button
            v-if="compactPanel"
            type="button"
            class="cabinet-switch cabinet-settings-toggle"
            :aria-expanded="settingsOpen"
            aria-controls="cabinet-settings"
            @click="toggleSettings"
          >
            Settings
          </button>
          <div
            v-show="!compactPanel || settingsOpen"
            id="cabinet-settings"
            class="cabinet-settings"
            :class="{ 'cabinet-settings--popover': compactPanel }"
            :style="compactPanel ? settingsBox : undefined"
            role="group"
            aria-label="Cabinet settings"
          >
            <GameHeaderPin class="cabinet-switch" />
            <button
              v-if="hasGuide"
              type="button"
              class="cabinet-switch"
              :aria-pressed="guideOpen"
              :disabled="!guideOpen && !canOpenGuide"
              title="How this table plays"
              @click="toggleGuide"
            >
              {{ guideOpen ? 'Close guide' : 'Table guide' }}
            </button>
            <button
              type="button"
              class="cabinet-switch"
              :aria-pressed="muted"
              @click="toggleMute"
            >
              {{ muted ? 'Sound off' : 'Sound on' }}
            </button>
            <label class="cabinet-switch cabinet-volume">
              <span>Vol</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="volume"
                :disabled="muted"
                aria-label="Arcade volume"
                @input="onVolumeInput"
              />
            </label>
            <button
              type="button"
              class="cabinet-switch"
              :aria-pressed="crt"
              @click="toggleCrt"
            >
              {{ crt ? 'CRT on' : 'CRT off' }}
            </button>
            <button
              v-if="meta?.difficulty"
              type="button"
              class="cabinet-switch"
              :title="`Difficulty: ${difficultyName}. Click to change; it applies from the next game.`"
              @click="cycleDifficulty"
            >
              {{ difficultyName }}
            </button>
            <button
              v-if="meta?.touchLayout === 'pinball'"
              type="button"
              class="cabinet-switch"
              :aria-pressed="stillCamera"
              title="A still camera never sweeps, and cuts instead of panning"
              @click="toggleStillCamera"
            >
              {{ stillCamera ? 'Camera still' : 'Camera moves' }}
            </button>
            <button
              v-else-if="meta?.calmMotion"
              type="button"
              class="cabinet-switch"
              :aria-pressed="stillCamera"
              title="Calm motion: no screen flashes or shockwaves, fewer sparks and slower scenery"
              @click="toggleStillCamera"
            >
              {{ stillCamera ? 'Motion calm' : 'Motion full' }}
            </button>
            <button
              v-if="meta?.highContrast"
              type="button"
              class="cabinet-switch"
              :aria-pressed="highContrast"
              title="High-contrast shots: every enemy shot sits on a solid black disc with a white ring"
              @click="toggleHighContrast"
            >
              {{ highContrast ? 'Shots bold' : 'Shots normal' }}
            </button>
            <button
              v-if="meta?.comms"
              type="button"
              class="cabinet-switch"
              :title="`Comms: ${COMMS_TITLES[comms]} Click to change.`"
              @click="cycleComms"
            >
              {{ COMMS_NAMES[comms] }}
            </button>
            <button
              v-if="meta?.remap"
              type="button"
              class="cabinet-switch"
              :aria-expanded="remapOpen"
              aria-controls="cabinet-remap"
              title="Give each action button a key of your own"
              @click="toggleRemap"
            >
              Keys
            </button>
            <div
              v-if="meta?.remap && remapOpen"
              id="cabinet-remap"
              class="cabinet-remap"
              role="group"
              aria-label="Your keys for the action buttons"
            >
              <span v-for="button in REMAPPABLE_BUTTONS" :key="button">
                <button
                  type="button"
                  class="cabinet-switch"
                  :aria-pressed="remapListening === button"
                  :aria-label="
                    remapListening === button
                      ? `Press a key for ${button.toUpperCase()}, or Escape to cancel`
                      : `${button.toUpperCase()}: ${remapLabel(button)}. Change`
                  "
                  @click="listenForKey(button)"
                >
                  {{ button.toUpperCase() }}
                  {{
                    remapListening === button
                      ? '…press a key'
                      : remapLabel(button)
                  }}
                </button>
              </span>
              <button type="button" class="cabinet-switch" @click="resetRemap">
                Default keys
              </button>
              <span class="cabinet-remap-note" aria-live="polite">{{
                remapNote
              }}</span>
            </div>
            <button
              type="button"
              class="cabinet-switch"
              :title="`Render style: ${RENDER_STYLE_NAMES[renderStyle]} (click for ${RENDER_STYLE_NAMES[otherStyle]})`"
              @click="toggleRenderStyle"
            >
              {{ RENDER_STYLE_NAMES[renderStyle] }}
            </button>
            <button
              type="button"
              class="cabinet-switch"
              :aria-pressed="fullscreen"
              @click="toggleFullscreen"
            >
              {{ fullscreen ? 'Exit fullscreen' : 'Fullscreen' }}
            </button>
            <span class="cabinet-coin">Free play</span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
// /components/arcade/arcade-cabinet.vue
//
// One Kind Robots Arcade cabinet (conductor kr-arcade): marquee, CRT screen
// in a painted bezel, control panel. Runs the attract loop (title, how to
// play, high scores, demo), the game, game over and three-initial entry.
// The flow itself is the pure reducer in utils/arcade/machine.ts.

import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useArcadeStore } from '@/stores/arcadeStore'
import { useArcadeExteriorArtStore } from '@/stores/arcadeExteriorArtStore'
import ArcadePinballTouch from './arcade-pinball-touch.vue'
import {
  directionsAtDpadPoint,
  type DpadDirection,
} from '../../utils/arcade/dpad'
import { useUserStore } from '@/stores/userStore'
import type { CSSProperties } from 'vue'
import {
  fitDisplay,
  MAX_DPR,
  MAX_HD_CANVAS_PIXELS,
  MOBILE_HD_CANVAS_PIXELS,
  RENDER_STYLE_NAMES,
  type DisplayFit,
  type RenderStyle,
} from '~/utils/arcade/display'
import {
  evaluateRenderBudget,
  RENDER_BUDGET_WINDOW,
} from '~/utils/arcade/renderBudget'
import {
  ARCADE_GAMES,
  findArcadeGame,
  loadArcadeGame,
} from '~/utils/arcade/games'
import {
  AIM_KEYS,
  applyKeyRemap,
  ArcadeInput,
  assignPads,
  isRemappableCode,
  REMAPPABLE_BUTTONS,
  type RemappableButton,
  keepPads,
  KEY_MAP,
  P1_KEYS,
  P2_KEYS,
  SAVE_PLUMBER_KEYS,
  readFourButtonPad,
  readGhostTrailPad,
  readPinballPad,
  stickAim,
  TWIN_KEYS,
} from '~/utils/arcade/input'
import { startFixedLoop, TICK_MS, type FixedLoop } from '~/utils/arcade/loop'
import {
  arcadeReducer,
  ATTRACT_PHASES,
  initialArcadeState,
  qualifiesForBoard,
  type ArcadeEvent,
  type ArcadePhase,
} from '~/utils/arcade/machine'
import {
  asMusicLoop,
  createArcadeSound,
  type MusicLoop,
} from '~/utils/arcade/sound'
import {
  createArcadeSoundtrack,
  type ArcadeSoundtrack,
} from '~/utils/arcade/soundtrackMixer'
import {
  isArcadeMusicScene,
  type ArcadeMusicScene,
} from '~/utils/arcade/soundtrackBriefs'
import { setGamePageLock } from '~/utils/arcade/pageLock'
import {
  planTouchStage,
  type TouchBox,
  type TouchStagePlan,
} from '~/utils/arcade/touchStage'
import { drawText, lineStep, measureText } from '~/utils/arcade/font'
import { mulberry32 } from '~/utils/arcade/curve'
import { INITIALS_ALPHABET, isAllowedInitials } from '~/utils/arcade/initials'
import {
  initialsFromUsername,
  spectrumBoardKey,
  brickDailyBoard,
  brickDailyDate,
  isBrickDailyBoard,
  hedgeDailyBoard,
  isHedgeDailyBoard,
  type SpectrumRankedMode,
} from '~/utils/arcade/leaderboard'
import { masteryLine, masteryProgress } from '~/utils/arcade/mastery'
import {
  campaignKeysFor,
  ghostSlotSummary,
} from '~/utils/arcade/campaignCloudKeys'
import {
  ARCADE_COMMS,
  ARCADE_DIFFICULTIES,
  isWebGLInstance,
  type ArcadeComms,
  type ArcadeButton,
  type ArcadeGameModule,
  type ArcadeGameOptions,
  type ArcadeGuidePage,
  type ArcadeMasteryGoal,
  type ArcadePlayableInstance,
  type ArcadeReadoutRow,
  type InputFrame,
} from '~/utils/arcade/types'
import type { PlumberTrialResult } from '~/utils/arcade/games/savePlumberTrial'
import { RAINBOW_SAVE_GAME } from '~/utils/arcade/games/rainbowSaveSlots'

const props = defineProps<{
  slug: string
  contained?: boolean
  suspended?: boolean
  rainbowReplay?: unknown
  plumberLaunch?: 'new' | 'continue'
  plumberTrial?: ArcadeGameOptions['plumberTrial']
}>()
const contained = computed(() => props.contained === true)
const isRainbowReplay = computed(
  () =>
    props.slug === 'rainbow-bullet-hell-space-princess' &&
    props.rainbowReplay != null,
)
const emit = defineEmits<{
  (e: 'scored', score: number): void
  (e: 'trial', result: PlumberTrialResult): void
  (e: 'rainbow-quest', metric: string): void
}>()

const store = useArcadeStore()
const userStore = useUserStore()
const meta = computed(() => findArcadeGame(props.slug))
/** A WebGL game draws on a stage canvas under the 2D UI canvas. */
const isWebGLCabinet = computed(() => meta.value?.renderMode === 'webgl')

/** The most players a cabinet seats on one device. */
const MAX_SEATS = 4

const cabinetRef = ref<HTMLDivElement | null>(null)
const fullscreen = ref(false)
const screenRef = ref<HTMLDivElement | null>(null)
const wrapRef = ref<HTMLDivElement | null>(null)
/** Bezel width (px) that fits the space actually left for the screen while locked. */
const fittedWidth = ref(0)
/** The measured height a full-screen 3D cabinet's screen takes (0: the meta's aspect). */
const fittedHeight = ref(0)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const stageRef = ref<HTMLCanvasElement | null>(null)
const phase = ref<ArcadePhase>('title')
const muted = computed(() => store.muted)
const volume = computed(() => store.volume)
const crt = computed(() => store.crt)
const stillCamera = computed(() => store.stillCamera)
const highContrast = computed(() => store.highContrast)
const comms = computed(() => store.comms)
const COMMS_NAMES: Record<ArcadeComms, string> = {
  full: 'Comms full',
  essential: 'Comms story',
  off: 'Comms off',
}
const COMMS_TITLES: Record<ArcadeComms, string> = {
  full: 'every story scene and in-flight callout.',
  essential: 'story scenes only; in-flight callouts stay quiet.',
  off: 'no crew chatter, except the ending.',
}
const difficulty = computed(() => store.difficultyFor(props.slug))
/** The cabinet's own name for the chosen difficulty (meta.difficulty lists them easiest first). */
const difficultyName = computed(
  () =>
    meta.value?.difficulty?.[ARCADE_DIFFICULTIES.indexOf(difficulty.value)] ??
    '',
)
const renderStyle = computed(() => store.styleFor(props.slug))
const otherStyle = computed<RenderStyle>(() =>
  renderStyle.value === 'hd' ? 'pixel' : 'hd',
)
/** The canvas's current fit (display.ts): backing size, scale, CSS width, filtering. */
const fit = ref<DisplayFit>({
  canvasWidth: 1,
  canvasHeight: 1,
  scale: 1,
  cssWidth: 0,
  smoothing: true,
  rendering: 'auto',
})
/** Pixel style shows the canvas at a whole multiple, centred; HD fills the screen. */
const canvasStyle = computed<CSSProperties>(() => {
  const info = meta.value
  const shown = fit.value
  const base = { imageRendering: shown.rendering }
  if (!info || !shown.cssWidth) return base
  if (fillsScreen.value)
    return {
      ...base,
      position: 'absolute',
      inset: '0',
      margin: 'auto',
      width: `${shown.cssWidth}px`,
      height: `${(shown.cssWidth * info.height) / info.width}px`,
    }
  if (renderStyle.value === 'hd') return base
  return {
    ...base,
    position: 'absolute',
    inset: '0',
    margin: 'auto',
    width: `${shown.cssWidth}px`,
    height: `${(shown.cssWidth * info.height) / info.width}px`,
  }
})
const touchControls = ref(false)
const paddleTouchX = ref<number | null>(null)
let paddlePointer: number | null = null
const paddleActions = ref<Partial<Record<'a' | 'b', string>>>({})
/** The game's status in words (ArcadeGameInstance.readout), sampled a few times a second for an upright phone. */
const readout = ref<readonly ArcadeReadoutRow[] | null>(null)
let readoutKey = ''
function syncReadout(game: ArcadePlayableInstance | null) {
  const next =
    game && 'readout' in game && touchPlan.value?.readout
      ? (game.readout ?? null)
      : null
  const key = next ? JSON.stringify(next) : ''
  if (key === readoutKey) return
  readoutKey = key
  readout.value = next
}
/** The readout's status rows, and the line of dialogue playing (shown and announced under the head row). */
const readoutRows = computed(() =>
  (readout.value ?? []).filter((row) => !row.spoken),
)
const readoutSpoken = computed(
  () => readout.value?.find((row) => row.spoken) ?? null,
)
const compactDpad = computed(
  () => props.slug === 'rainbow-bullet-hell-space-princess' || labelled.value,
)
/** A game's names for its face buttons: shown on big touch buttons (solo only). */
const buttonLabels = computed(() => meta.value?.buttonLabels ?? {})
const labelled = computed(
  () => !duo.value && Object.keys(buttonLabels.value).length > 0,
)
/** Directions held on each seat's touch d-pad. */
const dpadHeld = ref<Array<Record<DpadDirection, boolean>>>(
  Array.from({ length: MAX_SEATS }, () => noDirections()),
)
/** Players seated: the title screen's switch, for games that seat more than one. */
const players = ref(1)
const maxPlayers = computed(() =>
  Math.min(MAX_SEATS, meta.value?.maxPlayers ?? 1),
)
const duo = computed(() => players.value > 1)
/** A twin-stick game played solo (t-027): the arrows, the right stick or a touch stick aim. */
const twinStick = computed(() => meta.value?.twinStick === true && !duo.value)
const fourButtons = computed(() => meta.value?.fourButtons === true)
/** X and Y on screen: solo always, co-op where the planned layout has room for them. */
const fourTouch = computed(
  () =>
    fourButtons.value && (!duo.value || touchPlan.value?.fourButtons === true),
)
/** Aiming is live only while such a game plays, so menus keep the arrows. */
const aiming = computed(() => twinStick.value && phase.value === 'playing')
/** The game's own menu is up mid-play (ArcadeGameInstance.menuOpen). */
const gameMenu = ref(false)
/** The arrows aim only while aiming and no game menu wants them for its cursor. */
const arrowsAim = computed(() => aiming.value && !gameMenu.value)
const seatList = computed(() =>
  Array.from({ length: players.value }, (_, seat) => seat),
)
const choosingPlayers = computed(() => ATTRACT_PHASES.includes(phase.value))
const canChangePlayers = computed(
  () =>
    choosingPlayers.value ||
    (props.slug === 'rainbow-bullet-hell-space-princess' &&
      phase.value === 'paused'),
)
/** Gamepads connected right now. */
const padCount = ref(0)
/**
 * Seats somebody can actually play from: every seat on a touch screen (each
 * gets controls), otherwise the two keyboard seats plus one per gamepad.
 */
const seatLimit = computed(() =>
  touchControls.value
    ? maxPlayers.value
    : Math.min(maxPlayers.value, 2 + padCount.value),
)
const loadError = ref('')
/** A frame that threw (the loop carries on): said once, cleared on resume. */
const snag = ref('')
const marqueeArt = ref('/images/arcade/cabinet-marquee.webp')

let machine = initialArcadeState()
let gameModule: ArcadeGameModule | null = null
let game: ArcadePlayableInstance | null = null
let demoGame: ArcadePlayableInstance | null = null
let sound: ArcadeSoundtrack | null = null
let loop: FixedLoop | null = null
let adaptiveCanvasPixels = MAX_HD_CANVAS_PIXELS
const frameRenderTimes: number[] = []
let resizeObserver: ResizeObserver | null = null
let wrapObserver: ResizeObserver | null = null
const input = new ArcadeInput(
  props.slug === 'save-the-plumber' ? SAVE_PLUMBER_KEYS : KEY_MAP,
  props.slug === 'zuzu-ghost-trail'
    ? readGhostTrailPad
    : props.slug === 'kind-pinball' || props.slug === 'zuzu-pinball'
      ? readPinballPad
      : findArcadeGame(props.slug)?.fourButtons
        ? readFourButtonPad
        : undefined,
)
/**
 * Every seat's controls, read only while seated: player 2 has the arrows,
 * players 3 and 4 a gamepad (or a touch cluster) each.
 */
const inputs = [
  input,
  new ArcadeInput(P2_KEYS),
  new ArcadeInput({}),
  new ArcadeInput({}),
]
const titleArt = typeof Image === 'undefined' ? null : new Image()
let titleArtReady = false
let ticks = 0
let lastScore = 0
let lastLevel = 1
let qualifies = false
let initials = ['A', 'A', 'A']
let cursor = 0
let initialsNote = ''
let submitting = false
let demoSeed = 1

function noDirections(): Record<DpadDirection, boolean> {
  return { up: false, down: false, left: false, right: false }
}

function seatInput(seat: number): ArcadeInput {
  return inputs[seat] ?? input
}

const dpad: Array<{
  button: DpadDirection
  glyph: string
  label: string
  class: string
}> = [
  { button: 'up', glyph: '▲', label: 'Up', class: 'cabinet-key-up' },
  { button: 'left', glyph: '◀', label: 'Left', class: 'cabinet-key-left' },
  { button: 'right', glyph: '▶', label: 'Right', class: 'cabinet-key-right' },
  { button: 'down', glyph: '▼', label: 'Down', class: 'cabinet-key-down' },
]

// While a touch game is in progress the cabinet pins itself to the viewport
// and swallows every gesture, so mashing the controls can't scroll, zoom or
// resize the page. Pausing unlocks it again (the way back out).
const LOCKED_PHASES: ArcadePhase[] = ['playing', 'gameover', 'initials']
const locked = computed(
  () => touchControls.value && LOCKED_PHASES.includes(phase.value),
)

// A game with its own touch layout (Kind Pinball, t-010) takes over the
// whole screen while it plays; initials and the rest keep the d-pad.
const pinballPad = computed(
  () =>
    locked.value &&
    phase.value === 'playing' &&
    meta.value?.touchLayout === 'pinball',
)
const paddleMode = computed(
  () =>
    locked.value &&
    phase.value === 'playing' &&
    meta.value?.touchLayout === 'paddle' &&
    !gameMenu.value,
)
const spectrumIntegrated = computed(
  () => meta.value?.touchLayout === 'spectrum',
)
const spectrumPlayButtons = [
  { button: 'left', glyph: '◀', label: 'Aim left' },
  { button: 'a', glyph: 'FIRE', label: 'Fire' },
  { button: 'right', glyph: '▶', label: 'Aim right' },
] as const
const spectrumInitialButtons = [
  ...dpad.map(({ button, glyph, label }) => ({ button, glyph, label })),
  { button: 'a', glyph: 'OK', label: 'Confirm letter' },
] as const
const pinballPadRef = ref<{ release(): void } | null>(null)
/** The plunger's pull from a finger on the lane (0..1), or null. */
const pinballPull = ref<number | null>(null)
/** The touch hints show until the first ball of the visit is lost. */
const pinballHints = ref(true)
let hintLives: number | null = null

// On the page, small-viewport units (svh) don't change when a phone's URL bar
// slides in and out, so the screen keeps one size. While locked, the screen is
// fitted to the space measured around it instead (fitScreen), so no resize,
// rotation or split view can push part of it off screen.
const screenMaxWidth = computed(() => {
  if (
    (locked.value || fullscreen.value || contained.value) &&
    fittedWidth.value > 0
  )
    return `${fittedWidth.value}px`
  if (contained.value) return '100%'
  const ratio = (meta.value?.width ?? 4) / (meta.value?.height ?? 3)
  return `min(100%, calc(62svh * ${ratio.toFixed(4)}))`
})

/**
 * Fullscreen or pinned, a 3D cabinet's screen takes the whole play area at
 * any shape (kind-pinball/t-025): the table's camera fits the playfield and
 * the room around the machine fills the rest, as on a console pinball game.
 * Its 2D layer (attract, pause, guide) keeps the meta's shape, centred.
 */
const fillsScreen = computed(
  () => isWebGLCabinet.value && (locked.value || fullscreen.value),
)

const screenStyle = computed<CSSProperties>(() =>
  fillsScreen.value && fittedHeight.value > 0
    ? // The splash shows round the attract screens until the 3D stage draws.
      { height: `${fittedHeight.value}px`, background: 'transparent' }
    : { aspectRatio: `${meta.value?.width ?? 4} / ${meta.value?.height ?? 3}` },
)

/**
 * A game that keeps its touch controls off the stage (meta.touchClearStage) gets a planned layout
 * while it plays: the stage fits what the controls leave, and each control sits where the plan says.
 */
const clearStageWanted = computed(
  () =>
    meta.value?.touchClearStage === true &&
    locked.value &&
    !pinballPad.value &&
    !paddleMode.value &&
    !aiming.value &&
    // Labelled solo buttons are planned at their larger size; labelled pairs never are.
    (!labelled.value || (fourButtons.value && !duo.value)),
)
const safeProbeRef = ref<HTMLDivElement | null>(null)
/** The area inside the safe-area insets, and the insets, measured by fitScreen. */
const touchArea = ref<
  (TouchBox & { right: number; bottom: number; viewportMin: number }) | null
>(null)
const touchPlan = computed<TouchStagePlan | null>(() => {
  const area = touchArea.value
  if (!clearStageWanted.value || !area) return null
  return planTouchStage(
    {
      area,
      aspect: (meta.value?.width ?? 4) / (meta.value?.height ?? 3),
      seats: players.value,
      fourButtons: fourButtons.value,
      labelled: labelled.value,
      minShare: meta.value?.touchClearMinShare,
      cornerChips: canFullscreen.value ? 2 : 1,
    },
    area.viewportMin,
  )
})
const wrapStyle = computed<CSSProperties | undefined>(() => {
  const plan = touchPlan.value
  const area = touchArea.value
  if (!plan || !area) return undefined
  const { reserve } = plan
  return {
    padding: `${area.top + reserve.top}px ${area.right + reserve.right}px ${area.bottom + reserve.bottom}px ${area.left + reserve.left}px`,
    alignItems: plan.align,
  }
})

/** Inline position for a planned control (none without a plan, so the stylesheet places it). */
function placedAt(box: TouchBox | null | undefined, sized = false) {
  if (!box) return undefined
  return {
    left: `${box.left}px`,
    top: `${box.top}px`,
    right: 'auto',
    bottom: 'auto',
    ...(sized ? { width: `${box.width}px`, height: `${box.height}px` } : {}),
  }
}

function measureTouchArea(wrap: HTMLElement) {
  const probe = safeProbeRef.value
  const style = probe ? getComputedStyle(probe) : null
  const inset = (value: string | undefined) => parseFloat(value ?? '') || 0
  const top = inset(style?.paddingTop)
  const right = inset(style?.paddingRight)
  const bottom = inset(style?.paddingBottom)
  const left = inset(style?.paddingLeft)
  const next = {
    left,
    top,
    right,
    bottom,
    width: wrap.clientWidth - left - right,
    height: wrap.clientHeight - top - bottom,
    viewportMin: Math.min(wrap.clientWidth, wrap.clientHeight),
  }
  const now = touchArea.value
  if (
    !now ||
    (Object.keys(next) as Array<keyof typeof next>).some(
      (key) => Math.abs(now[key] - next[key]) > 0.5,
    )
  )
    touchArea.value = next
}

/**
 * A contained cabinet on a short or narrow screen (meta.compactSettings) keeps only Start, the
 * player switch and one Settings button under (or, sideways, beside) its screen; the other
 * switches open in a pop-over over the screen, so the title screen keeps the height.
 */
const shortScreen = ref(false)
const landscapeScreen = ref(false)
let screenQueries: MediaQueryList[] = []
const compactPanel = computed(
  () =>
    meta.value?.compactSettings === true &&
    contained.value &&
    shortScreen.value &&
    !locked.value &&
    !fullscreen.value,
)
const sidePanel = computed(() => compactPanel.value && landscapeScreen.value)
const exterior = useArcadeExteriorArtStore()
const showExterior = computed(
  () => !locked.value && !fullscreen.value && !sidePanel.value,
)
watch(
  () => [props.slug, showExterior.value] as const,
  ([slug, visible]) => {
    if (visible) void exterior.load(slug)
    else exterior.clear()
  },
  { immediate: true },
)
onBeforeUnmount(() => exterior.clear())

const settingsOpen = ref(false)
const settingsBox = ref<CSSProperties>({})

function readScreenQueries() {
  shortScreen.value = screenQueries[0]?.matches ?? false
  landscapeScreen.value = screenQueries[1]?.matches ?? false
}

function toggleSettings() {
  settingsOpen.value = !settingsOpen.value
  if (settingsOpen.value) placeSettings()
}

/** The pop-over covers the screen, inside the cabinet, whatever side the switches are on. */
function placeSettings() {
  const cabinet = cabinetRef.value
  const wrap = wrapRef.value
  if (!cabinet || !wrap) return
  const outer = cabinet.getBoundingClientRect()
  const inner = wrap.getBoundingClientRect()
  const top = Math.max(inner.top, 0)
  settingsBox.value = {
    left: `${inner.left - outer.left - cabinet.clientLeft + 6}px`,
    top: `${top - outer.top - cabinet.clientTop + 6}px`,
    width: `${Math.max(0, inner.width - 12)}px`,
    height: `${Math.max(0, inner.bottom - top - 12)}px`,
  }
}

/** Size the bezel to the largest screen that fits the measured play area. */
function fitScreen() {
  const wrap = wrapRef.value
  if ((!locked.value && !fullscreen.value && !contained.value) || !wrap) {
    fittedWidth.value = 0
    fittedHeight.value = 0
    return
  }
  if (clearStageWanted.value) {
    measureTouchArea(wrap)
    const plan = touchPlan.value
    if (plan) {
      fittedWidth.value = plan.stage.width
      fittedHeight.value = 0
      return
    }
  }
  if (settingsOpen.value) placeSettings()
  const style = getComputedStyle(wrap)
  const width =
    wrap.clientWidth -
    parseFloat(style.paddingLeft) -
    parseFloat(style.paddingRight)
  const height =
    wrap.clientHeight -
    parseFloat(style.paddingTop) -
    parseFloat(style.paddingBottom)
  if (width <= 0 || height <= 0) {
    fittedWidth.value = 0
    return
  }
  if (fillsScreen.value) {
    fittedWidth.value = Math.floor(width)
    fittedHeight.value = Math.floor(height)
    return
  }
  fittedHeight.value = 0
  const ratio = (meta.value?.width ?? 4) / (meta.value?.height ?? 3)
  if (contained.value && !locked.value && !fullscreen.value) {
    // Two 6px bezel insets must fit alongside the aspect-locked canvas.
    const insets = 12
    fittedWidth.value = Math.max(
      0,
      Math.floor(
        Math.min(width, Math.max(0, height - insets) * ratio + insets),
      ),
    )
    return
  }
  fittedWidth.value = Math.max(0, Math.floor(Math.min(width, height * ratio)))
}

// Safari before 16.4 (older iPads) has only the webkit-prefixed API.
type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitFullscreenEnabled?: boolean
  webkitExitFullscreen?: () => Promise<void> | void
}
type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void
}

function fullscreenElement(): Element | null {
  const doc = document as WebkitDocument
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}

/** Whether this browser can put the cabinet fullscreen (iPhones cannot). */
const canFullscreen = ref(false)

function syncFullscreen() {
  fullscreen.value = fullscreenElement() === cabinetRef.value
  void nextTick(fitScreen)
}

async function toggleFullscreen() {
  const cabinet = cabinetRef.value as WebkitElement | null
  if (!cabinet) return
  const doc = document as WebkitDocument
  try {
    if (fullscreenElement() === cabinet) {
      if (doc.exitFullscreen) await doc.exitFullscreen()
      else await doc.webkitExitFullscreen?.()
    } else if (!fullscreenElement()) {
      if (cabinet.requestFullscreen) await cabinet.requestFullscreen()
      else await cabinet.webkitRequestFullscreen?.()
    }
  } catch {
    fullscreen.value = fullscreenElement() === cabinet
  }
}

/** The way out of locked touch play: pause (which unlocks) and leave fullscreen. */
function leaveGame() {
  if (machine.phase === 'playing') togglePause()
  if (fullscreenElement() === cabinetRef.value) void toggleFullscreen()
}

/**
 * A frame threw. The loop carries on (utils/arcade/loop.ts); a game in play
 * pauses, so the page is back and the player can resume or leave, and the
 * screen says what happened instead of freezing silently.
 */
let loopErrors = 0
function onLoopError(error: unknown) {
  loopErrors++
  if (loopErrors <= 3) console.error('[arcade] a frame failed', error)
  if (machine.phase === 'playing') {
    dispatch({ type: 'pause' })
    snag.value = 'Something went wrong, so the game paused. Resume to play on.'
  } else if (machine.phase !== 'paused') {
    snag.value = 'Something went wrong. Reload the page if this sticks.'
  }
}

const spectrumRankMode = ref<SpectrumRankedMode>('story')
const brickDailyRank = ref<string | null>(null)
const boardGame = computed(() =>
  props.slug === 'superkate-spectrum'
    ? spectrumBoardKey(spectrumRankMode.value)
    : (brickDailyRank.value ?? props.slug),
)
const board = computed(() => store.board(boardGame.value, 'all'))
function fetchCabinetBoards() {
  const keys =
    props.slug === 'superkate-spectrum'
      ? [spectrumBoardKey('story'), spectrumBoardKey('classic')]
      : props.slug === 'brick-bloom'
        ? [props.slug, brickDailyBoard(brickDailyDate())]
        : props.slug === 'hedgehog-crossing'
          ? [props.slug, hedgeDailyBoard(brickDailyDate())]
          : [props.slug]
  for (const key of keys) {
    void store.fetchBoard(key, 'all')
    void store.fetchBoard(key, 'today')
  }
}
const hiScore = () => board.value[0]?.score ?? 0

function unlockArcadeAudio() {
  sound?.unlock()
  if (game && 'unlockAudio' in game && typeof game.unlockAudio === 'function') {
    game.unlockAudio()
  }
}

function press(button: ArcadeButton, down: boolean, seat = 0) {
  if (down) unlockArcadeAudio()
  // Start pinball while the touch event still has browser audio activation.
  // Waiting for the fixed-loop poll creates its WebAudio mixer too late.
  if (
    down &&
    !guide.value &&
    meta.value?.touchLayout === 'pinball' &&
    ATTRACT_PHASES.includes(machine.phase) &&
    (button === 'start' || button === 'a')
  ) {
    startGame()
    return
  }
  seatInput(seat).setTouch(button, down)
}

/** Hold a button until this finger lifts, even if it drifts off the button. */
function holdButton(event: PointerEvent, button: ArcadeButton, seat = 0) {
  capture(event.currentTarget as HTMLElement | null, event.pointerId)
  press(button, true, seat)
}

/** Best-effort pointer capture: it throws if the browser already dropped the pointer. */
function capture(target: HTMLElement | null, pointerId: number) {
  try {
    target?.setPointerCapture?.(pointerId)
  } catch {
    // The press still counts; it just isn't captured.
  }
}

/** Each seat's d-pad element, and the finger currently on it. */
const dpadEls: Array<HTMLElement | null> = Array(MAX_SEATS).fill(null)
const dpadPointers: Array<number | null> = Array(MAX_SEATS).fill(null)

function setDpadRef(seat: number, el: unknown) {
  dpadEls[seat] = el instanceof HTMLElement ? el : null
}

/** The first finger owns this seat until it lifts; other fingers cannot steal it. */
function onDpad(event: PointerEvent, seat = 0) {
  const pad = dpadEls[seat]
  if (!pad) return
  if (event.type === 'pointerdown') {
    if (dpadPointers[seat] !== null) return
    dpadPointers[seat] = event.pointerId
    capture(pad, event.pointerId)
  } else if (event.pointerId !== dpadPointers[seat]) {
    return
  }
  const rect = pad.getBoundingClientRect()
  const next = directionsAtDpadPoint(
    event.clientX,
    event.clientY,
    rect,
    compactDpad.value ? 0.1 : 0.22,
  )
  setDpad(next, seat)
}

function releaseDpad(seat = 0, pointerId?: number) {
  if (pointerId !== undefined && pointerId !== dpadPointers[seat]) return
  dpadPointers[seat] = null
  setDpad(noDirections(), seat)
}

function setDpad(next: Record<DpadDirection, boolean>, seat = 0) {
  const held = dpadHeld.value[seat] ?? noDirections()
  for (const button of ['up', 'down', 'left', 'right'] as const) {
    if (next[button] !== held[button]) press(button, next[button], seat)
  }
  dpadHeld.value[seat] = next
}

let aimEl: HTMLElement | null = null
let aimPointer: number | null = null

function setAimRef(el: unknown) {
  aimEl = el instanceof HTMLElement ? el : null
}
/** Where the aim stick's knob sits (-1..1 each way), for drawing it. */
const aimKnob = ref({ x: 0, y: 0 })

/** A finger on the aim stick: its offset from the centre is the aim. */
function onAim(event: PointerEvent) {
  const pad = aimEl
  if (!pad) return
  if (event.type === 'pointerdown') {
    aimPointer = event.pointerId
    capture(pad, event.pointerId)
    unlockArcadeAudio()
  } else if (event.pointerId !== aimPointer) {
    return
  }
  const rect = pad.getBoundingClientRect()
  const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
  const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
  const aim = stickAim(dx, dy)
  aimKnob.value = aim ?? { x: 0, y: 0 }
  input.setAimTouch(aim)
}

function releaseAim() {
  aimPointer = null
  aimKnob.value = { x: 0, y: 0 }
  input.setAimTouch(null)
}

/** Seat 1's keys: the split board while a twin-stick game plays, else the usual map with the player's own keys. */
function seatOneKeys() {
  if (duo.value) return P1_KEYS
  if (arrowsAim.value) return TWIN_KEYS
  const base = props.slug === 'save-the-plumber' ? SAVE_PLUMBER_KEYS : KEY_MAP
  return meta.value?.remap
    ? applyKeyRemap(base, store.keyRemapFor(props.slug))
    : base
}

// The Keys panel (t-044 settings): pick a face button, then press the key it should answer to.
const remapOpen = ref(false)
const remapListening = ref<RemappableButton | null>(null)
const remapNote = ref('')
/** A key's name as printed on the keyboard, near enough. */
function keyName(code: string): string {
  return code
    .replace(/^Key/, '')
    .replace(/^Digit/, '')
    .replace(/^Numpad/, 'Num ')
    .replace(/(Left|Right)$/, ' $1')
}
function remapLabel(button: RemappableButton): string {
  const code = store.keyRemapFor(props.slug)[button]
  return code ? keyName(code) : 'default'
}
function toggleRemap() {
  remapOpen.value = !remapOpen.value
  remapListening.value = null
  remapNote.value = ''
}
function listenForKey(button: RemappableButton) {
  remapListening.value = remapListening.value === button ? null : button
  remapNote.value = remapListening.value
    ? `Press a key for ${button.toUpperCase()}`
    : ''
}
function resetRemap() {
  for (const button of REMAPPABLE_BUTTONS)
    store.setKeyRemap(props.slug, button, null)
  remapListening.value = null
  remapNote.value = 'Default keys restored'
  input.setKeyMap(seatOneKeys())
  releaseRemapFocus()
}
/** While a button listens, the next key binds to it and never reaches the game. */
function onRemapKey(event: KeyboardEvent) {
  const button = remapListening.value
  if (!button) return
  event.preventDefault()
  event.stopImmediatePropagation()
  if (event.code === 'Escape') {
    remapListening.value = null
    remapNote.value = 'Unchanged'
    releaseRemapFocus()
    return
  }
  if (!isRemappableCode(event.code)) {
    remapNote.value = `${keyName(event.code)} stays reserved; try another key`
    return
  }
  store.setKeyRemap(props.slug, button, event.code)
  remapListening.value = null
  remapNote.value = `${button.toUpperCase()} now also answers to ${keyName(event.code)}`
  input.setKeyMap(seatOneKeys())
  releaseRemapFocus()
}
/**
 * Once a bind ends, drop focus from the panel: otherwise Enter (start) would also press the focused button and
 * arm it again, and the next game key would be bound instead of played.
 */
function releaseRemapFocus() {
  const focused = document.activeElement
  if (focused instanceof HTMLElement && focused.closest('#cabinet-remap'))
    focused.blur()
}

/** Let go of every touch control on every seat. */
function releaseTouch() {
  clearStagePointer()
  clearPaddlePointer()
  releaseAim()
  pinballPadRef.value?.release()
  pinballPull.value = null
  for (let seat = 0; seat < MAX_SEATS; seat++) {
    releaseDpad(seat)
    for (const button of ['a', 'b', 'x', 'y', 'start'] as const)
      seatInput(seat).setTouch(button, false)
  }
}

function togglePlayers() {
  if (!canChangePlayers.value) return
  players.value = players.value >= seatLimit.value ? 1 : players.value + 1
  store.setPlayers(props.slug, players.value)
  unlockArcadeAudio()
  sound?.play('blip')
}

/** A click leaves the switch unfocused, so Space and Enter go back to the game. */
function onPlayersClick(event: MouseEvent) {
  ;(event.currentTarget as HTMLElement | null)?.blur()
  togglePlayers()
}

/** Each seat's gamepad slot (see assignPads / keepPads). */
let padSlots: Array<number | null> = [null]

/**
 * Seat the controls: one player gets every key and pad; with more, players
 * 1 and 2 split the keyboard (WASD and the arrows), and the gamepads go
 * round. On the attract screens the seats are dealt afresh (assignPads), and
 * the remembered player count is restored as far as the controls allow;
 * during a game each pad stays with its player (keepPads).
 */
function applySeats() {
  if (typeof window === 'undefined') return
  const pads =
    typeof navigator !== 'undefined' && navigator.getGamepads
      ? Array.from(navigator.getGamepads())
          .filter((pad): pad is Gamepad => Boolean(pad))
          .map((pad) => pad.index)
      : []
  padCount.value = pads.length
  if (choosingPlayers.value) {
    const want = store.playersFor(props.slug, seatLimit.value)
    if (want !== players.value) {
      // The players watcher seats them (and calls back here).
      players.value = want
      return
    }
  }
  padSlots = choosingPlayers.value
    ? assignPads(pads, players.value)
    : keepPads(padSlots, pads, players.value)
  const slots = padSlots
  input.setPadIndex(slots[0] ?? null)
  input.setKeyMap(seatOneKeys())
  inputs.forEach((seatIn, seat) => {
    if (seat === 0) return
    if (seat < players.value) {
      seatIn.setPadIndex(slots[seat] ?? -1)
      seatIn.attach(window)
    } else {
      seatIn.detach()
      seatIn.clear()
    }
  })
}

function onContextMenu(event: Event) {
  // A long press on a touch control should never open the browser menu.
  if (touchControls.value) event.preventDefault()
}

/** Lock page scrolling while the cabinet is pinned (and undo it after). */
let pageLocked = false

/** No page scroll or zoom while a touch game runs (see utils/arcade/pageLock). */
function setPageLock(on: boolean) {
  if (on === pageLocked) return
  pageLocked = on
  setGamePageLock(on)
}

// --- flow -----------------------------------------------------------------

function dispatch(event: ArcadeEvent) {
  const before = machine.phase
  machine = arcadeReducer(machine, event, qualifies)
  if (machine.phase !== before) enterPhase(machine.phase)
}

/** The music loop now playing for the real game, so it is restarted only when it changes. */
let musicNow: MusicLoop | null = null
let sceneNow: ArcadeMusicScene = 'level'

/** The soundtrack scene a game asks for (`musicScene`), else its level music. */
function musicSceneOf(instance: ArcadePlayableInstance): ArcadeMusicScene {
  const scene = (instance as { musicScene?: unknown }).musicScene
  return isArcadeMusicScene(scene) ? scene : 'level'
}

/** A game's own menu is up mid-play (`menuOpen`), so the arrows move its cursor. */
function menuOpenOf(instance: ArcadePlayableInstance | null): boolean {
  return (instance as { menuOpen?: unknown } | null)?.menuOpen === true
}

/** The playing game's own music/effects levels (audioMix), or full levels without one. */
function applyMix(instance: ArcadePlayableInstance | null) {
  const mix = (instance as { audioMix?: unknown } | null)?.audioMix as
    { music?: unknown; effects?: unknown } | undefined
  sound?.setMix({
    music: typeof mix?.music === 'number' ? mix.music : 1,
    effects: typeof mix?.effects === 'number' ? mix.effects : 1,
  })
}

/** Follow the real game's music (a demo plays silent; a finished game stops it). */
function syncMusic(instance: ArcadePlayableInstance | null) {
  const playing = instance && instance === game && !instance.over
  const music =
    playing && 'music' in instance
      ? asMusicLoop((instance as { music?: unknown }).music)
      : null
  const scene = playing ? musicSceneOf(instance) : 'level'
  applyMix(playing ? instance : null)
  if (music === musicNow && scene === sceneNow) return
  musicNow = music
  sceneNow = scene
  if (music) sound?.startCabinetMusic(scene, music)
  else sound?.stopCabinetMusic()
}

/** The last progress a game asked to keep, so the store is written only when it changes. */
let lastSave: unknown = undefined
let spectrumRunOwner: number | null = null

/** Keep a long game's progress (a real game's only; demos never save). */
function keepSave(instance: ArcadePlayableInstance | null) {
  if (
    (props.slug === 'superkate-spectrum' ||
      props.slug === 'save-the-plumber' ||
      campaignKeysFor(props.slug).length > 0) &&
    spectrumRunOwner !== (useUserStore().authenticatedUserId ?? null)
  )
    return
  if (
    isRainbowReplay.value ||
    !instance ||
    instance === demoGame ||
    !('save' in instance)
  )
    return
  const save = (instance as { save?: unknown }).save
  if (save === undefined || save === lastSave) return
  lastSave = save
  store.recordSave(props.slug, save)
}

/** Give a new WebGL game the stage canvas and its current size. */
function adopt<T extends ArcadePlayableInstance>(instance: T): T {
  const stage = stageRef.value
  if (isWebGLInstance(instance) && stage) {
    instance.mount(stage)
    sizeStage(instance)
  }
  pushSaveStatus(instance)
  return instance
}

/** Tell a game that shows its own save state where its career is kept (see setSaveStatus). */
function pushSaveStatus(instance: ArcadePlayableInstance | null) {
  if (
    instance &&
    'setSaveStatus' in instance &&
    typeof instance.setSaveStatus === 'function' &&
    store.spectrumCloudStatus
  )
    instance.setSaveStatus(store.spectrumCloudStatus)
}

/** Free a WebGL game's GPU, physics and audio resources (2D games hold none). */
function retire(instance: ArcadePlayableInstance | null) {
  // Goals earned in a game left unfinished still count.
  if (
    !isRainbowReplay.value &&
    instance &&
    instance !== demoGame &&
    spectrumRunOwner === (useUserStore().authenticatedUserId ?? null) &&
    instance.mastered?.length
  )
    store.recordMastery(props.slug, instance.mastered)
  if (
    !isRainbowReplay.value &&
    instance &&
    instance === game &&
    !instance.over &&
    instance.score > 0
  )
    void store.awardRunAchievements(props.slug, {
      score: instance.score,
      level: instance.level,
    })
  keepSave(instance)
  if (instance && instance === game) {
    musicNow = null
    sound?.stopMusic()
  }
  if (isWebGLInstance(instance)) instance.dispose()
}

function sizeStage(instance: ArcadePlayableInstance | null) {
  const screen = screenRef.value
  if (!isWebGLInstance(instance) || !screen) return
  const rect = screen.getBoundingClientRect()
  // Pixel draws the table at 1x and lets the browser enlarge it; HD uses the device's ratio.
  const dpr = window.devicePixelRatio || 1
  instance.resize(
    rect.width,
    rect.height,
    renderStyle.value === 'pixel' ? 1 : Math.min(dpr, MAX_DPR),
  )
}

function enterPhase(next: ArcadePhase) {
  phase.value = next
  for (const seatIn of inputs) {
    seatIn.clear()
    seatIn.typing = next === 'initials'
  }
  // Back on the attract screens, pads are dealt afresh for the next game.
  if (ATTRACT_PHASES.includes(next)) applySeats()
  if (next === 'demo' && gameModule) {
    retire(demoGame)
    demoGame = adopt(
      gameModule.create({
        rng: mulberry32(demoSeed++),
        sound: { play: () => {} },
        demo: true,
        hiScore: hiScore(),
        stillCamera: store.stillCamera,
        highContrast: store.highContrast,
        largeText: store.largeText,
        slowReading: store.slowReading,
        comms: store.comms,
      }),
    )
  } else if (next !== 'demo') {
    retire(demoGame)
    demoGame = null
  }
  if (next === 'scores') {
    fetchCabinetBoards()
  }
  if (next === 'initials') {
    initials = readSavedInitials()
    cursor = 0
    initialsNote = ''
  }
  if (next === 'title' || next === 'scores') {
    retire(game)
    game = null
  }
}

function chooseGhostSlot(event: Event) {
  if (!ATTRACT_PHASES.includes(machine.phase)) return
  retire(game)
  game = null
  store.setGhostSlot(Number((event.target as HTMLSelectElement).value))
}

function startGame() {
  snag.value = ''
  if (!gameModule) return
  hintLives = null
  unlockArcadeAudio()
  sound?.play('start')
  // One WebGL game owns the stage at a time: free the demo and any old game.
  retire(demoGame)
  demoGame = null
  retire(game)
  game = adopt(
    gameModule.create({
      rng: Math.random,
      sound: sound ?? { play: () => {} },
      audio: { muted: store.muted, volume: store.volume },
      onAudioChange: (settings) => {
        store.setMuted(settings.muted)
        store.setVolume(settings.volume)
        sound?.setMuted(settings.muted)
        sound?.setVolume(settings.volume)
      },
      demo: false,
      hiScore: hiScore(),
      players: players.value,
      mastery: store.masteryFor(props.slug),
      resume: isRainbowReplay.value ? undefined : store.saveFor(props.slug),
      plumberLaunch:
        props.slug === 'save-the-plumber' ? props.plumberLaunch : undefined,
      plumberTrial:
        props.slug === 'save-the-plumber' ? props.plumberTrial : undefined,
      rainbowReplay: isRainbowReplay.value ? props.rainbowReplay : undefined,
      rainbowHangar:
        props.slug === 'rainbow-bullet-hell-space-princess'
          ? store.rainbowHangarBonuses()
          : undefined,
      rainbowLivery:
        props.slug === 'rainbow-bullet-hell-space-princess' &&
        !isRainbowReplay.value
          ? store.rainbowLivery()
          : undefined,
      selectScreen: true,
      stillCamera: store.stillCamera,
      highContrast: store.highContrast,
      largeText: store.largeText,
      slowReading: store.slowReading,
      comms: store.comms,
      difficulty: meta.value?.difficulty ? difficulty.value : undefined,
    }),
  )
  lastSave = undefined
  spectrumRunOwner = useUserStore().authenticatedUserId ?? null
  gameMenu.value = menuOpenOf(game)
  paddleActions.value =
    game && 'touchActions' in game ? (game.touchActions ?? {}) : {}
  // The pinball mixer is constructed by create(). Unlock it now, not only
  // before the instance exists or on the next requestAnimationFrame tick.
  if (meta.value?.touchLayout === 'pinball') unlockArcadeAudio()
  dispatch({ type: 'start' })
  void store.awardMasteryAchievements(props.slug)
}

// --- the table guide (conductor kind-pinball/t-015) -------------------------

/** The guide's pages while it is open, and the one showing. */
const guide = ref<{ pages: ArcadeGuidePage[]; page: number } | null>(null)
const guideOpen = computed(() => guide.value !== null)
/** The cabinet's game has a guide (its module is loaded). */
const hasGuide = ref(false)
/** The guide opens from the attract loop and the pause screen. */
const canOpenGuide = computed(
  () =>
    hasGuide.value &&
    (ATTRACT_PHASES.includes(phase.value) || phase.value === 'paused'),
)

function openGuide() {
  if (!gameModule?.guide || !canOpenGuide.value) return
  const pages = gameModule.guide(new Set(store.masteryFor(props.slug)))
  if (pages.length) guide.value = { pages, page: 0 }
  sound?.play('blip')
}

function closeGuide() {
  guide.value = null
}

function toggleGuide() {
  unlockArcadeAudio()
  if (guide.value) closeGuide()
  else openGuide()
}

/** Page on; past the last page the guide closes. */
function turnGuide(by: number) {
  const open = guide.value
  if (!open) return
  const page = open.page + by
  if (page >= open.pages.length) closeGuide()
  else guide.value = { ...open, page: Math.max(0, page) }
  sound?.play('blip')
}

function stepGuide(frame: InputFrame) {
  if (frame.pressed.b || frame.pressed.start) closeGuide()
  else if (frame.pressed.right || frame.pressed.a) turnGuide(1)
  else if (frame.pressed.left) turnGuide(-1)
}

function togglePause() {
  unlockArcadeAudio()
  if (machine.phase === 'playing') dispatch({ type: 'pause' })
  else if (machine.phase === 'paused') {
    snag.value = ''
    dispatch({ type: 'resume' })
  }
}

function readSavedInitials(): string[] {
  const saved = store.savedInitials
  if (isAllowedInitials(saved)) return saved.toUpperCase().split('')
  // A signed-in player who never saved initials starts from their username.
  const fromName = initialsFromUsername(userStore.user?.username)
  return fromName && isAllowedInitials(fromName)
    ? fromName.split('')
    : ['A', 'A', 'A']
}

async function submitInitials() {
  const value = initials.join('')
  if (!isAllowedInitials(value)) {
    initialsNote = 'PICK DIFFERENT INITIALS'
    sound?.play('warn')
    return
  }
  if (submitting) return
  submitting = true
  store.rememberInitials(value)
  await store.submitScore({
    game: boardGame.value,
    initials: value,
    score: lastScore,
    level: lastLevel,
  })
  submitting = false
  sound?.play('level')
  dispatch({ type: 'initialsDone' })
}

function stepInitials(frame: InputFrame) {
  const letter = initials[cursor] ?? 'A'
  const index = INITIALS_ALPHABET.indexOf(letter)
  const size = INITIALS_ALPHABET.length
  if (frame.pressed.up) {
    initials[cursor] = INITIALS_ALPHABET[(index + 1) % size]!
    sound?.play('blip')
  }
  if (frame.pressed.down) {
    initials[cursor] = INITIALS_ALPHABET[(index - 1 + size) % size]!
    sound?.play('blip')
  }
  if (frame.pressed.left || frame.pressed.b) cursor = Math.max(0, cursor - 1)
  if (frame.pressed.right) cursor = Math.min(2, cursor + 1)
  if (frame.pressed.a || frame.pressed.start) {
    if (cursor < 2) cursor++
    else void submitInitials()
  }
}

/** Either player's buttons, for the menus around the game. */
function eitherFrame(frames: InputFrame[]): InputFrame {
  const [first, ...rest] = frames
  const frame: InputFrame = {
    held: { ...first!.held },
    pressed: { ...first!.pressed },
  }
  for (const other of rest) {
    for (const key of Object.keys(frame.held) as ArcadeButton[]) {
      frame.held[key] ||= other.held[key] === true
      frame.pressed[key] ||= other.pressed[key] === true
    }
  }
  return frame
}

function tick() {
  ticks++
  const frames: InputFrame[] = inputs
    .slice(0, players.value)
    .map((seatIn) => seatIn.poll())
  const frame = frames.length > 1 ? eitherFrame(frames) : frames[0]!
  const current = machine.phase
  // The table guide holds the cabinet where it was (attract or paused).
  if (guide.value) {
    stepGuide(frame)
    return
  }
  if (ATTRACT_PHASES.includes(current)) {
    if (frame.pressed.start || frame.pressed.a) {
      startGame()
      return
    }
    // B picks how many play, without reaching for the mouse or the screen;
    // on a one-player cabinet with a guide, it opens the guide.
    if (frame.pressed.b && maxPlayers.value > 1) togglePlayers()
    else if (frame.pressed.b && hasGuide.value) openGuide()
    if (current === 'demo' && demoGame) {
      demoGame.update(frame)
      if (demoGame.over) dispatch({ type: 'demoOver' })
    }
    if (
      current === 'scores' &&
      props.slug === 'superkate-spectrum' &&
      frame.pressed.left
    ) {
      spectrumRankMode.value =
        spectrumRankMode.value === 'story' ? 'classic' : 'story'
      fetchCabinetBoards()
    }
    if (frame.pressed.right) dispatch({ type: 'skip' })
    dispatch({ type: 'tick', ms: TICK_MS })
    return
  }
  if (current === 'playing' && game) {
    if (meta.value?.startPauses && frame.pressed.start) {
      togglePause()
      return
    }
    if (pinballPad.value && pinballPull.value !== null)
      frames[0]!.plunger = pinballPull.value
    if (paddleMode.value && paddleTouchX.value !== null)
      frames[0]!.touchPaddleX = paddleTouchX.value
    // The first ball gone: the touch hints have done their job.
    if (hintLives === null) hintLives = game.lives
    else if (game.lives < hintLives) pinballHints.value = false
    game.update(frames[0]!, frames)
    gameMenu.value = menuOpenOf(game)
    paddleActions.value =
      'touchActions' in game ? (game.touchActions ?? {}) : {}
    if (ticks % 6 === 0) syncReadout(game)
    if (props.slug === RAINBOW_SAVE_GAME && 'drainQuestMetrics' in game) {
      const metrics = (
        game as { drainQuestMetrics(): string[] }
      ).drainQuestMetrics()
      if (
        !isRainbowReplay.value &&
        spectrumRunOwner === (userStore.authenticatedUserId ?? null)
      )
        for (const metric of metrics) emit('rainbow-quest', metric)
    }
    const feats = game.drainFeats?.()
    if (!isRainbowReplay.value && feats?.length)
      void store.awardFeats(props.slug, feats)
    if ('drainTrials' in game)
      for (const result of game.drainTrials?.() ?? []) emit('trial', result)
    keepSave(game)
    syncMusic(game)
    if (game.over) {
      if (!isRainbowReplay.value && game.mastered?.length)
        store.recordMastery(props.slug, game.mastered)
      lastScore = game.score
      lastLevel = game.level
      if (isRainbowReplay.value) {
        const clear = (
          game as {
            replayClear?: {
              act: number
              medal: 'bronze' | 'silver' | 'gold'
            } | null
          }
        ).replayClear
        if (clear) store.recordRainbowReplayMedal(clear.act, clear.medal)
        qualifies = false
      } else if ((game as { unranked?: boolean }).unranked === true) {
        qualifies = false
      } else {
        void store.awardRunAchievements(props.slug, {
          score: lastScore,
          level: lastLevel,
        })
        const rankedKey = 'scoreBoard' in game ? game.scoreBoard : undefined
        if (
          props.slug === 'brick-bloom' ||
          props.slug === 'hedgehog-crossing'
        ) {
          brickDailyRank.value =
            typeof rankedKey === 'string' &&
            (isBrickDailyBoard(rankedKey) || isHedgeDailyBoard(rankedKey))
              ? rankedKey
              : null
          if (brickDailyRank.value)
            void store.fetchBoard(brickDailyRank.value, 'all')
        }
        if (props.slug === 'superkate-spectrum') {
          spectrumRankMode.value =
            rankedKey === spectrumBoardKey('classic') ? 'classic' : 'story'
        }
        qualifies =
          rankedKey !== null &&
          (props.slug !== 'superkate-spectrum' || rankedKey != null) &&
          ARCADE_GAMES.some((entry) => entry.slug === props.slug) &&
          qualifiesForBoard(lastScore, board.value)
        emit('scored', lastScore)
      }
      dispatch({ type: 'gameOver' })
    }
    return
  }
  if (current === 'paused') {
    if (frame.pressed.start || frame.pressed.a) dispatch({ type: 'resume' })
    else if (frame.pressed.b && hasGuide.value) openGuide()
    return
  }
  if (current === 'gameover') {
    if (frame.pressed.start || frame.pressed.a) dispatch({ type: 'skip' })
    dispatch({ type: 'tick', ms: TICK_MS })
    return
  }
  if (current === 'initials') stepInitials(frame)
}

// --- drawing --------------------------------------------------------------

const SHADOW = '#1e1b4b'

/** On a co-op cabinet's attract screens: how many will play, and how to change it. */
function drawPlayersLine(g: CanvasRenderingContext2D, w: number, y: number) {
  if (maxPlayers.value <= 1) return
  const seated = players.value === 1 ? '1 PLAYER' : `${players.value} PLAYERS`
  drawText(
    g,
    touchControls.value
      ? `${seated}  (UP TO ${seatLimit.value})`
      : `${seated}  B TO CHANGE (UP TO ${seatLimit.value})`,
    w / 2,
    y,
    { align: 'center', color: '#a5f3fc', shadow: SHADOW },
  )
}

/**
 * A cabinet's mastery ladder under its how-to-play lines: earned goals with a
 * heart, open ones with what to do, open secrets as question marks.
 */
function drawMastery(
  g: CanvasRenderingContext2D,
  ladder: readonly ArcadeMasteryGoal[],
  w: number,
  h: number,
  top: number,
) {
  const earned = new Set(store.masteryFor(props.slug))
  const { earned: count, total } = masteryProgress(ladder, earned)
  const step = Math.min(16, Math.floor((h - top - 30) / ladder.length))
  if (step < 9) return
  drawText(g, `MASTERY ${count}/${total}`, w / 2, top, {
    scale: 2,
    align: 'center',
    color: '#ffffff',
    shadow: SHADOW,
  })
  ladder.forEach((goal, i) => {
    const have = earned.has(goal.id)
    const line = masteryLine(goal, earned)
    drawText(g, have ? `* ${line}` : line, w / 2, top + 26 + i * step, {
      align: 'center',
      color: have ? '#f9a8d4' : '#94a3b8',
      shadow: SHADOW,
    })
  })
}

/** The open guide page: its title, diagram, lines and how to turn the page. */
function drawGuide(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
) {
  const open = guide.value!
  const page = open.pages[open.page]!
  drawBackdrop(g, w, h, 0.1)
  g.fillStyle = 'rgba(11, 6, 32, 0.55)'
  g.fillRect(0, 0, w, h)
  drawText(g, page.title, w / 2, 16, {
    scale: fitTitle(page.title, w - 24, 3),
    align: 'center',
    color: '#ffffff',
    shadow: accent,
  })
  let y = 46
  if (page.diagram) {
    page.diagram.draw(g, 8, y, w - 16, page.diagram.height)
    y += page.diagram.height + 10
  }
  const scale = page.scale ?? 2
  const step = Math.max(
    scale * 9,
    Math.min(scale * 12 + 4, Math.floor((h - 40 - y) / page.lines.length)),
  )
  page.lines.forEach((line, i) => {
    drawText(g, line, w / 2, y + i * step, {
      scale,
      align: 'center',
      color: line.startsWith('* ') ? '#f9a8d4' : '#fde68a',
      shadow: SHADOW,
    })
  })
  drawText(
    g,
    `< ${open.page + 1}/${open.pages.length} >   B CLOSE`,
    w / 2,
    h - 18,
    { align: 'center', color: '#a5f3fc', shadow: SHADOW },
  )
}

function blinkOn() {
  return Math.floor(ticks / 30) % 2 === 0
}

function fitTitle(text: string, maxWidth: number, maxScale: number) {
  let scale = maxScale
  while (scale > 1 && measureText(text, scale) > maxWidth) scale--
  return scale
}

function drawBackdrop(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  artAlpha: number,
) {
  const sky = g.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#0b0620')
  sky.addColorStop(1, '#3b0764')
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  if (titleArt && titleArtReady && artAlpha > 0) {
    const scale = Math.max(w / titleArt.width, h / titleArt.height)
    const dw = titleArt.width * scale
    const dh = titleArt.height * scale
    g.globalAlpha = artAlpha
    g.drawImage(titleArt, (w - dw) / 2, (h - dh) / 2, dw, dh)
    g.globalAlpha = 1
    const shade = g.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, 'rgba(11, 6, 32, 0.55)')
    shade.addColorStop(0.5, 'rgba(11, 6, 32, 0.15)')
    shade.addColorStop(1, 'rgba(11, 6, 32, 0.8)')
    g.fillStyle = shade
    g.fillRect(0, 0, w, h)
  }
}

function drawBoardRows(g: CanvasRenderingContext2D, w: number, top: number) {
  const rows = board.value
  if (!rows.length) {
    // Narrow screens (Kind Pinball is 288 wide) take the message on two lines.
    const message = 'BE THE FIRST ON THE BOARD!'
    const lines =
      measureText(message, 2) > w - 16
        ? ['BE THE FIRST', 'ON THE BOARD!']
        : [message]
    lines.forEach((line, i) => {
      drawText(g, line, w / 2, top + 30 + i * 22, {
        scale: 2,
        align: 'center',
        color: '#fde68a',
        shadow: SHADOW,
      })
    })
    return
  }
  rows.forEach((row, i) => {
    const mine = row.id === store.lastSubmittedId
    const color =
      mine && blinkOn() ? '#ffffff' : i === 0 ? '#fde68a' : '#f9a8d4'
    const line = `${String(i + 1).padStart(2, ' ')}. ${row.initials}  ${String(row.score).padStart(7, ' ')}`
    drawText(g, line, w / 2, top + i * 22, {
      scale: 2,
      align: 'center',
      color,
      shadow: SHADOW,
    })
  })
}

/**
 * A 2D game draws on the UI canvas; a WebGL game draws on the stage below
 * it, so the UI canvas is cleared to let the stage show through.
 */
function drawGame(
  instance: ArcadePlayableInstance,
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
) {
  if (isWebGLInstance(instance)) {
    g.clearRect(0, 0, w, h)
    instance.render()
    if (instance.over) {
      drawText(g, 'GAME OVER', w / 2, h * 0.4, {
        scale: 4,
        align: 'center',
        color: '#ffffff',
        shadow: SHADOW,
      })
    }
  } else {
    instance.render(g)
  }
}

function render() {
  const canvas = canvasRef.value
  const info = meta.value
  if (!canvas || !info) return
  const g = canvas.getContext('2d')
  if (!g) return
  const w = info.width
  const h = info.height
  const scale = canvas.width / w
  g.setTransform(scale, 0, 0, scale, 0, 0)
  g.imageSmoothingEnabled = fit.value.smoothing
  const current = machine.phase
  const accent = info.accent

  if (guide.value) {
    drawGuide(g, w, h, accent)
    return
  }

  if (current === 'title') {
    drawBackdrop(g, w, h, 0.85)
    const titleScale = fitTitle(info.title.toUpperCase(), w - 24, 5)
    drawText(g, info.title.toUpperCase(), w / 2, h * 0.2, {
      scale: titleScale,
      align: 'center',
      color: '#ffffff',
      shadow: accent,
    })
    drawText(
      g,
      'A KIND ROBOTS ARCADE GAME',
      w / 2,
      h * 0.2 + titleScale * 7 + 12,
      {
        align: 'center',
        color: '#c4b5fd',
        shadow: SHADOW,
      },
    )
    if (blinkOn()) {
      drawText(g, 'PRESS START', w / 2, h * 0.68, {
        scale: 3,
        align: 'center',
        color: '#fde68a',
        shadow: SHADOW,
      })
    }
    drawPlayersLine(g, w, h * 0.68 + 27)
    const best = board.value[0]
    drawText(
      g,
      best ? `HI SCORE ${best.score} ${best.initials}` : 'HI SCORE 0',
      w / 2,
      h - 34,
      { align: 'center', color: '#f9a8d4', shadow: SHADOW, scale: 2 },
    )
    drawText(g, 'FREE PLAY', w - 8, h - 12, {
      align: 'right',
      color: '#86efac',
      shadow: SHADOW,
    })
    return
  }

  if (current === 'howto') {
    drawBackdrop(g, w, h, 0.3)
    drawText(g, 'HOW TO PLAY', w / 2, 28, {
      scale: 3,
      align: 'center',
      color: '#ffffff',
      shadow: accent,
    })
    // Short screens (Repair Rampage is 240 tall) squeeze the lines together.
    const step = lineStep(info.howTo.length, h, 80)
    info.howTo.forEach((line, i) => {
      drawText(g, line, w / 2, 80 + i * step, {
        scale: 2,
        align: 'center',
        color: i % 2 ? '#f9a8d4' : '#fde68a',
        shadow: SHADOW,
      })
    })
    if (info.mastery)
      drawMastery(g, info.mastery, w, h, 80 + info.howTo.length * step + 16)
    if (hasGuide.value)
      drawText(g, 'B  TABLE GUIDE', w / 2, h - 18, {
        align: 'center',
        color: '#a5f3fc',
        shadow: SHADOW,
      })
    return
  }

  if (current === 'scores' || current === 'initials') {
    drawBackdrop(g, w, h, 0.2)
  }

  if (current === 'scores') {
    const heading =
      props.slug === 'superkate-spectrum'
        ? `${spectrumRankMode.value.toUpperCase()} SCORES`
        : 'HIGH SCORES'
    drawText(g, heading, w / 2, 22, {
      scale: 3,
      align: 'center',
      color: '#ffffff',
      shadow: accent,
    })
    drawBoardRows(g, w, 64)
    if (props.slug === 'superkate-spectrum')
      drawText(g, 'LEFT: SWITCH STORY / CLASSIC', w / 2, h - 32, {
        align: 'center',
        color: '#fde68a',
      })
    if (store.offline) {
      drawText(g, 'SAVED ON THIS DEVICE', w / 2, h - 16, {
        align: 'center',
        color: '#94a3b8',
      })
    }
    return
  }

  if (current === 'demo') {
    if (demoGame) drawGame(demoGame, g, w, h)
    g.setTransform(scale, 0, 0, scale, 0, 0)
    drawText(g, 'DEMO', w / 2, h * 0.36, {
      scale: 3,
      align: 'center',
      color: '#ffffff',
      shadow: accent,
    })
    if (blinkOn()) {
      drawText(g, 'PRESS START', w / 2, h * 0.36 + 34, {
        scale: 2,
        align: 'center',
        color: '#fde68a',
        shadow: SHADOW,
      })
    }
    drawPlayersLine(g, w, h * 0.36 + 56)
    return
  }

  if (current === 'initials') {
    drawText(g, 'NEW HIGH SCORE!', w / 2, 30, {
      scale: 3,
      align: 'center',
      color: '#fde68a',
      shadow: accent,
    })
    drawText(g, String(lastScore), w / 2, 64, {
      scale: 3,
      align: 'center',
      color: '#ffffff',
      shadow: SHADOW,
    })
    drawText(g, 'ENTER YOUR INITIALS', w / 2, 106, {
      scale: 2,
      align: 'center',
      color: '#f9a8d4',
      shadow: SHADOW,
    })
    const cell = 46
    const left = w / 2 - cell * 1.5
    initials.forEach((letter, i) => {
      const x = left + i * cell + cell / 2
      drawText(g, letter, x, 140, {
        scale: 5,
        align: 'center',
        color: i === cursor ? '#ffffff' : '#c4b5fd',
        shadow: accent,
      })
      if (i === cursor && blinkOn()) {
        g.fillStyle = '#fde68a'
        g.fillRect(x - 15, 182, 30, 4)
      }
    })
    drawText(g, 'UP/DOWN CHANGE  LEFT/RIGHT MOVE', w / 2, 212, {
      align: 'center',
      color: '#c4b5fd',
    })
    drawText(g, 'A = NEXT LETTER  (OR JUST TYPE)', w / 2, 226, {
      align: 'center',
      color: '#c4b5fd',
    })
    if (initialsNote) {
      drawText(g, initialsNote, w / 2, 250, {
        scale: 2,
        align: 'center',
        color: '#f87171',
      })
    }
    return
  }

  // playing, paused, gameover
  if (game) drawGame(game, g, w, h)
  g.setTransform(scale, 0, 0, scale, 0, 0)
  if (current === 'gameover' && isRainbowReplay.value) {
    g.fillStyle = 'rgba(11, 6, 32, 0.75)'
    g.fillRect(0, 0, w, h)
    const cleared = (
      game as {
        replayClear?: {
          act: number
          medal: 'bronze' | 'silver' | 'gold'
        } | null
      } | null
    )?.replayClear
    drawText(
      g,
      cleared ? `ACT ${cleared.act} REPLAY CLEAR` : 'REPLAY ENDED',
      w / 2,
      h / 2 - 20,
      { scale: 3, align: 'center', color: '#ffd2ef', shadow: accent },
    )
    drawText(g, 'CAMPAIGN SAVE UNCHANGED', w / 2, h / 2 + 18, {
      scale: 2,
      align: 'center',
      color: '#ffffff',
      shadow: SHADOW,
    })
  }
  if (current === 'paused') {
    g.fillStyle = 'rgba(11, 6, 32, 0.6)'
    g.fillRect(0, 0, w, h)
    drawText(g, 'PAUSED', w / 2, h / 2 - 20, {
      scale: 4,
      align: 'center',
      color: '#ffffff',
      shadow: accent,
    })
    drawText(g, 'PRESS START TO GO ON', w / 2, h / 2 + 22, {
      scale: 2,
      align: 'center',
      color: '#fde68a',
      shadow: SHADOW,
    })
    if (hasGuide.value)
      drawText(g, 'B  TABLE GUIDE', w / 2, h / 2 + 50, {
        scale: 2,
        align: 'center',
        color: '#a5f3fc',
        shadow: SHADOW,
      })
  }
}

// --- sizing, keys, lifecycle -----------------------------------------------

function resizeCanvas() {
  const canvas = canvasRef.value
  const screen = screenRef.value
  if (!canvas || !screen) return
  const rect = screen.getBoundingClientRect()
  const info = meta.value
  const ratio = (info?.width ?? 4) / (info?.height ?? 3)
  const next = fitDisplay({
    width: info?.width ?? 4,
    height: info?.height ?? 3,
    // A full-screen 3D cabinet's 2D layer is the largest box of its own
    // shape inside the screen.
    available: fillsScreen.value
      ? Math.min(rect.width, rect.height * ratio)
      : rect.width,
    dpr: window.devicePixelRatio || 1,
    availableHeight: rect.height,
    maxCanvasPixels:
      renderStyle.value === 'hd'
        ? Math.min(
            adaptiveCanvasPixels,
            touchControls.value
              ? MOBILE_HD_CANVAS_PIXELS
              : MAX_HD_CANVAS_PIXELS,
          )
        : undefined,
    // A 3D cabinet's 2D layer sits over the full-size stage, so it always fills the screen.
    style: isWebGLCabinet.value ? 'hd' : renderStyle.value,
  })
  fit.value = next
  canvas.width = next.canvasWidth
  canvas.height = next.canvasHeight
  sizeStage(game)
  sizeStage(demoGame)
  render()
}

function renderWithBudget() {
  const began = performance.now()
  render()
  if (
    props.suspended ||
    document.hidden ||
    machine.phase !== 'playing' ||
    renderStyle.value !== 'hd' ||
    isWebGLCabinet.value
  ) {
    frameRenderTimes.length = 0
    return
  }

  frameRenderTimes.push(performance.now() - began)
  if (frameRenderTimes.length < RENDER_BUDGET_WINDOW) return

  const info = meta.value
  const maximum = touchControls.value
    ? MOBILE_HD_CANVAS_PIXELS
    : MAX_HD_CANVAS_PIXELS
  const report = evaluateRenderBudget({
    renderMs: frameRenderTimes,
    currentBudgetPixels: adaptiveCanvasPixels,
    maximumBudgetPixels: maximum,
    minimumBudgetPixels: (info?.width ?? 480) * (info?.height ?? 270),
    backingPixels: fit.value.canvasWidth * fit.value.canvasHeight,
  })
  frameRenderTimes.length = 0
  if (report.nextBudgetPixels !== Math.min(adaptiveCanvasPixels, maximum)) {
    adaptiveCanvasPixels = report.nextBudgetPixels
    console.info('[arcade] HD backing budget adjusted', {
      game: props.slug,
      medianMs: report.medianMs,
      p95Ms: report.p95Ms,
      backingPixels: report.backingPixels,
      backingBytes: report.backingBytes,
      nextBudgetPixels: report.nextBudgetPixels,
    })
    resizeCanvas()
  }
}

let stagePointerId: number | null = null

function forwardStagePointer(
  event: PointerEvent,
  phase: 'down' | 'move' | 'up' | 'cancel',
) {
  if (!game || isWebGLInstance(game) || !game.stagePointer) return
  const box = canvasRef.value?.getBoundingClientRect()
  const info = meta.value
  if (!box?.width || !box.height || !info) return
  game.stagePointer({
    phase,
    x: ((event.clientX - box.left) / box.width) * info.width,
    y: ((event.clientY - box.top) / box.height) * info.height,
  })
}

function clearStagePointer() {
  if (stagePointerId !== null && game && !isWebGLInstance(game))
    game.stagePointer?.({ phase: 'cancel', x: 0, y: 0 })
  stagePointerId = null
}

function onScreenPointer(event: PointerEvent) {
  unlockArcadeAudio()
  canvasRef.value?.focus({ preventScroll: true })
  if (
    !guide.value &&
    machine.phase === 'playing' &&
    game &&
    !isWebGLInstance(game) &&
    game.stagePointer
  ) {
    if (stagePointerId !== null || event.button !== 0) return
    event.preventDefault()
    stagePointerId = event.pointerId
    capture(event.currentTarget as HTMLElement | null, event.pointerId)
    forwardStagePointer(event, 'down')
    return
  }
  if (paddleMode.value) {
    if (paddlePointer !== null) return
    beginPaddleDrag(event)
    return
  }
  if (guide.value) turnGuide(1)
  else if (ATTRACT_PHASES.includes(machine.phase)) startGame()
  else if (machine.phase === 'paused') dispatch({ type: 'resume' })
  else if (machine.phase === 'gameover') dispatch({ type: 'skip' })
}

function beginPaddleDrag(event: PointerEvent) {
  if (!paddleMode.value || paddlePointer !== null) return
  paddlePointer = event.pointerId
  capture(event.currentTarget as HTMLElement | null, event.pointerId)
  onPaddlePointerMove(event)
}

function onPaddlePointerMove(event: PointerEvent) {
  if (event.pointerId === stagePointerId) {
    if (machine.phase === 'playing' && !guide.value)
      forwardStagePointer(event, 'move')
    else clearStagePointer()
    return
  }
  if (!paddleMode.value || event.pointerId !== paddlePointer) return
  const box = canvasRef.value?.getBoundingClientRect()
  if (!box?.width) return
  paddleTouchX.value = Math.max(
    0,
    Math.min(1, (event.clientX - box.left) / box.width),
  )
}

function releasePaddlePointer(event: PointerEvent) {
  if (event.pointerId === stagePointerId) {
    if (
      event.type === 'pointerup' &&
      machine.phase === 'playing' &&
      !guide.value
    ) {
      forwardStagePointer(event, 'up')
      stagePointerId = null
    } else clearStagePointer()
    return
  }
  if (event.pointerId === paddlePointer) clearPaddlePointer()
}

function clearPaddlePointer() {
  paddlePointer = null
  paddleTouchX.value = null
}

function onKey(event: KeyboardEvent) {
  if (event.target instanceof HTMLInputElement) return
  unlockArcadeAudio()
  if (
    !guide.value &&
    meta.value?.touchLayout === 'pinball' &&
    ATTRACT_PHASES.includes(machine.phase) &&
    ['Enter', 'Space', 'KeyZ'].includes(event.code)
  ) {
    startGame()
    return
  }
  if (guide.value && (event.code === 'KeyP' || event.code === 'Escape')) {
    closeGuide()
    return
  }
  if (settingsOpen.value && event.code === 'Escape') {
    settingsOpen.value = false
    return
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    togglePause()
    return
  }
  if (machine.phase === 'initials' && /^[a-z0-9]$/i.test(event.key)) {
    initials[cursor] = event.key.toUpperCase()
    if (cursor < 2) cursor++
    sound?.play('blip')
    return
  }
  if (machine.phase === 'initials' && event.code === 'Backspace') {
    cursor = Math.max(0, cursor - 1)
  }
}

function onOnline() {
  // Back online: send any scores that are waiting for the global board.
  void store.flushPending()
  if (props.slug === 'superkate-spectrum') void store.syncSuperkateCareer()
  if (props.slug === 'save-the-plumber') store.retryPlumberCareer()
  void store.syncCampaignSlots(props.slug)
}

function releaseInterruptedInput() {
  releaseTouch()
  for (const seatIn of inputs) seatIn.clear()
}

/** A cabinet behind another tab holds still: no ticks and no keys reach it. */
function tickUnlessSuspended() {
  if (!props.suspended) tick()
}

function onWindowKey(event: KeyboardEvent) {
  if (!props.suspended) onKey(event)
}

function onVisibility() {
  if (document.hidden) suspendPlay()
}

function suspendPlay() {
  releaseInterruptedInput()
  if (machine.phase === 'playing') dispatch({ type: 'pause' })
}

function onWindowBlur() {
  releaseInterruptedInput()
}

function toggleMute() {
  unlockArcadeAudio()
  store.setMuted(!store.muted)
  sound?.setMuted(store.muted)
  if (game && 'setAudio' in game && typeof game.setAudio === 'function')
    game.setAudio({ muted: store.muted, volume: store.volume })
  unlockArcadeAudio()
}

function onVolumeInput(event: Event) {
  unlockArcadeAudio()
  store.setVolume(Number((event.target as HTMLInputElement).value))
  sound?.setVolume(store.volume)
  if (game && 'setAudio' in game && typeof game.setAudio === 'function')
    game.setAudio({ muted: store.muted, volume: store.volume })
}

function toggleRenderStyle() {
  adaptiveCanvasPixels = MAX_HD_CANVAS_PIXELS
  frameRenderTimes.length = 0
  store.setGameStyle(props.slug, otherStyle.value)
  resizeCanvas()
}

function toggleCrt() {
  store.setCrt(!store.crt)
}

/** Step to the next difficulty (easy, normal, hard, then back); a game already running keeps its own. */
function cycleDifficulty() {
  const next =
    ARCADE_DIFFICULTIES[
      (ARCADE_DIFFICULTIES.indexOf(difficulty.value) + 1) %
        ARCADE_DIFFICULTIES.length
    ]!
  store.setDifficulty(props.slug, next)
}

function toggleStillCamera() {
  store.setStillCamera(!store.stillCamera)
  for (const instance of [game, demoGame])
    instance?.setStillCamera?.(store.stillCamera)
}

function toggleHighContrast() {
  store.setHighContrast(!store.highContrast)
  for (const instance of [game, demoGame])
    instance?.setHighContrast?.(store.highContrast)
}

function cycleComms() {
  const next =
    ARCADE_COMMS[(ARCADE_COMMS.indexOf(store.comms) + 1) % ARCADE_COMMS.length]!
  store.setComms(next)
  for (const instance of [game, demoGame]) instance?.setComms?.(next)
}

let bootGeneration = 0
async function boot() {
  const generation = ++bootGeneration
  retire(game)
  retire(demoGame)
  game = null
  demoGame = null
  gameModule = null
  hasGuide.value = false
  closeGuide()
  const info = meta.value
  if (!info) {
    loadError.value = 'This cabinet is still being built.'
    return
  }
  machine = initialArcadeState()
  phase.value = machine.phase
  if (info.slug === 'superkate-spectrum') await store.syncSuperkateCareer()
  if (info.slug === 'save-the-plumber') await store.syncPlumberCareer()
  await store.syncCampaignSlots(info.slug)
  if (generation !== bootGeneration) return
  if (titleArt) {
    titleArtReady = false
    titleArt.onload = () => {
      titleArtReady = true
    }
    titleArt.src = info.titleArt
  }
  try {
    const loaded = await loadArcadeGame(info.slug)
    if (generation !== bootGeneration) return
    gameModule = loaded
    hasGuide.value = typeof gameModule.guide === 'function'
  } catch {
    if (generation !== bootGeneration) return
    loadError.value = 'This cabinet could not start. Try reloading.'
  }
  spectrumRankMode.value = 'story'
  brickDailyRank.value = null
  fetchCabinetBoards()
}

onMounted(() => {
  store.loadPreferences(
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  sound = createArcadeSoundtrack(createArcadeSound(store.muted), {
    game: props.slug,
    volume: store.volume,
  })
  touchControls.value = window.matchMedia('(pointer: coarse)').matches
  input.attach(window)
  applySeats()
  input.setKeyMap(seatOneKeys())
  window.addEventListener('gamepadconnected', applySeats)
  window.addEventListener('gamepaddisconnected', applySeats)
  window.addEventListener('keydown', onWindowKey)
  window.addEventListener('keydown', onRemapKey, { capture: true })
  window.addEventListener('blur', onWindowBlur)
  window.addEventListener('online', onOnline)
  document.addEventListener('visibilitychange', onVisibility)
  document.addEventListener('fullscreenchange', syncFullscreen)
  resizeObserver = new ResizeObserver(resizeCanvas)
  if (screenRef.value) resizeObserver.observe(screenRef.value)
  wrapObserver = new ResizeObserver(fitScreen)
  if (wrapRef.value) wrapObserver.observe(wrapRef.value)
  screenQueries = [
    window.matchMedia('(max-height: 540px), (max-width: 540px)'),
    window.matchMedia('(orientation: landscape)'),
  ]
  for (const query of screenQueries)
    query.addEventListener('change', readScreenQueries)
  readScreenQueries()
  void boot()
  const doc = document as WebkitDocument
  canFullscreen.value = Boolean(
    doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled,
  )
  document.addEventListener('webkitfullscreenchange', syncFullscreen)
  loop = startFixedLoop(tickUnlessSuspended, renderWithBudget, onLoopError)
})

const userForArcade = useUserStore()
watch(
  () => [userForArcade.authenticatedUserId, userForArcade.token] as const,
  ([owner], [previousOwner]) => {
    void store.flushPending()
    if (owner !== previousOwner) {
      releaseInterruptedInput()
      void boot()
    } else {
      if (props.slug === 'superkate-spectrum') void store.syncSuperkateCareer()
      if (props.slug === 'save-the-plumber') store.retryPlumberCareer()
      void store.syncCampaignSlots(props.slug)
    }
  },
)

watch(
  () => store.spectrumCloudStatus,
  () => pushSaveStatus(game),
)

watch(
  () => props.suspended,
  (suspended) => {
    if (suspended) suspendPlay()
  },
)

watch(
  () => props.slug,
  (slug) => {
    musicNow = null
    adaptiveCanvasPixels = MAX_HD_CANVAS_PIXELS
    frameRenderTimes.length = 0
    sound?.setGame(slug)
    void boot().then(applySeats)
  },
)

watch(compactPanel, (on) => {
  if (!on) settingsOpen.value = false
})

watch(phase, (now) => {
  if (now === 'playing') settingsOpen.value = false
})

watch([players, canFullscreen], () => {
  void nextTick(fitScreen)
})

watch(players, () => {
  releaseTouch()
  applySeats()
  if (game && 'setPlayers' in game && typeof game.setPlayers === 'function') {
    game.setPlayers(players.value)
  }
})

watch(aiming, releaseAim)
watch(paddleMode, (on) => {
  if (!on) clearPaddlePointer()
  void nextTick(fitScreen)
})

watch([aiming, arrowsAim], ([on, arrows]) => {
  input.setAiming(on, arrows ? AIM_KEYS : {})
  input.setKeyMap(seatOneKeys())
})

watch(fullscreen, () => {
  void nextTick(fitScreen)
})

watch(fillsScreen, () => {
  void nextTick(resizeCanvas)
})

watch(locked, (on) => {
  setPageLock(on)
  // Locking swaps the settings panel for the overlay and back, so the button
  // under the finger is gone before it can see the finger lift: let go of all.
  releaseTouch()
  void nextTick(fitScreen)
})

onBeforeUnmount(() => {
  bootGeneration++
  loop?.stop()
  for (const seatIn of inputs) seatIn.detach()
  window.removeEventListener('gamepadconnected', applySeats)
  window.removeEventListener('gamepaddisconnected', applySeats)
  window.removeEventListener('keydown', onWindowKey)
  window.removeEventListener('keydown', onRemapKey, { capture: true })
  window.removeEventListener('blur', onWindowBlur)
  window.removeEventListener('online', onOnline)
  document.removeEventListener('visibilitychange', onVisibility)
  document.removeEventListener('fullscreenchange', syncFullscreen)
  document.removeEventListener('webkitfullscreenchange', syncFullscreen)
  if (fullscreenElement() === cabinetRef.value) void toggleFullscreen()
  resizeObserver?.disconnect()
  wrapObserver?.disconnect()
  for (const query of screenQueries)
    query.removeEventListener('change', readScreenQueries)
  sound?.dispose()
  retire(game)
  retire(demoGame)
  game = null
  demoGame = null
  setPageLock(false)
})
</script>

<style scoped>
.arcade-cabinet {
  --arcade-accent: #f472b6;
  display: flex;
  flex-direction: column;
  gap: 0;
  width: 100%;
  max-width: 64rem;
  margin: 0 auto;
  border-radius: 1.5rem 1.5rem 0.75rem 0.75rem;
  background:
    linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.06),
      transparent 12%,
      transparent 88%,
      rgba(0, 0, 0, 0.25)
    ),
    linear-gradient(180deg, #312e81 0%, #1e1b4b 55%, #0f0a2e 100%);
  border: 3px solid #a78bfa;
  box-shadow:
    0 0 0 3px #1e1b4b,
    0 0 28px color-mix(in srgb, var(--arcade-accent) 45%, transparent),
    inset 0 0 0 2px rgba(253, 230, 138, 0.25);
  overflow: hidden;
}

.arcade-cabinet--contained:not(.arcade-cabinet--locked):not(
    .arcade-cabinet--fullscreen
  ) {
  height: 100%;
  min-height: 0;
}

.arcade-cabinet--contained:not(.arcade-cabinet--locked):not(
    .arcade-cabinet--fullscreen
  )
  .cabinet-marquee {
  flex: 0 0 auto;
  height: clamp(2.5rem, 9%, 5.5rem);
  aspect-ratio: auto;
}

.arcade-cabinet--contained:not(.arcade-cabinet--locked):not(
    .arcade-cabinet--fullscreen
  )
  .cabinet-screen-wrap {
  flex: 1 1 0;
  min-height: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 0.375rem;
}

.arcade-cabinet--contained:not(.arcade-cabinet--locked):not(
    .arcade-cabinet--fullscreen
  )
  .cabinet-bezel {
  width: 100%;
  padding: 0.375rem;
}

.arcade-cabinet--contained:not(.arcade-cabinet--locked):not(
    .arcade-cabinet--fullscreen
  )
  .cabinet-panel {
  flex: 0 1 auto;
  min-height: 0;
  max-height: 38%;
  gap: 0.35rem;
  padding: 0.4rem 0.5rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.arcade-cabinet--contained:not(.arcade-cabinet--locked):not(
    .arcade-cabinet--fullscreen
  )
  .cabinet-hint {
  display: none;
}

.arcade-cabinet--fullscreen {
  position: relative;
  width: 100%;
  height: 100%;
  max-width: none;
  border: 0;
  border-radius: 0;
  margin: 0;
  background: radial-gradient(circle at 50% 40%, #1e1b4b, #05030f 75%);
}

.arcade-cabinet--fullscreen .cabinet-marquee,
.arcade-cabinet--fullscreen .cabinet-title-plate {
  display: none;
}

.arcade-cabinet--fullscreen .cabinet-screen-wrap {
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
  padding: 0.5rem;
  background: none;
}

.arcade-cabinet--fullscreen .cabinet-bezel {
  width: 100%;
  padding: 0;
}

.arcade-cabinet--fullscreen .cabinet-panel {
  flex: 0 0 auto;
}

/* Behind the screen in fullscreen and pinned play: the game's splash art,
   blurred and dimmed so the screen stays the brightest thing (t-020). The
   cabinet isolates its stacking, so the splash sits under everything in it. */
.arcade-cabinet--fullscreen,
.arcade-cabinet--locked {
  isolation: isolate;
  overflow: hidden;
}

.cabinet-bezel--fill {
  background: none;
  box-shadow: none;
}

.cabinet-splash {
  position: absolute;
  inset: -6%;
  z-index: -1;
  background-size: cover;
  background-position: center;
  filter: blur(26px) brightness(0.45) saturate(1.3);
  transform: scale(1.06);
  pointer-events: none;
}

.cabinet-splash::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at 50% 45%,
    rgba(5, 3, 15, 0) 30%,
    rgba(5, 3, 15, 0.7) 85%
  );
}

@media (prefers-reduced-motion: no-preference) {
  .cabinet-splash {
    animation: cabinet-splash-drift 40s ease-in-out infinite alternate;
  }
}

@keyframes cabinet-splash-drift {
  from {
    transform: scale(1.06) translate(-1%, -1%);
  }
  to {
    transform: scale(1.12) translate(1%, 1%);
  }
}

/* Pinned play view on touch devices: the game screen fills the device and owns
   every touch, so nothing a thumb does can scroll, zoom or move the page. The
   controls float over it; the marquee, title and settings wait on the title
   screen (pause to get back to them). */
.arcade-cabinet--locked {
  position: fixed;
  inset: 0;
  z-index: 100;
  max-width: none;
  margin: 0;
  border-radius: 0;
  border-width: 0;
  box-shadow: none;
  background: radial-gradient(circle at 50% 40%, #1e1b4b, #05030f 75%);
  touch-action: none;
  overscroll-behavior: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.arcade-cabinet--locked .cabinet-marquee,
.arcade-cabinet--locked .cabinet-title-plate {
  display: none;
}

.arcade-cabinet--paddle {
  --paddle-track-height: clamp(6rem, 14svh, 10rem);
}

.arcade-cabinet--locked.arcade-cabinet--paddle .cabinet-screen-wrap {
  bottom: var(--paddle-track-height);
}

.arcade-cabinet--locked .cabinet-screen-wrap {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: none;
  padding: max(0.4rem, env(safe-area-inset-top))
    max(0.4rem, env(safe-area-inset-right))
    max(0.4rem, env(safe-area-inset-bottom))
    max(0.4rem, env(safe-area-inset-left));
}

.arcade-cabinet--locked .cabinet-bezel {
  width: 100%;
  padding: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
}

.arcade-cabinet--locked .cabinet-screen {
  border-radius: 0.5rem;
}

.cabinet-overlay {
  --key: clamp(2.9rem, 8.5vmin, 4.75rem);
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}

.spectrum-controls {
  position: absolute;
  inset: 0;
  margin: auto;
  z-index: 1;
  pointer-events: none;
  container-type: inline-size;
}

.spectrum-control {
  position: absolute;
  top: 92%;
  width: 14%;
  height: 8%;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  border: 1px solid #e88cc7;
  border-radius: 0.65rem;
  background: linear-gradient(145deg, #503566, #201a3c);
  color: #fff0ad;
  font-size: clamp(12px, 5cqw, 26px);
  font-weight: 800;
  line-height: 1;
  pointer-events: auto;
  touch-action: none;
  user-select: none;
}

.spectrum-control:active {
  background: #975477;
  color: #fff;
}

.spectrum-control--left {
  left: 31%;
}

.spectrum-control--right {
  left: 67%;
}

.spectrum-control--a {
  left: 50%;
  width: 17%;
  height: 8%;
  align-items: end;
  padding-bottom: 0.15em;
  background: transparent;
  font-size: clamp(9px, 3cqw, 17px);
  text-shadow: 0 1px 3px #08051c;
}

.spectrum-control--a:active {
  background: #e88cc744;
}

.spectrum-control--pause {
  top: 0.4%;
  right: 1%;
  width: 8%;
  height: 5%;
  transform: none;
  border: 0;
  background: #211932;
  font-size: clamp(10px, 3.5cqw, 18px);
}

.spectrum-initials {
  position: absolute;
  inset: 60% 5% auto;
  display: flex;
  justify-content: center;
  gap: 2%;
}

.spectrum-initials .spectrum-control {
  position: static;
  transform: none;
  height: auto;
  aspect-ratio: 1;
}

.cabinet-overlay > *,
.cabinet-cluster > * {
  position: absolute;
  pointer-events: auto;
}

.cabinet-paddle-track {
  left: max(0.5rem, env(safe-area-inset-left));
  right: max(0.5rem, env(safe-area-inset-right));
  bottom: max(0.5rem, env(safe-area-inset-bottom));
  height: calc(
    var(--paddle-track-height) - max(1rem, env(safe-area-inset-bottom))
  );
  display: grid;
  place-items: center;
  border: 2px solid rgba(253, 230, 138, 0.48);
  border-radius: 1.2rem;
  background: linear-gradient(
    180deg,
    rgba(49, 46, 129, 0.84),
    rgba(15, 10, 46, 0.92)
  );
  box-shadow: inset 0 0 16px rgba(167, 139, 250, 0.2);
  touch-action: none;
}

.cabinet-paddle-track::before {
  content: '';
  position: absolute;
  left: 6%;
  right: 6%;
  top: 50%;
  height: 2px;
  background: linear-gradient(90deg, transparent, #fde68a, transparent);
  opacity: 0.5;
}

.cabinet-paddle-track-label {
  position: relative;
  padding: 0.45rem 0.9rem;
  border-radius: 9999px;
  background: rgba(15, 10, 46, 0.9);
  color: #fde68a;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.15em;
  white-space: nowrap;
  pointer-events: none;
}

.cabinet-paddle-actions {
  top: max(4rem, calc(env(safe-area-inset-top) + 3.5rem));
  right: max(0.75rem, env(safe-area-inset-right));
  display: flex;
  gap: 0.5rem;
}

.cabinet-paddle-action {
  min-width: 3.3rem;
  min-height: 2.9rem;
  padding: 0.5rem 0.75rem;
  border: 2px solid rgba(253, 230, 138, 0.65);
  border-radius: 0.9rem;
  background: rgba(15, 10, 46, 0.8);
  color: #fde68a;
  font-weight: 800;
  font-size: 0.8rem;
  text-transform: uppercase;
  touch-action: none;
}

/* Each seat's controls; the cluster itself lets touches through to the game. */
.cabinet-overlay > .cabinet-cluster {
  inset: 0;
  pointer-events: none;
}

.cabinet-overlay .cabinet-dpad {
  left: max(1rem, env(safe-area-inset-left));
  bottom: max(1rem, env(safe-area-inset-bottom));
  grid-template-columns: repeat(3, var(--key));
  grid-template-rows: repeat(3, var(--key));
}

.cabinet-overlay .cabinet-key {
  background: rgba(15, 10, 46, 0.42);
  border: 2px solid rgba(253, 230, 138, 0.5);
  color: rgba(253, 230, 138, 0.9);
  box-shadow: none;
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}

.cabinet-overlay .cabinet-key-held {
  transform: none;
  background: rgba(253, 230, 138, 0.4);
  box-shadow: none;
}

.cabinet-overlay .cabinet-buttons {
  right: max(1rem, env(safe-area-inset-right));
  bottom: max(1rem, env(safe-area-inset-bottom));
}

.cabinet-overlay .cabinet-ball {
  width: calc(var(--key) * 1.3);
  height: calc(var(--key) * 1.3);
  border: 2px solid rgba(255, 255, 255, 0.45);
  box-shadow: none;
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}

.cabinet-overlay .cabinet-ball-a {
  background: rgba(236, 72, 153, 0.55);
  margin-bottom: calc(var(--key) * 0.45);
}

.cabinet-overlay .cabinet-ball-b {
  background: rgba(20, 184, 166, 0.55);
}

.cabinet-overlay .cabinet-buttons--four .cabinet-ball {
  width: calc(var(--key) * 1.1);
  height: calc(var(--key) * 1.1);
}

.cabinet-overlay .cabinet-buttons--four .cabinet-ball-a {
  margin-bottom: 0;
}

.cabinet-overlay .cabinet-ball-x {
  background: rgba(245, 158, 11, 0.55);
}

.cabinet-overlay .cabinet-ball-y {
  background: rgba(139, 92, 246, 0.55);
}

.cabinet-overlay .cabinet-ball:active {
  transform: scale(0.94);
  box-shadow: none;
}

/* Top left, always: leave the game, and fullscreen where the browser can. */
.cabinet-corner-chips {
  top: max(0.6rem, env(safe-area-inset-top));
  left: max(0.6rem, env(safe-area-inset-left));
  display: flex;
  gap: 0.5rem;
}

.cabinet-corner-chip {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  border-radius: 9999px;
  background: rgba(15, 10, 46, 0.5);
  border: 2px solid rgba(253, 230, 138, 0.5);
  color: #fde68a;
  font-size: 1.05rem;
  line-height: 1;
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}

.cabinet-pause-chip {
  top: max(0.6rem, env(safe-area-inset-top));
  right: max(0.6rem, env(safe-area-inset-right));
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  border-radius: 9999px;
  background: rgba(15, 10, 46, 0.5);
  border: 2px solid rgba(253, 230, 138, 0.5);
  color: #fde68a;
  font-size: 0.8rem;
  letter-spacing: -0.1em;
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}

/* Measures the safe-area insets for a planned touch layout (touchStage.ts). */
.cabinet-safe-probe {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  visibility: hidden;
  pointer-events: none;
  padding: max(0.4rem, env(safe-area-inset-top))
    max(0.4rem, env(safe-area-inset-right))
    max(0.4rem, env(safe-area-inset-bottom))
    max(0.4rem, env(safe-area-inset-left));
}

/* An upright phone's status in large type, in the gap between the chips and the controls (P-09). */
.cabinet-overlay .cabinet-readout {
  display: flex;
  flex-direction: column;
  justify-content: safe center;
  gap: 0.15rem;
  margin: 0;
  overflow: hidden;
  pointer-events: none;
  color: #ffe7f5;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.95rem;
  line-height: 1.25;
}

.cabinet-overlay .cabinet-readout-row {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 0;
}

.cabinet-overlay .cabinet-readout-row dt {
  font-weight: 700;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.cabinet-overlay .cabinet-readout-row dd {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.cabinet-overlay .cabinet-readout-row--head {
  color: rgba(253, 230, 138, 0.95);
  font-size: 0.8rem;
}

/* The comms line on an upright phone, where the stage's subtitles are a few px tall (R2-03). */
.cabinet-overlay .cabinet-readout-spoken {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
  margin: 0.1rem 0 0.25rem;
}

.cabinet-overlay .cabinet-readout-spoken:empty {
  display: none;
}

.cabinet-overlay .cabinet-readout-spoken dt {
  color: #aef6f0;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.cabinet-overlay .cabinet-readout-spoken dd {
  margin: 0;
  color: #fff4fa;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 0.9rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.cabinet-overlay .cabinet-rotate-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  margin: 0;
  pointer-events: none;
  color: rgba(253, 230, 138, 0.85);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-align: center;
}

/* Upright, the screen sits at the top so the controls get the room below it,
   and the pause chip moves down between them, off the score. */
@media (orientation: portrait) {
  .arcade-cabinet--locked .cabinet-screen-wrap {
    align-items: start;
  }

  .cabinet-pause-chip {
    top: auto;
    right: auto;
    left: calc(50% - 1.3rem);
    bottom: calc(max(1rem, env(safe-area-inset-bottom)) + var(--key) * 2);
  }
}

@media (orientation: landscape) {
  .arcade-cabinet--paddle {
    --paddle-track-height: clamp(4.25rem, 13svh, 5.75rem);
  }
}

/* Two or more seated: smaller clusters, each player's tinted its own colour.
   Sideways, player 1 takes the bottom left and player 2 the bottom right;
   upright, each player's row sits above the one before. */
.cabinet-overlay--duo {
  --key: clamp(2.4rem, 7vmin, 4rem);
  --ball: calc(var(--key) * 1.15);
  /* One player's rows of controls, and where the bottom row starts. */
  --row: calc(var(--key) * 3 + 1.4rem);
  --base: max(1rem, env(safe-area-inset-bottom));
}

.cabinet-overlay--duo .cabinet-buttons {
  gap: 0.5rem;
}

/* Twin-stick (t-027): the aim stick takes the right thumb; A and B sit above it. */
.cabinet-overlay .cabinet-aim {
  right: max(1rem, env(safe-area-inset-right));
  bottom: max(1rem, env(safe-area-inset-bottom));
  width: calc(var(--key) * 3);
  height: calc(var(--key) * 3);
  display: grid;
  place-items: center;
  border-radius: 9999px;
  border: 2px solid rgba(253, 230, 138, 0.5);
  background: radial-gradient(
    circle,
    rgba(236, 72, 153, 0.25),
    rgba(15, 10, 46, 0.42) 70%
  );
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
  touch-action: none;
  user-select: none;
}

.cabinet-aim-knob {
  width: 40%;
  height: 40%;
  border-radius: 9999px;
  background: rgba(236, 72, 153, 0.6);
  border: 2px solid rgba(255, 255, 255, 0.6);
  pointer-events: none;
}

.cabinet-overlay--twin .cabinet-buttons {
  bottom: calc(max(1rem, env(safe-area-inset-bottom)) + var(--key) * 3.3);
  gap: 0.5rem;
}

.cabinet-overlay--twin .cabinet-ball {
  width: var(--key);
  height: var(--key);
}

.cabinet-overlay--twin .cabinet-ball-a {
  margin-bottom: 0;
}

.cabinet-overlay--duo .cabinet-ball {
  width: var(--ball);
  height: var(--ball);
}

.cabinet-overlay--duo .cabinet-ball-a {
  margin-bottom: calc(var(--key) * 0.35);
}

.cabinet-overlay--duo .cabinet-buttons--four .cabinet-ball {
  width: var(--ball);
  height: var(--ball);
}

.cabinet-cluster-2 .cabinet-key {
  border-color: rgba(244, 114, 182, 0.6);
  color: rgba(251, 207, 232, 0.95);
}

.cabinet-seat-tag {
  pointer-events: none;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #fde68a;
  text-shadow: 0 1px 2px #000;
  left: max(1rem, env(safe-area-inset-left));
  bottom: calc(
    max(1rem, env(safe-area-inset-bottom)) + var(--key) * 3 + 0.2rem
  );
}

.cabinet-cluster-2 .cabinet-seat-tag {
  color: #fbcfe8;
}

@media (orientation: landscape) {
  .cabinet-overlay--duo .cabinet-cluster-1 .cabinet-buttons {
    right: auto;
    left: calc(max(1rem, env(safe-area-inset-left)) + var(--key) * 3 + 0.75rem);
  }

  .cabinet-cluster-2 .cabinet-dpad {
    left: auto;
    right: calc(
      max(1rem, env(safe-area-inset-right)) + var(--ball) * 2 + 1.25rem
    );
  }

  .cabinet-cluster-2 .cabinet-seat-tag {
    left: auto;
    right: calc(
      max(1rem, env(safe-area-inset-right)) + var(--ball) * 2 + 1.25rem
    );
  }
}

/* Three or four seated: smaller keys still. Sideways, player 3 sits above
   player 1 on the left and player 4 above player 2 on the right, leaving the
   top of the screen (the score) clear; upright, every player gets a row,
   player 1's at the bottom. */
.cabinet-overlay--seats-3,
.cabinet-overlay--seats-4 {
  --key: clamp(2.1rem, 6vmin, 3.4rem);
}

.cabinet-cluster-3 .cabinet-key {
  border-color: rgba(103, 232, 249, 0.6);
  color: rgba(207, 250, 254, 0.95);
}

.cabinet-cluster-4 .cabinet-key {
  border-color: rgba(163, 230, 53, 0.6);
  color: rgba(236, 252, 203, 0.95);
}

.cabinet-cluster-3 .cabinet-seat-tag {
  color: #a5f3fc;
}

.cabinet-cluster-4 .cabinet-seat-tag {
  color: #d9f99d;
}

@media (orientation: landscape) {
  .cabinet-cluster-3 .cabinet-buttons {
    right: auto;
    left: calc(max(1rem, env(safe-area-inset-left)) + var(--key) * 3 + 0.75rem);
  }

  .cabinet-cluster-4 .cabinet-dpad,
  .cabinet-cluster-4 .cabinet-seat-tag {
    left: auto;
    right: calc(
      max(1rem, env(safe-area-inset-right)) + var(--ball) * 2 + 1.25rem
    );
  }

  .cabinet-cluster-3 .cabinet-dpad,
  .cabinet-cluster-3 .cabinet-buttons,
  .cabinet-cluster-4 .cabinet-dpad,
  .cabinet-cluster-4 .cabinet-buttons {
    bottom: calc(var(--base) + var(--row));
  }

  .cabinet-cluster-3 .cabinet-seat-tag,
  .cabinet-cluster-4 .cabinet-seat-tag {
    bottom: calc(var(--base) + var(--row) + var(--key) * 3 + 0.2rem);
  }
}

@media (orientation: portrait) {
  .cabinet-cluster-2 .cabinet-dpad,
  .cabinet-cluster-2 .cabinet-buttons {
    bottom: calc(var(--base) + var(--row));
  }

  .cabinet-cluster-3 .cabinet-dpad,
  .cabinet-cluster-3 .cabinet-buttons {
    bottom: calc(var(--base) + var(--row) * 2);
  }

  .cabinet-cluster-4 .cabinet-dpad,
  .cabinet-cluster-4 .cabinet-buttons {
    bottom: calc(var(--base) + var(--row) * 3);
  }

  .cabinet-cluster-2 .cabinet-seat-tag {
    bottom: calc(var(--base) + var(--row) + var(--key) * 3 + 0.2rem);
  }

  .cabinet-cluster-3 .cabinet-seat-tag {
    bottom: calc(var(--base) + var(--row) * 2 + var(--key) * 3 + 0.2rem);
  }

  .cabinet-cluster-4 .cabinet-seat-tag {
    bottom: calc(var(--base) + var(--row) * 3 + var(--key) * 3 + 0.2rem);
  }

  .cabinet-overlay--duo .cabinet-pause-chip {
    left: auto;
    right: max(0.6rem, env(safe-area-inset-right));
    bottom: calc(var(--base) + var(--row) * 2);
  }

  .cabinet-overlay--seats-3 .cabinet-pause-chip {
    bottom: calc(var(--base) + var(--row) * 3);
  }

  .cabinet-overlay--seats-4 .cabinet-pause-chip {
    bottom: calc(var(--base) + var(--row) * 4);
  }
}

.cabinet-marquee {
  position: relative;
  aspect-ratio: 4 / 1;
  max-height: 9rem;
  background: linear-gradient(
    90deg,
    #0d9488,
    #7c3aed 30%,
    #db2777 70%,
    #f59e0b
  );
  overflow: hidden;
}

.cabinet-marquee-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cabinet-title-plate {
  display: flex;
  justify-content: center;
  padding: 0.4rem 1rem;
  background: #0b0620;
  border-top: 3px solid #fde68a;
  border-bottom: 3px solid #fde68a;
}

.cabinet-marquee-title {
  font-family: ui-monospace, 'Courier New', monospace;
  font-weight: 900;
  font-size: clamp(1.1rem, 3.5vw, 1.9rem);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #fff;
  text-shadow:
    0 0 6px var(--arcade-accent),
    0 0 18px var(--arcade-accent),
    3px 3px 0 #1e1b4b;
}

.cabinet-screen-wrap {
  padding: clamp(0.25rem, 2vw, 1.5rem);
  background: radial-gradient(circle at 50% 40%, #1e1b4b, #0b0620 75%);
}

.cabinet-screen-wrap:has(> .cabinet-exterior) {
  position: relative;
}

.cabinet-exterior {
  display: none;
  position: absolute;
  inset-block: clamp(0.25rem, 2vw, 1.5rem);
  width: max(0px, calc((100% - var(--cabinet-game-width)) / 2 - 1.5rem));
  background: #09070d;
  overflow: hidden;
  border-radius: 0.5rem;
  pointer-events: none;
}

.cabinet-exterior--left {
  left: 0;
}

.cabinet-exterior--right {
  right: 0;
}

.cabinet-exterior img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

@media (min-width: 1200px) {
  .cabinet-exterior {
    display: block;
  }
}

.cabinet-bezel {
  margin: 0 auto;
  padding: clamp(0.6rem, 4.5%, 2.75rem);
  border-radius: 1.25rem;
  background:
    url('/images/arcade/cabinet-bezel.webp') center / cover no-repeat,
    linear-gradient(135deg, #4c1d95, #1e1b4b 40%, #831843);
  box-shadow: inset 0 0 0 2px rgba(253, 230, 138, 0.35);
}

.cabinet-screen {
  position: relative;
  width: 100%;
  border-radius: 0.9rem;
  overflow: hidden;
  background: #05030f;
  box-shadow:
    inset 0 0 24px rgba(0, 0, 0, 0.9),
    0 0 18px color-mix(in srgb, var(--arcade-accent) 35%, transparent);
}

.cabinet-canvas {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  outline: none;
}

.cabinet-stage {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.cabinet-crt {
  pointer-events: none;
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(
      0deg,
      rgba(0, 0, 0, 0.18) 0 1px,
      transparent 1px 3px
    ),
    radial-gradient(
      ellipse at center,
      transparent 60%,
      rgba(0, 0, 0, 0.45) 100%
    );
  mix-blend-mode: multiply;
}

.cabinet-error {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 1rem;
  text-align: center;
  color: #fde68a;
  font-family: ui-monospace, 'Courier New', monospace;
}

.cabinet-panel {
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.9rem 1rem 1.1rem;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.08), transparent 30%),
    linear-gradient(90deg, #5b21b6, #be185d);
  border-top: 4px solid #fde68a;
}

.cabinet-touch {
  touch-action: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.cabinet-dpad {
  touch-action: none;
  display: grid;
  grid-template-columns: repeat(3, 3.25rem);
  grid-template-rows: repeat(3, 3.25rem);
  gap: 0.25rem;
}

.cabinet-key {
  display: grid;
  place-items: center;
  pointer-events: none;
  border-radius: 0.75rem;
  background: #1e1b4b;
  color: #fde68a;
  font-size: 1.25rem;
  box-shadow: 0 4px 0 #0b0620;
  touch-action: none;
  user-select: none;
}

.cabinet-key-held {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #0b0620;
}

.cabinet-key-up {
  grid-column: 2;
  grid-row: 1;
}

.cabinet-key-left {
  grid-column: 1;
  grid-row: 2;
}

.cabinet-key-right {
  grid-column: 3;
  grid-row: 2;
}

.cabinet-key-down {
  grid-column: 2;
  grid-row: 3;
}

/* Space Princess: a visually joined cross and a generous continuous swipe
   surface. All nine grid cells accept movement, including the center and
   diagonals, while the smaller dead zone is handled in onDpad. */
.cabinet-dpad--compact {
  gap: 0;
  border-radius: 1rem;
  background:
    linear-gradient(
      90deg,
      transparent 31%,
      rgba(253, 230, 138, 0.2) 31% 69%,
      transparent 69%
    ),
    linear-gradient(
      0deg,
      transparent 31%,
      rgba(253, 230, 138, 0.2) 31% 69%,
      transparent 69%
    );
}

.cabinet-dpad--compact .cabinet-key {
  border-radius: 0.55rem;
  scale: 1.12;
}

.cabinet-dpad--compact .cabinet-key-held {
  scale: 1.08;
}

.cabinet-buttons {
  display: flex;
  align-items: flex-end;
  gap: 0.9rem;
}

.cabinet-ball {
  width: 4.25rem;
  height: 4.25rem;
  border-radius: 9999px;
  font-weight: 900;
  font-size: 1.25rem;
  color: #fff;
  touch-action: none;
  user-select: none;
  box-shadow:
    0 5px 0 rgba(0, 0, 0, 0.45),
    inset 0 -6px 0 rgba(0, 0, 0, 0.2),
    inset 0 4px 0 rgba(255, 255, 255, 0.35);
}

.cabinet-ball:active {
  transform: translateY(4px);
  box-shadow:
    0 1px 0 rgba(0, 0, 0, 0.45),
    inset 0 -3px 0 rgba(0, 0, 0, 0.2);
}

.cabinet-ball-a {
  background: #ec4899;
  margin-bottom: 1.25rem;
}

.cabinet-ball-b {
  background: #14b8a6;
}

.cabinet-buttons--four {
  display: grid;
  grid-template-columns: repeat(2, auto);
  gap: 0.6rem 0.9rem;
  align-items: end;
}

.cabinet-buttons--four .cabinet-ball-a {
  margin-bottom: 0;
}

.cabinet-ball-x {
  background: #f59e0b;
}

.cabinet-buttons--labelled .cabinet-ball {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 5rem;
  height: 5rem;
  line-height: 1;
}

.cabinet-buttons--labelled .cabinet-ball-a {
  width: 5.75rem;
  height: 5.75rem;
}

.cabinet-ball-label {
  margin-top: 0.2rem;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.06em;
}

.cabinet-overlay .cabinet-buttons--labelled .cabinet-ball {
  width: calc(var(--key) * 1.45);
  height: calc(var(--key) * 1.45);
}

.cabinet-overlay .cabinet-buttons--labelled .cabinet-ball-a {
  width: calc(var(--key) * 1.7);
  height: calc(var(--key) * 1.7);
}

.cabinet-ball-y {
  background: #8b5cf6;
}

.cabinet-hint {
  margin: 0;
  text-align: center;
  font-size: 0.8rem;
  color: #fde68a;
}

.cabinet-switches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.cabinet-switch {
  padding: 0.4rem 0.8rem;
  border-radius: 0.6rem;
  background: rgba(15, 10, 46, 0.75);
  color: #f5f3ff;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid rgba(253, 230, 138, 0.35);
}

.cabinet-volume {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.cabinet-volume input {
  width: 5rem;
  accent-color: #facc15;
}

.cabinet-start {
  background: #facc15;
  color: #1e1b4b;
  touch-action: none;
}

.cabinet-remap {
  display: flex;
  flex-basis: 100%;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}

.cabinet-remap-note {
  color: #fde68a;
  font-family: ui-monospace, 'Courier New', monospace;
  font-size: 0.7rem;
}

.cabinet-coin {
  padding: 0.35rem 0.7rem;
  border-radius: 0.4rem;
  background: #0b0620;
  color: #86efac;
  font-family: ui-monospace, 'Courier New', monospace;
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  box-shadow: inset 0 0 6px rgba(134, 239, 172, 0.5);
}

/* Short screens (meta.compactSettings): Start, players and Settings; the rest in a pop-over. */
.cabinet-settings {
  display: contents;
}

.arcade-cabinet--compact {
  position: relative;
}

.arcade-cabinet--contained.arcade-cabinet--compact:not(
    .arcade-cabinet--locked
  ):not(.arcade-cabinet--fullscreen)
  .cabinet-panel {
  max-height: none;
  overflow: visible;
}

.cabinet-settings--popover {
  position: absolute;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 2px solid rgba(253, 230, 138, 0.5);
  border-radius: 1rem;
  background: rgba(15, 10, 46, 0.95);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
}

.cabinet-settings-toggle[aria-expanded='true'] {
  background: #fde68a;
  color: #1e1b4b;
}

/* Sideways and short, the three switches stand beside the screen instead of under it. */
.arcade-cabinet.arcade-cabinet--side-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto auto minmax(0, 1fr);
}

.arcade-cabinet--side-panel .cabinet-marquee,
.arcade-cabinet--side-panel .cabinet-title-plate {
  grid-column: 1 / -1;
}

.arcade-cabinet--side-panel .cabinet-screen-wrap {
  grid-column: 1;
  grid-row: 3;
}

.arcade-cabinet--contained.arcade-cabinet--side-panel:not(
    .arcade-cabinet--locked
  ):not(.arcade-cabinet--fullscreen)
  .cabinet-panel {
  grid-column: 2;
  grid-row: 3;
  justify-content: center;
  border-top: 0;
  border-left: 4px solid #fde68a;
}

.arcade-cabinet--side-panel .cabinet-panel > .cabinet-switches {
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: stretch;
}
</style>
