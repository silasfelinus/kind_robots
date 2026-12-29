<template>
  <main
    class="kr-surface slime-lab h-full min-h-0 overflow-hidden"
    data-layout="console-fixed"
    data-testid="slime-city-lab"
  >
    <div
      class="sc-shell"
      :class="{
        'sc-reduce-motion': lab.reducedMotion,
        'sc-large-text': lab.largeText,
        'sc-high-contrast': lab.highContrast,
      }"
      data-testid="slime-city-shell"
    >
      <header-page-bar
        :key="lab.view === 'clash' ? 'battle' : 'menu'"
        console-theme="slime-city"
        :inline-landscape="lab.view === 'clash' || lab.view === 'home'"
      >
        <div class="sc-header" data-testid="slime-city-header">
          <!-- Silas, 2026-12-07 PT: "Then the dashboard nav links, one row,
               dropdown menu if needed for space" and, on the title splash,
               "those links can be removed from the header" (its tiles already
               open VS, Journey, Tower and Collection). The header's title art
               replaces the old SLIME CITY tab; the title-screen link shares the row. -->
          <nav class="sc-nav" aria-label="Slime City modes">
            <div ref="tabRow" class="sc-tabs">
              <button
                v-if="lab.view !== 'clash' && lab.view !== 'home'"
                type="button"
                :class="{ active: activeMode === 'vs' }"
                data-testid="slime-vs-tab"
                title="Fight the CPU, or start and track games against other players"
                @click="lab.showVs()"
              >
                VS
              </button>
              <button
                v-if="lab.journeyOpen && lab.view !== 'home'"
                type="button"
                :class="{ active: activeMode === 'journey' }"
                data-testid="slime-journey-tab"
                title="One branching story, your choice of deck, with a city to explore"
                @click="lab.showCampaign()"
              >
                JOURNEY
              </button>
              <button
                v-if="lab.view !== 'home'"
                type="button"
                :class="{ active: activeMode === 'tower' }"
                data-testid="slime-tower-tab"
                @click="lab.showTower()"
              >
                TOWER<span v-if="!lab.towerUnlocked" aria-label=", locked">
                  🔒</span
                >
              </button>
              <button
                v-if="lab.view !== 'home'"
                type="button"
                :class="{ active: activeMode === 'collection' }"
                data-testid="slime-collection-tab"
                @click="lab.showCards()"
              >
                COLLECTION
              </button>
              <button
                type="button"
                :class="{ active: lab.view === 'rewards' }"
                data-testid="slime-quests-tab"
                :aria-label="
                  slimeBoardReady
                    ? 'Slime Board, ' + slimeBoardReady + ' available actions'
                    : 'Slime Board'
                "
                @click="lab.showRewards()"
              >
                SLIME BOARD
                <span
                  v-if="slimeBoardReady"
                  class="sc-board-badge"
                  data-testid="slime-quests-badge"
                  aria-hidden="true"
                  >{{ slimeBoardReady }}</span
                >
              </button>
              <button
                v-if="lab.journeyOpen && lab.view === 'home'"
                type="button"
                data-testid="slime-splash-scrapbook"
                title="Scrapbook and endings"
                @click="openScrapbook"
              >
                SCRAPBOOK
              </button>
              <NuxtLink
                v-if="
                  lab.view === 'home' &&
                  userStore.isLoggedIn &&
                  userStore.isAdmin
                "
                to="/admin/slime-city-review"
                class="sc-admin-link"
                data-testid="slime-admin-review-link"
              >
                ADMIN
              </NuxtLink>
            </div>
            <div v-show="moreShown" ref="moreWrap" class="sc-more">
              <button
                type="button"
                class="sc-more-toggle"
                :class="{ active: moreHasActive }"
                :aria-expanded="moreOpen"
                aria-haspopup="menu"
                aria-controls="slime-more-menu"
                data-testid="slime-more-tab"
                @click="moreOpen = !moreOpen"
              >
                MORE <span aria-hidden="true">▾</span>
              </button>
              <ul
                v-if="moreOpen"
                id="slime-more-menu"
                class="sc-more-menu"
                role="menu"
                aria-label="More Slime City modes"
                @keydown.esc.stop="closeMore(true)"
              >
                <li v-for="tab in overflowTabs" :key="tab.key" role="none">
                  <button
                    type="button"
                    role="menuitem"
                    :class="{ active: tab.active }"
                    :data-testid="`${tab.key}-more`"
                    @click="pickOverflow(tab.el)"
                  >
                    {{ tab.label }}
                  </button>
                </li>
              </ul>
            </div>
          </nav>
          <div
            v-if="!(lab.view === 'clash' && narrowScreen)"
            class="sc-hud"
            :title="
              lab.progressLoaded
                ? 'Meat earned in Slime City'
                : lab.accountPreviewOnly
                  ? lab.progressNotice
                  : 'Sign in to keep Slime City progress'
            "
          >
            <span class="sc-led"></span>
            <button
              v-if="lab.storyError"
              type="button"
              class="sc-story-reload"
              :title="lab.storyError"
              :aria-label="
                'Story save unavailable. ' +
                lab.storyError +
                ' Reload saved story.'
              "
              @click="lab.hydrateStory()"
            >
              STORY SYNC ERROR · RELOAD
            </button>
            <button
              v-else
              type="button"
              class="sc-wallet-link"
              :aria-label="
                lab.progressLoaded
                  ? lab.progress.meat + ' Meat. Open the Slime Board'
                  : 'Open the Slime Board'
              "
              @click="lab.showRewards()"
            >
              <SlimeCityMeatIcon
                v-if="lab.progressLoaded"
                class="sc-wallet-meat"
              />{{
                lab.progressLoaded
                  ? lab.progress.meat
                  : lab.accountPreviewOnly
                    ? 'LOCAL PLAY'
                    : 'SIGN IN'
              }}
            </button>
          </div>
        </div>
      </header-page-bar>
      <!-- Silas, 2026-12-07 PT: "Icons for settings and radio should be with the
           other icons for login ... on top right" and "settings should be a pop
           up menu, not the unique settings page". -->
      <header-page-tools>
        <SlimeCityRadioToggle header />
        <SlimeCityQuickSettings header />
      </header-page-tools>

      <div class="sc-main">
        <SlimeCitySplash v-if="lab.view === 'home'" data-testid="slime-home" />
        <section
          v-else-if="lab.view === 'city'"
          class="sc-stage"
          :aria-label="
            lab.cityScene === 'map'
              ? 'Slime City district map'
              : 'Slime City scene'
          "
        >
          <div
            v-if="lab.cityScene === 'map'"
            class="sc-city"
            data-testid="slime-city-map"
          >
            <SlimeCityArtwork
              class="sc-district-paint"
              :image-id="slimeArtId('districts', lab.districtId)"
              :alt="lab.district.name + ' panoramic district artwork'"
              fallback="▧"
              compact
            />
            <div class="sc-moon"></div>
            <div class="sc-skyline sc-skyline-back"></div>
            <div class="sc-skyline sc-skyline-front"></div>
            <div class="sc-road"></div>
            <div class="sc-city-overline">THE CITY IS THE ARENA</div>
            <div class="sc-map-field">
              <svg
                class="sc-streets"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <line
                  v-for="street in streetLines"
                  :key="street.name"
                  :x1="street.x1"
                  :y1="street.y1"
                  :x2="street.x2"
                  :y2="street.y2"
                  :class="{
                    open: street.open,
                    witnessed: street.witnessed,
                    planned: street.planned,
                  }"
                />
              </svg>
              <button
                v-for="place in lab.districts"
                :key="place.id"
                type="button"
                class="sc-district"
                :class="[
                  'is-' + lab.districtStatus(place.id),
                  {
                    picked: lab.districtId === place.id,
                    mission: lab.campaignDistrict === place.id,
                  },
                ]"
                :style="{ left: place.x + '%', top: place.y + '%' }"
                :aria-pressed="lab.districtId === place.id"
                :aria-label="
                  place.name +
                  ', ' +
                  statusLabel(lab.districtStatus(place.id)) +
                  (lab.campaignDistrict === place.id
                    ? ', next faction story mission'
                    : '')
                "
                :data-testid="'slime-district-' + place.id"
                @click="lab.visit(place.id)"
              >
                <span class="sc-district-pin">{{
                  pinSymbol(lab.districtStatus(place.id))
                }}</span>
                <span class="sc-district-label">{{ place.name }}</span>
              </button>
            </div>
            <nav class="sc-city-nav" aria-label="Crew destinations">
              <button
                type="button"
                data-testid="slime-city-story-shortcut"
                @click="lab.showCampaign()"
              >
                CONTINUE JOURNEY · {{ lab.campaignState.wins }}/5
              </button>
              <button
                type="button"
                data-testid="slime-city-cards-shortcut"
                @click="lab.showCards()"
              >
                DECK · {{ lab.cards.length }}
              </button>
              <button
                v-if="lab.finaleResult && lab.finaleDismissed"
                type="button"
                data-testid="slime-city-revisit-ending"
                @click="lab.revisitFinale()"
              >
                REVISIT THE ENDING
              </button>
            </nav>
            <div
              class="sc-map-hud"
              data-testid="slime-city-map-hud"
              aria-live="polite"
            >
              <div class="sc-map-caption">
                <span class="sc-overline">{{ mapCaption.overline }}</span>
                <strong>{{ mapCaption.title }}</strong>
                <small
                  v-if="!lab.cityEvent && !lab.here && lab.routeSteps.length"
                  data-testid="slime-city-route"
                  >{{ routeLabel }}</small
                >
                <small v-else-if="!lab.cityEvent && lab.storyHere"
                  >JOURNEY · CHAPTER {{ lab.campaignState.wins + 1 }}/5 WAITS
                  HERE</small
                >
              </div>
              <div class="sc-map-actions">
                <button
                  v-if="lab.cityEvent || lab.here"
                  type="button"
                  class="sc-map-cta"
                  data-testid="slime-city-enter"
                  @click="lab.enterCity(lab.storyHere ? 'story' : 'district')"
                >
                  {{ mapCaption.cta }} →
                </button>
                <template v-else>
                  <button
                    v-if="lab.route"
                    type="button"
                    class="sc-map-cta"
                    data-testid="slime-walk"
                    @click="lab.walk()"
                  >
                    WALK {{ lab.route.street.toUpperCase() }} →
                  </button>
                  <span v-else class="sc-gate"
                    >No route available. Choose a connected district.</span
                  >
                  <button
                    type="button"
                    class="sc-map-cta sc-quiet"
                    data-testid="slime-city-dossier"
                    @click="lab.enterCity(lab.storyHere ? 'story' : 'district')"
                  >
                    DOSSIER
                  </button>
                </template>
              </div>
            </div>
          </div>
          <SlimeCityScene v-else />
        </section>

        <SlimeCityCampaign v-else-if="lab.view === 'campaign'" />
        <SlimeCityVs v-else-if="lab.view === 'vs'" />
        <SlimeCityTowerLocked
          v-else-if="lab.view === 'tower' && !lab.towerUnlocked"
        />
        <SlimeCityTower v-else-if="lab.view === 'tower'" />
        <SlimeCityClash
          v-else-if="lab.view === 'clash'"
          :key="coach.phase === 'battle' ? 'tutorial' : 'clash'"
          :tutorial="coach.phase === 'battle'"
        />

        <section
          v-else-if="lab.view === 'cards'"
          class="sc-stage sc-collection"
          aria-label="Special cards and creature collection"
        >
          <div class="sc-collection-nav" aria-label="Collection sections">
            <button
              type="button"
              :class="{ active: collectionPane === 'gallery' }"
              :aria-pressed="collectionPane === 'gallery'"
              data-testid="slime-collection-gallery"
              @click="collectionPane = 'gallery'"
            >
              CARD BINDER
            </button>
            <button
              type="button"
              :class="{ active: collectionPane === 'deck' }"
              :aria-pressed="collectionPane === 'deck'"
              data-testid="slime-collection-deck"
              @click="collectionPane = 'deck'"
            >
              BUILD A DECK
            </button>
            <!-- Silas, 2026-12-07 PT: "achievements can be linked from
                 collections, we don't need a front end link." -->
            <button
              type="button"
              :class="{ active: collectionPane === 'achievements' }"
              :aria-pressed="collectionPane === 'achievements'"
              data-testid="slime-collection-achievements"
              @click="collectionPane = 'achievements'"
            >
              ACHIEVEMENTS
            </button>
            <!-- Silas, 2026-12-07 PT: "Remove the pack button, we can just keep
                 the one button in the normal section in slime board." -->
            <button
              v-if="lab.journeyOpen && lab.deckFormat === 'solo'"
              type="button"
              class="sc-solo-back"
              data-testid="slime-solo-deck-back"
              @click="lab.showCampaign()"
            >
              ← JOURNEY · {{ lab.team.name }} DECK
            </button>
            <span
              >{{ lab.progress.cards.length }} /
              {{ lab.collectionSize }} OWNED</span
            >
          </div>
          <div class="sc-collection-body kr-scroll">
            <SlimeCityFactionLocks v-if="lab.lockedTeamCount" />
            <section
              v-if="collectionPane === 'deck'"
              class="sc-builder"
              :class="'tone-' + lab.team.color"
              aria-label="Deck builder"
              data-testid="slime-deck-builder"
            >
              <div
                class="sc-builder-pick"
                role="group"
                aria-label="Choose your general"
                data-testid="slime-general-picker"
              >
                <span class="sc-builder-label">GENERAL</span>
                <SlimeCityCrewSelect label="Choose general" poster />
              </div>
              <div
                class="sc-builder-pick"
                role="group"
                aria-label="Optional second faction"
                data-testid="slime-ally-picker"
              >
                <span class="sc-builder-label"
                  >+ SECOND FACTION · OPTIONAL</span
                >
                <button
                  type="button"
                  class="sc-face is-solo"
                  :aria-pressed="lab.deckFormat === 'solo'"
                  title="No second faction: one crew and the mercenaries"
                  data-testid="slime-deck-type-solo"
                  @click="lab.setDeckAlly(null)"
                >
                  NONE
                </button>
                <SlimeCityCrewSelect
                  label="Choose second faction"
                  poster
                  :team-id="
                    lab.deckFormat === 'alliance'
                      ? lab.currentAlliance.ally
                      : null
                  "
                  :exclude-team="lab.activeTeam"
                  @picked="lab.setDeckAlly($event)"
                />
              </div>
              <button
                v-if="pvp.deckEditorId"
                type="button"
                class="sc-face"
                data-testid="slime-deck-back-to-human"
                @click="backToHumanMatches"
              >
                ← Back to VS Human
              </button>
              <div class="sc-builder-bar" data-testid="slime-unified-workbench">
                <strong
                  class="sc-builder-count"
                  :class="{ full: deckCards.length === ALLIANCE_DECK_SIZE }"
                  >{{ deckCards.length
                  }}<small>/{{ ALLIANCE_DECK_SIZE }}</small></strong
                >
                <label v-if="libraryEntry" class="sc-active-deck">
                  <small>SELECTED DECK · RENAME</small>
                  <input
                    :key="libraryEntry.id"
                    class="sc-library-name"
                    :value="libraryEntry.name"
                    maxlength="32"
                    aria-label="Deck name"
                    data-testid="slime-library-name"
                    @change="
                      lab.renameLibraryDeck(
                        libraryEntry.id,
                        ($event.target as HTMLInputElement).value,
                      )
                    "
                    @keydown.enter="($event.target as HTMLInputElement).blur()"
                  />
                </label>
                <span v-else class="sc-active-deck">
                  <small>SELECTED DECK</small>
                  <b class="sc-builder-name">{{ activeDeckName }}</b>
                </span>
                <span class="sc-builder-powers">
                  <span
                    class="sc-power-chip"
                    :title="generalPower.name + ': ' + generalPower.text"
                    data-testid="slime-deck-power"
                    >{{ generalPower.symbol }} {{ generalPower.name }}</span
                  >
                </span>
                <small
                  class="sc-builder-note"
                  :class="{ problem: deckProblemList.length }"
                  aria-live="polite"
                  >{{
                    deckProblemList.length
                      ? deckProblemList.join(' · ')
                      : lab.deckMessage
                  }}</small
                >
                <span class="sc-builder-actions">
                  <button
                    type="button"
                    title="Save a copy you can edit"
                    data-testid="slime-library-copy"
                    :disabled="lab.library.length >= lab.libraryMax"
                    @click="lab.copyCurrentDeck()"
                  >
                    {{ libraryEntry ? 'COPY' : 'SAVE AS' }}
                  </button>
                  <button
                    v-if="libraryEntry"
                    type="button"
                    :class="{ armed: deleteArmed === libraryEntry.id }"
                    data-testid="slime-library-delete"
                    @click="confirmDelete(libraryEntry.id)"
                  >
                    {{ deleteArmed === libraryEntry.id ? 'SURE?' : 'DELETE' }}
                  </button>
                  <button
                    type="button"
                    class="go"
                    data-testid="slime-unified-play"
                    @click="lab.playClashFormat(lab.deckFormat)"
                  >
                    PLAY ›
                  </button>
                </span>
              </div>
            </section>
            <section
              v-if="collectionPane === 'deck'"
              class="sc-shelf"
              aria-label="Decks"
              data-testid="slime-deck-library"
            >
              <details
                v-for="group in classicDeckGroups"
                :key="group.id"
                class="sc-shelf-section"
                :open="classicOpen[group.id]"
                @toggle="setClassicOpen(group.id, $event)"
              >
                <summary
                  class="sc-shelf-label"
                  :data-testid="'slime-' + group.id + '-toggle'"
                >
                  <span class="sc-shelf-banner-art" aria-hidden="true">
                    <span
                      v-for="deck in group.decks.slice(
                        0,
                        group.id === 'faction-classic' ? 6 : 3,
                      )"
                      :key="deck.id"
                      class="sc-shelf-banner-pair"
                    >
                      <SlimeCityArtwork
                        :image-id="slimeArtId('crews', deck.general)"
                        alt=""
                        compact
                      />
                      <SlimeCityArtwork
                        v-if="deck.ally"
                        :image-id="slimeArtId('crews', deck.ally)"
                        alt=""
                        compact
                      />
                    </span>
                  </span>
                  <span class="sc-shelf-banner-title">
                    <b>{{ group.title }}</b>
                    <small>{{ group.decks.length }} STARTER DECKS</small>
                  </span>
                </summary>
                <div class="sc-shelf-group" :aria-label="group.title">
                  <button
                    v-for="deck in group.decks"
                    :key="deck.id"
                    type="button"
                    class="sc-shelf-deck"
                    :class="{ chosen: lab.activeStarterId === deck.id }"
                    :aria-pressed="lab.activeStarterId === deck.id"
                    :title="deck.name + ' starter deck'"
                    :data-testid="'slime-starter-' + deck.id"
                    @click="lab.dealStarterDeck(deck.general, deck.ally)"
                  >
                    <span
                      class="sc-shelf-art"
                      :class="{ solo: !deck.ally }"
                      aria-hidden="true"
                    >
                      <SlimeCityArtwork
                        :image-id="slimeArtId('crews', deck.general)"
                        :alt="teamName(deck.general)"
                        compact
                      />
                      <SlimeCityArtwork
                        v-if="deck.ally"
                        class="is-ally"
                        :image-id="slimeArtId('crews', deck.ally)"
                        :alt="teamName(deck.ally)"
                        compact
                      />
                    </span>
                    <b>{{ deck.ally ? deck.name : teamName(deck.general) }}</b>
                    <small>STARTER</small>
                  </button>
                </div>
              </details>
              <details class="sc-shelf-section">
                <summary
                  class="sc-shelf-label"
                  data-testid="slime-saved-decks-toggle"
                >
                  <span class="sc-shelf-banner-art" aria-hidden="true">
                    <span
                      v-for="(deck, index) in savedDeckBanner"
                      :key="index"
                      class="sc-shelf-banner-pair"
                    >
                      <SlimeCityArtwork
                        :image-id="slimeArtId('crews', deck.general)"
                        alt=""
                        compact
                      />
                      <SlimeCityArtwork
                        v-if="deck.ally"
                        :image-id="slimeArtId('crews', deck.ally)"
                        alt=""
                        compact
                      />
                    </span>
                  </span>
                  <span class="sc-shelf-banner-title">
                    <b>YOUR DECKS</b>
                    <small> {{ lab.library.length }} SAVED </small>
                  </span>
                </summary>
                <div class="sc-shelf-group" aria-label="Saved decks">
                  <button
                    v-for="deck in lab.library"
                    :key="deck.id"
                    type="button"
                    class="sc-shelf-deck"
                    :class="{ chosen: lab.libraryId === deck.id }"
                    :aria-pressed="lab.libraryId === deck.id"
                    :title="deck.name"
                    :data-testid="'slime-library-' + deck.id"
                    @click="lab.selectLibraryDeck(deck.id)"
                  >
                    <span
                      class="sc-shelf-art"
                      :class="{ solo: !deck.ally }"
                      aria-hidden="true"
                    >
                      <SlimeCityArtwork
                        :image-id="slimeArtId('crews', deck.general)"
                        :alt="teamName(deck.general)"
                        compact
                      />
                      <SlimeCityArtwork
                        v-if="deck.ally"
                        class="is-ally"
                        :image-id="slimeArtId('crews', deck.ally)"
                        :alt="teamName(deck.ally)"
                        compact
                      />
                    </span>
                    <b>{{ deck.name }}</b>
                    <small>
                      {{ deck.cards.length }}/{{ ALLIANCE_DECK_SIZE }} CARDS
                    </small>
                  </button>
                  <button
                    v-if="lab.library.length < lab.libraryMax"
                    type="button"
                    class="sc-shelf-deck is-new"
                    data-testid="slime-library-new"
                    @click="lab.newLibraryDeck()"
                  >
                    <strong aria-hidden="true">＋</strong>
                    <b>NEW DECK</b>
                    <small>START WITH NO CARDS</small>
                  </button>
                </div>
              </details>
            </section>

            <section
              v-if="collectionPane === 'achievements'"
              class="sc-achievements"
              aria-label="Slime City achievements"
              data-testid="slime-collection-achievements-panel"
            >
              <GameAchievementStrip
                game="slime-city"
                layout="icons"
                :art-fallbacks="SLIME_CITY_ACHIEVEMENT_FALLBACKS"
              />
              <p class="sc-achievements-note">
                Win Clashes, build decks and climb the Tower to earn them. Tap a
                badge for what it takes; its stars rate how hard it is.
              </p>
            </section>
            <div v-else class="sc-collection-tools">
              <div
                class="sc-evolution"
                role="group"
                aria-label="Show every card at a Clash level"
                data-testid="slime-evolution-levels"
              >
                <span>EVOLUTION</span>
                <button
                  v-for="n in CLASH_MAX_LEVEL"
                  :key="n"
                  type="button"
                  :aria-pressed="evolutionLevel === n"
                  :data-testid="'slime-evolution-' + n"
                  :title="
                    n === 1
                      ? 'How each card enters a match'
                      : 'Each card after it has been played ' +
                        (n - 1) +
                        (n === 2 ? ' time' : ' times')
                  "
                  @click="evolutionLevel = n"
                >
                  LV {{ n }}
                </button>
              </div>
              <div
                class="sc-card-filters"
                role="group"
                aria-label="Filter collection cards"
                data-testid="slime-card-filters"
              >
                <!--
                  Silas, 2026-12-07 PT (iPad): "We can't change selected
                  faction on collection first screen without changing the
                  deck on the second screen. The faction filter should just
                  be a drop down to select faction." Each screen keeps its
                  own pick; the binder can show any crew without touching the
                  deck, and the deck builder lists the deck's own crews.
                -->
                <label
                  v-if="collectionPane === 'gallery'"
                  class="sc-faction-filter"
                >
                  <SlimeCityArtwork
                    class="sc-faction-filter-art"
                    :image-id="
                      activeFilter === 'all' || activeFilter === 'mercenary'
                        ? null
                        : slimeArtId('crews', activeFilter)
                    "
                    alt=""
                    :fallback="
                      activeFilter === 'all'
                        ? '✦'
                        : activeFilter === 'mercenary'
                          ? '◇'
                          : (lab.teams.find((team) => team.id === activeFilter)
                              ?.insignia ?? '✦')
                    "
                    compact
                  />
                  <span class="sr-only">Show cards from</span>
                  <select
                    :value="activeFilter"
                    data-testid="slime-card-faction-filter"
                    @change="
                      pickFilter(
                        ($event.target as HTMLSelectElement)
                          .value as CardFilter,
                      )
                    "
                  >
                    <option
                      v-for="option in filterOptions"
                      :key="option.value"
                      :value="option.value"
                    >
                      {{ option.label }}
                    </option>
                  </select>
                  <span class="sc-faction-filter-caret" aria-hidden="true"
                    >▾</span
                  >
                </label>
                <!--
                  Silas, 2026-12-07 PT (Build a Deck): "There should be a
                  crews section in the filter section. And it would be nicer
                  if it was just four switches: all, faction, crew,
                  mercenary." FACTION is the general's cards, CREW the second
                  faction's (off for a one-faction deck).
                -->
                <template v-else>
                  <button
                    v-for="sw in deckSwitches"
                    :key="sw.id"
                    type="button"
                    :aria-pressed="sw.value !== null && deckFilter === sw.value"
                    :disabled="sw.value === null"
                    :title="sw.title"
                    :data-testid="'slime-deck-filter-' + sw.id"
                    @click="sw.value !== null && pickFilter(sw.value)"
                  >
                    {{ sw.label }}
                  </button>
                </template>
                <button
                  v-if="lockedCount"
                  type="button"
                  class="sc-locked-toggle"
                  :aria-pressed="showLocked"
                  title="Cards you can still earn from play and packs"
                  data-testid="slime-show-locked"
                  @click="showLocked = !showLocked"
                >
                  🔒 LOCKED · {{ lockedCount }}
                </button>
              </div>
            </div>
            <div
              v-if="collectionPane === 'gallery' && !galleryCards.length"
              class="sc-binder-empty"
              data-testid="slime-binder-empty"
            >
              <template v-if="binderFilterTeam">
                <b>NO {{ binderFilterTeam.name }} CARDS YET</b>
                <p>
                  {{
                    lab.factionLocked(binderFilterTeam.id)
                      ? (lab.factionHint(binderFilterTeam.id)
                          ? lab.factionHint(binderFilterTeam.id) +
                            ' this crew. '
                          : '') + 'Street Packs can deal their cards sooner.'
                      : 'Street Packs deal every card, and a card you open can join any deck.'
                  }}
                </p>
                <button
                  type="button"
                  class="sc-pack-cta"
                  data-testid="slime-binder-show-locked"
                  @click="showLocked = true"
                >
                  SEE WHAT YOU CAN EARN
                </button>
              </template>
              <template v-else>
                <b>YOUR BINDER IS EMPTY</b>
                <p>
                  Every crew you unlock brings its 20-card starter deck. Street
                  Packs deal every other card, and a card you open can join any
                  deck.
                </p>
                <button type="button" class="sc-pack-cta" @click="openPackShop">
                  OPEN A PACK
                </button>
              </template>
            </div>
            <ul
              v-else-if="collectionPane === 'gallery'"
              class="sc-collection-grid"
              aria-label="Card gallery"
              data-testid="slime-card-gallery"
            >
              <li
                v-for="card in galleryCards"
                :key="card.id"
                class="sc-collect"
                :class="{ 'is-locked': !lab.isCardOwned(card.id) }"
              >
                <span class="sc-clash-tile">
                  <SlimeCityClashCardFace
                    :card-id="card.id"
                    :level="evolutionLevel"
                  />
                  <span class="sc-collect-ribbon">
                    {{ ribbonOf(card) }}
                  </span>
                </span>
                <p v-if="clashCardFlavor(card.id)" class="sc-collect-flavor">
                  {{ clashCardFlavor(card.id) }}
                </p>
                <button
                  type="button"
                  class="sc-collect-pick"
                  :aria-label="'Inspect ' + card.name"
                  @click="inspectId = card.id"
                />
              </li>
            </ul>
            <ul
              v-else-if="lab.deckFormat === 'alliance'"
              class="sc-collection-grid"
              aria-label="General, ally and mercenary cards"
              data-testid="slime-alliance-grid"
            >
              <li
                v-for="card in filteredAllianceCards"
                :key="card.id"
                class="sc-collect"
                :class="'is-' + allianceState(card)"
              >
                <span class="sc-clash-tile">
                  <SlimeCityClashCardFace
                    :card-id="card.id"
                    :level="evolutionLevel"
                  />
                  <button
                    v-if="allianceState(card) !== 'locked'"
                    type="button"
                    class="sc-collect-quick"
                    :class="{ 'is-remove': allianceState(card) === 'deck' }"
                    :aria-label="
                      (allianceState(card) === 'deck'
                        ? 'Take out of deck: '
                        : 'Add to deck: ') + card.name
                    "
                    :title="allianceLabel(card)"
                    :data-testid="'slime-quick-' + card.id"
                    @click="lab.toggleAllianceCard(card.id)"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h14" />
                      <path
                        v-if="allianceState(card) !== 'deck'"
                        d="M12 5v14"
                      />
                    </svg>
                  </button>
                  <span v-else class="sc-collect-ribbon">{{
                    allianceLabel(card)
                  }}</span>
                </span>
                <button
                  type="button"
                  class="sc-collect-pick"
                  :data-testid="'slime-alliance-card-' + card.id"
                  :aria-pressed="lab.currentAlliance.cards.includes(card.id)"
                  :aria-label="
                    'Inspect ' +
                    card.name +
                    ', ' +
                    allianceLabel(card).toLowerCase()
                  "
                  @click="inspectId = card.id"
                />
              </li>
            </ul>
            <ul
              v-else
              class="sc-collection-grid"
              aria-label="Faction and mercenary cards"
              data-testid="slime-solo-grid"
            >
              <li
                v-for="card in filteredSoloCards"
                :key="card.id"
                class="sc-collect"
                :class="'is-' + soloState(card)"
              >
                <span class="sc-clash-tile">
                  <SlimeCityClashCardFace
                    :card-id="card.id"
                    :level="evolutionLevel"
                  />
                  <button
                    v-if="soloState(card) !== 'locked'"
                    type="button"
                    class="sc-collect-quick"
                    :class="{ 'is-remove': soloState(card) === 'deck' }"
                    :aria-label="
                      (soloState(card) === 'deck'
                        ? 'Take out of deck: '
                        : 'Add to deck: ') + card.name
                    "
                    :title="soloLabel(card)"
                    :data-testid="'slime-quick-' + card.id"
                    @click="lab.toggleSoloCard(card.id)"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h14" />
                      <path v-if="soloState(card) !== 'deck'" d="M12 5v14" />
                    </svg>
                  </button>
                  <span v-else class="sc-collect-ribbon">{{
                    soloLabel(card)
                  }}</span>
                </span>
                <button
                  type="button"
                  class="sc-collect-pick"
                  :data-testid="'slime-solo-card-' + card.id"
                  :aria-pressed="lab.currentSolo.includes(card.id)"
                  :aria-label="
                    'Inspect ' +
                    card.name +
                    ', ' +
                    soloLabel(card).toLowerCase()
                  "
                  @click="inspectId = card.id"
                />
              </li>
            </ul>
          </div>
          <SlimeCityDeckHand
            v-if="collectionPane === 'deck'"
            @inspect="inspectId = $event"
          />
        </section>

        <SlimeCitySlimeBoard v-else @inspect="inspectId = $event" />
      </div>
      <page-help
        :label="SLIME_CITY_EXPERIENCE.guide?.label ?? 'How to play'"
        @open="experience.openGuide(SLIME_CITY_EXPERIENCE.key)"
      />
      <SlimeCityTutorial />
      <SlimeCityHowToPlay />
      <SlimeCityUnlockReveal />
    </div>
    <div
      v-if="inspectCard"
      class="sc-inspect-backdrop"
      @click.self="inspectId = null"
    >
      <section
        class="sc-inspect-panel"
        role="dialog"
        aria-modal="true"
        :aria-label="inspectCard.name + ' card details'"
        data-testid="slime-card-inspector"
      >
        <header class="sc-inspect-head">
          <span>
            <small>{{
              inspectCard.team === 'mercenary'
                ? 'MERCENARY · ANY CREW'
                : teamName(inspectCard.team)
            }}</small>
            <h2>{{ inspectCard.name }}</h2>
          </span>
          <span class="sc-inspect-tools">
            <button
              v-if="inspectDossier"
              type="button"
              class="sc-inspect-close"
              data-testid="slime-inspect-dossier-toggle"
              :aria-pressed="showDossier"
              @click="showDossier = !showDossier"
            >
              {{ showDossier ? 'CARD LEVELS' : 'WHO THEY ARE' }}
            </button>
            <button
              type="button"
              class="sc-inspect-close"
              data-testid="slime-inspect-close"
              @click="inspectId = null"
            >
              CLOSE ×
            </button>
          </span>
        </header>
        <article
          v-if="showDossier && inspectDossier"
          class="sc-dossier"
          data-testid="slime-card-dossier"
        >
          <p class="sc-dossier-role">{{ inspectDossier.role }}</p>
          <blockquote class="sc-dossier-voice">
            “{{ inspectDossier.voice }}”
          </blockquote>
          <p>{{ inspectDossier.personality }}</p>
          <h3>Wants</h3>
          <p>{{ inspectDossier.wants }}</p>
          <h3>Backstory</h3>
          <p>{{ inspectDossier.backstory }}</p>
          <h3>Quirks</h3>
          <ul>
            <li v-for="quirk in inspectDossier.quirks" :key="quirk">
              {{ quirk }}
            </li>
          </ul>
        </article>
        <template v-else>
          <SlimeCityCardEvolutions
            class="sc-inspect-evolutions"
            :card-id="inspectCard.id"
          />
        </template>
        <footer
          v-if="lab.view === 'cards' && collectionPane === 'deck'"
          class="sc-inspect-foot"
        >
          <button
            type="button"
            class="sc-inspect-action"
            data-testid="slime-inspect-deck-action"
            @click="
              lab.deckFormat === 'alliance'
                ? lab.toggleAllianceCard(inspectCard.id)
                : lab.toggleSoloCard(inspectCard.id)
            "
          >
            {{ inspectInDeck ? 'REMOVE FROM DECK' : 'ADD TO DECK' }}
          </button>
          <p aria-live="polite">{{ lab.deckMessage }}</p>
        </footer>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import '~/assets/css/slime-city-gutter-glam.css'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useNavStore } from '@/stores/navStore'
import { CARDS, type Card, type TeamId } from '~/utils/slimeCity/prototypes'
import { factionPower } from '~/utils/slimeCity/factionPowers'
import { CLASH_MAX_LEVEL } from '~/utils/slimeCity/clash'
import { clashCardFlavor } from '~/utils/slimeCity/clashEvolutions'
import { slimeCityDossier } from '~/utils/slimeCity/dossiers'
import { ALLIANCE_DECK_SIZE } from '~/utils/slimeCity/alliance'
import { STREETS } from '~/utils/slimeCity/city'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useUserStore } from '~/stores/userStore'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import { slimeMusicFor } from '~/utils/slimeCity/sound'
import { slimeArtId } from '~/utils/slimeCity/artManifest'
import { SLIME_CITY_ACHIEVEMENT_FALLBACKS } from '~/utils/slimeCity/achievementArt'
import { slimeBoardReadyCount } from '~/utils/slimeCity/progression'
import { useSlimeCityArtStore } from '~/stores/slimeCityArt'
import { useSlimeCityTutorialStore } from '~/stores/slimeCityTutorial'
import { useSlimeCityPvpStore } from '~/stores/slimeCityPvp'
import { useGameExperienceStore } from '~/stores/gameExperienceStore'
import { SLIME_CITY_EXPERIENCE } from '~/utils/gameExperience/games/slimeCity'

const lab = useSlimeCityStore()
const userStore = useUserStore()
const experience = useGameExperienceStore()

function openScrapbook(): void {
  lab.showCampaign()
  lab.endingsOpen = true
}
/**
 * Silas, 2026-12-03 PT: "we should have a full tutorial for new users". It
 * offers itself on the title screen of a first visit, once the saved story
 * has loaded and can say whether this player has already seen it.
 */
const coach = useSlimeCityTutorialStore()
const tutorialReady = computed(
  () =>
    lab.view === 'home' && (lab.storyLoaded || !!lab.storyError) && !coach.done,
)
watch(tutorialReady, (ready) => {
  if (ready) coach.offerIfNew()
})
onMounted(() => {
  coach.hydrate()
  lab.hydrateVsGames()
  if (tutorialReady.value) coach.offerIfNew()
})
const pvp = useSlimeCityPvpStore()
function backToHumanMatches() {
  const id = pvp.deckEditorId
  const key = 'saved:' + id
  if (id && lab.matchDeckOptions.some((option) => option.id === key))
    pvp.matchDeckKey = key
  pvp.deckEditorId = null
  lab.showVs('games')
}
watch(
  () => pvp.tally,
  (tally) => lab.notePvpGames(tally.win + tally.loss + tally.draw),
  { immediate: true },
)
onUnmounted(() => coach.close())
const boardNow = ref(new Date())
let boardClock: ReturnType<typeof setInterval> | undefined
const slimeBoardReady = computed(
  () =>
    (lab.progressLoaded
      ? slimeBoardReadyCount(
          lab.progress,
          boardNow.value,
          lab.unlockMode === 'trickle',
        )
      : 0) + lab.towerStarterReadyCount,
)
onMounted(() => {
  boardClock = setInterval(() => (boardNow.value = new Date()), 30_000)
})
onUnmounted(() => clearInterval(boardClock))
/**
 * Silas, 2026-11-11 PT, on an iPhone: in battle mode "there should be at most
 * one row of a header". Narrow fights hide the wallet chip and keep
 * navigation in a single docked row.
 */
const narrowScreen = ref(false)
let narrowQuery: MediaQueryList | null = null
function syncNarrow(): void {
  narrowScreen.value = !!narrowQuery?.matches
}
/** The header keeps Slime City's theme even while the bar is dropped. */
const navStore = useNavStore()
let themeId = 0
onMounted(() => {
  lab.hydrateReducedMotion()
  lab.hydrateClashSpeed()
  lab.hydrateLargeText()
  lab.hydrateHighContrast()
  themeId = navStore.registerConsoleTheme('slime-city')
  narrowQuery = window.matchMedia('(max-width: 600px)')
  syncNarrow()
  narrowQuery.addEventListener('change', syncNarrow)
})
onUnmounted(() => {
  narrowQuery?.removeEventListener('change', syncNarrow)
  navStore.releasePageBar(themeId)
  sound.detach()
})
/** Silas, 2026-11-14 PT: music on the menus and in the fight, effects in play, and a way to turn it off. */
const sound = useSlimeCitySoundStore()
onMounted(() => sound.attach())
watch(
  () => slimeMusicFor(lab.view, sound.tense),
  (music) => sound.setScene(music),
  { immediate: true },
)
watch(
  () => lab.view,
  () => sound.cue('nav'),
)
function openPackShop(): void {
  lab.boardTab = 'packs'
  lab.showRewards()
}
const art = useSlimeCityArtStore()

const hereName = computed(
  () => lab.districts.find((d) => d.id === lab.city.location)?.name ?? 'here',
)
const streetLines = computed(() =>
  STREETS.map(([a, b, name]) => {
    const from = lab.districts.find((d) => d.id === a)!
    const to = lab.districts.find((d) => d.id === b)!
    return {
      name,
      x1: from.x,
      y1: from.y,
      x2: to.x,
      y2: to.y,
      open: a === lab.city.location || b === lab.city.location,
      witnessed: !!lab.city.streetChoices[name],
      planned: lab.routeSteps.some((step) => step.street === name),
    }
  }),
)
function statusLabel(status: string): string {
  return (
    {
      here: 'you are here',
      cleared: 'champion beaten',
      locked: 'gate closed',
      reachable: 'one street away',
      far: 'no direct street',
    }[status] ?? status
  )
}
function pinSymbol(status: string): string {
  return (
    { here: '●', cleared: '✓', locked: '✕', reachable: '◆', far: '◇' }[
      status
    ] ?? '◆'
  )
}
function teamName(id: string): string {
  return lab.teams.find((t) => t.id === id)?.name ?? id
}
/**
 * Silas, 2026-11-10 PT: "clash, city, and campaign ... can be condensed to
 * Solo (story) and Campaign (Alliance). then tower as a separate mode, and
 * then collection" and "Practice can also go in the tab and be what is
 * currently clash". A Clash fight lights the tab of the mode that launched it.
 */
const activeMode = computed(() => {
  const view = lab.view
  if (view === 'clash') {
    const kind = lab.clashLaunch.kind
    if (kind === 'campaign' || kind === 'rival' || kind === 'contract')
      return 'journey'
    if (kind === 'tower') return 'tower'
    return 'vs'
  }
  if (view === 'campaign' || view === 'city') return 'journey'
  if (view === 'tower') return 'tower'
  if (view === 'cards') return 'collection'
  return view
})
/**
 * One-row mode tabs. Tabs that wrap past the first line are clipped, made inert
 * and listed under MORE, which clicks the real tab so every handler stays in
 * one place, including the title-screen link.
 */
const tabRow = ref<HTMLElement | null>(null)
const moreWrap = ref<HTMLElement | null>(null)
const moreOpen = ref(false)
type OverflowTab = {
  key: string
  label: string
  active: boolean
  el: HTMLElement
}
const overflowTabs = shallowRef<OverflowTab[]>([])
const moreShown = computed(() => overflowTabs.value.length > 0)
const moreHasActive = computed(() =>
  overflowTabs.value.some((tab) => tab.active),
)
function measureTabs(): void {
  const row = tabRow.value
  const more = moreWrap.value
  if (!row || !more) return
  const tabs = Array.from(row.children) as HTMLElement[]
  const overflows = (tab: HTMLElement) =>
    tab.offsetTop > (tabs[0]?.offsetTop ?? 0) + 4 ||
    tab.getBoundingClientRect().right > row.getBoundingClientRect().right
  more.style.display = 'none'
  if (tabs.some(overflows)) more.style.display = ''
  else moreOpen.value = false
  const hidden: OverflowTab[] = []
  for (const tab of tabs) {
    const over = overflows(tab)
    tab.inert = over
    tab.toggleAttribute('data-overflow', over)
    if (over)
      hidden.push({
        key: tab.dataset.testid ?? tab.textContent ?? '',
        label: (tab.textContent ?? '').replace(/\s+/g, ' ').trim(),
        active: tab.classList.contains('active'),
        el: tab,
      })
  }
  overflowTabs.value = hidden
}
let tabObserver: ResizeObserver | null = null
watch(
  tabRow,
  (row) => {
    tabObserver?.disconnect()
    if (!row || typeof ResizeObserver === 'undefined') return
    tabObserver = new ResizeObserver(() => measureTabs())
    tabObserver.observe(row)
    if (row.parentElement) tabObserver.observe(row.parentElement)
    measureTabs()
  },
  { flush: 'post' },
)
watch(
  () => [
    lab.view,
    activeMode.value,
    lab.journeyOpen,
    slimeBoardReady.value,
    userStore.isLoggedIn,
    userStore.isAdmin,
  ],
  () => {
    moreOpen.value = false
    void nextTick(measureTabs)
  },
)
function closeMore(refocus = false): void {
  moreOpen.value = false
  if (refocus)
    moreWrap.value?.querySelector<HTMLElement>('.sc-more-toggle')?.focus()
}
function pickOverflow(tab: HTMLElement): void {
  closeMore()
  tab.click()
}
function goTitleScreen(): void {
  closeMore()
  if (lab.view !== 'home') {
    coach.close()
    lab.view = 'home'
  }
  if (route.query.vs !== undefined) {
    const query = { ...route.query }
    delete query.vs
    void router.replace({ path: route.path, query, hash: route.hash })
  }
}
function closeMoreOutside(event: PointerEvent): void {
  if (moreOpen.value && !moreWrap.value?.contains(event.target as Node))
    closeMore()
}
onMounted(() => document.addEventListener('pointerdown', closeMoreOutside))
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeMoreOutside)
  tabObserver?.disconnect()
})
/** Phones fold the starter decks behind their label. */
const classicOpen = ref({ 'faction-classic': false })
const classicDeckGroups = computed(() => [
  {
    id: 'faction-classic' as const,
    title: 'STARTER DECKS',
    decks: lab.starterDecks,
  },
])
const savedDeckBanner = computed(() => {
  const decks = lab.library.map((deck) => ({
    general: deck.general,
    ally: deck.ally,
  }))
  return decks.length
    ? decks.slice(0, 4)
    : [{ general: lab.activeTeam, ally: null }]
})
function setClassicOpen(id: keyof typeof classicOpen.value, event: Event) {
  classicOpen.value[id] = (event.currentTarget as HTMLDetailsElement).open
}
/** The library deck in the builder, if one is chosen. */
const libraryEntry = computed(
  () => lab.library.find((deck) => deck.id === lab.libraryId) ?? null,
)
const collectionPane = computed({
  get: () => lab.collectionPane,
  set: (pane: 'deck' | 'gallery' | 'achievements') =>
    (lab.collectionPane = pane),
})
const activeDeckName = computed(() => {
  if (libraryEntry.value) return libraryEntry.value.name
  const lead = lab.team.name.split(' ')[0]!
  if (lab.activeStarterId) return lead + ' starter'
  return lab.deckFormat === 'solo'
    ? lead + ' deck'
    : lead + ' + ' + teamName(lab.currentAlliance.ally).split(' ')[0]
})
/** The deck in the builder, whichever factions it holds. */
const deckCards = computed(() =>
  lab.deckFormat === 'alliance' ? lab.currentAlliance.cards : lab.currentSolo,
)
const deckProblemList = computed(() =>
  lab.deckFormat === 'alliance'
    ? lab.currentAllianceProblems
    : lab.currentSoloProblems,
)
/** Deleting a library deck takes two taps. */
const deleteArmed = ref<string | null>(null)
function confirmDelete(id: string): void {
  if (deleteArmed.value === id) {
    lab.deleteLibraryDeck(id)
    deleteArmed.value = null
  } else deleteArmed.value = id
}
const generalPower = computed(() => factionPower(lab.activeTeam))
/** Collection cards show their Clash face at the chosen evolution level. */
const evolutionLevel = ref(1)
/**
 * Silas, 2026-12-03 PT: "Collections view should default to just showing the
 * chosen faction, it's intimidating for new users". Both screens open on the
 * chosen faction's own cards; the faction dropdown (2026-12-07) reaches the
 * rest. A null pick follows the default.
 */
type CardFilter = 'all' | 'mercenary' | TeamId
const binderPick = ref<CardFilter | null>(null)
const deckPick = ref<CardFilter | null>(null)
const inspectId = ref<string | null>(null)
const inspectCard = computed(() =>
  inspectId.value
    ? (CARDS.find((card) => card.id === inspectId.value) ?? null)
    : null,
)
const showDossier = ref(false)
const inspectDossier = computed(() =>
  inspectCard.value ? slimeCityDossier(inspectCard.value.id) : undefined,
)
watch(inspectId, () => {
  showDossier.value = false
})
const inspectInDeck = computed(() =>
  inspectCard.value
    ? lab.deckFormat === 'alliance'
      ? lab.currentAlliance.cards.includes(inspectCard.value.id)
      : lab.currentSolo.includes(inspectCard.value.id)
    : false,
)
/**
 * Silas, 2026-11-11 PT: "I'm seeing too many cards. I am an admin, but I
 * should be treated to the same limited layout to earn." The grid shows the
 * cards you own (and anything already in the deck); locked cards stay out
 * of sight unless you choose to look.
 */
const showLocked = ref(false)
const inCurrentDeck = (card: Card): boolean =>
  lab.deckFormat === 'alliance'
    ? lab.currentAlliance.cards.includes(card.id)
    : lab.currentSolo.includes(card.id)
/**
 * The binder shows any crew, the deck's general by default. VIEW THEIR CARDS
 * on an unlock reveal points it at the new crew.
 */
const binderFilter = computed<CardFilter>(
  () => binderPick.value ?? lab.binderTeam ?? lab.activeTeam,
)
/** The deck builder lists only what the deck can hold. */
const deckFilterOptions = computed(() => [
  {
    value: lab.activeTeam as CardFilter,
    label: teamName(lab.activeTeam) + ' · GENERAL',
  },
  ...(lab.deckFormat === 'alliance' && lab.currentAlliance.ally
    ? [
        {
          value: lab.currentAlliance.ally as CardFilter,
          label: teamName(lab.currentAlliance.ally) + ' · ALLY',
        },
      ]
    : []),
  { value: 'mercenary' as CardFilter, label: 'MERCENARIES' },
  { value: 'all' as CardFilter, label: 'ALL ELIGIBLE' },
])
const deckFilter = computed<CardFilter>(() =>
  deckFilterOptions.value.some((option) => option.value === deckPick.value)
    ? deckPick.value!
    : lab.activeTeam,
)
/** A crew the binder is showing, other than the player's own. */
const binderFilterTeam = computed(() =>
  binderFilter.value === lab.activeTeam
    ? null
    : (lab.teams.find((team) => team.id === binderFilter.value) ?? null),
)
const binderFilterOptions = computed(() => [
  ...lab.teams.map((team) => ({
    value: team.id as CardFilter,
    label:
      team.name +
      (team.id === lab.activeTeam
        ? ' · MY FACTION'
        : lab.factionLocked(team.id)
          ? ' · 🔒'
          : ''),
  })),
  { value: 'mercenary' as CardFilter, label: 'MERCENARIES' },
  { value: 'all' as CardFilter, label: 'ALL CARDS' },
])
const filterOptions = binderFilterOptions
/** Build a Deck's four switches: all, faction (general), crew (ally), merc. */
const deckSwitches = computed(() => {
  const ally =
    lab.deckFormat === 'alliance' ? (lab.currentAlliance.ally ?? null) : null
  return [
    {
      id: 'all',
      label: 'ALL',
      value: 'all' as CardFilter,
      title: 'Every card this deck can hold',
    },
    {
      id: 'faction',
      label: 'FACTION',
      value: lab.activeTeam as CardFilter,
      title: 'General: ' + teamName(lab.activeTeam),
    },
    {
      id: 'crew',
      label: 'CREW',
      value: ally as CardFilter | null,
      title: ally
        ? 'Second faction: ' + teamName(ally)
        : 'No second faction chosen',
    },
    {
      id: 'mercenary',
      label: 'MERCENARY',
      value: 'mercenary' as CardFilter,
      title: 'Mercenaries: any crew can hire them',
    },
  ]
})
const activeFilter = computed<CardFilter>(() =>
  collectionPane.value === 'gallery' ? binderFilter.value : deckFilter.value,
)
function pickFilter(value: CardFilter): void {
  if (collectionPane.value === 'gallery') {
    binderPick.value = value
    lab.binderTeam = null
  } else deckPick.value = value
}
watch(
  () => lab.binderTeam,
  (team) => {
    if (team) binderPick.value = null
  },
)
watch(
  () => lab.activeTeam,
  () => {
    lab.binderTeam = null
  },
)
/** A card of a crew you have not unlocked says how many wins it needs. */
function ribbonOf(card: Card): string {
  if (lab.isCardOwned(card.id)) return 'OWNED'
  if (card.team !== 'mercenary' && lab.factionLocked(card.team))
    return '🔒 WIN ' + lab.factionWinsToGo(card.team)
  return 'LOCKED'
}
const byFilter = (card: Card): boolean =>
  activeFilter.value === 'all' || card.team === activeFilter.value
const filterCards = (cards: Card[]): Card[] =>
  cards.filter(
    (card) =>
      byFilter(card) &&
      (showLocked.value || lab.isCardUnlocked(card.id) || inCurrentDeck(card)),
  )
const galleryCards = computed(() =>
  CARDS.filter(
    (card) => byFilter(card) && (showLocked.value || lab.isCardOwned(card.id)),
  ),
)
const lockedCount = computed(() =>
  collectionPane.value === 'gallery'
    ? CARDS.filter((card) => byFilter(card) && !lab.isCardOwned(card.id)).length
    : (lab.deckFormat === 'alliance'
        ? lab.allianceCards
        : lab.soloCards
      ).filter(
        (card) =>
          byFilter(card) &&
          !lab.isCardUnlocked(card.id) &&
          !inCurrentDeck(card),
      ).length,
)
const filteredAllianceCards = computed(() => filterCards(lab.allianceCards))
const filteredSoloCards = computed(() => filterCards(lab.soloCards))
function allianceState(card: Card): 'deck' | 'open' | 'locked' {
  if (lab.currentAlliance.cards.includes(card.id)) return 'deck'
  return lab.isCardUnlocked(card.id) ? 'open' : 'locked'
}
function allianceLabel(card: Card): string {
  const state = allianceState(card)
  if (state === 'deck')
    return card.team === lab.currentAlliance.general
      ? 'IN DECK · GENERAL'
      : card.team === 'mercenary'
        ? 'IN DECK · MERC'
        : 'IN DECK'
  return state === 'open' ? '+ ADD' : 'LOCKED'
}
function soloState(card: Card): 'deck' | 'open' | 'locked' {
  if (lab.currentSolo.includes(card.id)) return 'deck'
  return lab.isCardUnlocked(card.id) ? 'open' : 'locked'
}
function soloLabel(card: Card): string {
  const state = soloState(card)
  if (state === 'deck')
    return card.team === 'mercenary' ? 'IN DECK · MERC' : 'IN DECK'
  return state === 'open' ? '+ ADD' : 'LOCKED'
}
const MAP_EVENT_CAPTIONS = {
  aftermath: ['CHAMPIONSHIP AFTERMATH', 'SETTLE THE AFTERMATH'],
  crisis: ['CITYWIDE CRISIS', 'ANSWER THE CRISIS'],
  street: ['STREET STORY', 'PLAY THE STREET STORY'],
  finale: ['GRAND PIT · CITY FINALE', 'ENTER THE GRAND PIT'],
  epilogue: ['THE END', 'SEE THE ENDING'],
} as const
const mapCaption = computed(() => {
  const event = lab.cityEvent
  if (event) {
    const [overline, cta] = MAP_EVENT_CAPTIONS[event]
    const story =
      lab.aftermathEvent ??
      lab.crisisEvent ??
      lab.streetEvent ??
      lab.finaleEvent ??
      lab.finaleResult
    return {
      overline: overline + ' · ' + hereName.value,
      title: story?.title ?? '',
      cta,
    }
  }
  return {
    overline: statusLabel(lab.districtStatus(lab.districtId)),
    title: lab.district.name,
    cta: lab.storyHere ? 'FOLLOW THE STORY' : 'ENTER DISTRICT',
  }
})
const routeLabel = computed(() =>
  [
    hereName.value,
    ...lab.routeSteps.map(
      ({ to }) => lab.districts.find((d) => d.id === to)?.name ?? to,
    ),
  ].join(' › '),
)
onMounted(() => lab.hydrateProgression())
/** The two-player board links back here with ?vs=1. */
const route = useRoute()
const router = useRouter()
let releasePageHome: (() => void) | undefined
onMounted(() => {
  releasePageHome = navStore.registerPageHome(
    route.path,
    'Slime City home',
    goTitleScreen,
  )
  if (route.query.vs) lab.showVs()
})
onBeforeUnmount(() => releasePageHome?.())
watch(
  () => route.query.vs,
  (target) => {
    if (target === 'games' && lab.view !== 'vs') lab.showVs()
  },
)
onUnmounted(() => {
  lab.dispose()
  art.clear()
})
</script>

<style scoped>
.slime-lab {
  position: relative;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: #f7f2e8;
  background: #090d16;
  font-family: system-ui, sans-serif;
  container-type: size;
}
.sc-shell {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: radial-gradient(
    ellipse at 65% 0%,
    #29314c 0%,
    #101724 48%,
    #0a0e16 80%
  );
}
.sc-header {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0 0.25rem 0 0.5rem;
  color: #eef2f8;
}
.sc-overline {
  display: block;
  color: #a6aac0;
  font-size: 0.61rem;
  letter-spacing: 0.2em;
  font-weight: 850;
  text-transform: uppercase;
}
.sc-brand {
  flex: none;
}
.sc-brand .sc-wordmark {
  margin: 0;
  font-size: clamp(1.1rem, 2vw, 1.6rem);
  font-weight: 1000;
  line-height: 1;
  letter-spacing: -0.065em;
  font-style: italic;
  white-space: nowrap;
  text-shadow: 0 0 25px #f35c5944;
}
.sc-brand .sc-wordmark span {
  color: #c3ff55;
}
.sc-nav {
  --sc-tab-h: 2rem;
  flex: 1 1 0%;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
}
/* One row (Silas, 2026-12-07 PT: "one row, dropdown menu if needed for
   space"). Never scroll (Silas, 2026-11-02 and 2026-11-10): a tab that wraps
   past the first line is clipped here, made inert, and listed under MORE. */
.sc-tabs {
  flex: 0 1 auto;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  height: calc(var(--sc-tab-h) + 0.4rem);
  overflow: hidden;
  padding: 0.2rem;
  border: 1px solid #4d5567;
  border-radius: 0.6rem;
  background: #0e1420;
}
.sc-tabs > [data-overflow] {
  visibility: hidden;
}
.sc-tabs button,
.sc-admin-link,
.sc-more-toggle {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--sc-tab-h);
  white-space: nowrap;
  min-width: 4rem;
  padding: 0 0.75rem;
  border-radius: 0.42rem;
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  color: #afb8c5;
}
.sc-board-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.1em;
  padding: 0.12em 0.35em;
  margin-left: 0.2em;
  border-radius: 999px;
  background: #e90068;
  color: #fff;
  font-weight: 900;
  font-style: normal;
  letter-spacing: 0;
  line-height: 1.2;
  vertical-align: middle;
}
.sc-tabs .sc-legacy-toggle {
  opacity: 0.8;
  border: 1px solid #60727c55;
}
.sc-tabs .sc-legacy-select {
  flex: none;
  appearance: auto;
  min-width: 5.7rem;
  padding: 0.37rem 0.5rem;
  border: 1px solid #566478;
  border-radius: 0.4rem;
  color: #d4dfd8;
  background: #192332;
  font-size: 0.66rem;
  font-weight: 850;
  letter-spacing: 0.065em;
  cursor: pointer;
}
.sc-tabs .sc-legacy-select:focus-visible {
  outline: 2px solid #c5ff59;
}
.sc-collection-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem clamp(0.6rem, 2cqw, 1.2rem);
  background: linear-gradient(180deg, #14102a, #14102a00);
}
.sc-collection-nav button {
  min-height: 2.5rem;
  border: 2px solid #ffffff22;
  border-radius: 0.75rem;
  padding: 0.4rem 1rem;
  background: #00000055;
  color: #d8d2f0;
  font-size: 0.74rem;
  font-weight: 1000;
  letter-spacing: 0.12em;
  transition:
    transform 0.15s,
    background 0.2s;
}
.sc-collection-nav button:hover {
  transform: translateY(-1px);
}
.sc-collection-nav button.active {
  background: #c5ff59;
  border-color: #c5ff59;
  color: #0d211b;
  box-shadow: 0 4px 0 #00000066;
}
.sc-collection-nav span {
  margin-left: auto;
  font-size: 0.65rem;
  color: #a9ddca;
}
.sc-more {
  position: relative;
  flex: none;
}
.sc-more-toggle {
  min-width: 0;
  gap: 0.3em;
  border: 1px solid #4d5567;
  background: #0e1420;
}
.sc-more-toggle[aria-expanded='true'] {
  border-color: #c5ff59;
  color: #c5ff59;
}
.sc-more-menu {
  position: absolute;
  top: calc(100% + 0.35rem);
  right: 0;
  z-index: 60;
  display: grid;
  gap: 0.25rem;
  min-width: 11rem;
  margin: 0;
  padding: 0.4rem;
  list-style: none;
  border: 2px solid #ff299e;
  border-radius: 0.2rem;
  background: #170f1ef7;
  box-shadow:
    3px 3px 0 #0a060d,
    0 0.6rem 1.6rem #000a;
}
.sc-more-menu button {
  width: 100%;
  min-height: 2.2rem;
  padding: 0.3rem 0.6rem;
  border: 1px solid #ff299e44;
  border-radius: 0.15rem;
  background: #241629;
  color: #fff4d9;
  font-size: 0.68rem;
  font-weight: 900;
  font-style: italic;
  letter-spacing: 0.1em;
  text-align: left;
}
.sc-more-menu button.active {
  background: #d5ff22;
  color: #170f1e;
}
.sc-more-menu button:focus-visible,
.sc-more-toggle:focus-visible {
  outline: 2px solid #c5ff59;
  outline-offset: 2px;
}
.sc-tabs button.active,
.sc-more-toggle.active {
  background: #c5ff59;
  color: #142016;
  box-shadow: 0 0 18px #c5ff5944;
}
.sc-hud {
  flex: none;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.65rem;
  letter-spacing: 0.08em;
  color: #afbad1;
  white-space: nowrap;
}
.sc-wallet-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.7rem 0.25rem 0.3rem;
  color: #ffe08a;
  font-size: 0.8rem;
  font-weight: 950;
  background: #2a1a10;
  border: 2px solid #ffd25799;
  border-radius: 999px;
}
.sc-wallet-meat {
  width: 1.5rem;
  height: 1.5rem;
}
.sc-story-reload {
  max-width: 11rem;
  padding: 0.45rem 0.5rem;
  border: 1px solid #f6ad6588;
  border-radius: 0.3rem;
  background: #3f281a;
  color: #ffdab4;
  font-size: 0.59rem;
  font-weight: 800;
  white-space: normal;
  text-align: center;
}
.sc-led {
  height: 0.4rem;
  width: 0.4rem;
  border-radius: 100%;
  background: #adfa6a;
  box-shadow: 0 0 8px #adfa6a;
}
.sc-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
.tone-red {
  --tone: #fe6657;
}
.tone-blue {
  --tone: #6fc8ff;
}
.tone-purple {
  --tone: #d38cff;
}
.tone-green {
  --tone: #c7fa62;
}
.tone-gold {
  --tone: #f7c968;
}
.sc-stage {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  background: #151f2d;
}
.sc-city .sc-district-paint {
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0.82;
}
.sc-city .sc-district-paint :deep(img) {
  object-position: center center;
}
.sc-city .sc-skyline {
  opacity: 0.32;
}
.sc-city {
  flex: 1;
  min-height: 0;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background:
    radial-gradient(circle at 73% 12%, #ee5c9366, transparent 34%),
    linear-gradient(175deg, #3d2960 2%, #28304b 37%, #102e36 72%, #06171c 100%);
}
.sc-moon {
  position: absolute;
  right: 17%;
  top: 9%;
  width: 9rem;
  height: 9rem;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #feee9e, #d796b5 65%, #ff5381);
  box-shadow: 0 0 5rem #dc43917a;
  opacity: 0.8;
}
.sc-skyline {
  position: absolute;
  inset: 0;
  clip-path: polygon(
    0 48%,
    7% 48%,
    7% 23%,
    13% 23%,
    13% 41%,
    20% 41%,
    20% 14%,
    27% 14%,
    27% 36%,
    35% 36%,
    35% 29%,
    42% 29%,
    42% 39%,
    52% 39%,
    52% 10%,
    59% 10%,
    59% 34%,
    64% 34%,
    64% 21%,
    71% 21%,
    71% 45%,
    77% 45%,
    77% 18%,
    84% 18%,
    84% 40%,
    91% 40%,
    91% 31%,
    100% 31%,
    100% 100%,
    0 100%
  );
}
.sc-skyline-back {
  top: 8%;
  background:
    repeating-linear-gradient(90deg, transparent 0 12px, #e2d88618 13px 16px),
    linear-gradient(#533a60, #182635);
  filter: drop-shadow(0 -7px 10px #fc658560);
}
.sc-skyline-front {
  top: 31%;
  background:
    repeating-linear-gradient(
      90deg,
      #182d33 0 7px,
      #668075 8px 9px,
      #16242f 12px 20px
    ),
    linear-gradient(#192534, #0b1820);
  opacity: 0.96;
  transform: scaleX(-1);
}
.sc-road {
  position: absolute;
  inset: 50% -30% -45%;
  transform: perspective(250px) rotateX(57deg);
  border: 18px solid #d7fa7b66;
  background: repeating-linear-gradient(
    90deg,
    #172834 0 16%,
    #24333b 16% 17%,
    #182a35 18% 32%
  );
  box-shadow: 0 0 36px #c4ff5740;
}
.sc-city-overline {
  position: absolute;
  left: 1.7rem;
  top: 1.3rem;
  color: #e1fc9c;
  font-size: 0.75rem;
  letter-spacing: 0.25em;
  font-weight: 950;
  text-shadow: 0 2px 15px #090a10;
}
.sc-district {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  transform: translate(-50%, -50%);
  gap: 0.2rem;
  color: #fff;
}
.sc-district-pin {
  display: grid;
  place-items: center;
  height: 2.2rem;
  width: 2.2rem;
  border: 2px solid #edfcba;
  border-radius: 0.4rem;
  background: #1a2923e8;
  box-shadow:
    0 0 0 5px #c4ff3522,
    0 0 19px #c4ff3577;
  color: #c5ff69;
  transform: rotate(45deg);
  font-size: 1rem;
}
.sc-district-label {
  max-width: 8rem;
  text-align: center;
  padding: 0.2rem 0.38rem;
  background: #09111fda;
  border-radius: 0.2rem;
  border: 1px solid #a9b3b944;
  font-size: 0.61rem;
  font-weight: 900;
  letter-spacing: 0.07em;
  text-shadow: 0 2px 3px #000;
}
.sc-district:hover .sc-district-pin,
.sc-district.picked .sc-district-pin {
  background: #d5ff62;
  color: #1c2b27;
  box-shadow: 0 0 25px #d5ff62;
}
/* The map is its own full-stage screen: nodes sit in a field above the
   one-line HUD, so no district ever hides under the caption. */
.sc-map-field {
  position: absolute;
  z-index: 2;
  inset: 3.6rem 2.5rem 7.5rem;
}
.sc-map-hud {
  position: absolute;
  z-index: 3;
  left: 50%;
  bottom: clamp(0.6rem, 2.5cqh, 1.4rem);
  transform: translateX(-50%);
  width: min(calc(100% - 1.2rem), 50rem);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0.8rem 0.75rem 1.2rem;
  border: 1px solid #d5f9a566;
  border-radius: 0.9rem;
  background: #0a1520e6;
  box-shadow: 0 14px 44px #000b;
  backdrop-filter: blur(8px);
}
.sc-map-caption {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
}
.sc-map-caption .sc-overline {
  color: #e1fc9c;
  font-size: 0.68rem;
}
.sc-map-caption strong {
  overflow: hidden;
  font-size: clamp(1.25rem, 3.2cqw, 2.1rem);
  font-weight: 1000;
  font-style: italic;
  line-height: 1;
  letter-spacing: -0.035em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}
.sc-map-caption small {
  overflow: hidden;
  color: #ffe9b0;
  font-size: 0.78rem;
  font-weight: 750;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sc-map-actions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.sc-map-cta {
  min-height: 3.25rem;
  padding: 0.8rem 1.4rem;
  border: 2px solid #c8f960;
  border-radius: 0.6rem;
  background: #c8f960;
  color: #142016;
  font-size: clamp(0.82rem, 1.3cqw, 1.02rem);
  font-weight: 1000;
  letter-spacing: 0.1em;
  box-shadow: 0 0 28px #c5ff5955;
}
.sc-map-cta:hover,
.sc-map-cta:focus-visible {
  box-shadow: 0 0 38px #c5ff59aa;
  outline: none;
}
.sc-map-cta.sc-quiet {
  background: transparent;
  color: #e7f9bc;
  box-shadow: none;
}
.sc-streets {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.sc-streets line {
  stroke: #9fb4c055;
  stroke-width: 0.5;
  stroke-dasharray: 1.4 1;
  vector-effect: non-scaling-stroke;
}
.sc-streets line.open {
  stroke: #d5ff62;
  stroke-width: 2.5;
  stroke-dasharray: none;
}
.sc-district.mission .sc-district-pin {
  outline: 3px solid #f9bcff;
  outline-offset: 6px;
}
.sc-district.is-here .sc-district-pin {
  background: #ffd34d;
  color: #2a1c05;
}
.sc-district.is-cleared .sc-district-pin {
  border-color: #7dffb0;
  color: #7dffb0;
}
.sc-district.is-locked .sc-district-pin {
  opacity: 0.55;
  border-style: dashed;
}
.sc-streets line.witnessed {
  stroke: #e6a7ff;
  stroke-width: 2.5;
  stroke-dasharray: none;
}
.sc-streets line.planned {
  stroke: #ffdc83;
  stroke-width: 3.5;
  stroke-dasharray: none;
}
.sc-city-nav {
  position: absolute;
  z-index: 3;
  top: 0.9rem;
  right: 0.9rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.4rem;
  max-width: 60%;
}
.sc-city-nav button {
  min-height: 2.5rem;
  padding: 0.45rem 0.8rem;
  border: 1px solid #b5ca8c99;
  border-radius: 0.5rem;
  background: #0b1219d9;
  color: #e7f9bc;
  font-size: 0.7rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  backdrop-filter: blur(6px);
}
.sc-city-nav button:hover,
.sc-city-nav button:focus-visible {
  border-color: #d5ff62;
  outline: none;
}
.sc-gate {
  color: #ffb27a;
  font-size: 0.8rem;
  font-weight: 750;
}
.sc-collection {
  overflow: clip;
  gap: 0.4rem;
  padding: 0.5rem 0.6rem 0;
  background:
    radial-gradient(ellipse at 50% -10%, #413e63, transparent 60%),
    radial-gradient(ellipse at 50% 120%, #1c3a3a, transparent 55%), #0f1622;
}
.sc-collection-title {
  flex: none;
  padding: 0 0.35rem;
}
.sc-collection-title summary {
  cursor: pointer;
  list-style: none;
}
.sc-collection-title summary::-webkit-details-marker {
  display: none;
}
.sc-collection-title summary .sc-overline {
  display: inline-block;
  font-size: 0.56rem;
}
.sc-collection-title summary .sc-overline::before {
  content: '▸ ';
  color: #c5ff59;
}
.sc-collection-title[open] summary .sc-overline::before {
  content: '▾ ';
}
.sc-collection-title p {
  font-size: 0.74rem;
  line-height: 1.4;
  margin: 0.25rem 0 0;
  color: #cbd1df;
  max-width: 56rem;
}
/*
  Silas, 2026-11-10 PT (tablet): "The header is massive and doesn't scroll."
  Everything under the YOUR CARDS row scrolls as one region: the deck panel
  and dossier scroll away, the evolution/filter toolbar sticks to the top.
*/
.sc-collection-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.sc-locked-toggle {
  opacity: 0.85;
}
/*
  Silas, 2026-11-11 PT: "that layout above the gallery is cluttered and extra
  ... prebuilt decks, one for each faction solo and a smattering of matchups
  ... It should have pictures for each faction, not just svg icons. Art
  forward. But economical." One deck shelf, two picture rows, one slim bar.
*/
.sc-shelf {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: start;
  gap: 0.45rem;
  flex: none;
  min-width: 0;
}
.sc-shelf-group {
  display: flex;
  align-items: stretch;
  gap: 0.55rem;
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding: 0.25rem 0.25rem 0.45rem;
  scroll-snap-type: x proximity;
}
.sc-shelf-label,
.sc-builder-pick {
  position: relative;
  align-self: stretch;
  padding-top: 1.1rem;
}
.sc-builder-label {
  position: absolute;
  top: 0;
  left: 0.15rem;
  flex: none;
  font-size: 0.65rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  color: #a6c7bc;
}
.sc-shelf-label {
  align-self: center;
  max-width: 7rem;
  white-space: normal;
  text-align: left;
}
.sc-shelf-deck {
  display: grid;
  grid-template-rows: 4.5rem auto auto;
  align-content: start;
  flex: 0 0 clamp(9.5rem, 17cqw, 13rem);
  min-width: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid #4d5567;
  border-radius: 0.6rem;
  background: #0e1420;
  color: #eef2f8;
  cursor: pointer;
  scroll-snap-align: start;
  text-align: left;
}
.sc-shelf-deck.chosen {
  border-color: #c5ff59;
  box-shadow: 0 0 0 1px #c5ff59;
}
.sc-shelf-deck.is-new {
  border-style: dashed;
  color: #c5ff59;
  background: #122428;
}
.sc-shelf-deck.is-new strong {
  display: grid;
  place-items: center;
  font-size: 2.5rem;
  background: #1b3436;
}
.sc-shelf-deck b {
  padding: 0.3rem 0.55rem 0.1rem;
  font-size: 0.78rem;
  font-weight: 900;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
.sc-shelf-deck small {
  padding: 0.15rem 0.55rem 0.45rem;
  font-size: 0.58rem;
  font-weight: 900;
  color: #c5ff59;
}
.sc-shelf-art {
  display: flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  background: #0e1420;
}
.sc-shelf-art :deep(.slime-art) {
  position: relative;
  flex: 1 1 0;
  width: 0;
  min-width: 0;
  height: 100%;
  margin: 0;
  overflow: hidden;
  border-radius: 0;
}
.sc-shelf-art :deep(.is-ally) {
  border-left: 2px solid #c5ff59;
}
.sc-shelf-art :deep(img),
.sc-face :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 35%;
}
.sc-builder {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 1rem;
  padding: 0.5rem 0.6rem;
  border: 1px solid #4d6a5f;
  border-radius: 0.8rem;
  background: #0f1a1fd9;
}
.sc-builder-pick {
  display: flex;
  align-items: center;
  gap: 0.3rem;
}
.sc-face {
  flex: none;
  width: 2.9rem;
  height: 2.9rem;
  padding: 0;
  overflow: hidden;
  border: 2px solid #3d4f55;
  border-radius: 0.55rem;
  background: #16262b;
  color: #eef2f8;
  cursor: pointer;
  opacity: 0.72;
  transition:
    opacity 0.15s,
    transform 0.15s,
    border-color 0.15s;
}
.sc-face :deep(.slime-art) {
  width: 100%;
  height: 100%;
  margin: 0;
}
.sc-face:hover {
  opacity: 1;
}
.sc-face[aria-pressed='true'] {
  opacity: 1;
  border-color: #c5ff59;
  box-shadow: 0 0 12px #c5ff5966;
  transform: translateY(-1px);
}
.sc-face.is-solo {
  width: clamp(3.2rem, 6cqw, 4.4rem);
  height: auto;
  aspect-ratio: 3 / 4;
  align-self: stretch;
  border-radius: 0.9rem;
  border-width: 3px;
  background: repeating-linear-gradient(
    135deg,
    #1d1734 0 0.6rem,
    #241c40 0.6rem 1.2rem
  );
  font-size: 0.72rem;
  font-weight: 1000;
  letter-spacing: 0.12em;
  writing-mode: vertical-rl;
  text-orientation: upright;
}
.sc-builder-bar {
  flex: 1 1 18rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.6rem;
  min-width: 0;
}
.sc-builder-count {
  flex: none;
  font-size: 1.35rem;
  font-weight: 1000;
  font-style: italic;
  line-height: 1;
  color: #ffd6a1;
}
.sc-builder-count.full {
  color: #c5ff59;
}
.sc-builder-count small {
  font-size: 0.55em;
  color: #a6c7bc;
}
.sc-active-deck {
  display: grid;
  gap: 0.15rem;
  min-width: 0;
  padding: 0.25rem 0.5rem;
  border: 1px solid #c5ff59;
  border-radius: 0.45rem;
  background: #16281c;
}
.sc-active-deck > small {
  color: #c5ff59;
  font-size: 0.6rem;
  font-weight: 900;
  letter-spacing: 0.08em;
}
.sc-builder-bar .sc-library-name {
  width: clamp(9rem, 22cqw, 17rem);
  border-color: #c5ff59;
}
.sc-builder-name {
  font-size: 0.8rem;
  font-weight: 900;
  letter-spacing: 0.04em;
}
.sc-builder-powers {
  display: flex;
  gap: 0.3rem;
}
.sc-power-chip {
  padding: 0.2rem 0.45rem;
  border: 1px solid #ffd76a77;
  border-radius: 0.45rem;
  color: #ffe9a8;
  font-size: 0.6rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.sc-builder-note {
  flex: 1 1 10rem;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.66rem;
  color: #b9cfc7;
}
.sc-builder-note.problem {
  color: #ffb4bd;
}
.sc-builder-actions {
  display: flex;
  gap: 0.3rem;
  margin-left: auto;
}
.sc-builder-actions button {
  padding: 0.4rem 0.7rem;
  border: 1px solid #586e68;
  border-radius: 0.5rem;
  background: #24383b;
  font-size: 0.66rem;
  font-weight: 900;
  letter-spacing: 0.08em;
}
.sc-builder-actions button.armed {
  border-color: #ff6f7a;
  background: #4b1f26;
  color: #ffd6dc;
}
.sc-builder-actions button.go {
  border-color: #c5ff59;
  background: #c5ff59;
  color: #12200c;
}
.sc-shelf-section {
  min-width: 0;
  border: 1px solid #4d5567;
  border-radius: 0.5rem;
  background: #0e1420;
}
.sc-shelf-section > summary.sc-shelf-label {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  isolation: isolate;
  overflow: hidden;
  min-height: 3.1rem;
  max-width: none;
  padding: 0.6rem 0.8rem;
  border-radius: 0.45rem;
  cursor: pointer;
  list-style: none;
}
.sc-shelf-banner-art {
  position: absolute;
  inset: 0;
  z-index: -2;
  display: flex;
}
.sc-shelf-banner-pair {
  display: flex;
  flex: 1 1 0;
  min-width: 0;
}
.sc-shelf-banner-pair + .sc-shelf-banner-pair {
  border-left: 2px solid #0e1420;
}
.sc-shelf-banner-pair :deep(.slime-art) {
  flex: 1 1 0;
  width: 0;
  min-width: 0;
}
.sc-shelf-banner-pair :deep(img) {
  object-position: center 35%;
}
.sc-shelf-section > summary::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(0deg, #050b14e8, #050b1430 62%, transparent);
}
.sc-shelf-banner-title {
  display: grid;
  gap: 0.15rem;
  min-width: 0;
  color: #fff;
  text-shadow: 0 1px 4px #000;
}
.sc-shelf-banner-title b {
  font-size: 0.9rem;
  line-height: 1.1;
}
.sc-shelf-banner-title small {
  color: #d7ff89;
  font-size: 0.6rem;
}
.sc-shelf-section > summary::-webkit-details-marker {
  display: none;
}
.sc-shelf-section > summary::after {
  content: '▸';
  display: grid;
  place-items: center;
  flex: none;
  width: 1.8rem;
  height: 1.8rem;
  border-radius: 0.35rem;
  background: #0b1719e6;
  color: #c5ff59;
  font-size: 1.1rem;
}
.sc-shelf-section[open] > summary::after {
  content: '▾';
}
.sc-shelf-section > summary:focus-visible {
  outline: 2px solid #c5ff59;
  outline-offset: -2px;
}
@container (max-width: 600px) {
  .sc-shelf-section > summary.sc-shelf-label {
    padding: 0.35rem;
    align-items: center;
  }
  .sc-shelf-banner-title b {
    font-size: 0.65rem;
  }
  .sc-shelf-section > summary::after {
    width: 1rem;
    height: 1.2rem;
  }
  .sc-shelf-deck {
    flex-basis: 9.5rem;
  }
  .sc-face {
    width: 2.5rem;
    height: 2.5rem;
  }
  .sc-builder {
    gap: 0.35rem;
  }
  .sc-builder-label {
    flex-basis: 100%;
  }
  .sc-builder-pick {
    flex-wrap: wrap;
  }
}
.sc-solo-back {
  border-color: #c5ff59 !important;
  color: #e9ffd0;
}
.sc-library-name {
  width: 100%;
  min-width: 0;
  padding: 0.3rem 0.45rem;
  border: 1px solid #586e68;
  border-radius: 0.4rem;
  background: #070b12;
  color: #f7f2e8;
  font-size: 0.8rem;
  font-weight: 800;
}
.sc-achievements {
  display: grid;
  gap: 0.75rem;
  max-width: 44rem;
  margin: 0 auto;
  padding: 0.75rem 0.25rem 1.5rem;
}
.sc-achievements-note {
  color: #a6aac0;
  font-size: 0.75rem;
}
.sc-collection-tools {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 0.75rem;
  padding: 0.35rem 0.35rem;
  border-radius: 0.6rem;
  background: #0f1622f2;
  backdrop-filter: blur(6px);
}
.sc-collection-tools .sc-card-filters {
  flex: 1 1 auto;
  min-width: 0;
  justify-content: flex-end;
  margin: 0;
}
.sc-collection-grid {
  isolation: isolate;
  flex: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.25rem), 1fr));
  gap: 0.9rem 0.75rem;
  align-content: start;
  align-items: start;
  margin: 0;
  padding: 0.5rem 0.35rem 1.25rem;
  list-style: none;
}
@container (min-width: 1100px) {
  .sc-collection-grid {
    grid-template-columns: repeat(auto-fill, minmax(12.5rem, 1fr));
    gap: 1.1rem 0.9rem;
  }
}
.sc-collect {
  position: relative;
  min-width: 0;
  transition:
    transform 0.18s cubic-bezier(0.2, 0.9, 0.25, 1.2),
    filter 0.18s,
    opacity 0.18s;
}
.sc-collect.is-deck {
  filter: drop-shadow(0 0 6px #c5ff5966);
}
.sc-collect:hover,
.sc-collect:focus-within {
  z-index: 1;
  transform: translateY(-3px);
  filter: drop-shadow(0 0 10px #c5ff5973);
}
.sc-collect.is-locked .scc {
  filter: saturate(0.3) brightness(0.78);
}
.sc-collection-grid.swapping .sc-collect:not(.is-eligible, .is-selected) {
  opacity: 0.45;
}
.sc-collect.is-eligible {
  filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 10px #6fe7ff);
}
.sc-collect.is-selected {
  transform: translateY(-4px) scale(1.02);
  filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 14px #f8ffad);
}
.sc-collect-ribbon {
  padding: 0.28em 0.6em;
  border-radius: 0.3em;
  background: #0b1019e6;
  border: 1px solid #ffffff3a;
  color: #dfe7f2;
  font-size: max(0.5rem, 3.6cqw);
  font-weight: 950;
  letter-spacing: 0.12em;
  white-space: nowrap;
  box-shadow: 0 2px 6px #000a;
}
.is-deck .sc-collect-ribbon {
  background: #c5ff59;
  border-color: #efffc4;
  color: #142016;
}
.is-owned .sc-collect-ribbon {
  border-color: #6fc8ff99;
  color: #bfe6ff;
}
.is-starter .sc-collect-ribbon {
  color: #f6dfa7;
}
.is-selected .sc-collect-ribbon {
  background: #f8ffad;
  color: #2a2410;
}
.is-eligible .sc-collect-ribbon {
  background: #6fe7ff;
  border-color: #dff9ff;
  color: #06222b;
}
.sc-clash-tile {
  --rules-open: 1;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 100%;
  border-radius: 0.9rem;
  container-type: inline-size;
}
.sc-clash-tile :deep(.ccf) {
  position: relative;
  inset: auto;
  display: flex;
  flex-direction: column;
  width: 100%;
  aspect-ratio: 2 / 3;
  min-height: min-content;
  border-radius: inherit;
}
.sc-clash-tile :deep(.ccf-head) {
  position: relative;
  inset: auto;
  flex: none;
  margin: 3.5cqw;
}
.sc-clash-tile :deep(.ccf-top) {
  flex-wrap: wrap;
}
.sc-clash-tile :deep(.ccf-badge) {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
}
.sc-clash-tile :deep(.ccf-rules) {
  position: relative;
  inset: auto;
  flex: none;
  margin-top: auto;
  font-size: 0.9rem;
}
.sc-clash-tile :deep(.ccf-text) {
  font-size: max(0.75rem, 6.4cqw);
  overflow-wrap: anywhere;
}
.sc-clash-tile .sc-collect-ribbon {
  position: relative;
  text-align: center;
  white-space: normal;
  z-index: 2;
}
/*
  The ribbon is a one-tap add / take-out below the card face, never over its
  combat stats. The tile sits above the inspect button and lets every tap
  but the ribbon's fall through to it.
*/
.sc-collect .sc-clash-tile {
  z-index: 4;
  pointer-events: none;
}
/*
  Silas, 2026-12-07 PT: "What we do need is a big plus sign icon for add or a
  minus sign to remove it from the deck. Simple and easy." One round button
  under the card: lime plus to add, hot pink minus to take out.
*/
.sc-clash-tile .sc-collect-quick {
  position: relative;
  z-index: 4;
  align-self: center;
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  margin-top: 0.2rem;
  padding: 0;
  border: 3px solid #efffc4;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #e6ff9c, #9bd62f 70%);
  color: #142016;
  box-shadow:
    0 4px 0 #3d5a12,
    0 6px 14px #000a;
  pointer-events: auto;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    box-shadow 0.12s ease;
}
.sc-clash-tile .sc-collect-quick svg {
  width: 62%;
  height: 62%;
  fill: none;
  stroke: currentColor;
  stroke-width: 3.6;
  stroke-linecap: round;
}
.sc-clash-tile .sc-collect-quick.is-remove {
  border-color: #ffd2ef;
  background: radial-gradient(circle at 35% 30%, #ffa3dc, #e0359f 70%);
  color: #2a0420;
  box-shadow:
    0 4px 0 #6d0d4f,
    0 6px 14px #000a;
}
.sc-clash-tile .sc-collect-quick:hover {
  transform: translateY(-2px);
}
.sc-clash-tile .sc-collect-quick:active {
  transform: translateY(3px);
  box-shadow:
    0 1px 0 #3d5a12,
    0 2px 6px #000a;
}
.sc-clash-tile .sc-collect-quick:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}
.sc-evolution {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
}
.sc-evolution span {
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  color: #c9e3dc;
}
.sc-evolution button {
  padding: 0.25rem 0.6rem;
  border: 1px solid #ffffff33;
  border-radius: 999px;
  background: #0b1a1fcc;
  color: inherit;
  font-size: 0.66rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  cursor: pointer;
}
.sc-evolution button[aria-pressed='true'] {
  border-color: #ffd76a;
  background: #ffd76a26;
  color: #ffe9a8;
}
/*
  Silas, 2026-11-24 PT: flavor "should only be in collection view." Each
  collection tile carries its card's flavor line as a caption, at a size
  that reads, instead of printing it on the card where it would be tiny.
*/
.sc-collect-flavor {
  margin: 0.35rem 0.15rem 0;
  font-size: 0.72rem;
  font-style: italic;
  line-height: 1.3;
  color: #a9c4ba;
}
.sc-collect-pick {
  position: absolute;
  inset: 0;
  z-index: 3;
  width: 100%;
  border: 0;
  border-radius: 0.9rem;
  background: transparent;
  cursor: pointer;
}
.sc-collect-pick:focus-visible {
  outline: 3px solid #c5ff59;
  outline-offset: 3px;
}
.sc-art-summary {
  color: #c8f2a1 !important;
  font-size: 0.65rem !important;
  letter-spacing: 0.04em;
}
/*
  ALL FIVE VIEW TABS, ALWAYS. Silas, 2026-11-02: "worried that the city arena
  story cards section is not showing everything." It wasn't -- the docked bar
  (often ~600px wide beside the site icons) squeezed the tabs, so in that
  middle band they tighten instead. The header no longer carries a crew picker
  (Silas, 2026-11-11 PT: "that top selector is often redundant and sometimes
  confusing"); Journey, Practice and Collection each pick their own crew.
*/
@container (min-width: 601px) and (max-width: 960px) {
  .sc-tabs button,
  .sc-admin-link,
  .sc-more-toggle {
    min-width: 0;
    padding: 0 0.6rem;
    letter-spacing: 0.08em;
  }
}
@container (max-width: 600px) {
  .sc-header {
    padding: 0.2rem 0.25rem 0.2rem 0.6rem;
    gap: 0.4rem;
  }
  .sc-hud {
    display: none;
  }
  .sc-nav {
    --sc-tab-h: 1.85rem;
    flex: 1 1 auto;
  }
  .sc-tabs {
    flex: 1 1 auto;
  }
  .sc-tabs button,
  .sc-admin-link,
  .sc-more-toggle {
    padding: 0 0.45rem;
    min-width: 0;
    font-size: 0.6rem;
    letter-spacing: 0.06em;
  }
  .sc-map-field {
    inset: 3.4rem 1.4rem 9.6rem;
  }
  .sc-map-hud {
    flex-direction: column;
    align-items: stretch;
    gap: 0.55rem;
    padding: 0.65rem;
  }
  .sc-map-actions .sc-map-cta {
    flex: 1 1 auto;
    min-height: 2.9rem;
    padding: 0.65rem 0.8rem;
  }
  .sc-map-actions .sc-gate {
    flex: 1 1 100%;
  }
  .sc-city-nav {
    top: 0.5rem;
    right: 0.5rem;
    left: 0.5rem;
    max-width: none;
  }
  .sc-city-nav button {
    min-height: 2.2rem;
    padding: 0.35rem 0.55rem;
    font-size: 0.6rem;
  }
  .sc-district-pin {
    height: 1.7rem;
    width: 1.7rem;
    font-size: 0.75rem;
  }
  .sc-district-label {
    font-size: 0.55rem;
    max-width: 5.5rem;
  }
  .sc-city-overline {
    display: none;
  }
}
@container (max-width: 680px) {
  .sc-brand {
    display: none;
  }
}

@container (max-width: 420px) {
  .sc-header {
    padding-left: 0.25rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sc-district-pin {
    box-shadow: none;
  }
}
.sc-deck-pips.is-twenty {
  grid-template-columns: repeat(10, 0.42rem);
}
.sc-power-line b {
  display: block;
  color: #ffd76a;
  letter-spacing: 0.04em;
}
.sc-ally-picker button {
  min-width: 2.2rem;
}
.sc-deck-workbench {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.7rem;
  padding: 0.35rem 0.4rem 0.35rem 0.55rem;
  border: 1px solid color-mix(in srgb, var(--tone) 40%, #4d5567);
  border-radius: 0.6rem;
  background:
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--tone) 18%, transparent),
      transparent 40%
    ),
    #0e1420e6;
  box-shadow:
    inset 0 -1px 0 color-mix(in srgb, var(--tone) 55%, transparent),
    0 6px 18px #0007;
}
.sc-deck-meter {
  flex: none;
  display: grid;
  justify-items: center;
  gap: 0.2rem;
}
.sc-deck-meter strong {
  color: #fff;
  font-size: 1.15rem;
  font-weight: 1000;
  line-height: 1;
}
.sc-deck-meter strong small {
  color: #a6aac0;
  font-size: 0.62rem;
}
.sc-deck-pips {
  display: grid;
  grid-template-columns: repeat(5, 0.42rem);
  gap: 2px;
}
.sc-deck-pips i {
  height: 0.28rem;
  border-radius: 1px;
  background: #ffffff1f;
}
.sc-deck-pips i.on {
  background: var(--tone);
  box-shadow: 0 0 4px var(--tone);
}
.sc-deck-status {
  flex: 1 1 16rem;
  min-width: 0;
}
.sc-deck-status .sc-overline {
  font-size: 0.54rem;
  letter-spacing: 0.16em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sc-deck-workbench p {
  margin: 0.1rem 0 0;
  color: #e4edf3;
  font-size: 0.74rem;
  line-height: 1.3;
}
.sc-deck-workbench small {
  display: block;
  color: #ffb9b9;
  font-size: 0.64rem;
}
/* The actions wrap under the status instead of squeezing it into a sliver
   (Silas, 2026-11-09 PT, on the Alliance armory at tablet width). */
.sc-deck-actions {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.35rem;
}
.sc-deck-actions button {
  padding: 0.45rem 0.65rem;
  border: 1px solid #b8d6bd66;
  border-radius: 0.4rem;
  background: #1b2a2c;
  color: #e9f6ee;
  font-size: 0.64rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sc-deck-actions button[data-testid='slime-deck-practice'] {
  border-color: #c5ff59;
  background: #c5ff59;
  color: #142016;
  box-shadow: 0 0 14px #c5ff5944;
}
.sc-deck-actions button:disabled {
  opacity: 0.5;
}
/* Card unlocks: ALL CARDS (default) or TRICKLE, one segmented switch. */
.sc-unlocks {
  display: flex;
  border: 1px solid #b8d6bd66;
  border-radius: 0.4rem;
  overflow: hidden;
}
.sc-deck-actions .sc-unlocks button {
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #b8d6bd;
}
.sc-deck-actions .sc-unlocks button[aria-pressed='true'] {
  background: #e9f6ee;
  color: #142016;
}
@container (max-width: 600px) {
  .sc-deck-workbench {
    flex-wrap: wrap;
    gap: 0.35rem 0.55rem;
  }
  .sc-deck-status {
    flex-basis: calc(100% - 4rem);
  }
  .sc-deck-actions {
    flex: 1 1 100%;
    flex-wrap: wrap;
  }
  .sc-deck-actions button {
    flex: 1;
  }
  /* The unlock switch takes its own row on phones. */
  .sc-deck-actions .sc-unlocks {
    flex: 1 1 100%;
  }
  .sc-deck-status .sc-overline {
    white-space: normal;
  }
}

.sc-card-filters {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.35rem 0.65rem;
}
.sc-faction-filter {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  max-width: 100%;
  padding: 0.2rem 0.3rem 0.2rem 0.25rem;
  border: 1px solid #c5ff5999;
  border-radius: 0.7rem;
  background: #142932;
  color: #f1f8f1;
}
.sc-faction-filter-art {
  flex: none;
  width: 2rem;
  height: 2rem;
  overflow: hidden;
  border-radius: 0.45rem;
}
.sc-faction-filter select {
  min-width: 0;
  max-width: 100%;
  min-height: 2.25rem;
  padding: 0 1.6rem 0 0.2rem;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  appearance: none;
  cursor: pointer;
}
.sc-faction-filter select option {
  background: #142932;
  color: #f1f8f1;
}
.sc-faction-filter select:focus-visible {
  outline: none;
}
.sc-faction-filter:focus-within {
  border-color: #c5ff59;
  box-shadow: 0 0 0 2px #c5ff5966;
}
.sc-faction-filter-caret {
  position: absolute;
  right: 0.6rem;
  color: #c5ff59;
  pointer-events: none;
}
.sc-card-filters button {
  flex: 0 0 auto;
  padding: 0.4rem 0.8rem;
  border: 1px solid #a2d4be88;
  border-radius: 0.6rem;
  background: #142932;
  color: #f1f8f1;
  font-size: 0.75rem;
  font-weight: 900;
}
.sc-card-filters button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.sc-card-filters button[aria-pressed='true'] {
  background: #c5ff59;
  color: #122416;
}
/*
  Silas, 2026-11-11 PT (iPad): "Layout issues with the card display." The
  portrait was a 2:3 box as wide as its column, taller than the panel, so the
  panel scrolled and the card's top was cut off, and its rules were printed a
  second time beside it. Now every evolution shows as a whole card, sized to
  the room the backdrop has (a size container), with no duplicate text.
*/
.sc-inspect-backdrop {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: #020910e8;
  padding: 1rem;
  container-type: size;
}
.sc-inspect-panel {
  width: min(100%, 60rem);
  max-height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  padding: 1rem;
  border: 1px solid #98c9ac;
  border-radius: 1.2rem;
  background: #10202b;
  overflow: hidden;
  box-shadow: 0 0 3rem #000b;
}
.sc-inspect-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.8rem;
}
.sc-inspect-head small {
  font-size: 0.7rem;
  font-weight: 900;
  color: #bcff61;
  letter-spacing: 0.08em;
}
.sc-inspect-head h2 {
  margin: 0.1rem 0 0;
  font-size: clamp(1.3rem, 4cqw, 2.2rem);
  line-height: 1.1;
  font-weight: 950;
}
.sc-inspect-tools {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.4rem;
}
.sc-dossier {
  flex: 1 1 auto;
  min-height: 0;
  max-width: 44rem;
  overflow-y: auto;
  padding-right: 0.4rem;
  font-size: 0.9rem;
  line-height: 1.5;
  color: #dcebe4;
}
.sc-dossier p {
  margin: 0 0 0.7rem;
}
.sc-dossier h3 {
  margin: 0.9rem 0 0.3rem;
  font-size: 0.7rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #bcff61;
}
.sc-dossier ul {
  margin: 0;
  padding-left: 1.1rem;
  list-style: disc;
}
.sc-dossier li {
  margin-bottom: 0.35rem;
}
.sc-dossier-role {
  font-weight: 800;
  color: #f1f8f1;
}
.sc-dossier-voice {
  margin: 0 0 0.8rem;
  padding: 0.6rem 0.8rem;
  border-left: 3px solid #c5ff59;
  border-radius: 0.4rem;
  background: #142932;
  font-style: italic;
  color: #f1f8f1;
}
.sc-inspect-evolutions {
  --evo-w: calc(min(60rem, 100cqw) - 2rem);
  --evo-h: calc(100cqh - 11rem);
  --evo-max: 17rem;
  --evo-min: 9.5rem;
}
.sc-inspect-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.9rem;
}
.sc-inspect-foot p {
  flex: 1 1 12rem;
  margin: 0;
  font-size: 0.8rem;
  color: #c9dbd4;
}
.sc-inspect-close,
.sc-inspect-action {
  flex: none;
  padding: 0.7rem 0.9rem;
  border: 1px solid #a2d4be88;
  border-radius: 0.6rem;
  background: #142932;
  color: #f1f8f1;
  font-size: 0.75rem;
  font-weight: 900;
}
.sc-inspect-action {
  flex: 1 1 14rem;
  border-color: #c5ff59;
  background: #c5ff59;
  color: #122416;
}
@container (max-width: 580px) {
  .sc-inspect-panel {
    padding: 0.6rem;
    gap: 0.6rem;
  }
}

.sc-binder-empty {
  display: grid;
  justify-items: center;
  gap: 0.6rem;
  margin: 2rem auto;
  max-width: 28rem;
  padding: 1.25rem;
  border: 1px solid #ffffff22;
  border-radius: 1rem;
  text-align: center;
}
.sc-binder-empty p {
  margin: 0;
  opacity: 0.85;
}
</style>

<style>
.sc-reduce-motion *,
.sc-reduce-motion *::before,
.sc-reduce-motion *::after {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
  scroll-behavior: auto !important;
}
/* LARGE TEXT: the console sizes its type in rem, so scale the whole shell.
   zoom keeps the shell's percentage height, so it still fits the viewport and
   the inner panes scroll as they already do. */
.sc-large-text {
  zoom: 1.15;
}
/* HIGH CONTRAST: pure black backdrop, muted body copy lifted to white, and
   solid outlines on every control. Text inside buttons keeps its own colour
   because several buttons sit on bright accent fills. No filter is used, so
   fixed overlays and painted art are untouched. */
.sc-high-contrast {
  background: #000 !important;
}
.sc-high-contrast
  :where(p, small, li, dd, dt, legend, label, figcaption, caption, th, td):not(
    button *
  ) {
  color: #fff !important;
}
.sc-high-contrast button,
.sc-high-contrast select,
.sc-high-contrast input {
  outline: 2px solid #fff;
  outline-offset: 1px;
}
.sc-high-contrast :focus-visible {
  outline: 3px solid #ffd76a !important;
  outline-offset: 2px;
}
</style>
