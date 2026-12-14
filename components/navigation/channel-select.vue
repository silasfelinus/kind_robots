<!-- /components/navigation/channel-select.vue -->
<template>
  <div
    ref="dropdownRoot"
    class="dropdown"
    :class="unifiedMobile ? 'w-full min-w-0' : ''"
  >
    <button
      tabindex="0"
      type="button"
      class="flex h-full min-h-10 w-full min-w-0 items-center gap-2 overflow-hidden px-2 transition-all xl:gap-2.5 xl:px-3"
      :class="
        seamless
          ? 'rounded-xl hover:bg-base-200'
          : 'h-10 rounded-xl border border-base-300 bg-base-100 shadow-sm hover:-translate-y-0.5 hover:shadow-md sm:h-11 sm:min-h-11 xl:h-14 xl:min-h-14'
      "
      :title="`Navigate workspace — ${currentPageTitle}`"
      :aria-label="`Navigate workspace — ${currentPageTitle}`"
      aria-haspopup="menu"
      @click="openChannelMenu"
      @focus="scheduleChannelMenuViewportUpdate"
    >
      <span v-if="titleArt" class="flex h-full min-w-0 flex-1 items-center">
        <img
          :src="titleArt"
          :alt="currentPageTitle"
          class="header-title-art h-full max-h-12 w-auto max-w-full object-contain object-left"
          data-testid="header-title-art"
        />
      </span>
      <span
        v-else
        class="kr-icon-8 flex shrink-0 items-center justify-center rounded-lg border border-base-300/70 bg-base-200 sm:h-9 sm:w-9 xl:h-10 xl:w-10"
      >
        <Icon
          :name="activeTab?.icon || activeChannel.icon"
          class="kr-icon-4 shrink-0 xl:h-5 xl:w-5"
        />
      </span>

      <span
        v-if="!titleArt"
        class="flex min-w-0 flex-1 flex-col justify-center leading-tight"
      >
        <span class="kr-text-black-sm truncate sm:text-base xl:text-lg">
          {{ currentPageTitle }}
        </span>
        <span
          v-if="currentPageSubtitle"
          class="truncate text-[0.65rem] text-base-content/75 xl:text-xs"
        >
          {{ currentPageSubtitle }}
        </span>
      </span>

      <Icon
        name="kind-icon:chevron-down"
        class="h-3.5 w-3.5 shrink-0 text-base-content/50 xl:h-4 xl:w-4"
      />
    </button>

    <div
      tabindex="0"
      class="dropdown-content z-110 mt-2 kr-anchor-panes"
      @focusin="scheduleChannelMenuViewportUpdate"
      @keydown.esc="closeDropdown"
    >
      <!--
        PHONE: one flat, grouped list. Nested hover/flyout navigation is useful
        when there is pointer room, but on a phone it turns a simple destination
        change into a tiny chevron hunt. This menu lists each channel heading
        followed by its navigable tabs, using the same ChannelTabList rows as
        the desktop picker. Its width deliberately leaves four rem of viewport
        slack because this control starts to the right of the optional Back
        button; that keeps the menu inside the screen instead of hanging off the
        left or right edge.
      -->
      <div
        v-if="unifiedMobile"
        ref="channelMenu"
        class="left-0 w-[min(20rem,calc(100vw-4rem))] max-w-[calc(100vw-4rem)] overflow-x-hidden kr-anchor-scroll kr-panel-flat p-2 shadow-2xl"
        :style="{
          maxHeight: `${channelMenuMaxHeight}px`,
          scrollbarGutter: 'stable',
        }"
      >
        <section
          class="mb-2 rounded-xl border border-primary/25 bg-primary/10 p-2"
          aria-label="Current page"
        >
          <p
            class="kr-text-eyebrow text-[0.65rem] tracking-widest text-primary"
          >
            Now visiting
          </p>
          <p class="kr-text-black-base truncate">{{ currentPageTitle }}</p>
          <p
            v-if="currentPageSubtitle"
            class="line-clamp-2 text-xs text-base-content/65"
          >
            {{ currentPageSubtitle }}
          </p>
          <nav
            v-if="siblingTabs.length"
            class="mt-2 flex flex-wrap gap-1"
            aria-label="Pages in this section"
            data-testid="channel-sibling-tabs"
          >
            <button
              v-for="tab in siblingTabs"
              :key="tab.key"
              type="button"
              class="btn btn-xs max-w-full rounded-lg"
              :class="
                tab.tabKey === activeTab?.tabKey
                  ? 'btn-primary'
                  : 'btn-ghost border border-base-300/70'
              "
              :aria-current="
                tab.tabKey === activeTab?.tabKey ? 'page' : undefined
              "
              @click="selectTab(activeChannel, tab)"
            >
              <Icon :name="tab.icon" class="h-3.5 w-3.5 shrink-0" />
              <span class="truncate">{{ tab.label }}</span>
            </button>
          </nav>
        </section>
        <section
          v-for="channel in visibleChannels"
          :key="channel.channelKey"
          class="min-w-0 border-b border-base-300/60 py-1 last:border-b-0"
        >
          <div class="flex min-w-0 items-center gap-2 px-2 pb-1 pt-2">
            <Icon
              :name="channel.icon"
              class="h-3.5 w-3.5 shrink-0 text-primary/70"
            />
            <p
              class="kr-text-eyebrow min-w-0 truncate text-[0.65rem] tracking-[0.16em] text-base-content/50"
            >
              {{ channel.label }}
            </p>
          </div>
          <MaturityToggle
            v-if="channel.channelKey === 'admin' && showMatureAdminOptIn"
            variant="resource"
            label="Mature previews are off"
            hidden-text="Enable mature content to open private adult previews in Admin."
            visible-text="Mature previews are visible."
          />

          <ChannelTabList
            :channel="channel"
            :active-channel-key="activeChannel.channelKey"
            :active-tab-key="
              channel.channelKey === activeChannel.channelKey
                ? activeTab?.tabKey || ''
                : ''
            "
            :columns="1"
            :reset-subtabs-token="mobileSubtabsResetToken"
            @select="selectTab(channel, $event)"
          />
        </section>
      </div>

      <!--
        THE LAUNCHER. Silas, 2026-11-02: "If I click nav, I want the most image
        friendly great shot appropriate for the room ... this is showing me a
        mobile display when i have an xl display. we should be a lot COOLER."

        From tablet up the menu is one art-led panel sized to the room the
        viewport actually has: a rail of channels, each wearing its own art, and
        a stage for the previewed channel -- a spotlight banner of whatever card
        is under the pointer, then every destination as an image card in as
        many columns as the width allows.
      -->
      <div
        v-if="!unifiedMobile"
        ref="channelMenu"
        class="kr-launcher flex overflow-hidden kr-panel-flat shadow-2xl"
        :style="{
          width: `${launcherWidth}px`,
          maxHeight: `${channelMenuMaxHeight}px`,
        }"
      >
        <ul
          class="flex w-44 shrink-0 flex-col gap-1.5 overflow-x-hidden kr-anchor-scroll border-r border-base-300 bg-base-200/40 p-2 lg:w-56 xl:w-64"
          :style="{ maxHeight: `${channelMenuMaxHeight}px` }"
          aria-label="Channels"
        >
          <li
            v-for="channel in visibleChannels"
            :key="channel.channelKey"
            class="channel-menu-item"
          >
            <button
              type="button"
              class="group relative flex min-h-14 w-full items-stretch overflow-hidden rounded-xl border transition-all lg:min-h-16 xl:min-h-[4.5rem]"
              :class="
                previewedChannelKey === channel.channelKey
                  ? 'border-primary shadow-lg ring-2 ring-primary/40'
                  : 'border-base-300 hover:border-primary/50'
              "
              :aria-label="'Browse ' + channel.label + ' destinations'"
              :aria-current="
                previewedChannelKey === channel.channelKey ? 'true' : undefined
              "
              @focus="previewChannel(channel)"
              @click="previewChannel(channel, true)"
            >
              <img
                v-if="imageFor(channel.image, channel)"
                :src="imageFor(channel.image, channel)"
                alt=""
                aria-hidden="true"
                loading="lazy"
                class="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                @error="markBroken(imageFor(channel.image, channel))"
              />
              <span
                class="absolute inset-0 bg-gradient-to-r from-base-100 via-base-100/85 to-base-100/30"
                aria-hidden="true"
              />

              <span
                class="relative flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm xl:h-10 xl:w-10"
                  :class="
                    activeChannel.channelKey === channel.channelKey
                      ? 'border-primary bg-primary text-primary-content'
                      : 'border-base-300/70 bg-base-100/90 text-base-content'
                  "
                >
                  <Icon :name="channel.icon" class="kr-icon-4 shrink-0" />
                </span>

                <span
                  class="flex min-w-0 flex-1 flex-col items-start leading-tight"
                >
                  <span
                    class="kr-text-black-sm max-w-full truncate lg:text-base"
                  >
                    {{ channel.label }}
                  </span>
                  <span
                    class="max-w-full truncate text-xs font-semibold opacity-70"
                  >
                    {{ destinationTab(channel)?.label || channel.title }}
                  </span>
                </span>
              </span>

              <span
                v-if="channel.tabs.length > 1"
                aria-hidden="true"
                class="relative flex w-9 shrink-0 items-center justify-center text-base-content/70 group-hover:text-primary"
              >
                <Icon
                  name="kind-icon:chevron-right"
                  class="kr-icon-4 transition-transform group-hover:translate-x-0.5"
                />
              </span>
            </button>
          </li>
        </ul>

        <div
          v-if="visibleChannels.length"
          ref="channelFlyout"
          class="channel-submenu @container min-w-0 flex-1 flex-nowrap overflow-x-hidden kr-anchor-scroll p-3 xl:p-4"
          :style="{
            maxHeight: `${channelFlyoutMaxHeight}px`,
            scrollbarGutter: 'stable',
          }"
          aria-label="Destinations in every channel"
          @scroll.passive="scheduleScrollSync"
        >
          <section
            class="mb-2 flex min-w-0 items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-3 py-2"
            aria-label="Current page"
          >
            <Icon
              :name="activeTab?.icon || activeChannel.icon"
              class="h-5 w-5 shrink-0 text-primary"
            />
            <div class="min-w-0 flex-1">
              <p
                class="kr-text-eyebrow text-[0.6rem] tracking-widest text-primary"
              >
                Now visiting
              </p>
              <p class="kr-text-black-sm truncate">{{ currentPageTitle }}</p>
              <p
                v-if="currentPageSubtitle"
                class="truncate text-xs text-base-content/70"
              >
                {{ currentPageSubtitle }}
              </p>
            </div>
            <nav
              v-if="siblingTabs.length"
              class="flex shrink-0 flex-wrap justify-end gap-1"
              aria-label="Pages in this section"
              data-testid="channel-sibling-tabs"
            >
              <button
                v-for="tab in siblingTabs"
                :key="tab.key"
                type="button"
                class="btn btn-xs rounded-lg"
                :class="
                  tab.tabKey === activeTab?.tabKey
                    ? 'btn-primary'
                    : 'btn-ghost border border-base-300/70'
                "
                :aria-current="
                  tab.tabKey === activeTab?.tabKey ? 'page' : undefined
                "
                @click="selectTab(activeChannel, tab)"
              >
                <Icon :name="tab.icon" class="h-3.5 w-3.5 shrink-0" />
                {{ tab.label }}
              </button>
            </nav>
          </section>
          <button
            type="button"
            class="group relative mb-3 flex h-28 w-full items-end overflow-hidden rounded-2xl border border-base-300 bg-gradient-to-br from-primary/40 via-secondary/30 to-accent/40 text-left shadow-md lg:h-32 xl:h-40"
            :aria-label="`Open ${spotlight.label}`"
            @click="openSpotlight"
          >
            <img
              v-if="imageOk(spotlight.image)"
              :key="spotlight.image"
              :src="spotlight.image"
              alt=""
              aria-hidden="true"
              class="kr-launcher-spotlight absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              @error="markBroken(spotlight.image)"
            />
            <Icon
              v-else
              :name="spotlight.icon"
              class="absolute right-6 top-1/2 h-20 w-20 -translate-y-1/2 text-base-content/20"
            />
            <span
              class="absolute inset-0 bg-gradient-to-t from-base-100 via-base-100/60 to-transparent"
              aria-hidden="true"
            />
            <span
              class="relative flex w-full min-w-0 items-end gap-3 p-3 xl:p-4"
            >
              <span class="flex min-w-0 flex-1 flex-col leading-tight">
                <span
                  class="kr-text-eyebrow truncate text-[0.65rem] tracking-[0.2em] text-primary"
                >
                  {{ spotlight.eyebrow }}
                </span>
                <span
                  class="kr-text-black-lg truncate text-xl drop-shadow-sm lg:text-2xl xl:text-3xl"
                >
                  {{ spotlight.label }}
                </span>
                <span
                  v-if="spotlight.blurb"
                  class="line-clamp-1 text-sm font-medium text-base-content/75 lg:line-clamp-2"
                >
                  {{ spotlight.blurb }}
                </span>
              </span>
              <span
                class="btn btn-primary btn-sm hidden shrink-0 rounded-xl shadow-md @lg:inline-flex"
              >
                Go
                <Icon name="kind-icon:arrow-right" class="h-3.5 w-3.5" />
              </span>
            </span>
          </button>

          <section
            v-for="block in channelBlocks"
            :key="block.channel.channelKey"
            :data-channel-key="block.channel.channelKey"
            class="mb-4 last:mb-0"
            :aria-label="block.channel.label + ' destinations'"
          >
            <header
              class="sticky -top-3 z-10 -mx-3 mb-2 flex items-center gap-2 border-b border-base-300 bg-base-100/95 px-3 py-2 backdrop-blur xl:-top-4 xl:-mx-4 xl:px-4"
            >
              <Icon
                :name="block.channel.icon"
                class="h-4 w-4 shrink-0 text-primary"
              />
              <span class="kr-text-black-sm truncate lg:text-base">
                {{ block.channel.label }}
              </span>
              <span
                v-if="block.channel.room"
                class="truncate text-xs font-semibold text-base-content/55"
              >
                {{ block.channel.room }}
              </span>
            </header>

            <MaturityToggle
              v-if="
                block.channel.channelKey === 'admin' && showMatureAdminOptIn
              "
              variant="resource"
              class="mb-3"
              label="Mature previews are off"
              hidden-text="Enable mature content to open private adult previews in Admin."
              visible-text="Mature previews are visible."
            />

            <section
              v-for="section in block.sections"
              :key="section.key"
              class="mb-3 last:mb-0"
              :aria-label="section.label || block.channel.label"
            >
              <button
                v-if="section.parent"
                type="button"
                class="group flex w-full min-w-0 items-center gap-3 rounded-2xl border border-base-300 bg-base-200/50 p-2 text-left transition-colors hover:border-primary/50 hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                :aria-expanded="isSectionOpen(block.channel, section)"
                :aria-controls="sectionDomId(block.channel, section)"
                @click="toggleSection(block.channel, section)"
              >
                <span
                  class="relative flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary/25 via-base-200 to-secondary/25"
                >
                  <img
                    v-if="imageFor(section.parent.image, block.channel)"
                    :src="imageFor(section.parent.image, block.channel)"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    class="absolute inset-0 h-full w-full object-cover"
                    @error="
                      markBroken(imageFor(section.parent.image, block.channel))
                    "
                  />
                  <Icon
                    v-else
                    :name="section.parent.icon || block.channel.icon"
                    class="h-6 w-6 text-base-content/40"
                  />
                </span>
                <span class="flex min-w-0 flex-1 flex-col leading-tight">
                  <span class="kr-text-black-sm truncate">
                    {{ section.label }}
                  </span>
                  <span class="truncate text-xs text-base-content/60">
                    {{ section.tabs.length }}
                    {{ section.tabs.length === 1 ? 'page' : 'pages' }}
                  </span>
                </span>
                <span
                  v-if="section.admin"
                  class="kr-text-eyebrow-bold kr-badge-warning-xs"
                >
                  Admin
                </span>
                <Icon
                  name="kind-icon:chevron-right"
                  class="h-4 w-4 shrink-0 text-base-content/60 transition-transform"
                  :class="
                    isSectionOpen(block.channel, section) ? 'rotate-90' : ''
                  "
                />
              </button>
              <p
                v-else-if="section.label"
                class="kr-text-eyebrow mb-1.5 flex items-center gap-2 px-1 text-[0.65rem] tracking-[0.18em] text-base-content/55"
              >
                {{ section.label }}
                <span
                  v-if="section.admin"
                  class="kr-text-eyebrow-bold kr-badge-warning-xs"
                >
                  Admin
                </span>
              </p>

              <div
                v-if="isSectionOpen(block.channel, section)"
                :id="sectionDomId(block.channel, section)"
                class="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2.5 @5xl:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] @5xl:gap-3"
                :class="section.parent ? 'mt-2' : ''"
              >
                <button
                  v-for="(tab, index) in section.tabs"
                  :key="tab.tabKey"
                  type="button"
                  :title="tab.label"
                  class="kr-launcher-card group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-base-100 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl focus-visible:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  :class="
                    isActiveTab(block.channel, tab)
                      ? 'border-secondary ring-2 ring-secondary'
                      : 'border-base-300'
                  "
                  :style="{ animationDelay: `${Math.min(index, 12) * 25}ms` }"
                  :aria-current="
                    isActiveTab(block.channel, tab) ? 'page' : undefined
                  "
                  @mouseenter="spotlightOn(block.channel, tab)"
                  @focus="spotlightOn(block.channel, tab)"
                  @click="selectTab(block.channel, tab)"
                >
                  <span
                    class="relative block aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-primary/25 via-base-200 to-secondary/25"
                  >
                    <Icon
                      :name="tab.icon || block.channel.icon"
                      class="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-base-content/30"
                    />
                    <img
                      v-if="imageFor(tab.image, block.channel)"
                      :src="imageFor(tab.image, block.channel)"
                      :alt="tab.title || tab.label"
                      loading="lazy"
                      class="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      @error="markBroken(imageFor(tab.image, block.channel))"
                    />
                    <span
                      class="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-base-content/50 to-transparent opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                    <span
                      class="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-base-100/85 shadow-sm backdrop-blur"
                      aria-hidden="true"
                    >
                      <Icon
                        :name="tab.icon || block.channel.icon"
                        class="h-4 w-4"
                      />
                    </span>
                    <span
                      v-if="isActiveTab(block.channel, tab)"
                      class="kr-text-eyebrow-bold absolute right-2 top-2 rounded-full bg-secondary px-2 py-0.5 text-[0.6rem] text-secondary-content shadow"
                    >
                      Here
                    </span>
                    <span
                      v-else-if="isAdminOnlyTab(block.channel, tab)"
                      class="kr-text-eyebrow-bold kr-badge-warning-xs absolute right-2 top-2"
                      title="Admin-only page"
                    >
                      Admin
                    </span>
                  </span>

                  <span class="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
                    <span
                      class="kr-text-black-sm line-clamp-2 leading-tight xl:text-base"
                    >
                      {{ tab.label }}
                    </span>
                    <span
                      v-if="tab.summary || tab.description"
                      class="line-clamp-2 text-[0.72rem] font-medium leading-snug text-base-content/65"
                    >
                      {{ tab.summary || tab.description }}
                    </span>
                  </span>
                </button>
              </div>
            </section>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type {
  ResolvedChannel,
  ResolvedTab,
} from '@/stores/helpers/channelContent'
import { useChannelContentStore } from '@/stores/channelContentStore'
import { useUserStore } from '@/stores/userStore'
import { usePageStore } from '@/stores/pageStore'
import { isAdminOnlyTab } from '@/utils/channelTabGroups'
import { tabSharesRoute } from '@/utils/tabNavigation'
import { resolveNavigationArtwork } from '@/utils/navigationArtworkFallback'
import {
  channelAtScroll,
  initiallyExpandedSections,
  isCollapsibleSection,
  launcherSectionId,
  launcherSections,
  type LauncherSection,
} from '@/utils/channelLauncher'

const { seamless, unifiedMobile } = withDefaults(
  defineProps<{
    seamless?: boolean
    unifiedMobile?: boolean
  }>(),
  {
    seamless: false,
    unifiedMobile: false,
  },
)

type LauncherChannelBlock = {
  channel: ResolvedChannel
  sections: LauncherSection[]
}

type Spotlight = {
  eyebrow: string
  label: string
  blurb: string
  image: string
  icon: string
  tab: ResolvedTab | null
}

const VIEWPORT_GUTTER = 12
const LAUNCHER_MIN_WIDTH = 480
const LAUNCHER_MAX_WIDTH = 1760

const route = useRoute()
const router = useRouter()
const pageStore = usePageStore()
const channelContentStore = useChannelContentStore()
const userStore = useUserStore()
const showMatureAdminOptIn = computed(
  () =>
    userStore.isLoggedIn &&
    userStore.isAdmin &&
    !userStore.isMaturityRestricted &&
    !userStore.showMature,
)
const mobileSubtabsResetToken = ref(0)
const dropdownRoot = ref<HTMLElement | null>(null)
const channelMenu = ref<HTMLElement | null>(null)
const channelFlyout = ref<HTMLElement | null>(null)
const channelMenuMaxHeight = ref(320)
const channelFlyoutMaxHeight = ref(320)
const launcherWidth = ref(960)
const previewedChannelKey = ref('')
const spotlightTabKey = ref('')
const spotlightChannelKey = ref('')
const expandedSections = ref<Set<string>>(new Set())
const brokenImages = ref<Set<string>>(new Set())
let scrollSyncFrame = 0

await channelContentStore.initialize()

const visibleChannels = computed(() => channelContentStore.navigationChannels)
const requestedTabKey = computed(() => {
  return typeof route.query.tab === 'string' ? route.query.tab.trim() : ''
})

const fallbackChannel: ResolvedChannel = {
  key: 'home',
  channelKey: 'home',
  dashboardKey: 'user',
  label: 'Home',
  title: 'Home',
  room: 'Kind Robots',
  subtitle: '',
  description: '',
  summary: '',
  narrative: '',
  tooltip: '',
  icon: 'kind-icon:home',
  image: '/images/channels/home/channel.webp',
  route: '/',
  defaultTab: 'dashboard',
  sort: 0,
  requiredRole: '',
  requiredPermission: '',
  loadingMessage: 'Loading Home…',
  refreshLabel: 'Refresh Home',
  dottiTip: '',
  amiTip: '',
  tutorial: null,
  tabs: [],
}

/*
 * Route first, like workspace-header. Only content pages call setPage, so on a
 * dedicated page such as /admin/worlds/zuzu pageStore still describes the last
 * content page visited -- the button read "Home" beside an Admin tab picker
 * and the Admin row was never highlighted.
 */
const routeLocation = computed(
  () =>
    channelContentStore.resolveActiveLocation({ path: route.path }) ??
    (route.path === '/play/slime-city-pvp'
      ? channelContentStore.resolveActiveLocation({ path: '/play/slime-city' })
      : null),
)

const activeChannel = computed<ResolvedChannel>(() => {
  return (
    routeLocation.value?.channel ??
    pageStore.resolvedChannel ??
    visibleChannels.value[0] ??
    fallbackChannel
  )
})

const activeTab = computed<ResolvedTab | null>(() => {
  const channel = activeChannel.value
  const requested = channel.tabs.find(
    (tab) => tab.tabKey === requestedTabKey.value,
  )
  if (requested) return requested

  if (
    pageStore.describesPath(route.path) &&
    pageStore.resolvedTab &&
    pageStore.resolvedTab.channelKey === channel.channelKey
  ) {
    return pageStore.resolvedTab
  }

  const routeTab = routeLocation.value?.tab
  if (routeTab && routeTab.channelKey === channel.channelKey) return routeTab

  const storedTabKey = channelContentStore.getActiveTab(channel.channelKey)

  return (
    channel.tabs.find((tab) => tab.tabKey === storedTabKey) ??
    channel.tabs.find((tab) => tab.tabKey === channel.defaultTab) ??
    channel.tabs[0] ??
    null
  )
})

/*
 * Sibling pages that share the current tab's dashboard (for example Support,
 * Giving, Gift Shop and Cart under the home channel's giftshop dashboard).
 * Several of these are navigation: false, and the home channel is dropped
 * from the picker, so this row under "Now visiting" is how a visitor moves
 * between them without an in-page tab card.
 */
const siblingTabs = computed<ResolvedTab[]>(() => {
  const current = activeTab.value
  if (!current?.dashboardKey || current.parentTabKey) return []

  const siblings = activeChannel.value.tabs
    .filter(
      (tab) =>
        tab.dashboardKey === current.dashboardKey &&
        !tab.parentTabKey &&
        Boolean(tab.route),
    )
    .sort((a, b) => a.sort - b.sort)

  return siblings.length > 1 ? siblings : []
})

const liveHeadline = computed(() => pageStore.headlineFor(route.path))
/** A page's stylized wordmark (frontmatter `titleArt`) stands in for the icon,
 * title and subtitle; a live headline (MONSTRIQUE) still shows as text. */
const titleArt = computed(() =>
  liveHeadline.value ? '' : routeLocation.value?.tab?.titleArt || '',
)
const currentPageTitle = computed(
  () =>
    liveHeadline.value?.title ??
    (pageStore.describesPath(route.path)
      ? pageStore.title ||
        activeTab.value?.title ||
        activeTab.value?.label ||
        activeChannel.value.label
      : activeTab.value?.title ||
        activeTab.value?.label ||
        activeChannel.value.title ||
        activeChannel.value.label),
)
const currentPageSubtitle = computed(
  () =>
    liveHeadline.value?.subtitle ??
    (pageStore.describesPath(route.path)
      ? pageStore.tabMessage ||
        activeTab.value?.subtitle ||
        pageStore.subtitle ||
        activeTab.value?.summary ||
        ''
      : activeTab.value?.subtitle || activeTab.value?.summary || ''),
)

const previewedChannel = computed<ResolvedChannel | null>(() => {
  const channels = visibleChannels.value
  return (
    channels.find(
      (channel) => channel.channelKey === previewedChannelKey.value,
    ) ??
    channels.find(
      (channel) => channel.channelKey === activeChannel.value.channelKey,
    ) ??
    channels[0] ??
    null
  )
})

const channelBlocks = computed<LauncherChannelBlock[]>(() =>
  visibleChannels.value.map((channel) => ({
    channel,
    sections: launcherSections(channel),
  })),
)

const spotlight = computed<Spotlight>(() => {
  const channel =
    visibleChannels.value.find(
      (candidate) => candidate.channelKey === spotlightChannelKey.value,
    ) ??
    previewedChannel.value ??
    fallbackChannel
  const tab =
    channel.tabs.find(
      (candidate) => candidate.tabKey === spotlightTabKey.value,
    ) ?? null

  if (tab) {
    return {
      eyebrow: `${channel.room || channel.label} · ${channel.label}`,
      label: tab.title || tab.label,
      blurb: tab.summary || tab.description || tab.subtitle || '',
      image: imageFor(tab.image, channel),
      icon: tab.icon || channel.icon,
      tab,
    }
  }

  return {
    eyebrow: channel.room || 'Kind Robots',
    label: channel.title || channel.label,
    blurb: channel.summary || channel.description || channel.subtitle || '',
    image: imageFor(channel.image, channel),
    icon: channel.icon,
    tab: null,
  }
})

function destinationTab(channel: ResolvedChannel): ResolvedTab | null {
  const storedTabKey = channelContentStore.getActiveTab(channel.channelKey)

  return (
    channel.tabs.find((tab) => tab.tabKey === storedTabKey) ??
    channel.tabs.find((tab) => tab.tabKey === channel.defaultTab) ??
    channel.tabs[0] ??
    null
  )
}

function isActiveTab(channel: ResolvedChannel, tab: ResolvedTab): boolean {
  return (
    activeChannel.value.channelKey === channel.channelKey &&
    activeTab.value?.tabKey === tab.tabKey
  )
}

function imageOk(src: string | undefined): src is string {
  return !!src && !brokenImages.value.has(src)
}

function imageFor(src: string | undefined, channel: ResolvedChannel): string {
  return resolveNavigationArtwork(
    src,
    channel.image,
    channel.channelKey,
    brokenImages.value,
  )
}

function markBroken(src: string | undefined): void {
  if (!src || brokenImages.value.has(src)) return
  const next = new Set(brokenImages.value)
  next.add(src)
  brokenImages.value = next
}

function spotlightOn(channel: ResolvedChannel, tab: ResolvedTab): void {
  spotlightChannelKey.value = channel.channelKey
  spotlightTabKey.value = tab.tabKey
}

function sectionKey(channel: ResolvedChannel, section: LauncherSection) {
  return launcherSectionId(channel.channelKey, section.key)
}

function sectionDomId(channel: ResolvedChannel, section: LauncherSection) {
  return `launcher-${sectionKey(channel, section).replace(/[^\w-]+/g, '-')}`
}

function isSectionOpen(
  channel: ResolvedChannel,
  section: LauncherSection,
): boolean {
  return (
    !isCollapsibleSection(section) ||
    expandedSections.value.has(sectionKey(channel, section))
  )
}

function toggleSection(
  channel: ResolvedChannel,
  section: LauncherSection,
): void {
  const key = sectionKey(channel, section)
  const next = new Set(expandedSections.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedSections.value = next
}

function channelBlockElement(channelKey: string): HTMLElement | null {
  const flyout = channelFlyout.value
  if (!flyout) return null
  return (
    Array.from(flyout.querySelectorAll<HTMLElement>('[data-channel-key]')).find(
      (element) => element.dataset.channelKey === channelKey,
    ) ?? null
  )
}

function scrollStageTo(channelKey: string, smooth: boolean): void {
  void nextTick(() => {
    const flyout = channelFlyout.value
    const block = channelBlockElement(channelKey)
    if (!flyout) return
    if (!block) {
      scheduleScrollSync()
      return
    }
    const top =
      block.getBoundingClientRect().top -
      flyout.getBoundingClientRect().top +
      flyout.scrollTop
    flyout.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
    if (!smooth) scheduleScrollSync()
  })
}

function previewChannel(channel: ResolvedChannel, smooth = false): void {
  previewedChannelKey.value = channel.channelKey
  spotlightTabKey.value = ''
  spotlightChannelKey.value = ''
  scrollStageTo(channel.channelKey, smooth)
}

function syncPreviewFromScroll(): void {
  scrollSyncFrame = 0
  const flyout = channelFlyout.value
  if (!flyout) return
  const flyoutTop = flyout.getBoundingClientRect().top
  const offsets = Array.from(
    flyout.querySelectorAll<HTMLElement>('[data-channel-key]'),
  ).map((element) => ({
    channelKey: element.dataset.channelKey ?? '',
    top: element.getBoundingClientRect().top - flyoutTop + flyout.scrollTop,
  }))
  const atEnd =
    flyout.scrollTop + flyout.clientHeight >= flyout.scrollHeight - 2
  const current = channelAtScroll(offsets, flyout.scrollTop, atEnd)
  if (current && current !== previewedChannelKey.value) {
    previewedChannelKey.value = current
  }
}

function scheduleScrollSync(): void {
  if (typeof window === 'undefined' || scrollSyncFrame) return
  scrollSyncFrame = window.requestAnimationFrame(syncPreviewFromScroll)
}

function openSpotlight(): void {
  const channel =
    visibleChannels.value.find(
      (candidate) => candidate.channelKey === spotlightChannelKey.value,
    ) ?? previewedChannel.value
  if (!channel) return

  const tab = spotlight.value.tab
  if (tab) {
    selectTab(channel, tab)
    return
  }

  openChannelDestination(channel)
}

function getViewportBottom(): number {
  if (typeof window === 'undefined') return 640

  const viewport = window.visualViewport
  return viewport ? viewport.offsetTop + viewport.height : window.innerHeight
}

function availableViewportHeight(element: HTMLElement): number {
  const elementTop = element.getBoundingClientRect().top
  return Math.max(
    0,
    Math.floor(getViewportBottom() - elementTop - VIEWPORT_GUTTER),
  )
}

function updateLauncherWidth(): void {
  const root = dropdownRoot.value
  if (!root || typeof window === 'undefined') return

  const left = root.getBoundingClientRect().left
  const available = Math.floor(window.innerWidth - left - VIEWPORT_GUTTER)
  const floor = Math.min(
    LAUNCHER_MIN_WIDTH,
    window.innerWidth - VIEWPORT_GUTTER * 2,
  )

  launcherWidth.value = Math.max(floor, Math.min(LAUNCHER_MAX_WIDTH, available))
}

function updateChannelMenuViewport(): void {
  if (!unifiedMobile) updateLauncherWidth()

  const menu = channelMenu.value
  if (!menu) return

  channelMenuMaxHeight.value = availableViewportHeight(menu)
  channelFlyoutMaxHeight.value = channelMenuMaxHeight.value
}

function openChannelMenu(): void {
  if (unifiedMobile) {
    mobileSubtabsResetToken.value += 1
  } else {
    previewedChannelKey.value = activeChannel.value.channelKey
    spotlightTabKey.value = ''
    spotlightChannelKey.value = ''
    expandedSections.value = initiallyExpandedSections(
      activeChannel.value,
      activeTab.value,
    )
    scrollStageTo(activeChannel.value.channelKey, false)
  }

  scheduleChannelMenuViewportUpdate()
}

function scheduleChannelMenuViewportUpdate(): void {
  if (typeof window === 'undefined') return

  void nextTick(() => {
    window.requestAnimationFrame(updateChannelMenuViewport)
  })
}

onMounted(() => {
  window.addEventListener('resize', scheduleChannelMenuViewportUpdate)
  window.visualViewport?.addEventListener(
    'resize',
    scheduleChannelMenuViewportUpdate,
  )
  window.visualViewport?.addEventListener(
    'scroll',
    scheduleChannelMenuViewportUpdate,
  )
})

onBeforeUnmount(() => {
  if (scrollSyncFrame) window.cancelAnimationFrame(scrollSyncFrame)
  window.removeEventListener('resize', scheduleChannelMenuViewportUpdate)
  window.visualViewport?.removeEventListener(
    'resize',
    scheduleChannelMenuViewportUpdate,
  )
  window.visualViewport?.removeEventListener(
    'scroll',
    scheduleChannelMenuViewportUpdate,
  )
})

function navigateToTab(channel: ResolvedChannel, tab: ResolvedTab): void {
  if (!tab.route) return

  if (tabSharesRoute(channel, tab)) {
    if (route.path === tab.route && requestedTabKey.value === tab.tabKey) return

    void router.push({
      path: tab.route,
      query: { tab: tab.tabKey },
    })
    return
  }

  if (route.fullPath !== tab.route) {
    void router.push(tab.route)
  }
}

function openChannelDestination(channel: ResolvedChannel): void {
  const tab = destinationTab(channel)

  if (tab) {
    selectTab(channel, tab)
    return
  }

  if (channel.route && channel.route !== route.path) {
    void router.push(channel.route)
  }

  closeDropdown()
}

function selectTab(channel: ResolvedChannel, tab: ResolvedTab): void {
  channelContentStore.setActiveTab(channel.channelKey, tab.tabKey)
  navigateToTab(channel, tab)
  closeDropdown()
}

function closeDropdown(): void {
  spotlightTabKey.value = ''
  spotlightChannelKey.value = ''
  if (typeof document === 'undefined') return

  const element = document.activeElement as HTMLElement | null
  element?.blur()
}
</script>

<style scoped>
.kr-launcher {
  animation: kr-launcher-in 180ms ease-out both;
  transform-origin: top left;
}

.kr-launcher-card {
  animation: kr-launcher-card-in 260ms ease-out both;
}

.kr-launcher-spotlight {
  animation: kr-launcher-fade 320ms ease-out both;
}

@keyframes kr-launcher-in {
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.985);
  }
}

@keyframes kr-launcher-card-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

@keyframes kr-launcher-fade {
  from {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .kr-launcher,
  .kr-launcher-card,
  .kr-launcher-spotlight {
    animation: none;
  }
}
</style>
