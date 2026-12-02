<template>
  <section
    class="mc-console @container flex h-full min-h-0 w-full flex-col overflow-hidden text-white"
    data-testid="monstrexx-point-click"
    @keydown.esc="closeOverlay"
    @pointerdown.capture="sound.unlock()"
    @keydown.capture="sound.unlock()"
  >
    <div
      v-if="screen === 'title'"
      class="mc-opening relative flex min-h-0 flex-1 flex-col"
    >
      <div class="mc-night relative min-h-0 flex-1 overflow-hidden">
        <div class="mc-moon" aria-hidden="true" />
        <div class="mc-motel" aria-hidden="true">
          <div class="mc-windows">
            <span v-for="n in 8" :key="n" class="mc-window" />
          </div>
          <div class="mc-marquee">
            <span class="mc-marquee-top">LAST CALL MOTOR LODGE</span>
            <strong>LAST <span>CALL</span></strong>
            <small>ONE NIGHT ONLY · ROOMS STILL AVAILABLE</small>
          </div>
          <div class="mc-entrance" />
        </div>
        <div class="mc-opening-title">
          <p class="mc-eyebrow">A MIDNIGHT CITY MYSTERY</p>
          <h1>Monstrique</h1>
          <p class="mc-tagline">
            Everybody's a monster. Somebody's a murderer.
          </p>
        </div>
        <div class="mc-rain" aria-hidden="true" />
      </div>
      <div
        class="mc-title-footer flex shrink-0 flex-wrap items-center justify-between gap-3 p-3"
      >
        <span class="mc-caption">CHAPTER ONE · THE LAST CALL</span>
        <button
          type="button"
          class="mc-action-primary"
          data-testid="monstress-start"
          @click="begin"
        >
          <img
            v-if="art('menu:new-game')"
            :src="art('menu:new-game')!"
            alt=""
            class="mc-button-art"
          />
          <Icon v-else name="kind-icon:home" class="size-5" />
          CHECK IN
        </button>
      </div>
    </div>

    <div
      v-else-if="screen === 'intro'"
      class="mc-opening flex min-h-0 flex-1 flex-col"
      data-testid="monstrexx-cold-open"
    >
      <MonstriqueCutscenePlayer
        :cutscene="openingScene"
        :panels="panelsFor(openingScene)"
        :director="!publicEdition"
        end-label="Investigate motel"
        @done="screen = 'stage'"
      />
    </div>

    <template v-else>
      <div
        ref="sceneEl"
        class="mc-scene relative min-h-0 flex-1 overflow-clip"
        data-testid="monstrique-stage"
        :style="{ '--caption-clear': captionClear + 'px' }"
        :data-room="story.state.room"
        :aria-label="
          room.label +
          '. Tap an object to look at it; its other options open beside it. Arrow keys move between objects and Enter looks. W, A, S and D walk. Tap the floor to walk.'
        "
        tabindex="0"
        @click="walkTo"
        @keydown.left.prevent="selectAdjacent(-1)"
        @keydown.right.prevent="selectAdjacent(1)"
        @keydown="stepByKey"
      >
        <img
          v-if="backdrop"
          :src="backdrop.src"
          alt=""
          aria-hidden="true"
          class="mc-ambient absolute inset-0 size-full object-cover"
        />
        <div
          ref="worldEl"
          class="mc-world absolute"
          data-testid="monstrique-stage-world"
          :style="worldStyle"
        >
          <img
            v-if="backdrop"
            :key="backdrop.src"
            :src="backdrop.src"
            :alt="backdrop.alt"
            class="mc-backdrop absolute inset-0 size-full object-cover"
            data-testid="monstrique-room-backdrop"
            :data-art-image="backdrop.artImageId"
          />
          <svg
            v-else
            class="mc-painted-scene absolute inset-0 size-full"
            data-testid="monstrique-room-fallback"
            viewBox="0 0 1000 580"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="mc-wall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#2e314e" />
                <stop offset="1" stop-color="#75515b" />
              </linearGradient>
              <linearGradient id="mc-windowlight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#ffc693" />
                <stop offset="1" stop-color="#a35b89" />
              </linearGradient>
              <linearGradient id="mc-floor" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#2e253b" />
                <stop offset="1" stop-color="#5f2e47" />
              </linearGradient>
            </defs>
            <rect width="1000" height="580" fill="url(#mc-wall)" />
            <path d="M0 375L1000 360V580H0Z" fill="url(#mc-floor)" />
            <path d="M0 370L1000 356" stroke="#c29b99" stroke-width="11" />
            <g v-if="!room.district">
              <rect
                x="85"
                y="110"
                width="250"
                height="265"
                fill="#31273c"
                stroke="#bb9a98"
                stroke-width="24"
              />
              <rect
                x="110"
                y="130"
                width="200"
                height="218"
                fill="url(#mc-windowlight)"
              />
              <path d="M208 130V348" stroke="#402f4e" stroke-width="15" />
              <rect
                x="760"
                y="105"
                width="160"
                height="266"
                fill="#44334a"
                stroke="#b09b99"
                stroke-width="20"
              />
              <circle cx="840" cy="250" r="8" fill="#e9c9a9" />
              <path
                d="M395 380V235Q510 185 650 230V378Z"
                fill="#55344e"
                stroke="#bc9399"
                stroke-width="18"
              />
              <path d="M425 312H615" stroke="#b68c8f" stroke-width="12" />
              <path d="M500 0V75" stroke="#c6ada3" stroke-width="9" />
              <path d="M410 70H585L615 120H380Z" fill="#d7bcb4" />
              <circle cx="500" cy="115" r="35" fill="#ffe4bb" opacity=".8" />
            </g>
            <g v-else data-testid="monstrique-district-fallback">
              <rect width="1000" height="360" fill="#1c1f3d" />
              <rect
                x="250"
                y="40"
                width="500"
                height="250"
                fill="#d9d3e8"
                opacity=".35"
                stroke="#8f86b8"
                stroke-width="14"
              />
              <path
                d="M300 290V360M700 290V360"
                stroke="#6b5d8f"
                stroke-width="16"
              />
              <circle cx="870" cy="80" r="34" fill="#ffe4bb" opacity=".7" />
              <path d="M0 360H1000" stroke="#c29b99" stroke-width="11" />
            </g>
          </svg>
          <MonstriqueStageObjects
            v-if="backdrop"
            :views="objectViews"
            :cues="objectCueList"
            :iris-x="iris.x"
            :iris-y="iris.y"
          />
          <div class="mc-shadow absolute inset-0" aria-hidden="true" />
          <div
            class="mc-cast pointer-events-none absolute inset-0"
            data-testid="monstrique-stage-cast"
            aria-hidden="true"
          >
            <template v-for="actor in stageNpcs" :key="actor.hotspot">
              <MonstriqueRig
                v-if="actor.rig"
                class="mc-npc mc-cast-rig absolute"
                :class="{ 'is-marked': actor.marked, 'is-ghost': actor.ghost }"
                :style="castStyle(actor)"
                :character="actor.character"
                :talking="talkingNpc === actor.character"
                :gesture="castGesture[actor.character] ?? null"
                :facing="actor.x > iris.x ? 'left' : 'right'"
                data-testid="monstrique-stage-rig"
                @paint-failed="failedRigs = [...failedRigs, actor.character]"
              />
              <div
                v-else-if="actor.figure"
                class="mc-figure absolute"
                :class="{
                  'is-ghost': actor.figure.float,
                  'is-talking': speaker === actor.character,
                }"
                :style="{
                  left: actor.x + '%',
                  top: actor.y + '%',
                  height: actor.height + '%',
                  zIndex: Math.round(actor.y),
                }"
                :data-character="actor.character"
                data-testid="monstrique-stage-figure"
              >
                <img
                  :src="actor.figure.src"
                  :alt="actor.figure.alt"
                  :width="actor.figure.width"
                  :height="actor.figure.height"
                  class="mc-figure-art"
                  :style="
                    actor.cut
                      ? { clipPath: 'inset(0 0 ' + actor.cut * 100 + '% 0)' }
                      : undefined
                  "
                />
              </div>
              <MonstriqueRig
                v-else-if="
                  actor.character === 'iris' || actor.character === 'norb'
                "
                class="mc-npc absolute"
                :class="{ 'is-marked': actor.marked }"
                :style="{
                  left: actor.x + '%',
                  top: actor.y + '%',
                  height: actor.height + '%',
                  zIndex: Math.round(actor.y),
                }"
                :character="actor.character"
                :talking="speaker === actor.character"
                :gesture="leadGesture[actor.character]"
                :facing="actor.x > iris.x ? 'left' : 'right'"
              />
              <MonstriqueCharacterSprite
                v-else
                class="mc-npc absolute"
                :class="{ 'is-marked': actor.marked }"
                :style="{
                  left: actor.x + '%',
                  top: actor.y + '%',
                  height: actor.height + '%',
                  zIndex: Math.round(actor.y),
                }"
                :character="actor.character"
                :mood="speaker === actor.character ? speakerMood : undefined"
                :talking="speaker === actor.character"
                :facing="actor.x > iris.x ? 'left' : 'right'"
              />
            </template>
            <div
              v-if="showNorbFollower"
              class="mc-germ-zone absolute"
              :style="walkerStyle(norb, 0, followMs)"
            />
            <MonstriqueRig
              v-if="showNorbFollower"
              class="mc-walker absolute"
              data-testid="monstrique-norb-walker"
              :style="walkerStyle(norb, NORB_STATURE, followMs)"
              character="norb"
              :walking="walking"
              :walk-speed="walkSpeed"
              :stride="strideFor('norb', norb, NORB_STATURE)"
              :talking="speaker === 'norb'"
              :gesture="leadGesture.norb"
              :facing="norbFacing"
            />
            <MonstriqueRig
              class="mc-walker absolute"
              data-testid="monstrique-iris-walker"
              :data-walking="walking ? 'true' : 'false'"
              :style="walkerStyle(iris, 1, walkMs)"
              character="iris"
              :walking="walking"
              :walk-speed="walkSpeed"
              :stride="strideFor('iris', iris, 1)"
              :talking="speaker === 'iris'"
              :gesture="leadGesture.iris"
              :facing="irisFacing"
            />
          </div>

          <button
            v-for="hotspot in room.hotspots"
            :key="hotspot.id"
            type="button"
            class="mc-hotspot absolute"
            :class="{ 'is-selected': selected === hotspot.id }"
            :style="hotspotStyle(hotspot)"
            :data-hotspot="hotspot.id"
            aria-haspopup="dialog"
            :aria-expanded="selected === hotspot.id"
            :aria-label="'Look at ' + hotspot.label"
            data-testid="monstrique-hotspot"
            @click="tapHotspot(hotspot, $event)"
          >
            <span class="mc-hotspot-pip"
              ><img
                v-if="art('button:hotspot')"
                :src="art('button:hotspot')!"
                alt=""
                class="mc-pip-art" /><Icon
                v-else
                name="kind-icon:search"
                class="size-4"
            /></span>
            <span class="mc-hotspot-name">{{ hotspot.label }}</span>
          </button>
        </div>

        <div class="mc-hud" data-stage-ui data-testid="monstrique-hud">
          <div class="mc-hud-place min-w-0 flex-1">
            <p class="mc-eyebrow truncate">
              {{
                room.district ??
                (room.floor === 2 ? 'SECOND FLOOR' : 'GROUND FLOOR')
              }}
            </p>
            <h2 class="mc-location truncate">{{ room.label }}</h2>
          </div>
          <span
            class="mc-score"
            data-testid="monstrique-score"
            :title="'Score: ' + score + ' of ' + scoreMax"
          >
            <img
              v-if="art('button:score')"
              :src="art('button:score')!"
              alt=""
              class="mc-row-art"
            />
            <small class="hidden @2xl:inline">SCORE</small>
            <strong>{{ score }}</strong
            ><span class="hidden @md:inline">/{{ scoreMax }}</span>
            <em v-if="scoreGain" :key="scoreBump" class="mc-score-gain"
              >+{{ scoreGain }}</em
            >
          </span>
          <button
            type="button"
            class="mc-actor-chip"
            :aria-label="
              'Playing ' +
              (story.state.actor === 'iris' ? 'Iris' : 'Norb') +
              '. Swap investigator'
            "
            :title="hunch ? 'Norb has a hunch in this room' : undefined"
            data-testid="monstrique-swap"
            @click="story.switchActor()"
          >
            <span class="mc-portrait" :class="'is-' + story.state.actor">
              <img
                v-if="actorPortrait"
                :src="actorPortrait.src"
                :alt="actorPortrait.alt"
                class="size-full object-cover"
              />
              <template v-else>{{
                story.state.actor === 'iris' ? 'I' : 'N'
              }}</template>
            </span>
            <span
              v-if="hunch"
              class="mc-hunch"
              data-testid="monstrique-norb-hunch"
            >
              <img
                v-if="art('button:hunch')"
                :src="art('button:hunch')!"
                alt=""
                class="size-full object-contain"
              />
              <Icon v-else name="kind-icon:lightbulb" class="size-3" />
              <span class="sr-only">Norb has a hunch in this room</span>
            </span>
            <span class="hidden text-left @lg:block">
              <strong>{{
                story.state.actor === 'iris' ? 'IRIS' : 'NORB'
              }}</strong>
              <small class="flex items-center gap-1"
                >SWAP
                <img
                  v-if="art('button:swap')"
                  :src="art('button:swap')!"
                  alt=""
                  class="size-3.5 object-contain"
                />
                <span v-else aria-hidden="true">⇄</span></small
              >
            </span>
          </button>
          <button
            v-if="banterReady"
            type="button"
            class="mc-icon-button is-banter"
            aria-label="Chat with Norb about this place"
            title="Chat with Norb about this place"
            data-testid="monstrique-banter"
            @click="act({ verb: 'talk', target: 'banter', topic: 'banter' })"
          >
            <img
              v-if="buttonArt('chat')"
              :src="buttonArt('chat')!"
              alt=""
              class="mc-button-art"
            />
            <Icon v-else name="kind-icon:chat" class="size-5" />
          </button>
          <button
            type="button"
            class="mc-icon-button"
            :aria-pressed="drawer === 'bag'"
            aria-label="Inventory"
            title="Inventory"
            data-testid="monstrique-bag"
            @click="toggleDrawer('bag')"
          >
            <img
              v-if="buttonArt('bag')"
              :src="buttonArt('bag')!"
              alt=""
              class="mc-button-art"
            />
            <Icon v-else name="kind-icon:bag" class="size-5" />
            <span class="mc-count">{{ story.state.inventory.length }}</span>
          </button>
          <button
            type="button"
            class="mc-icon-button"
            :aria-pressed="drawer === 'case'"
            aria-label="Case notebook"
            title="Case notebook"
            data-testid="monstrique-notebook"
            @click="toggleDrawer('case')"
          >
            <img
              v-if="buttonArt('notebook')"
              :src="buttonArt('notebook')!"
              alt=""
              class="mc-button-art"
            />
            <Icon v-else name="kind-icon:book-open" class="size-5" />
            <span class="mc-count">{{ story.state.evidence.length }}</span>
          </button>
          <button
            type="button"
            class="mc-icon-button"
            :aria-pressed="drawer === 'map'"
            aria-label="Exits and hotel map"
            title="Exits and hotel map"
            data-testid="monstrique-map"
            @click="toggleDrawer('map')"
          >
            <img
              v-if="buttonArt('map')"
              :src="buttonArt('map')!"
              alt=""
              class="mc-button-art"
            />
            <Icon v-else name="kind-icon:map" class="size-5" />
          </button>
          <button
            type="button"
            class="mc-icon-button mc-hud-title"
            aria-label="Back to the title screen"
            title="Title screen"
            @click="emit('menu')"
          >
            <img
              v-if="buttonArt('title')"
              :src="buttonArt('title')!"
              alt=""
              class="mc-button-art"
            />
            <Icon v-else name="kind-icon:home" class="size-5" />
          </button>
          <div
            v-if="held"
            class="mc-held"
            data-stage-ui
            data-testid="monstrique-held"
          >
            <img
              v-if="itemArt(held)"
              :src="itemArt(held)!"
              alt=""
              class="mc-button-art"
            />
            <Icon v-else name="kind-icon:gift" class="size-5 shrink-0" />
            <span class="min-w-0 flex-1 truncate">
              Holding <strong>{{ ITEMS[held] ?? held }}</strong> · tap where to
              use it
            </span>
            <button
              type="button"
              class="mc-held-drop"
              aria-label="Put it away"
              @click="held = null"
            >
              <img
                v-if="art('button:close')"
                :src="art('button:close')!"
                alt=""
                class="mc-close-art"
              />
              <Icon v-else name="kind-icon:close" class="size-5" />
            </button>
          </div>
        </div>

        <MonstriqueStagePopover
          v-if="activeHotspot && anchor"
          :title="activeHotspot.label"
          :options="stageOptions"
          :anchor="anchor"
          :focus-first="focusOptions"
          @choose="chooseOption"
          @close="closePopover"
        >
          <MonstriqueStageCaption
            v-if="story.currentLine"
            inline
            :line="story.currentLine"
            :speaker="speaker"
            :mood="speakerMood"
            :portrait="speakerPortrait"
          />
        </MonstriqueStagePopover>
        <MonstriqueStageCaption
          v-else-if="story.currentLine && !drawer"
          ref="captionDock"
          class="mc-caption-dock"
          :line="story.currentLine"
          :speaker="speaker"
          :mood="speakerMood"
          :portrait="speakerPortrait"
        />

        <aside
          v-if="drawer"
          class="mc-drawer absolute bottom-0 right-0 z-40 flex flex-col"
          data-stage-ui
        >
          <header class="mc-drawer-header flex items-center gap-2">
            <strong>{{ DRAWER_TITLES[drawer] }}</strong>
            <button
              type="button"
              class="mc-drawer-close ml-auto"
              aria-label="Close drawer"
              @click="drawer = null"
            >
              <img
                v-if="art('button:close')"
                :src="art('button:close')!"
                alt=""
                class="mc-close-art"
              />
              <Icon v-else name="kind-icon:close" class="size-5" />
            </button>
          </header>
          <div class="kr-scroll min-h-0 flex-1 overflow-y-auto p-3">
            <template v-if="drawer === 'bag'">
              <h3 class="mc-eyebrow">
                {{
                  held
                    ? 'HOLDING ' +
                      (ITEMS[held] ?? held) +
                      ' · TAP ANOTHER ITEM TO COMBINE'
                    : 'TAP AN ITEM TO HOLD IT, THEN TAP WHERE TO USE IT'
                }}
              </h3>
              <div class="mc-bag-grid pt-3" data-testid="monstrique-inventory">
                <button
                  v-for="item in story.state.inventory"
                  :key="item"
                  type="button"
                  class="mc-item"
                  :class="{ 'is-held': held === item }"
                  :aria-pressed="held === item"
                  data-testid="monstrique-item"
                  @click="pickInventory(item)"
                >
                  <img
                    v-if="itemArt(item)"
                    :src="itemArt(item)!"
                    alt=""
                    class="mc-item-art"
                  />
                  <Icon
                    v-else
                    :name="
                      item === 'camera' ? 'kind-icon:camera' : 'kind-icon:gift'
                    "
                    class="size-6"
                  />
                  <span>{{ ITEMS[item] ?? item }}</span>
                </button>
                <p v-if="!story.state.inventory.length" class="opacity-70">
                  Your pockets are empty.
                </p>
              </div>
            </template>
            <template v-else-if="drawer === 'case'">
              <template v-if="filing">
                <h3 class="mc-eyebrow" data-testid="monstrique-filing">
                  TO FILE · {{ filing.done }}/{{ filing.facts.length }} · THE
                  DESK IN 207
                </h3>
                <ul class="mc-note-list mb-4">
                  <li
                    v-for="fact in filing.facts"
                    :key="fact.key"
                    :class="{ 'is-found': fact.found }"
                    data-testid="monstrique-filing-fact"
                  >
                    <img
                      v-if="art(fact.found ? 'button:filed' : 'button:unfiled')"
                      :src="
                        art(fact.found ? 'button:filed' : 'button:unfiled')!
                      "
                      alt=""
                      class="mc-row-art"
                    />
                    <Icon
                      v-else
                      :name="
                        fact.found
                          ? 'kind-icon:check-circle'
                          : 'kind-icon:circle'
                      "
                      class="mc-deduction-icon size-4 shrink-0"
                    />
                    <span class="min-w-0 flex-1">
                      {{ fact.label }}
                      <small v-if="!fact.found" class="block opacity-70">{{
                        fact.where
                      }}</small>
                    </span>
                  </li>
                </ul>
              </template>
              <h3 class="mc-eyebrow">
                EVIDENCE · {{ story.state.evidence.length
                }}<span v-if="story.state.evidence.length > 1">
                  · {{ pinned ? 'PICK A SECOND CLUE' : 'TAP TWO TO COMPARE' }}
                </span>
              </h3>
              <ul class="mc-note-list" data-testid="monstrique-evidence">
                <li
                  v-for="clue in story.state.evidence"
                  :key="clue"
                  class="mc-clue-row"
                >
                  <button
                    type="button"
                    class="mc-clue"
                    :class="{ 'is-pinned': pinned === clue }"
                    :aria-pressed="pinned === clue"
                    data-testid="monstrique-clue"
                    @click="pickClue(clue)"
                  >
                    <img
                      v-if="clueArt(clue)"
                      :src="clueArt(clue)!"
                      alt=""
                      class="mc-clue-art"
                      data-testid="monstrique-clue-art"
                    />
                    <Icon
                      v-else
                      :name="
                        pinned === clue ? 'kind-icon:link' : 'kind-icon:camera'
                      "
                      class="size-4 shrink-0"
                    />
                    <span class="min-w-0 flex-1">{{
                      EVIDENCE[clue] ?? clue
                    }}</span>
                  </button>
                </li>
                <li v-if="!story.state.evidence.length">
                  No evidence collected. Yet.
                </li>
              </ul>
              <h3
                class="mc-eyebrow mt-4"
                data-testid="monstrique-deductions-heading"
              >
                DEDUCTIONS · {{ deductions.length
                }}<span v-if="chapterOf(story.state) === 1">
                  · NORB {{ norbMade }}/{{ NORB_TOTAL }}</span
                >
              </h3>
              <ul class="mc-note-list" data-testid="monstrique-deductions">
                <li v-for="id in deductions" :key="id">
                  <img
                    v-if="art(deductionArt(id))"
                    :src="art(deductionArt(id))!"
                    alt=""
                    class="mc-row-art"
                  />
                  <Icon
                    v-else
                    :name="deductionIcon(id)"
                    class="mc-deduction-icon size-4 shrink-0"
                  />
                  {{ DEDUCTIONS[id]?.label ?? id }}
                </li>
                <li v-if="!deductions.length">
                  Nothing deduced yet. Compare two clues, or let Norb look
                  around.
                </li>
              </ul>
              <h3 class="mc-eyebrow mt-4">CONVERSATION TOPICS</h3>
              <ul class="mc-note-list" data-testid="monstrique-topics">
                <li
                  v-for="topic in notebookTopics"
                  :key="topic.id"
                  :class="{ 'is-spent': topic.spent }"
                >
                  <img
                    v-if="art('button:topic')"
                    :src="art('button:topic')!"
                    alt=""
                    class="mc-row-art"
                  />
                  <Icon
                    v-else
                    name="kind-icon:book-open"
                    class="size-4 shrink-0"
                  />
                  <span class="min-w-0 flex-1">{{
                    TOPICS[topic.id] ?? topic.id
                  }}</span>
                  <small v-if="topic.spent" class="mc-chip-tag">spent</small>
                </li>
              </ul>
              <h3 v-if="audience === 'mature'" class="mc-eyebrow mt-4">
                GOOD GRACES
              </h3>
              <ul
                v-if="audience === 'mature'"
                class="mc-note-list"
                data-testid="monstrique-graces"
              >
                <li v-for="(grace, who) in GRACES" :key="who">
                  <img
                    v-if="art('button:graces')"
                    :src="art('button:graces')!"
                    alt=""
                    class="mc-row-art"
                  />
                  <Icon v-else name="kind-icon:heart" class="size-4 shrink-0" />
                  <span class="flex-1">{{ grace.name }}</span>
                  <span
                    class="mc-hearts"
                    :aria-label="
                      (story.state.gratitude[who] ?? 0) + ' of ' + grace.max
                    "
                  >
                    <span
                      v-for="n in grace.max"
                      :key="n"
                      :class="{
                        'is-on': n <= (story.state.gratitude[who] ?? 0),
                      }"
                      >♥</span
                    >
                  </span>
                </li>
                <li>
                  <img
                    v-if="art('button:rebuffs')"
                    :src="art('button:rebuffs')!"
                    alt=""
                    class="mc-row-art"
                  />
                  <Icon v-else name="kind-icon:hand" class="size-4 shrink-0" />
                  <span class="flex-1">Times Norb said no</span>
                  <strong>{{ story.state.rebuffs }}</strong>
                </li>
              </ul>
            </template>
            <template v-else>
              <h3 class="mc-eyebrow">EXITS FROM {{ room.label }}</h3>
              <div class="flex flex-col gap-2 pt-3">
                <button
                  v-for="exit in room.exits"
                  :key="exit"
                  type="button"
                  class="mc-exit"
                  @click="go(exit)"
                >
                  <img
                    v-if="roomArt(exit, 'exits')"
                    :src="roomArt(exit, 'exits')!"
                    alt=""
                    class="mc-place-art"
                    data-testid="monstrique-place-art"
                  />
                  <Icon v-else name="kind-icon:map" class="size-4" />
                  {{ HOTEL_ROOMS[exit].label }}
                </button>
              </div>
              <template v-if="shortcuts.length">
                <h3 class="mc-eyebrow mt-4">SHORTCUTS</h3>
                <div
                  class="flex flex-col gap-2 pt-3"
                  data-testid="monstrique-map-shortcuts"
                >
                  <button
                    v-for="shortcut in shortcuts"
                    :key="shortcut"
                    type="button"
                    class="mc-exit"
                    @click="shortcutTo(shortcut)"
                  >
                    <img
                      v-if="roomArt(shortcut, 'map')"
                      :src="roomArt(shortcut, 'map')!"
                      alt=""
                      class="mc-place-art"
                      data-testid="monstrique-place-art"
                    />
                    <Icon v-else name="kind-icon:map" class="size-4" />
                    {{ HOTEL_ROOMS[shortcut].label }}
                  </button>
                </div>
              </template>
              <button
                type="button"
                class="mc-exit mt-6 w-full"
                data-testid="monstrique-drawer-title"
                @click="emit('menu')"
              >
                <img
                  v-if="art('button:title')"
                  :src="art('button:title')!"
                  alt=""
                  class="mc-row-art"
                />
                <Icon v-else name="kind-icon:home" class="size-4" />
                Title screen
              </button>
            </template>
          </div>
        </aside>
      </div>
      <div
        v-if="story.activeCutscene"
        class="mc-cutscene-layer absolute inset-0 z-40"
      >
        <MonstriqueCutscenePlayer
          :cutscene="story.activeCutscene"
          :panels="panelsFor(story.activeCutscene)"
          :director="!publicEdition"
          end-label="Back to the case"
          @done="story.finishCutscene()"
        />
      </div>
      <div
        v-if="story.state.ending"
        class="mc-ending absolute inset-0 z-30 grid place-items-center p-5"
        data-testid="monstrique-ending-plate"
      >
        <img
          v-if="endingPlate"
          :src="endingPlate.src"
          :alt="endingPlate.alt"
          class="mc-ending-plate absolute inset-0 size-full object-cover"
        />
        <div
          class="mc-ending-card max-h-full max-w-lg space-y-4 overflow-y-auto text-center"
          data-testid="monstrique-ending-card"
        >
          <p class="mc-eyebrow" data-testid="monstrique-ending-chapter">
            {{ chapterLabel }}
          </p>
          <h2 class="text-3xl font-bold">{{ endingTitle }}</h2>
          <p class="mc-ending-line">{{ story.currentLine }}</p>
          <MonstriqueEpilogue
            v-if="epilogue"
            :cards="epilogue.cards"
            :ethic="epilogue.ethic"
          />
          <p
            class="mc-ending-route text-sm"
            data-testid="monstrique-ending-route"
          >
            {{ endingRoute }} This case is in your case files on the title
            scrapbook.
          </p>
          <div class="flex flex-wrap justify-center gap-2">
            <button
              v-if="canContinue"
              class="mc-action-primary"
              type="button"
              data-testid="monstrique-continue-chapter"
              @click="continueChapter"
            >
              {{ continueLabel }}
            </button>
            <button class="mc-action-primary" type="button" @click="begin">
              NEW CASE
            </button>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import { useMonstressConventionStore } from '~/stores/monstressConventionStore'
import { useMonstriquePublicStore } from '~/stores/monstriquePublicStore'
import { usePageStore } from '~/stores/pageStore'
import { CHAPTER_HEADLINES } from '~/utils/monstressConvention/chapterHeadlines'
import {
  romanceShown,
  roomForAudience,
  topicInEdition,
  travelForAudience,
} from '~/utils/monstressConvention/edition'
import {
  banterWaiting,
  friendshipFor,
  romanceChoices,
} from '~/utils/monstressConvention/romance'
import {
  DEDUCTIONS,
  NORB_DEDUCTIONS,
  deductionsOf,
  norbHunch,
} from '~/utils/monstressConvention/depth'
import {
  approachPoint,
  entryPoint,
  figureHeight,
  findPath,
  followerPoint,
  nearestWalkable,
  shortcutRooms,
  type StagePoint,
} from '~/utils/monstressConvention/navigation'
import {
  chapterMaxScore,
  chapterOf,
  chapterScore,
  EVIDENCE,
  GRACES,
  HOTEL_ROOMS,
  ITEMS,
  OFF_KIT_ENDING_TITLES,
  TOPICS,
  missingFacts,
  filingOpen,
  FILING_FACTS,
  topicChips,
  topicExhausted,
  type CaseAction,
  type RoomId,
} from '~/utils/monstressConvention/prologue'
import {
  modelForHotspot,
  speakerOf,
  type MonstriqueCharacterId,
} from '~/utils/monstrique/characterModels'
import { coldOpen, type Cutscene } from '~/utils/monstrique/cutscenes'
import { cutscenePanels } from '~/utils/monstrique/cutscenePanels'
import { LEAD_RIGS, type LeadId } from '~/utils/monstrique/leadRigs'
import {
  GHOST_RIGS,
  GHOST_STATURE,
  castRigFor,
  castStaging,
  isCastRig,
  talkWindowMs,
} from '~/utils/monstrique/castRigs'
import {
  STAGE_ASPECT,
  STAGE_WALK_MS_PER_UNIT,
  leadGestures,
  strideUnits,
  type CutoutRig,
  type RigGesture,
  type StageGesture,
} from '~/utils/monstrique/rig'
import {
  MARTA_INVISIBLE_FIGURE,
  MARTA_INVISIBLE_PORTRAIT,
  STAGE_MARKS,
  backdropFor,
  figureFor,
  martaInvisible,
  placeArt,
  portraitFor,
  speakerMood as moodOfLine,
  uiIconArt,
} from '~/utils/monstrique/stageArt'
import {
  hotspotOptions,
  tapAction,
  type StageOption,
} from '~/utils/monstrique/stageActions'
import {
  interactionBeat,
  stageHotspots,
  stageObjectViews,
  type ObjectCue,
  type StageObjectId,
} from '~/utils/monstrique/stageObjects'
import { MONSTRESS_CONVENTION } from '~/utils/playbookKit/games/monstressConvention'
import { ENDING_ROUTE_NOTES } from '~/utils/monstressConvention/runHistory'
import { CHAPTER_TWO_OPENERS } from '~/utils/monstressConvention/chapterTwo'
import { CHAPTER_THREE_OPENERS } from '~/utils/monstressConvention/chapterThree'
import { CHAPTER_FOUR_OPENERS } from '~/utils/monstressConvention/chapterFour'
import { CHAPTER_FIVE_OPENERS } from '~/utils/monstressConvention/chapterFive'
import {
  CHAPTER_SIX_OPENERS,
  isChapterSixEnding,
} from '~/utils/monstressConvention/chapterSix'
import {
  epilogueEthic,
  epilogueFor,
} from '~/utils/monstressConvention/epilogues'
import { useMonstriqueSoundStore } from '~/stores/monstriqueSoundStore'
import { usePlaybookKitStore } from '~/stores/playbookKitStore'
import { monstriqueCuesFor, monstriqueMoodFor } from '~/utils/monstrique/sound'

const props = defineProps<{
  entry?: 'new' | 'continue'
  publicEdition?: boolean
}>()
const adminStory = useMonstressConventionStore()
const publicStory = useMonstriquePublicStore()
const story = computed(() => (props.publicEdition ? publicStory : adminStory))
const audience = computed(() =>
  props.publicEdition ? publicStory.audience : 'mature',
)
const kit = usePlaybookKitStore()
const romanceOn = computed(() =>
  romanceShown(audience.value, { romance: kit.settings.romance !== 'off' }),
)
const emit = defineEmits<{ menu: [] }>()
const screen = ref<'title' | 'intro' | 'stage'>(
  props.entry === 'continue' ? 'stage' : 'intro',
)
const openingScene = computed(() => coldOpen(audience.value))
function panelsFor(scene: Cutscene): Record<string, string> {
  return cutscenePanels(
    scene.shots.map((shot) => shot.id),
    audience.value,
    audience.value === 'mature' ? publicStory.matureCutscenePanels : null,
  )
}
watch(
  audience,
  (edition) => {
    if (edition === 'mature') void publicStory.loadCutscenePanels()
  },
  { immediate: true },
)
const reachedEnding = computed(() =>
  MONSTRESS_CONVENTION.endings.find(
    (ending) => ending.id === story.value.state.ending,
  ),
)
const endingTitle = computed(
  () =>
    reachedEnding.value?.title ??
    (story.value.state.ending
      ? OFF_KIT_ENDING_TITLES[story.value.state.ending]
      : undefined) ??
    'Case Closed',
)
const endingRoute = computed(() =>
  story.value.state.ending ? ENDING_ROUTE_NOTES[story.value.state.ending] : '',
)
const CHAPTER_LABELS = {
  1: 'CHAPTER ONE · THE LAST CALL',
  2: 'CHAPTER TWO · BEACH HEX',
  3: 'CHAPTER THREE · BRINE BOTTOMS',
  4: 'CHAPTER FOUR · SILVER BITE',
  5: 'CHAPTER FIVE · SIX DECADES OF SCREAMS',
  6: 'CHAPTER SIX · LAST CALL AGAIN',
} as const
const chapterLabel = computed(
  () => CHAPTER_LABELS[chapterOf(story.value.state)],
)
const canContinue = computed(() => {
  const { ending } = story.value.state
  if (!ending) return false
  const chapter = chapterOf(story.value.state)
  if (chapter === 6) return false
  if (chapter === 5) return CHAPTER_SIX_OPENERS.includes(ending)
  if (chapter === 4) return CHAPTER_FIVE_OPENERS.includes(ending)
  if (chapter === 3) return CHAPTER_FOUR_OPENERS.includes(ending)
  return chapter === 1
    ? CHAPTER_TWO_OPENERS.includes(ending)
    : chapter === 2 && CHAPTER_THREE_OPENERS.includes(ending)
})
const CONTINUE_LABELS = {
  1: 'CHAPTER TWO: BEACH HEX',
  2: 'CHAPTER THREE: BRINE BOTTOMS',
  3: 'CHAPTER FOUR: SILVER BITE',
  4: 'CHAPTER FIVE: SIX DECADES OF SCREAMS',
  5: 'CHAPTER SIX: LAST CALL AGAIN',
  6: 'THE CASE IS CLOSED',
} as const
const continueLabel = computed(
  () => CONTINUE_LABELS[chapterOf(story.value.state)],
)
const filing = computed(() => {
  const state = story.value.state
  if (!filingOpen(state)) return null
  const missing = new Set(missingFacts(state).map((fact) => fact.key))
  const facts = FILING_FACTS.map((fact) => ({
    ...fact,
    found: !missing.has(fact.key),
  }))
  return { facts, done: facts.filter((fact) => fact.found).length }
})
const epilogue = computed(() => {
  const { ending } = story.value.state
  if (!ending || !isChapterSixEnding(ending)) return null
  return {
    ethic: epilogueEthic(ending),
    cards: epilogueFor(ending, story.value.state, {
      audience: audience.value,
      romance: romanceOn.value,
    }),
  }
})
const endingPlate = computed(() => {
  const art = reachedEnding.value?.art
  return art?.src ? { src: art.src, alt: art.alt ?? '' } : null
})
type Drawer = 'case' | 'map' | 'bag'
const DRAWER_TITLES: Record<Drawer, string> = {
  case: 'CASE NOTEBOOK',
  map: 'EXITS AND HOTEL MAP',
  bag: 'INVENTORY',
}
const drawer = ref<Drawer | null>(null)
const selected = ref<string | null>(null)
const held = ref<string | null>(null)
const iris = ref<StagePoint>(entryPoint(story.value.state.room))
const worldEl = ref<HTMLElement | null>(null)
const sceneEl = ref<HTMLElement | null>(null)
const focusOptions = ref(false)
const anchor = ref<{
  x: number
  y: number
  width: number
  height: number
} | null>(null)
let anchorFrame = 0
let anchorStill = 0

function hotspotButton(id: string): HTMLElement | null {
  return (
    sceneEl.value?.querySelector<HTMLElement>(
      '[data-hotspot="' + CSS.escape(id) + '"]',
    ) ?? null
  )
}

function measureAnchor(): void {
  anchorFrame = 0
  const scene = sceneEl.value
  const pip = selected.value
    ? hotspotButton(selected.value)?.querySelector('.mc-hotspot-pip')
    : null
  if (!scene || !pip) {
    anchor.value = null
    return
  }
  const stage = scene.getBoundingClientRect()
  const spot = pip.getBoundingClientRect()
  const next = {
    x: spot.left + spot.width / 2 - stage.left,
    y: spot.top + spot.height / 2 - stage.top,
    width: stage.width,
    height: stage.height,
  }
  const before = anchor.value
  const moved =
    !before ||
    Math.abs(before.x - next.x) > 0.5 ||
    Math.abs(before.y - next.y) > 0.5 ||
    before.width !== next.width ||
    before.height !== next.height
  if (moved) anchor.value = next
  anchorStill = moved ? 0 : anchorStill + 1
  if (anchorStill < 45) anchorFrame = requestAnimationFrame(measureAnchor)
}

function trackAnchor(): void {
  anchorStill = 0
  if (!anchorFrame && selected.value)
    anchorFrame = requestAnimationFrame(measureAnchor)
}

function stopAnchor(): void {
  if (anchorFrame) cancelAnimationFrame(anchorFrame)
  anchorFrame = 0
}
const walkMs = ref(0)
const walkSpeed = ref(0)
const walking = ref(false)
const NORB_STATURE = 0.68
const leadGesture = ref<
  Partial<Record<LeadId, { id: RigGesture; key: number }>>
>({})
let gestureKey = 0
const facing = ref<'left' | 'right'>('right')
let walkTimer: ReturnType<typeof setTimeout> | null = null
let reducedMotion = false
const room = computed(() => {
  const here = roomForAudience(story.value.state.room, audience.value, {
    romance: romanceOn.value,
  })
  return { ...here, hotspots: stageHotspots(here, story.value.state) }
})
const activeHotspot = computed(() =>
  room.value.hotspots.find((hotspot) => hotspot.id === selected.value),
)
const CHIP_ORDER = { new: 0, echo: 1, spent: 2 } as const
const activeChips = computed(() =>
  selected.value
    ? topicChips(story.value.state, selected.value)
        .filter((chip) => topicInEdition(chip.topic, audience.value))
        .sort((a, b) => CHIP_ORDER[a.status] - CHIP_ORDER[b.status])
    : [],
)
const romanceAnswers = computed(() =>
  selected.value
    ? romanceChoices(story.value.state, selected.value, romanceOn.value)
    : [],
)
const friendship = computed(() => {
  const friend = selected.value ? friendshipFor(selected.value) : null
  return friend &&
    !romanceAnswers.value.some((choice) => choice.answer === 'yes') &&
    story.value.state.actor === 'iris' &&
    !story.value.state.flags.includes(friend.flag)
    ? friend
    : null
})
const banterReady = computed(
  () => !story.value.state.ending && !!banterWaiting(story.value.state),
)
const otherActor = computed(() =>
  story.value.state.actor === 'iris' ? 'Norb' : 'Iris',
)
const notebookTopics = computed(() =>
  story.value.state.topics
    .filter((topic) => topicInEdition(topic, audience.value))
    .map((topic) => ({
      id: topic,
      spent: topicExhausted(story.value.state, topic),
    })),
)
const deductions = computed(() => deductionsOf(story.value.state))
const NORB_IDS = new Set(
  Object.values(NORB_DEDUCTIONS).map((deduction) => deduction.id),
)
const NORB_TOTAL = NORB_IDS.size
const norbMade = computed(
  () => deductions.value.filter((id) => NORB_IDS.has(id)).length,
)
const hunch = computed(() => norbHunch(story.value.state))
const actorPortrait = computed(() => {
  const lead = story.value.state.actor === 'iris' ? 'iris' : 'norb'
  return uiIconArt('avatar:' + lead) ?? portraitFor(lead)
})
const stageOptions = computed<StageOption[]>(() =>
  activeHotspot.value
    ? hotspotOptions({
        hotspot: activeHotspot.value,
        held: held.value,
        heldLabel: held.value ? (ITEMS[held.value] ?? held.value) : '',
        romance: romanceAnswers.value,
        friendship: !!friendship.value,
        chips: activeChips.value,
        topicLabel: (topic) => TOPICS[topic] ?? topic,
        otherActor: otherActor.value,
      })
    : [],
)
function art(key: string): string | null {
  return uiIconArt(key)?.src ?? null
}
function buttonArt(name: string): string | null {
  return art('button:' + name)
}
function clueArt(clue: string): string | null {
  return pinned.value === clue
    ? art('button:deduction-link')
    : (art('evidence:' + clue) ?? art('button:evidence'))
}
function roomArt(room: RoomId, button: string): string | null {
  return placeArt(room)?.src ?? art('button:' + button)
}
function itemArt(item: string): string | null {
  return art('item:' + item) ?? art('button:use-held')
}
const pinned = ref<string | null>(null)
watch(
  () => drawer.value,
  () => (pinned.value = null),
)

function pickClue(clue: string): void {
  if (pinned.value && pinned.value !== clue) {
    act({ verb: 'compare', target: pinned.value, item: clue })
    pinned.value = null
    return
  }
  pinned.value = pinned.value === clue ? null : clue
}

function deductionArt(id: string): string {
  const kind = DEDUCTIONS[id]?.kind
  if (kind === 'norb') return 'button:deduction-norb'
  if (kind === 'reactive') return 'button:deduction-reactive'
  return 'button:deduction-link'
}
function deductionIcon(id: string): string {
  const kind = DEDUCTIONS[id]?.kind
  if (kind === 'norb') return 'kind-icon:lightbulb'
  if (kind === 'reactive') return 'kind-icon:sparkles'
  return 'kind-icon:link'
}
const score = computed(() => chapterScore(story.value.state, audience.value))
const scoreMax = computed(() =>
  chapterMaxScore(story.value.state, audience.value),
)
const scoreGain = ref(0)
const scoreBump = ref(0)
watch(score, (now, before) => {
  scoreGain.value = now > before ? now - before : 0
  scoreBump.value += 1
})

const speaker = computed<MonstriqueCharacterId | null>(
  () => speakerOf(story.value.currentLine)?.id ?? null,
)
const speakerMood = computed(() =>
  moodOfLine(speaker.value, story.value.currentLine ?? ''),
)

const backdrop = computed(() => backdropFor(story.value.state.room))
const speakerPortrait = computed(() => {
  if (!speaker.value) return null
  if (speaker.value === 'marta' && martaInvisible(story.value.state))
    return MARTA_INVISIBLE_PORTRAIT
  return portraitFor(speaker.value, speakerMood.value)
})
const captionDock = ref<ComponentPublicInstance | null>(null)
const captionClear = ref(0)
let captionObserver: ResizeObserver | null = null
function measureCaptionClear(dock: HTMLElement): void {
  const scene = sceneEl.value
  if (!scene || !dock.isConnected) return
  captionClear.value = Math.max(
    0,
    Math.ceil(
      scene.getBoundingClientRect().bottom - dock.getBoundingClientRect().top,
    ),
  )
}
watch(
  () => captionDock.value?.$el as HTMLElement | undefined,
  (dock) => {
    captionObserver?.disconnect()
    captionObserver = null
    if (!dock || typeof ResizeObserver === 'undefined') return
    captionObserver = new ResizeObserver(() => measureCaptionClear(dock))
    captionObserver.observe(dock)
    measureCaptionClear(dock)
  },
  { flush: 'post' },
)
watch(
  () => story.value.currentLine,
  (line) => {
    if (!line) captionClear.value = 0
  },
)
function hotspotStyle(hotspot: { x: number; y: number }): {
  left: string
  top: string
} {
  return {
    left: hotspot.x + '%',
    top: 'min(' + hotspot.y + '%, var(--pin-ceiling))',
  }
}
const worldStyle = computed(() => ({
  '--focus': String(iris.value.x / 100),
  transitionDuration: walkMs.value + 'ms',
}))

const failedRigs = ref<string[]>([])
const stageNpcs = computed(() =>
  room.value.hotspots.flatMap((hotspot) => {
    const model = modelForHotspot(hotspot.id)
    if (!model) return []
    const mark = backdrop.value ? STAGE_MARKS[hotspot.id] : undefined
    const invisible = model.id === 'marta' && martaInvisible(story.value.state)
    const figure = invisible
      ? MARTA_INVISIBLE_FIGURE
      : mark
        ? figureFor(model.id)
        : null
    const rig =
      invisible || failedRigs.value.includes(model.id)
        ? null
        : castRigFor(model.id)
    const ghost = GHOST_RIGS.some((id) => id === model.id)
    return [
      mark
        ? {
            hotspot: hotspot.id,
            character: model.id,
            x: mark.x,
            y: mark.y,
            height:
              figureHeight(story.value.state.room, mark.y) *
              model.sprite.height,
            cut: mark.cut ?? 0,
            figure,
            rig,
            ghost,
            marked: true,
          }
        : {
            hotspot: hotspot.id,
            character: model.id,
            x: hotspot.x,
            y: Math.max(hotspot.y, 40 * model.sprite.height + 2),
            height: 46 * model.sprite.height,
            cut: 0,
            figure: null,
            rig,
            ghost,
            marked: false,
          },
    ]
  }),
)

interface CastActor {
  x: number
  y: number
  height: number
  cut: number
  rig: CutoutRig | null
  ghost: boolean
  marked: boolean
}
function castStyle(actor: CastActor): Record<string, string> {
  const style: Record<string, string> = {
    left: actor.x + '%',
    top: actor.y + '%',
    zIndex: String(Math.round(actor.y)),
    height: actor.height + '%',
  }
  if (!actor.marked || !actor.rig) return style
  const stature = actor.ghost ? GHOST_STATURE : 1
  const staging = castStaging(actor.rig, actor.height * stature, actor.cut)
  style.top = actor.y - actor.height * (1 - stature) + '%'
  style.height = staging.height + '%'
  style.translate = '-50% -' + staging.lift + '%'
  if (actor.cut) style.clipPath = 'inset(-50% -50% ' + staging.clip + '% -50%)'
  return style
}

const talkingNpc = ref<string | null>(null)
const castGesture = ref<
  Partial<Record<string, { id: StageGesture; key: number }>>
>({})
let talkTimer: ReturnType<typeof setTimeout> | null = null
function stopTalking(): void {
  if (talkTimer) clearTimeout(talkTimer)
  talkTimer = null
}
watch(
  () => story.value.currentLine,
  (line) => {
    stopTalking()
    const who = speakerOf(line)?.id ?? null
    talkingNpc.value = who && isCastRig(who) ? who : null
    if (talkingNpc.value)
      talkTimer = setTimeout(() => {
        talkingNpc.value = null
        talkTimer = null
      }, talkWindowMs(line))
  },
)
watch(speaker, (who, before) => {
  if (!who || who === before || !isCastRig(who)) return
  gestureKey += 1
  castGesture.value = {
    ...castGesture.value,
    [who]: { id: 'signature', key: gestureKey },
  }
})
const irisFacing = computed(() =>
  !walking.value && activeHotspot.value
    ? activeHotspot.value.x < iris.value.x
      ? 'left'
      : 'right'
    : facing.value,
)
const showNorbFollower = computed(
  () => !stageNpcs.value.some((actor) => actor.character === 'norb'),
)
const norb = computed(() => followerPoint(story.value.state.room, iris.value))
const norbFacing = computed(() =>
  walking.value ? facing.value : norb.value.x > iris.value.x ? 'left' : 'right',
)

function strideFor(lead: LeadId, point: StagePoint, stature: number): number {
  return strideUnits(
    LEAD_RIGS[lead],
    stature * figureHeight(story.value.state.room, point.y),
  )
}

let actedState: unknown = null
function cueGestures(gestures: Partial<Record<LeadId, RigGesture>>): void {
  for (const [lead, id] of Object.entries(gestures) as [LeadId, RigGesture][]) {
    gestureKey += 1
    leadGesture.value = {
      ...leadGesture.value,
      [lead]: { id, key: gestureKey },
    }
  }
}

const shownCase = shallowRef(story.value.state)
const opened = ref<StageObjectId[]>([])
const objectCueList = shallowRef<Array<ObjectCue & { key: number }>>([])
const objectViews = computed(() =>
  stageObjectViews(shownCase.value, audience.value, opened.value),
)
let objectTimer: ReturnType<typeof setTimeout> | null = null
let objectCueKey = 0

function clearObjectTimer(): void {
  if (objectTimer) clearTimeout(objectTimer)
  objectTimer = null
}

function playObjectCues(cues: ObjectCue[]): void {
  clearObjectTimer()
  const land = () => {
    objectTimer = null
    for (const cue of cues)
      if (cue.cue === 'swing-open' && !opened.value.includes(cue.id))
        opened.value = [...opened.value, cue.id]
    shownCase.value = story.value.state
    objectCueList.value = cues.map((cue) => ({
      ...cue,
      key: ++objectCueKey,
    }))
  }
  const delay = Math.max(...cues.map((cue) => cue.delayMs))
  objectTimer = setTimeout(land, delay)
}

function act(action: CaseAction): void {
  const before = story.value.state
  story.value.takeAction(action)
  actedState = story.value.state
  const beat = interactionBeat(action, before, story.value.state, {
    opened: opened.value,
    reducedMotion,
  })
  cueGestures(beat.gestures)
  if (beat.cues.length) playObjectCues(beat.cues)
}

watch(
  () => story.value.state,
  (next, previous) => {
    if (previous && next !== previous && next !== actedState)
      cueGestures(leadGestures(null, previous, next))
    if (opened.value.length && !next.flags.includes('crime-room-access'))
      opened.value = []
    if (!objectTimer || next.room !== shownCase.value.room) {
      clearObjectTimer()
      shownCase.value = next
    }
  },
)
const followMs = computed(() => (walkMs.value ? walkMs.value + 180 : 0))
const shortcuts = computed(() => {
  if (drawer.value !== 'map') return []
  const state = story.value.state
  const step = (here: typeof state, destination: RoomId) =>
    travelForAudience(here, destination, audience.value)
  return shortcutRooms(state, step).filter(
    (destination) => !room.value.exits.includes(destination),
  )
})

function walkerStyle(
  point: StagePoint,
  stature: number,
  ms: number,
): Record<string, string> {
  const style: Record<string, string> = {
    left: point.x + '%',
    top: point.y + '%',
    transitionDuration: ms + 'ms',
  }
  if (stature) style.zIndex = String(Math.round(point.y))
  if (stature)
    style.height = stature * figureHeight(story.value.state.room, point.y) + '%'
  return style
}

function stopWalking(): void {
  if (walkTimer) clearTimeout(walkTimer)
  walkTimer = null
  walking.value = false
}

function stepAlong(path: StagePoint[]): void {
  const next = path.shift()
  if (!next) {
    walkMs.value = 0
    walking.value = false
    walkTimer = null
    return
  }
  const from = iris.value
  if (Math.abs(next.x - from.x) > 0.5)
    facing.value = next.x < from.x ? 'left' : 'right'
  const ms = reducedMotion
    ? 0
    : Math.round(
        Math.hypot(next.x - from.x, next.y - from.y) * STAGE_WALK_MS_PER_UNIT,
      )
  walking.value = ms > 0
  walkMs.value = ms
  walkSpeed.value = ms
    ? Math.hypot(next.x - from.x, (next.y - from.y) / STAGE_ASPECT) / ms
    : 0
  iris.value = next
  walkTimer = setTimeout(() => stepAlong(path), ms)
}

function walkToPoint(target: StagePoint): void {
  stopWalking()
  stepAlong(findPath(story.value.state.room, iris.value, target))
}

watch(
  () => story.value.state.room,
  (next, previous) => {
    stopWalking()
    walkMs.value = 0
    iris.value = entryPoint(next, previous)
  },
)
watch(activeHotspot, (hotspot) => {
  if (hotspot) walkToPoint(approachPoint(story.value.state.room, hotspot))
})
watch(selected, (id) => {
  if (id) trackAnchor()
  else {
    stopAnchor()
    anchor.value = null
    focusOptions.value = false
  }
})
watch(iris, trackAnchor)
watch(
  () => story.value.state.room,
  () => (selected.value = null),
)

onMounted(() => {
  reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  if (props.entry === 'continue') screen.value = 'stage'
  else if (props.entry === 'new') screen.value = 'intro'
  else if (story.value.state.transcript.length > 1) screen.value = 'stage'
})
onBeforeUnmount(() => {
  captionObserver?.disconnect()
  stopWalking()
  stopTalking()
  clearObjectTimer()
  stopAnchor()
})
onMounted(() => window.addEventListener('resize', trackAnchor))
onBeforeUnmount(() => window.removeEventListener('resize', trackAnchor))

const sound = useMonstriqueSoundStore()
watch(
  () =>
    monstriqueMoodFor(
      story.value.activeCutscene ? null : story.value.state,
      screen.value === 'stage',
    ),
  (mood) => sound.setMood(mood),
  { immediate: true },
)
watch(
  () => story.value.state,
  (next, previous) => {
    if (previous && next !== previous)
      sound.play(monstriqueCuesFor(previous, next))
  },
)
watch(
  () => kit.settings.sound,
  (setting) => sound.setEnabled(setting !== 'off'),
  { immediate: true },
)
function onVisibility(): void {
  sound.setHidden(document.visibilityState === 'hidden')
}
onMounted(() => document.addEventListener('visibilitychange', onVisibility))
onBeforeUnmount(() =>
  document.removeEventListener('visibilitychange', onVisibility),
)

const pageStore = usePageStore()
const headlinePath = useRoute().path
onMounted(() =>
  watch(
    () => CHAPTER_HEADLINES[chapterOf(story.value.state)],
    (headline) => pageStore.setHeadline({ path: headlinePath, ...headline }),
    { immediate: true },
  ),
)
onBeforeUnmount(() => pageStore.clearHeadline(headlinePath))

function begin(): void {
  story.value.begin()
  selected.value = null
  held.value = null
  drawer.value = null
  stopWalking()
  walkMs.value = 0
  iris.value = entryPoint(story.value.state.room)
  screen.value = 'intro'
}

function continueChapter(): void {
  story.value.continueChapter()
  selected.value = null
  held.value = null
  drawer.value = null
  stopWalking()
  walkMs.value = 0
  iris.value = entryPoint(story.value.state.room)
}

function tapHotspot(
  hotspot: (typeof room.value.hotspots)[number],
  event: MouseEvent,
): void {
  focusOptions.value = event.detail === 0
  selected.value = hotspot.id
  trackAnchor()
  const look = tapAction(hotspot, held.value)
  if (look) act(look)
}

function chooseOption(option: StageOption): void {
  act(option.action)
  if (
    option.kind === 'held' &&
    held.value &&
    !story.value.state.inventory.includes(held.value)
  )
    held.value = null
}

function closePopover(): void {
  const id = selected.value
  selected.value = null
  if (id) hotspotButton(id)?.focus({ preventScroll: true })
}

function walkTo(event: MouseEvent): void {
  const target = event.target as Element | null
  if (target?.closest('button, aside, [data-stage-ui]')) return
  const stage = worldEl.value ?? (event.currentTarget as HTMLElement)
  const bounds = stage.getBoundingClientRect()
  if (bounds.width === 0 || bounds.height === 0) return
  selected.value = null
  drawer.value = null
  walkToPoint(
    nearestWalkable(story.value.state.room, {
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100,
    }),
  )
}

function stepByKey(event: KeyboardEvent): void {
  const moves: Record<string, [number, number]> = {
    w: [0, -7],
    a: [-8, 0],
    s: [0, 7],
    d: [8, 0],
  }
  const move = moves[event.key.toLowerCase()]
  if (!move || drawer.value || event.metaKey || event.ctrlKey || event.altKey)
    return
  event.preventDefault()
  selected.value = null
  walkToPoint(
    nearestWalkable(story.value.state.room, {
      x: Math.min(97, Math.max(3, iris.value.x + move[0])),
      y: Math.min(98, Math.max(2, iris.value.y + move[1])),
    }),
  )
}

function selectAdjacent(direction: -1 | 1): void {
  if (drawer.value || room.value.hotspots.length === 0) return
  const spots = room.value.hotspots
  const focused = (document.activeElement as HTMLElement | null)?.dataset
    .hotspot
  const current = spots.findIndex(
    (spot) => spot.id === (focused ?? selected.value),
  )
  const start = current < 0 ? (direction === 1 ? -1 : 0) : current
  const next = spots[(start + direction + spots.length) % spots.length]!
  selected.value = null
  hotspotButton(next.id)?.focus({ preventScroll: true })
  walkToPoint(approachPoint(story.value.state.room, next))
}

function pickInventory(item: string): void {
  if (held.value && held.value !== item) {
    act({ verb: 'combine', item: held.value, target: item })
    held.value = null
    drawer.value = null
    return
  }
  held.value = held.value === item ? null : item
  if (held.value) drawer.value = null
}

function closeOverlay(): void {
  if (drawer.value) drawer.value = null
  else if (held.value) held.value = null
  else selected.value = null
}

function go(destination: RoomId): void {
  story.value.move(destination)
  selected.value = null
  drawer.value = null
}

function shortcutTo(destination: RoomId): void {
  story.value.travelTo(destination)
  selected.value = null
  drawer.value = null
}

function toggleDrawer(value: Drawer): void {
  drawer.value = drawer.value === value ? null : value
  selected.value = null
}
</script>

<style scoped>
.mc-console {
  position: relative;
  font-family: ui-sans-serif, system-ui, sans-serif;
  background: #121a2b;
}
.mc-cast {
  z-index: 3;
}
.mc-npc {
  translate: -50% -86%;
}
.mc-npc.is-marked {
  translate: -50% -100%;
}
.mc-cast-rig {
  filter: drop-shadow(0 0.4rem 0.5rem rgb(0 0 0 / 0.45));
}
.mc-cast-rig.is-ghost :deep(svg > ellipse) {
  display: none;
}
.mc-cast-rig.is-ghost {
  opacity: 0.86;
  filter: drop-shadow(0 0 0.8rem rgb(190 210 255 / 0.75))
    drop-shadow(0 0 0.25rem rgb(220 230 255 / 0.6));
}
.mc-world {
  --world-w: min(calc(100cqw / 0.5), calc(100cqh * 1.75 / 0.94));
  --world-h: calc(var(--world-w) / 1.75);
  --world-o: max(0px, calc(var(--world-w) - 100cqw));
  --world-top: calc(
    min(0px, 100cqh - var(--world-h)) + max(0px, (100cqh - var(--world-h)) / 2)
  );
  --pin-reach: 2.5rem;
  --pin-ceiling: calc(
    100cqh - var(--world-top) - var(--caption-clear, 0px) - var(--pin-reach)
  );
  width: var(--world-w);
  height: var(--world-h);
  left: calc(
    (100cqw - var(--world-w)) / 2 +
      clamp(
        calc(var(--world-o) / -2),
        calc(var(--world-w) * (0.5 - var(--focus, 0.5))),
        calc(var(--world-o) / 2)
      )
  );
  top: var(--world-top);
  transition-property: left;
  transition-timing-function: linear;
}
.mc-ambient {
  filter: blur(1.5rem) brightness(0.45) saturate(1.1);
  transform: scale(1.15);
}
.mc-figure {
  translate: -50% -100%;
}
.mc-figure-art {
  display: block;
  width: auto;
  height: 100%;
  max-width: none;
  transform-origin: 50% 100%;
  filter: drop-shadow(0 0.4rem 0.5rem rgb(0 0 0 / 0.45));
}
.mc-figure.is-ghost {
  opacity: 0.9;
  animation: mc-float 3.6s ease-in-out infinite;
}
.mc-figure.is-ghost .mc-figure-art {
  filter: drop-shadow(0 0 0.8rem rgb(190 210 255 / 0.7));
}
.mc-figure.is-talking .mc-figure-art {
  animation: mc-talk 0.55s ease-in-out infinite alternate;
}
@keyframes mc-float {
  50% {
    transform: translateY(-2.5%);
  }
}
@keyframes mc-talk {
  to {
    transform: scale(1.015, 0.99);
  }
}
.mc-walker {
  translate: -50% -100%;
  transition-property: left, top, height;
  transition-timing-function: linear;
}
.mc-germ-zone {
  width: 16%;
  aspect-ratio: 4 / 1;
  translate: -50% -50%;
  border: 2px dashed rgb(242 214 75 / 0.55);
  border-radius: 50%;
  transition-property: left, top;
  transition-timing-function: linear;
}
.mc-score {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 0.25rem;
  min-height: 2.75rem;
  padding: 0.6rem 0.6rem 0;
  border-radius: 0.75rem;
  background: #1b1526e6;
  border: 1px solid #7d5366;
  font-variant-numeric: tabular-nums;
}
.mc-score small {
  font-size: 0.55rem;
  font-weight: 850;
  letter-spacing: 0.18em;
  opacity: 0.7;
}
.mc-score strong {
  font-size: 1rem;
  color: #ffd84d;
}
.mc-score span {
  font-size: 0.7rem;
  opacity: 0.7;
}
.mc-score-gain {
  position: absolute;
  right: 0.2rem;
  top: -0.9rem;
  font-style: normal;
  font-weight: 900;
  color: #ffd84d;
  animation: mc-gain 1.4s ease-out forwards;
}
@keyframes mc-gain {
  to {
    translate: 0 -0.9rem;
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .mc-walker,
  .mc-germ-zone,
  .mc-hotspot,
  .mc-world {
    transition: none;
  }
  .mc-figure.is-ghost,
  .mc-figure.is-talking .mc-figure-art {
    animation: none;
  }
  .mc-score-gain {
    animation: none;
  }
}
.mc-eyebrow,
.mc-caption {
  font-size: 0.64rem;
  font-weight: 850;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.mc-opening {
  background: radial-gradient(circle at 75% 10%, #51415a, #10182a 75%);
}
.mc-night {
  isolation: isolate;
}
.mc-moon {
  position: absolute;
  width: 11rem;
  aspect-ratio: 1;
  right: 10%;
  top: 9%;
  border-radius: 50%;
  background: #e9c5a8;
  box-shadow: 0 0 7rem #c18b9a55;
}
.mc-motel {
  position: absolute;
  width: min(84%, 67rem);
  height: 65%;
  left: 8%;
  bottom: 0;
  background: linear-gradient(#564355, #241b32);
  border: 0.45rem solid #37283c;
  transform: skewY(-3deg);
  box-shadow:
    0 0 0 1rem #201b2c,
    0 -1rem 5rem #0008;
}
.mc-windows {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6% 7%;
  position: absolute;
  inset: 9% 6% 28%;
}
.mc-window {
  background: #daa5a1;
  border: 0.4rem solid #292437;
  box-shadow: inset 0 0 3rem #543449;
}
.mc-marquee {
  position: absolute;
  z-index: 1;
  left: 4%;
  top: 20%;
  width: 69%;
  transform: rotate(-2deg);
  padding: 1.1rem;
  text-align: center;
  background: #1b1426;
  border: 0.25rem solid #ff84b4;
  box-shadow:
    0 0 2rem #fa5790a0,
    inset 0 0 1.2rem #a24f6680;
}
.mc-marquee-top {
  display: block;
  font-size: clamp(0.56rem, 1.4vw, 1rem);
  letter-spacing: 0.22em;
  color: #ffc3d7;
}
.mc-marquee strong {
  display: block;
  font-size: clamp(1.8rem, 4.7vw, 5.5rem);
  letter-spacing: -0.05em;
  color: #ff9abf;
  text-shadow: 0 0 1rem #fe55a9;
}
.mc-marquee strong span {
  color: #ffdc9c;
}
.mc-marquee small {
  font-size: clamp(0.45rem, 1vw, 0.85rem);
  color: #ffd3d3;
}
.mc-entrance {
  position: absolute;
  width: 17%;
  height: 31%;
  left: 43%;
  bottom: 0;
  background: #181627;
  border: 0.7rem solid #cca8ac;
}
.mc-opening-title {
  position: absolute;
  z-index: 2;
  inset: auto 5% 7%;
  text-shadow: 0 0.3rem 2rem #050716;
}
.mc-opening-title h1 {
  margin: 0.6rem 0;
  font-family: Georgia, serif;
  font-weight: 900;
  font-size: clamp(3.5rem, 8vw, 8rem);
  letter-spacing: -0.08em;
  line-height: 0.84;
}
.mc-opening-title h1 em {
  color: #ff8fba;
  font-style: normal;
}
.mc-tagline {
  font-size: clamp(0.8rem, 1.6vw, 1.2rem);
  color: #ffe0cb;
  font-weight: 700;
}
.mc-rain {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    108deg,
    #ffffff14 0 1px,
    transparent 1px 33px
  );
  opacity: 0.6;
  pointer-events: none;
}
.mc-title-footer {
  background: #191523;
  border-top: 1px solid #7d5366;
}
.mc-action-primary {
  display: inline-flex;
  gap: 0.6rem;
  align-items: center;
  justify-content: center;
  border: 0.15rem solid #ffd0b2;
  padding: 0.75rem 1.35rem;
  background: #a83e71;
  color: white;
  font-weight: 900;
  letter-spacing: 0.12em;
  border-radius: 0.6rem;
  box-shadow: 0 0.35rem 0 #4f2346;
}
.mc-location {
  font-family: Georgia, serif;
  font-size: clamp(1.1rem, 2.2vw, 1.65rem);
  font-weight: 800;
}
.mc-actor-chip {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  border: 1px solid #a07890;
  padding: 0.2rem 0.5rem 0.2rem 0.25rem;
  border-radius: 0.8rem;
  background: #2a2338e6;
  box-shadow: 0 0.4rem 1rem #0007;
  touch-action: manipulation;
}
.mc-actor-chip strong,
.mc-actor-chip small {
  display: block;
  font-size: 0.65rem;
  letter-spacing: 0.13em;
}
.mc-actor-chip small {
  opacity: 0.65;
}
.mc-portrait {
  display: grid;
  place-items: center;
  background: linear-gradient(120deg, #7e3256, #d895a7);
  color: white;
  font:
    800 1.4rem Georgia,
    serif;
  border-radius: 0.65rem;
  width: 2.25rem;
  height: 2.25rem;
  overflow: hidden;
}
.mc-portrait.is-iris {
  background: linear-gradient(120deg, #326870, #b5d2c5);
  color: #173744;
}
.mc-icon-button {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.75rem;
  background: #2a2338e6;
  border: 1px solid #a07890;
  box-shadow: 0 0.4rem 1rem #0007;
  touch-action: manipulation;
}
.mc-icon-button[aria-pressed='true'] {
  background: #a83e71;
  border-color: #ffd0b2;
}
.mc-icon-button.is-banter {
  background: #6b4d1f;
  border-color: #f2c14e;
}
.mc-button-art {
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  object-fit: contain;
}
.mc-row-art {
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  object-fit: contain;
}
.mc-place-art {
  width: 3.25rem;
  height: 3.25rem;
  flex-shrink: 0;
  object-fit: contain;
}
.mc-clue-art {
  width: 2.25rem;
  height: 2.25rem;
  flex-shrink: 0;
  object-fit: contain;
}
.mc-pip-art {
  width: 1.9rem;
  height: 1.9rem;
  object-fit: contain;
}
.mc-close-art {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
.mc-hud {
  position: absolute;
  z-index: 25;
  inset: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem;
  background: linear-gradient(180deg, #0b0812d9, #0b081280 70%, transparent);
  pointer-events: none;
}
.mc-hud > * {
  pointer-events: auto;
}
.mc-hud > .mc-hud-place {
  pointer-events: none;
  text-shadow: 0 2px 8px #000;
}
.mc-held {
  order: 3;
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: max-content;
  max-width: calc(100% - 1rem);
  padding: 0.2rem 0.2rem 0.2rem 0.75rem;
  border-radius: 999px;
  background: #a83e71f2;
  border: 2px solid #ffd0b2;
  box-shadow: 0 0.5rem 1.2rem #0008;
  font-size: 0.85rem;
}
.mc-held-drop,
.mc-drawer-close {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  flex-shrink: 0;
  border-radius: 999px;
}
.mc-caption-dock {
  position: absolute;
  z-index: 20;
  left: 0.5rem;
  right: 0.5rem;
  bottom: 0.5rem;
  max-width: 52rem;
  margin-inline: auto;
}
.mc-bag-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.5rem;
}
.mc-bag-grid .mc-item {
  flex-direction: column;
  justify-content: center;
  min-height: 5.5rem;
  text-align: center;
  white-space: normal;
}
.mc-item-art {
  width: 3.5rem;
  height: 3.5rem;
  object-fit: contain;
}
.mc-count {
  position: absolute;
  right: -0.3rem;
  top: -0.3rem;
  font-size: 0.6rem;
  padding: 0 0.25rem;
  border-radius: 1rem;
  background: #ad4878;
}
.mc-scene {
  --hud-h: 3.75rem;
  container-type: size;
  background: #20253a;
}
.mc-painted-scene {
  filter: saturate(0.9) contrast(1.07);
}
.mc-shadow {
  background: linear-gradient(
    180deg,
    #0e122344 0%,
    transparent 27%,
    transparent 64%,
    #080917a6 100%
  );
}
.mc-hotspot {
  z-index: 4;
  transition: top 0.2s ease-out;
  border-radius: 999px;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 0.3rem;
  flex-direction: column;
  min-width: 2.75rem;
  touch-action: manipulation;
}
.mc-hotspot-pip {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 999px;
  border: 2px solid #ffdbbe;
  background: #391d40db;
  box-shadow: 0 0 1rem #ff83ad7a;
}
.mc-hotspot-name {
  border-radius: 0.4rem;
  background: #171324e0;
  padding: 0.2rem 0.45rem;
  font-size: 0.67rem;
  font-weight: 800;
  white-space: nowrap;
}
.mc-hotspot.is-selected .mc-hotspot-pip {
  background: #ac3d78;
  outline: 3px solid #fff6;
}
.mc-exit,
.mc-item {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  font-size: 0.85rem;
  font-weight: 600;
  border: 1px solid #806078;
  padding: 0.5rem 0.75rem;
  border-radius: 0.75rem;
  background: #392b49;
  text-transform: capitalize;
  touch-action: manipulation;
}
@media (hover: hover) {
  .mc-exit:hover,
  .mc-item:hover,
  .mc-icon-button:hover {
    background: #8a3f6d;
  }
}
.mc-item {
  background: #45364d;
}
.mc-item.is-held {
  background: #a83e71;
  border-color: #ffd0b2;
}
.mc-chip-tag {
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.8;
  text-decoration: none;
  display: inline-block;
}
.mc-hunch {
  position: absolute;
  left: 1.6rem;
  top: -0.35rem;
  display: grid;
  place-items: center;
  width: 1.15rem;
  height: 1.15rem;
  border-radius: 999px;
  background: #f2c14e;
  color: #2a1d10;
  box-shadow: 0 0 0.6rem #f2c14e99;
}
.mc-note-list li.mc-clue-row {
  padding: 0;
  background: none;
}
.mc-clue {
  display: flex;
  width: 100%;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.55rem;
  border: 1px solid transparent;
  border-radius: 0.55rem;
  background: #3a304a;
  text-align: left;
}
@media (hover: hover) {
  .mc-clue:hover {
    background: #4a3c5d;
  }
}
.mc-clue.is-pinned {
  background: #a83e71;
  border-color: #ffd0b2;
}
.mc-clue:focus-visible {
  outline: 3px solid #ffe4c7;
  outline-offset: 2px;
}
.mc-note-list li.is-found > span {
  text-decoration: line-through;
  opacity: 0.7;
}
.mc-note-list li.is-spent {
  opacity: 0.55;
}
.mc-note-list li.is-spent > span {
  text-decoration: line-through;
}
.mc-deduction-icon {
  color: #f2c14e;
}
.mc-hearts {
  letter-spacing: 0.15em;
  color: #6d5370;
}
.mc-hearts .is-on {
  color: #ff8fba;
}
.mc-drawer {
  top: var(--hud-h);
  width: min(92%, 24rem);
  border-top-left-radius: 1rem;
  background: #211c2d;
  border-left: 2px solid #ad7990;
  box-shadow: -1rem 0 2rem #0008;
}
.mc-drawer-header {
  padding: 0.85rem;
  border-bottom: 1px solid #95637d;
  font-size: 0.75rem;
  letter-spacing: 0.14em;
}
.mc-note-list {
  padding-top: 0.7rem;
  display: grid;
  gap: 0.4rem;
}
.mc-note-list li {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.55rem;
  background: #3a304a;
  border-radius: 0.55rem;
  font-size: 0.82rem;
}
.mc-exit {
  text-align: left;
  white-space: normal;
}
.mc-ending {
  grid-template-rows: minmax(0, 1fr);
  background: #100f22ed;
}
.mc-ending-plate {
  opacity: 0.6;
}
.mc-ending-route {
  color: #ffd9e4;
  opacity: 0.85;
}
.mc-ending-line {
  font-size: 1.125rem;
  line-height: 1.6;
}
.mc-ending-card {
  position: relative;
  background: #342338e8;
  border: 2px solid #e2a5ba;
  border-radius: 1.5rem;
  padding: 2rem;
  box-shadow: 0 0 5rem #f36a9b35;
}
@media (max-width: 40rem) {
  .mc-ending-card {
    padding: 1.25rem;
  }
  .mc-ending-line {
    font-size: 1rem;
    line-height: 1.5;
  }
}

.mc-action-primary:focus-visible,
.mc-item:focus-visible,
.mc-actor-chip:focus-visible,
.mc-drawer-close:focus-visible,
.mc-held-drop:focus-visible,
.mc-hotspot:focus-visible,
.mc-icon-button:focus-visible,
.mc-exit:focus-visible {
  outline: 3px solid #ffe4c7;
  outline-offset: 3px;
}
@container (max-width: 36rem) {
  .mc-hotspot-name {
    display: none;
  }
  .mc-world {
    --pin-reach: 1.6rem;
  }
  .mc-scene {
    --hud-h: 5.1rem;
  }
  .mc-hud {
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.3rem;
    padding: 0.4rem;
  }
  .mc-hud > .mc-hud-place {
    order: 2;
    flex-basis: 100%;
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }
  .mc-hud .mc-location {
    font-size: 0.95rem;
  }
  .mc-hud-title {
    display: none;
  }
  .mc-marquee {
    top: 10%;
    width: 82%;
  }
  .mc-opening-title {
    bottom: 12%;
  }
  .mc-title-footer {
    justify-content: center;
  }
  .mc-caption {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .mc-rain {
    display: none;
  }
}
</style>
