<template>
  <section
    ref="root"
    class="evf"
    :class="'evf-on-' + store.screen"
    role="dialog"
    aria-modal="true"
    aria-labelledby="evf-heading"
    data-testid="tactics-front-menu"
  >
    <img
      v-if="backdrop"
      class="evf-backdrop"
      :src="backdrop"
      alt=""
      aria-hidden="true"
    />
    <div class="evf-shade" aria-hidden="true" />

    <div v-if="store.screen === 'title'" class="evf-title">
      <div class="evf-logo">
        <span class="evf-kicker"
          >CAPES &amp; TASSELS · PROM OF DOOM: CROSSFIRE</span
        >
        <h1 id="evf-heading" class="evf-wordmark">
          EVERY <em>VILLAIN</em> TACTICS
        </h1>
        <p class="evf-tagline">
          Everyone is the villain in somebody else’s story.
        </p>
      </div>
      <nav class="evf-menu" aria-label="Main menu" data-roving="vertical">
        <button
          type="button"
          class="evf-item is-primary"
          data-testid="front-new-crossfire"
          @click="openNewCrossfire"
        >
          <span class="evf-item-label">New Crossfire Campaign</span>
          <small>Six connected tactical missions · Hero or Villain</small>
        </button>
        <button
          v-if="store.crossfire"
          type="button"
          class="evf-item"
          data-testid="front-continue-crossfire"
          @click="store.continueCrossfire()"
        >
          <span class="evf-item-label">
            {{
              store.crossfire.finished
                ? 'Review Crossfire Finale'
                : 'Resume Crossfire'
            }}
          </span>
          <small>
            Chapter {{ store.crossfire.chapter + 1 }} / 6 ·
            {{ store.crossfire.active.stage?.title ?? 'First Bell' }}
          </small>
        </button>
        <button
          type="button"
          class="evf-item"
          data-testid="front-new-story"
          @click="openNewFirstBell"
        >
          <span class="evf-item-label">New Story</span>
          <small>Mission 01 · First Bell · Hero or Villain</small>
        </button>
        <button
          type="button"
          class="evf-item"
          data-testid="front-continue"
          :disabled="!store.latestSummary"
          @click="store.continueLatest()"
        >
          <span class="evf-item-label">Continue</span>
          <small>{{ continueLine }}</small>
        </button>
        <button
          type="button"
          class="evf-item"
          data-testid="front-one-shot"
          @click="store.openScreen('oneshot')"
        >
          <span class="evf-item-label">One-Shot</span>
          <small
            >Picnic Panic and {{ oneShots.length - 1 }} stage battles</small
          >
        </button>
        <button
          type="button"
          class="evf-item"
          data-testid="front-lairs"
          @click="store.openScreen('lairs')"
        >
          <span class="evf-item-label">Villain Lairs</span>
          <small>{{
            store.freePlayIsOpen
              ? '48 rival strongholds · choose your opponent'
              : 'Locked · finish a run to choose your opponent'
          }}</small>
        </button>
        <button
          type="button"
          class="evf-item"
          data-testid="front-quests"
          @click="store.openScreen('quests')"
        >
          <span class="evf-item-label">Quests</span>
          <small>{{ questsLine }}</small>
        </button>
        <button
          type="button"
          class="evf-item"
          data-testid="front-settings"
          @click="store.openScreen('settings')"
        >
          <span class="evf-item-label">Settings</span>
          <small>{{ settingsLine }}</small>
        </button>
        <button
          type="button"
          class="evf-item"
          data-testid="front-scrapbook"
          @click="store.openScreen('scrapbook')"
        >
          <span class="evf-item-label">Scrapbook</span>
          <small
            >{{ unlockedCount }} of {{ store.scrapbookView.length }} moments
            witnessed</small
          >
        </button>
        <button
          type="button"
          class="evf-item is-quiet"
          data-testid="front-console"
          @click="store.openScreen(null)"
        >
          <span class="evf-item-label">Tactics console</span>
          <small>Current battle, level studio and dossiers</small>
        </button>
      </nav>
      <p v-if="store.saveMessage" class="evf-status" role="status">
        {{ store.saveMessage }}
      </p>
      <p
        v-if="store.originNotice"
        class="evf-status evf-unlocked"
        role="status"
        data-testid="front-origin-unlocked"
      >
        {{ store.originNotice }}
        <button type="button" @click="store.clearOriginNotice()">Got it</button>
      </p>
      <p class="evf-foot">Internal admin preview · not a public release</p>
    </div>

    <div v-else class="evf-panel">
      <header class="evf-panel-head">
        <button
          type="button"
          class="evf-back"
          data-testid="front-back"
          @click="store.openScreen('title')"
        >
          ◂ <span>Menu</span>
        </button>
        <div>
          <span class="evf-kicker">{{ panelKicker }}</span>
          <h2 id="evf-heading">{{ panelTitle }}</h2>
        </div>
      </header>

      <div
        v-if="
          store.screen === 'story' ||
          store.screen === 'oneshot' ||
          store.screen === 'lairs'
        "
        class="evf-body kr-scroll evf-setup"
      >
        <p class="evf-lede">
          Build your power, reveal your fighter, choose Hero or Villain. Your
          scripted rival joins the mission. Choose a partner where offered.
        </p>
        <div class="evf-identity-steps">
          <section aria-labelledby="evf-origin-title">
            <h3 id="evf-origin-title" class="evf-label">
              01 / Your power origin
            </h3>
            <div
              class="evf-power-grid"
              role="radiogroup"
              aria-label="Power origin"
              data-roving="horizontal"
            >
              <button
                v-for="option in POWER_ORIGINS"
                :key="option.id"
                type="button"
                class="evf-power-option"
                role="radio"
                :class="{ 'is-locked': !store.originIsOpen(option.id) }"
                :aria-checked="selectedOrigin === option.id"
                :aria-disabled="
                  store.originIsOpen(option.id) ? undefined : 'true'
                "
                :title="
                  store.originIsOpen(option.id)
                    ? undefined
                    : originGateHint(store.originGates, option.id)
                "
                :data-testid="'front-origin-' + option.id"
                @click="pickOrigin(option.id)"
              >
                <img
                  v-if="art('origins/' + option.id)"
                  :src="art('origins/' + option.id)!"
                  alt=""
                  loading="lazy"
                />
                <span v-else aria-hidden="true">{{ option.glyph }}</span>
                <strong>{{ option.name }}</strong>
                <small
                  v-if="!store.originIsOpen(option.id)"
                  class="evf-power-lock"
                  >LOCKED</small
                >
                <small
                  v-else-if="freshOrigins.includes(option.id)"
                  class="evf-power-new"
                  >NEW</small
                >
              </button>
            </div>
            <p
              class="evf-gate-line"
              role="status"
              data-testid="front-origin-gates"
            >
              {{ gateLine }}
              <label v-if="viewer.isAdmin" class="evf-gate-override">
                <input
                  type="checkbox"
                  data-testid="front-origin-full-roster"
                  :checked="store.originGates.fullRoster"
                  @change="
                    store.setFullRoster(
                      ($event.target as HTMLInputElement).checked,
                    )
                  "
                />
                Playtest: open all six
              </label>
            </p>
          </section>
          <section aria-labelledby="evf-affinity-title">
            <h3 id="evf-affinity-title" class="evf-label">
              02 / Your affinity
            </h3>
            <div
              class="evf-power-grid"
              role="radiogroup"
              aria-label="Power affinity"
              data-roving="horizontal"
            >
              <button
                v-for="option in POWER_AFFINITIES"
                :key="option.id"
                type="button"
                class="evf-power-option"
                role="radio"
                :aria-checked="selectedAffinity === option.id"
                :data-testid="'front-affinity-' + option.id"
                @click="selectedAffinity = option.id"
              >
                <img
                  v-if="art('affinities/' + option.id)"
                  :src="art('affinities/' + option.id)!"
                  alt=""
                  loading="lazy"
                />
                <span v-else aria-hidden="true">{{ option.glyph }}</span>
                <strong>{{ option.name }}</strong>
              </button>
            </div>
          </section>
        </div>
        <section
          class="evf-identity-reveal"
          data-testid="front-character-reveal"
          aria-live="polite"
        >
          <div class="evf-reveal-art">
            <img
              v-if="revealArtwork"
              :src="revealArtwork"
              :class="{ 'evf-painted-art': Boolean(selectedPaintedArtwork) }"
              :alt="leadAlias + ' comic portrait'"
            />
            <span v-else class="evf-art-fallback" aria-hidden="true">✷</span>
          </div>
          <div class="evf-reveal-copy">
            <span class="evf-kicker">YOUR FIGHTER / ISSUE 01</span>
            <h3>{{ leadAlias }}</h3>
            <p>{{ selectedIdentity?.realName }} · {{ signaturePower.name }}</p>
            <p class="evf-reveal-power">{{ signaturePower.action }}</p>
            <small data-testid="front-lead-note">{{ leadNote }}</small>
            <small>{{
              partnerChoices.length
                ? 'Your rival is fixed. Your partner is your choice.'
                : 'Support and foil are assigned with the mission.'
            }}</small>
          </div>
        </section>
        <h3 class="evf-label">03 / Your story</h3>
        <div
          class="evf-views"
          role="radiogroup"
          aria-label="Story viewpoint"
          data-roving="horizontal"
        >
          <button
            v-for="view in views"
            :key="view.id"
            type="button"
            role="radio"
            class="evf-view"
            :aria-checked="pickedView === view.id"
            :data-testid="'front-view-' + view.id"
            @click="pickedView = view.id"
          >
            <img v-if="view.art" :src="view.art" alt="" loading="lazy" />
            <span v-else class="evf-art-fallback" aria-hidden="true">✦</span>
            <span class="evf-view-text">
              <strong>{{ view.label }}</strong>
              <small>{{ view.headline }}</small>
            </span>
          </button>
        </div>
        <template v-if="store.screen !== 'lairs'">
          <p class="evf-foil-note" data-testid="front-foil-note">
            {{ crossfireSetup ? 'Scripted rival' : 'First Bell foil' }}:
            {{ foilAlias }}
          </p>
          <section
            v-if="partnerChoices.length"
            aria-labelledby="evf-partner-title"
            data-testid="front-partner-choice"
          >
            <h3 id="evf-partner-title" class="evf-label">
              04 / Choose your
              {{ pickedView === 'villain' ? 'henchperson' : 'sidekick' }}
            </h3>
            <p class="evf-foil-note">
              The other candidate joins {{ foilAlias }}. This is a field
              partnership, not a romance commitment.
            </p>
            <div
              class="evf-views"
              role="radiogroup"
              aria-label="Story partner"
              data-roving="horizontal"
            >
              <button
                v-for="candidate in partnerChoices"
                :key="candidate.signature"
                type="button"
                role="radio"
                class="evf-view"
                :aria-checked="pickedPartner === candidate.signature"
                :data-testid="'front-partner-' + candidate.signature"
                @click="pickedPartner = candidate.signature"
              >
                <img
                  v-if="
                    identityArtwork(
                      candidate.signature,
                      pickedView === 'villain' ? 'villain' : 'hero',
                    )
                  "
                  :src="
                    identityArtwork(
                      candidate.signature,
                      pickedView === 'villain' ? 'villain' : 'hero',
                    )!
                  "
                  alt=""
                  loading="lazy"
                />
                <span v-else class="evf-art-fallback" aria-hidden="true"
                  >✦</span
                >
                <span class="evf-view-text"
                  ><strong>{{ partnerAlias(candidate.signature) }}</strong
                  ><small>{{ candidate.offer }}</small></span
                >
              </button>
            </div>
            <p
              v-if="pickedPartner && opposingPartner"
              class="evf-foil-note"
              role="status"
            >
              {{ partnerAlias(pickedPartner) }} joins you.
              {{ partnerAlias(opposingPartner.signature) }} joins
              {{ foilAlias }}.
            </p>
          </section>
          <div
            v-if="pickedLead === 'accident-fire'"
            class="evf-origin-battle"
            data-testid="front-origin-battle"
          >
            <h3 class="evf-label">YOUR POWER ORIGIN / THE LAST ORDER</h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-last-order"
                @click="
                  store.startOneShot('last-order', pickedLead, pickedView)
                "
              >
                <img
                  v-if="art('districts/neon-arcade')"
                  :src="art('districts/neon-arcade')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker">BACKDRAFT / ORIGIN BATTLE</small>
                  <strong>The Last Order</strong>
                  <span>
                    Vent a burning kitchen with your signature power, then
                    rescue the cook. Your evidence or rescue choice follows you
                    home.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'accident-air'"
            class="evf-origin-battle"
            data-testid="front-skyline-origin-battle"
          >
            <h3 class="evf-label">
              YOUR POWER ORIGIN / FERRIS WHEEL WITHOUT AIR
            </h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-ferris-wheel"
                @click="
                  store.startOneShot('ferris-wheel', pickedLead, pickedView)
                "
              >
                <img
                  v-if="art('districts/waterfront-market')"
                  :src="art('districts/waterfront-market')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker">SKYLINE / ORIGIN BATTLE</small>
                  <strong>Ferris Wheel Without Air</strong>
                  <span>
                    Anchor Updraft Catch to the wind gauge and evacuate both
                    gondolas. Your rescue priority changes the ending.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'accident-earth'"
            class="evf-origin-battle"
            data-testid="front-cornerstone-origin-battle"
          >
            <h3 class="evf-label">YOUR POWER ORIGIN / THE STREET THAT SANK</h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-sunken-street"
                @click="
                  store.startOneShot('sunken-street', pickedLead, pickedView)
                "
              >
                <img
                  v-if="art('incidents/skybridge')"
                  :src="art('incidents/skybridge')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker">CORNERSTONE / ORIGIN BATTLE</small>
                  <strong>The Street That Sank</strong>
                  <span>
                    Brace the fractured street with your signature earth surge,
                    then save two passengers from a sinking school bus.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'accident-birthright'"
            class="evf-origin-battle"
            data-testid="front-valcourt-origin-battle"
          >
            <h3 class="evf-label">YOUR POWER ORIGIN / THE UNLICENSED RESCUE</h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-unlicensed-rescue"
                @click="
                  store.startOneShot(
                    'unlicensed-rescue',
                    pickedLead,
                    pickedView,
                  )
                "
              >
                <img
                  v-if="art('districts/student-commons')"
                  :src="art('districts/student-commons')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker"
                    >CAPTAIN VALCOURT / ORIGIN BATTLE</small
                  >
                  <strong>The Unlicensed Rescue</strong>
                  <span>
                    Shield an ally on the west side of the private security
                    gate, then evacuate both groups from the darkened library.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'accident-social'"
            class="evf-origin-battle"
            data-testid="front-chorus-origin-battle"
          >
            <h3 class="evf-label">YOUR POWER ORIGIN / THE SONG THAT STOPPED</h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-song-that-stopped"
                @click="
                  store.startOneShot(
                    'song-that-stopped',
                    pickedLead,
                    pickedView,
                  )
                "
              >
                <img
                  v-if="art('districts/media-spire')"
                  :src="art('districts/media-spire')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker">CHORUS / ORIGIN BATTLE</small>
                  <strong>The Song That Stopped</strong>
                  <span>
                    Reach the radio booth and sing a counter-melody before
                    leading two trapped groups through the crowd.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'accident-water'"
            class="evf-origin-battle"
            data-testid="front-tidewarden-origin-battle"
          >
            <h3 class="evf-label">YOUR POWER ORIGIN / HYDRANT BLUE</h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-hydrant-blue"
                @click="
                  store.startOneShot('hydrant-blue', pickedLead, pickedView)
                "
              >
                <img
                  v-if="art('districts/industrial-foundry')"
                  :src="art('districts/industrial-foundry')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker">TIDEWARDEN / ORIGIN BATTLE</small>
                  <strong>Hydrant Blue</strong>
                  <span>
                    Restore the dry water main and evacuate two trapped crews.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'accident-discipline'"
            class="evf-origin-battle"
            data-testid="front-origin-clocktower-collapse-section"
          >
            <h3 class="evf-label">
              YOUR POWER ORIGIN / THE CLOCKTOWER COLLAPSE
            </h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-clocktower-collapse"
                @click="
                  store.startOneShot(
                    'clocktower-collapse',
                    pickedLead,
                    pickedView,
                  )
                "
              >
                <img
                  v-if="art('districts/student-commons')"
                  :src="art('districts/student-commons')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker"
                    >THE SECOND HAND / ORIGIN BATTLE</small
                  >
                  <strong>The Clocktower Collapse</strong>
                  <span
                    >Reach the escapement at column 5, row 4 on an even round.
                    Catch the lift with your signature, then evacuate the
                    technician.</span
                  >
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'accident-genius'"
            class="evf-origin-battle"
            data-testid="front-origin-equation-that-escaped-section"
          >
            <h3 class="evf-label">
              YOUR POWER ORIGIN / THE EQUATION THAT ESCAPED
            </h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-equation-that-escaped"
                @click="
                  store.startOneShot(
                    'equation-that-escaped',
                    pickedLead,
                    pickedView,
                  )
                "
              >
                <img
                  v-if="art('districts/engineering-workshop')"
                  :src="art('districts/engineering-workshop')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker">EUREKA / ORIGIN BATTLE</small>
                  <strong>The Equation That Escaped</strong>
                  <span
                    >Get a clear line of sight within four tiles of the faulty
                    drone at column 6, row 3. Rewrite its proof with your
                    signature, then evacuate both witnesses.</span
                  >
                </span>
              </button>
            </div>
          </div>
          <div
            v-if="pickedLead === 'magic-fire'"
            class="evf-origin-battle"
            data-testid="front-origin-candle-that-wouldnt-die-section"
          >
            <h3 class="evf-label">
              YOUR POWER ORIGIN / THE CANDLE THAT WOULDN'T DIE
            </h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                data-testid="front-origin-candle-that-wouldnt-die"
                @click="
                  store.startOneShot(
                    'candle-that-wouldnt-die',
                    pickedLead,
                    pickedView,
                  )
                "
              >
                <img
                  v-if="art('districts/student-commons')"
                  :src="art('districts/student-commons')!"
                  alt=""
                  loading="lazy"
                />
                <span class="evf-stage-text">
                  <small class="evf-kicker">LANTERNWITCH / ORIGIN BATTLE</small>
                  <strong>The Candle That Wouldn't Die</strong>
                  <span>
                    Bind the candle beside column 5, row 4 with both AP free.
                    Rescue both mourners before the chapel collapses.
                  </span>
                </span>
              </button>
            </div>
          </div>
          <div
            v-for="stage in additionalOriginStages"
            :key="stage.id"
            class="evf-origin-battle"
            :data-testid="'front-origin-' + stage.id + '-section'"
          >
            <h3 class="evf-label">YOUR POWER ORIGIN / {{ stage.title }}</h3>
            <div class="evf-stages">
              <button
                type="button"
                class="evf-stage"
                :data-testid="'front-origin-' + stage.id"
                @click="store.startOneShot(stage.id, pickedLead, pickedView)"
              >
                <img
                  v-if="oneShotArtwork(stage)"
                  :src="oneShotArtwork(stage)!"
                  alt=""
                  loading="lazy"
                />
                <span v-else class="evf-art-fallback" aria-hidden="true"
                  >✦</span
                >
                <span class="evf-stage-text">
                  <small class="evf-kicker">{{ stage.tag }}</small>
                  <strong>{{ stage.title }}</strong>
                  <span>{{ stage.objective }}</span>
                </span>
              </button>
            </div>
          </div>
        </template>
        <template v-if="store.screen === 'lairs'">
          <h3 class="evf-label">04 / Choose a rival stronghold</h3>
          <div
            class="evf-segments"
            role="radiogroup"
            aria-label="Lair power family"
            data-roving="horizontal"
          >
            <button
              v-for="option in POWER_ORIGINS"
              :key="option.id"
              type="button"
              role="radio"
              :aria-checked="lairOrigin === option.id"
              :data-testid="'front-lair-family-' + option.id"
              @click="lairOrigin = option.id"
            >
              {{ option.name }}
            </button>
          </div>
          <button
            type="button"
            :aria-pressed="lieutenantChallenge"
            data-testid="front-lieutenant-challenge"
            class="evf-stage"
            @click="lieutenantChallenge = !lieutenantChallenge"
          >
            {{
              lieutenantChallenge
                ? 'Powered lieutenant challenge'
                : 'Villain lair battle'
            }}
          </button>
          <div class="evf-stages">
            <button
              v-for="stage in visibleLairs"
              :key="stage.id"
              type="button"
              class="evf-stage"
              :data-testid="'front-' + stage.id"
              @click="
                store.startOneShot(
                  stage.id,
                  pickedLead,
                  pickedView,
                  lieutenantChallenge,
                )
              "
            >
              <img
                v-if="lairArtwork(stage)"
                :src="lairArtwork(stage)!"
                alt=""
                loading="lazy"
              />
              <span v-else class="evf-art-fallback" aria-hidden="true">✦</span>
              <span class="evf-stage-text">
                <small class="evf-kicker">{{ stage.ownerAlias }}</small>
                <strong>{{ stage.title }}</strong>
                <span>{{
                  lieutenantChallenge
                    ? 'Route the powered lieutenant'
                    : stage.objective
                }}</span>
              </span>
            </button>
          </div>
          <p class="evf-lede">
            Choose a standard lair objective or a four-HP lieutenant challenge.
          </p>
        </template>
        <template v-if="store.screen === 'oneshot'">
          <h3 class="evf-label">04 / Pick a battlefield</h3>
          <p
            v-if="!store.freePlayIsOpen"
            class="evf-gate-line"
            role="status"
            data-testid="front-free-play-locked"
          >
            {{ FREE_PLAY_HINT }}
          </p>
          <div class="evf-stages">
            <button
              v-for="stage in oneShots"
              :key="stage.id"
              type="button"
              class="evf-stage"
              :data-testid="'front-oneshot-' + stage.id"
              @click="store.startOneShot(stage.id, pickedLead, pickedView)"
            >
              <img
                v-if="oneShotArtwork(stage)"
                :src="oneShotArtwork(stage)!"
                alt=""
                loading="lazy"
              />
              <span v-else class="evf-art-fallback" aria-hidden="true">✦</span>
              <span class="evf-stage-text">
                <small class="evf-kicker">{{ stage.tag }}</small>
                <strong>{{ stage.title }}</strong>
                <span>{{ stage.objective }}</span>
              </span>
            </button>
          </div>
        </template>
      </div>

      <div v-else-if="store.screen === 'quests'" class="evf-body kr-scroll">
        <kr-quest-board game="every-villain-tactics" />
      </div>

      <div
        v-else-if="store.screen === 'settings'"
        class="evf-body kr-scroll evf-settings"
      >
        <kr-save-panel game="every-villain-tactics" />
        <fieldset class="evf-field">
          <legend class="evf-label">Animation speed</legend>
          <div
            class="evf-segments"
            role="radiogroup"
            aria-label="Animation speed"
            data-roving="horizontal"
          >
            <button
              v-for="speed in ANIMATION_SPEEDS"
              :key="speed.id"
              type="button"
              role="radio"
              :aria-checked="store.settings.animation === speed.id"
              :data-testid="'front-anim-' + speed.id"
              @click="store.updateSettings({ animation: speed.id })"
            >
              {{ speed.label }}
            </button>
          </div>
          <small
            >Card strikes, hits and dodges. Your system’s reduced-motion setting
            always wins.</small
          >
        </fieldset>
        <EveryVillainSoundMixer />
        <label class="evf-toggle">
          <input
            type="checkbox"
            data-testid="front-confirm-end-turn"
            :checked="store.settings.confirmEndTurn"
            @change="
              store.updateSettings({
                confirmEndTurn: ($event.target as HTMLInputElement).checked,
              })
            "
          />
          <span>
            <strong>Confirm before ending the turn</strong>
            <small>End Turn asks for a second press.</small>
          </span>
        </label>
        <label class="evf-toggle">
          <input
            type="checkbox"
            data-testid="front-threat-preview"
            :checked="store.settings.threatPreview"
            @change="
              store.updateSettings({
                threatPreview: ($event.target as HTMLInputElement).checked,
              })
            "
          />
          <span>
            <strong>Show threat preview</strong>
            <small
              >Marks reachable tiles that rival shooters can see, with their
              exact odds.</small
            >
          </span>
        </label>
        <div class="evf-danger">
          <template v-if="confirming === 'defaults'">
            <p role="alert">Restore the default settings?</p>
            <button
              type="button"
              data-testid="front-confirm-yes"
              @click="confirmReset"
            >
              Yes, restore
            </button>
            <button
              type="button"
              data-testid="front-confirm-cancel"
              @click="confirming = null"
            >
              Cancel
            </button>
          </template>
          <template v-else-if="confirming === 'erase'">
            <p role="alert">
              Erase all four save slots and every scrapbook page? This cannot be
              undone.
            </p>
            <button
              type="button"
              class="is-danger"
              data-testid="front-confirm-yes"
              @click="confirmReset"
            >
              Yes, erase everything
            </button>
            <button
              type="button"
              data-testid="front-confirm-cancel"
              @click="confirming = null"
            >
              Cancel
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              data-testid="front-reset-settings"
              @click="confirming = 'defaults'"
            >
              Restore default settings
            </button>
            <button
              type="button"
              class="is-danger"
              data-testid="front-erase-progress"
              @click="confirming = 'erase'"
            >
              Erase saves and scrapbook
            </button>
          </template>
        </div>
      </div>

      <div v-else-if="store.screen === 'scrapbook'" class="evf-body kr-scroll">
        <p class="evf-lede">
          Pages and scores are earned from completed, verified battle saves.
          Repeat saves of the same outcome cannot earn the result twice.
        </p>
        <div
          v-if="store.battleResults.length"
          class="evf-pages"
          data-testid="front-score-results"
        >
          <article
            v-for="result in store.battleResults.slice(0, 6)"
            :key="result.id"
            class="evf-page"
          >
            <div class="evf-page-text">
              <small class="evf-kicker">
                {{ result.mode === 'story' ? 'STORY' : 'ONE-SHOT' }} ·
                {{ result.outcome.toUpperCase() }}
              </small>
              <strong>{{ result.stage }} · {{ result.total }} points</strong>
              <span
                >{{ result.turns }} rounds · {{ result.medals.length }} earned
                medals</span
              >
              <small>
                {{
                  result.lines
                    .filter((line) => line.points > 0)
                    .map((line) => line.label + ' +' + line.points)
                    .join(' · ')
                }}
              </small>
            </div>
          </article>
        </div>
        <h3 class="evf-kicker" data-testid="front-identity-ledger-heading">
          Earned routes · {{ earnedIdentities.length }} of 48 identities played
        </h3>
        <p class="evf-lede">
          Only completed and recorded battles count. Each permanent identity
          keeps its own hero and villain record; a discovered secret belongs to
          the actual stage where it was found.
        </p>
        <div
          v-if="earnedIdentities.length"
          class="evf-pages"
          data-testid="front-identity-ledger"
        >
          <article
            v-for="identity in earnedIdentities"
            :key="identity.lead"
            class="evf-page"
            :data-testid="'identity-ledger-' + identity.lead"
          >
            <div class="evf-page-text">
              <small class="evf-kicker">PERMANENT IDENTITY</small>
              <strong>{{ identity.name }}</strong>
              <span>
                HERO {{ identity.heroWins }} · VILLAIN
                {{ identity.villainWins }} · SUPPORT {{ identity.otherWins }} ·
                LOSSES {{ identity.defeats }}
              </span>
              <small>
                {{ identity.storyWins }} story victories ·
                {{ identity.oneShotWins }} one-shot victories ·
                {{ identity.stages }} distinct winning stages
              </small>
              <small v-if="identity.foils.length">
                Defeated rivals: {{ identity.foils.join(', ') }}
              </small>
              <small v-if="identity.secrets.length">
                Secrets witnessed: {{ identity.secrets.join(', ') }}
              </small>
            </div>
          </article>
        </div>
        <div class="evf-pages" data-testid="front-scrapbook-pages">
          <article
            v-for="page in store.scrapbookView"
            :key="page.id"
            class="evf-page"
            :class="{ 'is-locked': !page.record }"
            :data-testid="'scrapbook-' + page.id"
            tabindex="0"
            :aria-label="
              page.record
                ? page.chapter + ': ' + page.title
                : page.chapter + ': moment not yet witnessed'
            "
          >
            <img
              v-if="page.record && art(page.art)"
              :src="art(page.art)!"
              alt=""
              loading="lazy"
            />
            <span v-else class="evf-art-fallback" aria-hidden="true">{{
              page.record ? '✦' : '?'
            }}</span>
            <div class="evf-page-text">
              <small class="evf-kicker">{{ page.chapter }}</small>
              <strong>{{
                page.record ? page.title : 'Not yet witnessed'
              }}</strong>
              <span v-if="page.record">{{ page.caption }}</span>
              <small v-if="page.record"
                >{{ page.leadAlias }} ·
                {{ viewLabel(page.record.perspective) }} ·
                {{ dateLabel(page.record.at) }}</small
              >
            </div>
          </article>
        </div>
      </div>

      <footer v-if="store.screen === 'story'" class="evf-panel-foot">
        <button
          type="button"
          class="evf-go"
          data-testid="front-begin-story"
          :disabled="
            crossfireSetup && partnerChoices.length > 0 && !pickedPartner
          "
          @click="
            crossfireSetup
              ? store.startCrossfire(pickedView, pickedLead, pickedPartner)
              : store.startStory(pickedView, pickedLead)
          "
        >
          {{ crossfireSetup ? 'Begin Crossfire' : 'Begin First Bell' }} as
          {{ leadAlias }} ▸
        </button>
      </footer>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { promArt } from '~/utils/cometAcademy/artManifest'
import {
  identityArtwork,
  reviewedIdentityArtwork,
} from '~/utils/cometAcademy/artSlots'
import { comicIntroFor } from '~/utils/cometAcademy/comicIntroductions'
import { paintedRevealArtId } from '~/utils/everyVillainTactics/revealArt'
import { paintedMapArtId } from '~/utils/everyVillainTactics/mapArt'
import { identityBattleLedger } from '~/utils/everyVillainTactics/scores'
import { useEveryVillainTacticsArtStore } from '~/stores/everyVillainTacticsArtStore'
import { useEveryVillainSoundStore } from '~/stores/everyVillainSoundStore'
import { useUserStore } from '~/stores/userStore'
import { useQuestStore } from '~/stores/questStore'
import { scriptedFoilFor } from '~/utils/everyVillainTactics/training'
import {
  personalCastFor,
  personalPartnerChoices,
} from '~/utils/everyVillainTactics/personalCasts'
import {
  POWER_ORIGINS,
  POWER_AFFINITIES,
  signatureFor,
  type PowerOriginId,
  type PowerAffinityId,
} from '~/utils/cometAcademy/specialPowers'
import {
  FREE_PLAY_HINT,
  newOrigins,
  originGateHint,
  originName,
} from '~/utils/cometAcademy/originGates'
import {
  ANIMATION_SPEEDS,
  PERSPECTIVE_ART,
  PLAYABLE_PERSPECTIVES,
  canStartOneShot,
  oneShotStages,
  lairStages,
} from '~/utils/everyVillainTactics/frontMenu'
import {
  PERSPECTIVES,
  useEveryVillainTacticsStore,
  type TacticalPerspective,
} from '~/stores/everyVillainTacticsStore'

const store = useEveryVillainTacticsStore()
const sound = useEveryVillainSoundStore()
const paintedArt = useEveryVillainTacticsArtStore()
const viewer = useUserStore()
const route = useRoute()
const root = ref<HTMLElement | null>(null)
const crossfireSetup = ref(false)
const pickedPartner = ref<string>()
function openNewCrossfire() {
  crossfireSetup.value = true
  pickedPartner.value = undefined
  store.openScreen('story')
}
function openNewFirstBell() {
  crossfireSetup.value = false
  store.openScreen('story')
}
const playableView = (view: TacticalPerspective): TacticalPerspective =>
  PLAYABLE_PERSPECTIVES.includes(view) ? view : 'hero'
const pickedView = ref<TacticalPerspective>(playableView(store.perspective))
const selectedOrigin = ref<PowerOriginId>(
  store.leadSignature.split('-')[0] as PowerOriginId,
)
const selectedAffinity = ref<PowerAffinityId>(
  store.leadSignature.split('-')[1] as PowerAffinityId,
)
const signaturePower = computed(() =>
  signatureFor(selectedOrigin.value, selectedAffinity.value),
)
const pickedLead = computed(() => signaturePower.value.id)
// Origin gates: Freak Accident is the starter roster; a deed here or in Prom
// of Doom opens each of the others. Tapping a locked origin says how.
const lockedHint = ref('')
const questsLine = computed(() => {
  const ready = useQuestStore().claimable('every-villain-tactics')
  return ready
    ? ready + (ready === 1 ? ' quest' : ' quests') + ' ready to claim'
    : 'Daily, weekly and standing goals'
})
const freshOrigins = computed<string[]>(() => newOrigins(store.originGates))
const openOriginCount = computed(
  () => POWER_ORIGINS.filter((option) => store.originIsOpen(option.id)).length,
)
const gateLine = computed(() =>
  lockedHint.value
    ? lockedHint.value
    : openOriginCount.value < POWER_ORIGINS.length
      ? openOriginCount.value +
        ' of ' +
        POWER_ORIGINS.length +
        ' origins open. Tap a locked origin to see how to unlock it.'
      : 'All six origins open: 48 identities to lead.',
)
function pickOrigin(id: PowerOriginId) {
  if (!store.originIsOpen(id)) {
    lockedHint.value =
      originName(id) + ' is locked. ' + originGateHint(store.originGates, id)
    return
  }
  lockedHint.value = ''
  selectedOrigin.value = id
  store.acknowledgeOrigins([id])
}
const selectedIdentity = computed(() =>
  store.roster.find((person) => person.signature === pickedLead.value),
)
const partnerChoices = computed(() =>
  crossfireSetup.value ? personalPartnerChoices(pickedLead.value) : [],
)
watch(pickedLead, () => {
  pickedPartner.value = undefined
})
const assignedFoil = computed(
  () =>
    (crossfireSetup.value
      ? personalCastFor(pickedLead.value)?.foil
      : undefined) ?? scriptedFoilFor(pickedLead.value),
)
const partnerAlias = (signature: string) =>
  store.roster.find((person) => person.signature === signature)?.hero.alias ??
  signature
const opposingPartner = computed(() =>
  pickedPartner.value
    ? partnerChoices.value.find(
        (candidate) => candidate.signature !== pickedPartner.value,
      )
    : undefined,
)
const foilAlias = computed(
  () =>
    store.roster.find((person) => person.signature === assignedFoil.value)
      ?.villain.alias ?? 'the rival',
)
const paintedHeroId = computed(() =>
  paintedRevealArtId(comicIntroFor(pickedLead.value, 'hero')),
)
const paintedVillainId = computed(() =>
  paintedRevealArtId(comicIntroFor(pickedLead.value, 'villain')),
)
watch(
  [paintedHeroId, paintedVillainId, () => viewer.token],
  ([heroId, villainId]) => {
    void paintedArt.ensure(heroId)
    void paintedArt.ensure(villainId)
  },
  { immediate: true },
)
function paintedForRole(role: 'hero' | 'villain'): string | null {
  const id = role === 'hero' ? paintedHeroId.value : paintedVillainId.value
  return id ? (paintedArt.images[id]?.src ?? null) : null
}
const selectedPaintedArtwork = computed(() =>
  paintedForRole(pickedView.value === 'villain' ? 'villain' : 'hero'),
)
const revealArtwork = computed(
  () =>
    selectedPaintedArtwork.value ??
    identityArtwork(
      pickedLead.value,
      pickedView.value === 'villain' ? 'villain' : 'hero',
    ),
)
const confirming = ref<'defaults' | 'erase' | null>(null)
const oneShots = computed(() =>
  oneShotStages().filter((stage) =>
    canStartOneShot(stage.id, pickedLead.value),
  ),
)
const lairOrigin = ref<PowerOriginId>('accident')
const lieutenantChallenge = ref(false)
const visibleLairs = computed(() => lairStages(lairOrigin.value))
watch(
  [visibleLairs, () => store.screen, () => viewer.token],
  ([stages, screen]) => {
    if (screen !== 'lairs') return
    for (const stage of stages)
      void paintedArt.ensure(paintedMapArtId(stage.id))
  },
  { immediate: true },
)
function lairArtwork(stage: { id: string; owner: string }): string | null {
  const id = paintedMapArtId(stage.id)
  return (
    (id ? paintedArt.images[id]?.src : null) ??
    identityArtwork(stage.owner, 'villain')
  )
}
const additionalOriginStages = computed(() =>
  oneShots.value.filter((stage) =>
    [
      'orchard-under-asphalt',
      'future-in-the-glass',
      'overdue-thunder',
      'bell-and-the-door',
      'when-two-plus-two-screamed',
      'heir-who-said-no',
      'empty-applause',
      'ashes-of-the-ledger',
      'balcony-witness',
      'bridge-of-last-chances',
      'ship-with-no-port',
      'four-hands-and-a-promise',
      'probability-of-panic',
      'keys-to-the-shelter',
      'friend-nobody-remembers',
      'furnace-lift',
      'last-skyway',
      'foundation-day',
      'flooded-platform',
      'parade-that-couldnt-stop',
      'grandmas-password',
      'museum-of-tomorrow',
      'edited-rescue',
      'refuge-in-orbit',
      'treaty-in-the-clouds',
      'museum-that-moved',
      'song-for-the-drowned',
      'orders-from-home',
      'small-future',
      'missing-coronation',
      'everyone-inside',
      'match-under-the-bed',
      'elevator-that-floated',
      'stone-that-testified',
      'letter-no-one-sent',
      'book-that-walked-away',
      'thought-that-wasnt-yours',
      'prophecy-auction',
      'rumor-after-midnight',
    ].includes(stage.id),
  ),
)
const art = (key: string) => promArt(key)
const picnicPaintedMapId = paintedMapArtId('picnic-plaza')
watch(
  [() => store.screen, () => viewer.token],
  ([screen]) => {
    if (screen === 'oneshot') void paintedArt.ensure(picnicPaintedMapId)
  },
  { immediate: true },
)
function oneShotArtwork(stage: { id: string; art: string }): string | null {
  if (stage.id !== 'picnic-plaza' || !picnicPaintedMapId) return art(stage.art)
  // Show the real painted lawn when authenticated delivery completes. Keep
  // the existing public district plate until then, including a 401 fallback.
  return paintedArt.images[picnicPaintedMapId]?.src || art(stage.art)
}
const BACKDROPS: Record<string, string> = {
  title: 'front/splash-v2',
  story: 'encounters/the-fire-drill-that-wasnt',
  oneshot: 'districts/waterfront-market',
  lairs: 'districts/industrial-foundry',
  quests: 'districts/waterfront-market',
  settings: 'districts/engineering-workshop',
  scrapbook: 'front/splash',
}
const backdrop = computed(() => promArt(BACKDROPS[store.screen ?? 'title']!))
const views = computed(() =>
  PLAYABLE_PERSPECTIVES.map((id) => ({
    id,
    label: PERSPECTIVES[id].label,
    headline: PERSPECTIVES[id].headline,
    art:
      paintedForRole(id === 'villain' ? 'villain' : 'hero') ??
      reviewedIdentityArtwork(
        'identities/' + pickedLead.value + '/outcomes/' + PERSPECTIVE_ART[id],
      ) ??
      identityArtwork(pickedLead.value, 'student'),
  })),
)
const leadAlias = computed(
  () =>
    selectedIdentity.value?.[
      pickedView.value === 'villain' ? 'villain' : 'hero'
    ].alias ?? 'your lead',
)
const leadNote = computed(
  () =>
    signaturePower.value.name +
    ' is ready for battle. All 48 power identities are playable with the shared First Bell encounters; personalized six-mission scripts remain in production.',
)
const continueLine = computed(() => {
  const s = store.latestSummary
  if (!s) return 'No saved battle yet'
  return (
    (s.mode === 'story' ? 'Story' : 'One-shot') +
    ' · ' +
    s.title +
    ' · ' +
    s.lead +
    ' · Round ' +
    s.turn +
    (s.phase === 'active' ? '' : ' · ' + s.phase)
  )
})
const settingsLine = computed(
  () =>
    'Animation ' +
    (ANIMATION_SPEEDS.find((s) => s.id === store.settings.animation)?.label ??
      '') +
    ' · ' +
    (store.settings.confirmEndTurn ? 'confirm end turn' : 'instant end turn'),
)
const unlockedCount = computed(
  () => store.scrapbookView.filter((page) => page.record).length,
)
const earnedIdentities = computed(() =>
  identityBattleLedger(store.battleResults),
)
const panelKicker = computed(
  () =>
    ({
      story: 'NEW STORY · MISSION 01 OF 06',
      oneshot: 'ONE-SHOT BATTLES',
      lairs: 'VILLAIN LAIRS · STRONGHOLDS',
      quests: 'QUESTS · TODAY, THIS WEEK, ANY TIME',
      settings: 'CONSOLE SETTINGS',
      scrapbook: 'SCRAPBOOK · MOMENTS FROM YOUR SAVES',
    })[store.screen as 'story'] ?? '',
)
const panelTitle = computed(
  () =>
    ({
      story: 'First Bell',
      oneshot: 'Choose a battle',
      lairs: 'Choose a rival lair',
      quests: 'Quests',
      settings: 'Settings',
      scrapbook: 'Scrapbook',
    })[store.screen as 'story'] ?? '',
)
function viewLabel(view: TacticalPerspective) {
  return PERSPECTIVES[view].label
}
function dateLabel(iso: string) {
  return new Date(iso).toISOString().slice(0, 10)
}
function confirmReset() {
  if (confirming.value === 'defaults') {
    store.resetSettings()
    sound.resetMix()
  } else if (confirming.value === 'erase') store.eraseProgress()
  confirming.value = null
}

/** Arrow keys move focus within a menu, radio row or card grid. */
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && store.screen !== 'title') {
    event.preventDefault()
    if (confirming.value) confirming.value = null
    else store.openScreen('title')
    return
  }
  const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
  if (!keys.includes(event.key)) return
  const target = event.target as HTMLElement | null
  const group = target?.closest<HTMLElement>('[data-roving]')
  if (!group) return
  const items = [
    ...group.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
  ]
  const index = items.indexOf(target as HTMLButtonElement)
  if (index < 0) return
  const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight'
  const next = items[(index + (forward ? 1 : -1) + items.length) % items.length]
  event.preventDefault()
  next?.focus()
}
async function focusScreen() {
  await nextTick()
  const el = root.value
  if (!el) return
  const preferred =
    el.querySelector<HTMLElement>('[aria-checked="true"]') ??
    el.querySelector<HTMLElement>('.evf-item:not(:disabled)') ??
    el.querySelector<HTMLElement>('.evf-body button, .evf-body [tabindex]')
  preferred?.focus()
}
watch(confirming, async (value) => {
  if (!value) return
  await nextTick()
  root.value
    ?.querySelector<HTMLElement>('[data-testid="front-confirm-cancel"]')
    ?.focus()
})
watch(
  () => store.screen,
  () => {
    confirming.value = null
    pickedView.value = playableView(store.perspective)
    selectedOrigin.value = store.leadSignature.split('-')[0] as PowerOriginId
    selectedAffinity.value = store.leadSignature.split(
      '-',
    )[1] as PowerAffinityId
    focusScreen()
  },
)
onMounted(() => {
  // A transfer from Prom of Doom carries the chosen canonical fighter into
  // this separate game's setup. Existing tactical saves remain untouched.
  const incomingLead = route.query.lead
  const incomingView = route.query.view
  if (
    route.query.from === 'prom' &&
    typeof incomingLead === 'string' &&
    store.roster.some((person) => person.signature === incomingLead) &&
    (incomingView === 'hero' || incomingView === 'villain')
  ) {
    store.chooseLead(incomingLead)
    store.choosePerspective(incomingView)
    crossfireSetup.value = true
    store.openScreen('story')
  }
  window.addEventListener('keydown', onKey)
  focusScreen()
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.evf,
.evf *,
.evf *::before,
.evf *::after {
  box-sizing: border-box;
}
.evf {
  --ink: #fff8ec;
  --muted: #f5d7eb;
  --rose: #ff4485;
  --gold: #ffe46b;
  --panel: #21144bea;
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
  color: var(--ink);
  background: #1c0d42;
  overflow: hidden;
  font-family: system-ui, sans-serif;
}
.evf-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 35%;
  filter: saturate(1.6) contrast(1.12);
  animation: evf-drift calc(24s * var(--evt-anim, 1)) ease-in-out infinite
    alternate;
}
.evf-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, #070b1df2 0%, #0a0f25c4 42%, #0a0f2533 75%),
    linear-gradient(0deg, #070b1de6 0%, transparent 45%);
}
.evf-on-title .evf-shade {
  background:
    repeating-radial-gradient(
      circle at 82% 36%,
      transparent 0 11px,
      #ffdf5933 12px 15px
    ),
    linear-gradient(100deg, #271057f2 0%, #571d8db5 43%, #fc4f6429 85%),
    linear-gradient(0deg, #160c40e3 0%, transparent 58%);
}
.evf-title {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: clamp(12px, 3cqh, 28px);
  width: min(620px, 100%);
  padding: clamp(16px, 4cqw, 56px);
  animation: evf-rise calc(0.7s * var(--evt-anim, 1)) ease-out both;
}
.evf-kicker {
  display: block;
  color: var(--muted);
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.evf-wordmark {
  margin: 0.3rem 0 0;
  font:
    1000 clamp(2.2rem, 6.4cqw, 4.8rem) / 0.92 Impact,
    'Arial Narrow',
    sans-serif;
  letter-spacing: 0.05em;
  color: #fff07c;
  -webkit-text-stroke: 1px #2b1257;
  text-shadow:
    3px 4px 0 #241044,
    6px 8px 0 #05aeca,
    0 12px 34px #000e;
}
.evf-wordmark em {
  display: block;
  font-style: normal;
  color: #ff559f;
}
.evf-tagline {
  margin: 0.6rem 0 0;
  color: var(--gold);
  font-weight: 700;
  font-style: italic;
}
.evf-menu {
  display: grid;
  gap: 8px;
}
.evf-item {
  display: grid;
  gap: 2px;
  min-height: 52px;
  padding: 10px 16px;
  text-align: left;
  color: var(--ink);
  border: 2px solid #ffc7f077;
  border-left: 6px solid #69e8f0;
  border-radius: 6px;
  background: linear-gradient(105deg, #3c1668ef, #1c235adf);
  backdrop-filter: blur(4px);
  transition: transform calc(0.15s * var(--evt-anim, 1)) ease;
}
.evf-item.is-primary {
  border-left-color: #ffe46b;
  background: linear-gradient(105deg, #e52b73ed, #672ac5ee);
}
.evf-item.is-quiet {
  background: #0c1027b8;
}
.evf-item-label {
  font:
    900 1.25rem/1.1 Impact,
    'Arial Narrow',
    sans-serif;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.evf-item small {
  color: var(--muted);
  font-size: 0.75rem;
}
.evf-item:hover:not(:disabled),
.evf-item:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
  border-left-color: var(--gold);
  transform: translateX(6px);
}
.evf-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.evf-status,
.evf-foot {
  margin: 0;
  font-size: 0.72rem;
  color: var(--muted);
}
.evf-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-height: 0;
  padding: clamp(12px, 3cqw, 40px);
  animation: evf-rise calc(0.45s * var(--evt-anim, 1)) ease-out both;
}
.evf-panel-head {
  display: flex;
  align-items: center;
  gap: 14px;
}
.evf-panel-head h2 {
  margin: 0;
  font:
    1000 clamp(1.6rem, 4cqw, 3rem) / 1 Impact,
    'Arial Narrow',
    sans-serif;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.evf-back {
  flex: none;
  min-height: 44px;
  padding: 8px 14px;
  color: var(--ink);
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 1px solid #b3a3da77;
  border-radius: 10px;
  background: #121732e6;
}
.evf-back:hover,
.evf-back:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.evf-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 4px 4px 12px;
}
.evf-lede {
  max-width: 62ch;
  margin: 0 0 12px;
  color: #ece3ff;
}
.evf-label {
  margin: 14px 0 8px;
  color: var(--gold);
  font-size: 0.75rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.evf-note {
  margin: -2px 0 8px;
  max-width: 70ch;
  font-size: 0.85rem;
  color: var(--muted);
}
.evf-views {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.evf-view,
.evf-stage,
.evf-page {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  text-align: left;
  color: var(--ink);
  border: 1px solid #b3a3da55;
  border-radius: 14px;
  background: var(--panel);
}
.evf-view img {
  aspect-ratio: 16 / 10;
  object-position: center 20%;
}
.evf-view img,
.evf-stage img,
.evf-page img,
.evf-view .evf-art-fallback,
.evf-stage .evf-art-fallback,
.evf-page .evf-art-fallback {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}
.evf-art-fallback {
  display: grid;
  place-items: center;
  font:
    900 1.6rem Impact,
    sans-serif;
  color: #b3a3da;
  background: radial-gradient(circle at 50% 40%, #3d375f, #151a33);
}
.evf-view-text,
.evf-stage-text,
.evf-page-text {
  display: grid;
  gap: 3px;
  padding: 10px 12px 12px;
}
.evf-view-text strong,
.evf-stage-text strong,
.evf-page-text strong {
  font:
    900 1.05rem/1.15 Impact,
    'Arial Narrow',
    sans-serif;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.evf-view-text small,
.evf-stage-text small,
.evf-page-text small,
.evf-stage-text span,
.evf-page-text span {
  color: var(--muted);
  font-size: 0.78rem;
}
.evf-view[aria-checked='true'],
.evf-lead[aria-checked='true'] {
  border-color: var(--gold);
  box-shadow:
    0 0 0 2px var(--gold),
    0 10px 30px #0008;
}
.evf-view:hover,
.evf-view:focus-visible,
.evf-stage:hover,
.evf-stage:focus-visible,
.evf-page:focus-visible,
.evf-lead:hover,
.evf-lead:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.evf-leads {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 92px;
  gap: 8px;
  overflow-x: auto;
  padding: 4px 4px 10px;
}
.evf-lead {
  display: grid;
  gap: 4px;
  padding: 4px;
  color: var(--ink);
  border: 1px solid #b3a3da44;
  border-radius: 12px;
  background: var(--panel);
}
.evf-lead img,
.evf-lead .evf-art-fallback {
  width: 100%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  object-position: top;
  border-radius: 8px;
}
.evf-lead small {
  overflow: hidden;
  font-size: 0.68rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.evf-stages,
.evf-pages {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
  gap: 12px;
}
.evf-page.is-locked {
  border-style: dashed;
  opacity: 0.72;
}
.evf-settings {
  display: grid;
  align-content: start;
  gap: 14px;
  max-width: 720px;
}
.evf-field {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: 0;
}
.evf-field small {
  color: var(--muted);
  font-size: 0.78rem;
}
.evf-segments {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.evf-segments button,
.evf-danger button {
  min-height: 44px;
  padding: 8px 16px;
  color: var(--ink);
  font-weight: 800;
  border: 1px solid #b3a3da77;
  border-radius: 10px;
  background: #171c3a;
}
.evf-segments button[aria-checked='true'] {
  color: #1b1330;
  border-color: var(--gold);
  background: var(--gold);
}
.evf-segments button:focus-visible,
.evf-danger button:focus-visible,
.evf-toggle:focus-within {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.evf-toggle {
  display: flex;
  align-items: start;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #b3a3da44;
  border-radius: 12px;
  background: var(--panel);
  cursor: pointer;
}
.evf-toggle input {
  width: 22px;
  height: 22px;
  margin-top: 2px;
  accent-color: #ffd98a;
}
.evf-toggle span {
  display: grid;
  gap: 2px;
}
.evf-toggle small {
  color: var(--muted);
}
.evf-danger {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid #b3a3da33;
}
.evf-danger p {
  flex-basis: 100%;
  margin: 0;
  color: var(--gold);
  font-weight: 700;
}
.evf-danger .is-danger {
  border-color: #ff7d8caa;
  color: #ffd2d8;
  background: #3a1426;
}
.evf-panel-foot {
  display: flex;
  justify-content: flex-end;
}
.evf-go {
  min-height: 52px;
  padding: 12px 22px;
  color: #1b1330;
  font:
    900 1.1rem/1 Impact,
    'Arial Narrow',
    sans-serif;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(90deg, var(--gold), #ff9fb0);
  box-shadow: 0 10px 30px #0009;
}
.evf-go:focus-visible,
.evf-go:hover {
  outline: 3px solid #fff;
  outline-offset: 2px;
}
@keyframes evf-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes evf-drift {
  from {
    transform: scale(1.02);
  }
  to {
    transform: scale(1.08) translateX(-1.5%);
  }
}
@container (max-width: 760px) {
  .evf-views {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .evf-title {
    width: 100%;
    justify-content: flex-start;
  }
  .evf-shade,
  .evf-on-title .evf-shade {
    background: linear-gradient(0deg, #070b1df5 35%, #0a0f2599 100%);
  }
  .evf-go {
    width: 100%;
  }
}
@container (max-width: 460px) {
  .evf-item {
    min-height: 48px;
    padding: 8px 12px;
  }
  .evf-item-label {
    font-size: 1.05rem;
  }
  .evf-panel-head h2 {
    font-size: 1.5rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .evf-backdrop,
  .evf-title,
  .evf-panel {
    animation: none;
  }
  .evf-item {
    transition: none;
  }
}

.evf-setup {
  display: grid;
  align-content: start;
  gap: 8px;
}
.evf-identity-steps {
  display: grid;
  gap: 8px;
}
.evf-power-grid {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(91px, 1fr);
  gap: 8px;
  padding: 4px 4px 10px;
  overflow-x: auto;
}
.evf-power-option {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 5px;
  min-height: 94px;
  padding: 6px;
  color: #fff7df;
  background: #2b1d5ae9;
  border: 2px solid #965cd5;
  border-radius: 8px;
  font-size: 0.72rem;
}
.evf-power-option img,
.evf-power-option > span {
  width: 100%;
  height: 58px;
  object-fit: cover;
  border-radius: 4px;
  background: linear-gradient(130deg, #f05f8d, #4cdcea);
}
.evf-power-option > span {
  display: grid;
  place-items: center;
  font-size: 1.8rem;
}
.evf-power-option[aria-checked='true'] {
  border-color: #fff07e;
  background: #6e1fa0;
  box-shadow: inset 0 0 0 2px #f9db81;
}
.evf-power-option:focus-visible {
  outline: 3px solid #88efff;
  outline-offset: 2px;
}
.evf-power-option {
  position: relative;
}
.evf-power-option.is-locked {
  cursor: not-allowed;
  filter: grayscale(0.9);
  opacity: 0.6;
}
.evf-power-lock,
.evf-power-new {
  position: absolute;
  top: 4px;
  right: 4px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 0.6rem;
  font-weight: 900;
  letter-spacing: 0.06em;
}
.evf-power-lock {
  color: #fff7df;
  background: #1b1238;
  border: 1px solid #fff7df;
}
.evf-power-new {
  color: #20123a;
  background: #fff07e;
}
.evf-gate-line {
  margin: 6px 0 0;
  font-size: 0.72rem;
  color: #fff7df;
}
.evf-gate-override {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 8px;
  font-weight: 700;
}
.evf-unlocked {
  padding: 4px 8px;
  border-radius: 6px;
  color: #20123a;
  background: #fff07e;
  font-weight: 800;
}
.evf-unlocked button {
  margin-left: 8px;
  padding: 0 8px;
  border: 1px solid #20123a;
  border-radius: 999px;
  color: #fff07e;
  background: #20123a;
  font-weight: 800;
}
.evf-identity-reveal {
  display: grid;
  grid-template-columns: clamp(104px, 24cqw, 240px) minmax(0, 1fr);
  gap: clamp(8px, 2cqw, 22px);
  min-height: 165px;
  overflow: hidden;
  border: 3px solid #ffe275;
  border-radius: 8px;
  background: linear-gradient(120deg, #b32977e9, #252c72ef 75%);
}
.evf-reveal-art {
  min-height: 155px;
  background: #612473;
}
.evf-reveal-art img,
.evf-reveal-art .evf-art-fallback {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
}
.evf-reveal-art img.evf-painted-art {
  object-fit: contain;
  object-position: center;
}
.evf-reveal-copy {
  display: grid;
  align-content: center;
  gap: 5px;
  padding: 10px;
}
.evf-reveal-copy h3 {
  margin: 0;
  font:
    900 clamp(1.35rem, 3cqw, 2.5rem)/1 Impact,
    'Arial Narrow',
    sans-serif;
  color: #ffe47d;
  text-transform: uppercase;
}
.evf-reveal-copy p {
  margin: 0;
  font-size: clamp(0.76rem, 1.1cqw, 0.96rem);
  line-height: 1.35;
}
.evf-reveal-power {
  color: #d2f9ff;
}
.evf-reveal-copy small,
.evf-foil-note {
  color: #f8def9;
  font-size: 0.74rem;
}
.evf-foil-note {
  margin: 0;
}
@container (max-width: 480px) {
  .evf-identity-reveal {
    grid-template-columns: 110px minmax(0, 1fr);
  }
  .evf-reveal-copy {
    padding: 6px;
  }
}
</style>
