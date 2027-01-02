<!-- /components/navigation/account-hub.vue -->
<!--
  EVERYTHING THAT USED TO BE A HEADER ICON, behind one avatar.

  Silas, 2026-08-10: "Let's move all the icons in that top bar, except the
  tutorial toggle and login-manager, their options inside the login-manager
  (which might need a new name) ... No lost options."

  THE NEW NAME. This was login-switcher.vue, and that name stopped being true
  the moment it absorbed the server picker, the wallet readouts, notifications
  and the app reload — none of which is a login. The store keeps its own name
  (loginStore/useLoginManagerStore) because renaming persisted state is a data
  migration, not a rename.

  THE PANEL IS A LADDER, top to bottom. Silas, 2026-08-11: "the icons like
  server and refresh should be below the user info (selectable pic name and
  role), as well as mana and token counts, then notifications."

    1. who you are      — and a button, because it opens the account menu
    2. tools            — server, reload, card hand, maturity, karma, mana
    3. primary navigation, with other pages collapsed
    4. notifications
    5. maturity detail  — optional expanded preference row

  Tools and wallet were two rows until Silas collapsed them (2026-08-11:
  "karma and mana should be inline with the server and reload icons"), and the
  card-hand switch joined them a message later ("needs no explanation text and
  sho[ul]d be in line between the refresh icon and the mana/karma section").
  One strip of small controls, in his stated order.

  WHY ACCOUNT SWITCHING IS NESTED. The first version put the saved-login list,
  Save, Add and Logout on the panel directly, which meant the signed-in user
  appeared TWICE: once truncated in the header row and again, in full, as the
  ticked row of the switcher. Silas: "we don't need two references to the same
  info ... those items, non-duplicated, should be another nested menu if the
  user clicks the avatar image."

  So the identity row IS the disclosure. The name and role are no longer
  competing with a column of icons for a 20rem panel, which is what truncated
  them ("sila... / ADM..."), and the switcher's copy of the same user is behind
  the click rather than beside it.

  WHAT WAS REMOVED, and why it is not a lost option: the #kr-header-actions
  teleport target. It carried user-manager's own Refresh and Log Out into this
  panel, where they landed next to controls that already do those jobs — Silas,
  looking at it: "a refresh option that has the same icon as our full refresh,
  but I have no idea what it does, and ANOTHER logout button." Both are still
  here, once each: the reload in Tools, logout in the account menu.
-->
<template>
  <div
    ref="menuRef"
    class="account-hub static flex min-w-0 justify-center sm:relative"
    @keydown.esc="handleEscape"
  >
    <div class="relative">
      <button
        ref="triggerRef"
        type="button"
        class="account-hub-avatar btn btn-ghost relative shrink-0 overflow-hidden rounded-full border border-base-300 bg-base-100 p-0"
        :class="store.isOpen ? 'ring-2 ring-primary' : ''"
        :title="hubLabel"
        :aria-label="hubLabel"
        :aria-expanded="store.isOpen"
        aria-controls="kr-account-hub-panel"
        aria-haspopup="true"
        @click.stop="store.toggle"
      >
        <img
          :src="store.currentAvatar"
          :alt="`${userStore.username} avatar`"
          class="kr-header-tool-art h-full w-full rounded-full object-cover"
        />

        <span
          v-if="!unreadCount && userStore.isLoggedIn"
          class="kr-icon-3 absolute bottom-0 right-0 rounded-full border border-base-100 bg-success"
          aria-hidden="true"
        />
      </button>

      <!--
        THE BADGE SITS OUTSIDE THE BUTTON, and has to. Silas, 2026-08-11: "the
        Notification badge is being cut off by the circle we cover the avatar
        image in, it needs to be over it."

        The button carries `overflow-hidden rounded-full` to crop the avatar into
        a circle, and that crop applies to every descendant — so a badge hung off
        the corner had it shaved by the same curve. As a sibling it is positioned
        against the relative avatar wrapper instead, overlapping the circle
        without being subject to its clip. `pointer-events-none` keeps the avatar
        clickable through it, and the count reaches screen readers through the
        button's own aria-label (see hubLabel).
      -->
      <span
        v-if="unreadCount"
        class="pointer-events-none absolute right-0 -top-1 z-10 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-black leading-none text-primary-content ring-2 ring-base-100"
        aria-hidden="true"
      >
        {{ unreadCount > 9 ? '9+' : unreadCount }}
      </span>
    </div>

    <!--
      v-show rather than v-if, so opening the panel does not remount
      server-selector (a ~1000 line component owning a <dialog>), both wallet
      widgets and the notification list every time. All of them were
      permanently mounted in the header before they moved in here, so this is
      the cost that was already being paid rather than a new one, and
      `display: none` keeps the shut panel out of the accessibility tree.

      On phones the panel belongs to the full header's width, not the avatar's
      position in the crowded shortcut row. At tablet/desktop widths it stays
      right-anchored to the avatar.
    -->
    <section
      v-show="store.isOpen"
      id="kr-account-hub-panel"
      class="absolute left-2 right-2 top-full z-50 mt-2 flex max-h-[min(80vh,44rem)] w-auto flex-col gap-3 overflow-y-auto overscroll-contain kr-panel-flat p-3 shadow-2xl sm:left-auto sm:right-0 sm:w-80 sm:max-w-[calc(100vw-1rem)]"
      aria-label="Account and settings"
    >
      <!-- 1. WHO YOU ARE, and the door to the account menu. The full width is
              its own now, so the name and role stop truncating. -->
      <div class="kr-tile-sm flex flex-col gap-2">
        <button
          type="button"
          class="flex items-center gap-3 rounded-xl p-1 text-left transition hover:bg-base-300/60"
          :aria-expanded="accountMenuOpen"
          :aria-label="
            accountMenuOpen ? 'Hide account options' : 'Show account options'
          "
          @click="accountMenuOpen = !accountMenuOpen"
        >
          <img
            :src="store.currentAvatar"
            :alt="`${userStore.username} avatar`"
            class="h-11 w-11 shrink-0 rounded-2xl border border-base-300 object-cover"
          />

          <span class="min-w-0 flex-1">
            <span class="kr-text-black-sm block truncate text-base-content">
              {{ userStore.isLoggedIn ? userStore.username : 'Guest' }}
            </span>

            <span class="kr-text-dim-xs-60 block truncate">
              {{
                userStore.isLoggedIn
                  ? userStore.roles.join(' + ') || userStore.role
                  : 'Not logged in'
              }}
            </span>
          </span>

          <Icon
            name="kind-icon:chevron-down"
            class="h-4 w-4 shrink-0 text-base-content/45 transition-transform"
            :class="accountMenuOpen ? 'rotate-180' : ''"
          />
        </button>

        <NuxtLink
          v-if="currentUserId"
          :to="`/users/${currentUserId}`"
          no-prefetch
          class="btn btn-outline btn-sm w-full justify-start rounded-xl"
          @click="store.close"
        >
          <Icon name="kind-icon:user" class="kr-icon-4" />
          View my profile
        </NuxtLink>

        <!-- THE NESTED ACCOUNT MENU: switching, saving, adding, leaving. Every
             one of these acts on WHICH account you are, which is what the row
             above names — so they belong behind it rather than beside it. -->
        <div v-if="accountMenuOpen" class="flex flex-col gap-2 px-1 pb-1">
          <div
            v-if="store.lastError"
            class="kr-text-bold-xs kr-note kr-note-error rounded-xl border-error/30 p-2"
            role="alert"
          >
            {{ store.lastError }}
          </div>

          <button
            v-for="account in store.accounts"
            :key="account.userId"
            type="button"
            class="flex w-full items-center gap-2 rounded-xl border p-2 text-left transition hover:bg-base-100"
            :class="
              account.userId === currentUserId
                ? 'border-primary bg-primary/10'
                : 'border-base-300 bg-base-100/60'
            "
            :disabled="store.isSwitching || account.userId === currentUserId"
            @click="store.switchToAccount(account.userId)"
          >
            <img
              :src="account.avatarImage || fallbackAvatar"
              :alt="`${account.username} avatar`"
              class="kr-icon-8 shrink-0 rounded-lg border border-base-300 object-cover"
            />

            <span class="min-w-0 flex-1">
              <span class="kr-text-black-xs block truncate">
                {{ account.username }}
              </span>

              <span class="block truncate text-[0.65rem] text-base-content/60">
                {{ account.label ? `${account.label} · ` : '' }}
                {{ account.relationship }} ·
                {{
                  (account.roles?.length ? account.roles : [account.role]).join(
                    ' + ',
                  )
                }}
              </span>
            </span>

            <Icon
              v-if="account.userId === currentUserId"
              name="kind-icon:check"
              class="h-4 w-4 shrink-0 text-success"
            />
          </button>

          <p
            v-if="!store.accounts.length"
            class="kr-text-dim-xs-60 rounded-xl border border-dashed border-base-300 p-2"
          >
            No saved logins yet. Login once, then this switcher starts
            collecting tiny test goblins.
          </p>

          <div v-if="userStore.isLoggedIn" class="grid grid-cols-2 gap-2">
            <button type="button" class="kr-btn-xs" @click="captureCurrent">
              <Icon name="kind-icon:save" class="kr-icon-3-5" />
              Save
            </button>

            <button
              type="button"
              class="kr-btn-xs btn-secondary"
              @click="addAccount"
            >
              <Icon name="kind-icon:plus" class="kr-icon-3-5" />
              Add
            </button>
          </div>

          <NuxtLink
            v-else
            :to="loginTarget"
            class="kr-btn-xs btn-primary w-full justify-center gap-1.5"
            @click="store.close"
          >
            <Icon name="kind-icon:login" class="kr-icon-3-5 shrink-0" />
            Log in
          </NuxtLink>

          <button
            v-if="userStore.isLoggedIn"
            type="button"
            class="kr-btn-ghost-xs text-error"
            @click="logout"
          >
            <Icon name="kind-icon:logout" class="kr-icon-3-5" />
            Log out
          </button>
        </div>
      </div>

      <!--
        2. TOOLS AND WALLET, one row. Silas, 2026-08-11: "karma and mana should
        be inline with the server and reload icons, and reload does not need a
        title."

        These were two stacked rows, which read as two categories when they are
        really one strip of small readouts and switches — four items that each
        fit in a 36px square, spread over two lines of a 20rem panel with the
        top one half empty. Reload lost its "Reload" text with them: it is the
        only refresh control in the panel now, next to a server picker that is
        plainly a server picker, and the title attribute still says what it
        does on hover.

        The wallet widgets stay as widgets rather than having their numbers
        reprinted here: karma owns a transaction list and mana owns a refill
        countdown and a top-up link, and copying the totals out would quietly
        drop all of it.

        `flex-wrap` because this row is now four items wide and the panel is
        not: on a narrow phone the wallet drops to a second line by itself
        instead of squeezing the picker.
      -->
      <div class="flex flex-wrap items-center gap-2">
        <server-selector v-if="!slimeCityStandalone" />

        <button
          type="button"
          class="btn btn-ghost btn-sm btn-square rounded-xl"
          title="Reload the app"
          aria-label="Reload the app"
          @click="requestFullStartupReload"
        >
          <Icon name="kind-icon:refresh" class="kr-icon-4" />
        </button>

        <!--
          THE CARD HAND SWITCH, and it is just an icon. Silas, 2026-08-11: "the
          card hand option needs no explanation text and sho[ul]d be in line
          between the refresh icon and the mana/karma section."

          It shipped a moment ago as a full-width labelled row with a
          description underneath, which was the right shape when it sat alone
          under a heading and the wrong one the moment this row existed. In a
          strip of icons it is an icon: pressed state carries "on", the title
          and aria-label carry the explanation, and the hand itself appearing
          at the bottom of the screen is the rest of it.

          `aria-pressed` rather than a checkbox, because that is what a toggle
          button is -- the input version needed a <label> and visible text to
          be reachable at all, which is exactly the text that had to go.
        -->
        <button
          v-if="!slimeCityStandalone"
          type="button"
          class="btn btn-sm btn-square rounded-xl"
          :class="navStore.workspaceHandOpen ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="navStore.workspaceHandOpen"
          :title="cardHandLabel"
          :aria-label="cardHandLabel"
          @click="navStore.toggleWorkspaceHand"
        >
          <Icon name="kind-icon:cards" class="kr-icon-4" />
        </button>

        <button
          v-if="serendipityIcon.allowed && !slimeCityStandalone"
          type="button"
          class="btn btn-sm btn-square rounded-xl"
          :class="serendipityIcon.shown ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="serendipityIcon.shown"
          :title="serendipityIconLabel"
          :aria-label="serendipityIconLabel"
          data-testid="account-hub-serendipity-icon"
          @click="serendipityIcon.toggle()"
        >
          <Icon name="kind-icon:serendipity" class="kr-icon-4" />
        </button>

        <ClientOnly>
          <admin-feedback-capture
            v-if="userStore.isAdmin && !slimeCityStandalone"
            @begin="store.close"
          />
        </ClientOnly>

        <!-- The privacy contract keeps this compact toggle reachable for every
             signed-in user, including the focused Slime City shell. -->
        <maturity-toggle v-if="userStore.isLoggedIn" />

        <template v-if="userStore.isLoggedIn && !slimeCityStandalone">
          <karma-widget class="shrink-0" />
          <mana-widget class="shrink-0" />
        </template>

        <!-- Renders nothing until the cart has items, so it costs no row on
             the pages where there is nothing to check out. Last, so it cannot
             come between the refresh and the wallet. -->
        <cart-button v-if="!slimeCityStandalone" />
      </div>

      <GameHeaderPin
        v-if="!slimeCityStandalone"
        class="btn btn-sm btn-outline w-full"
      />
      <NuxtLink
        v-if="slimeCityStandalone && !userStore.isLoggedIn"
        :to="loginTarget"
        class="btn btn-primary btn-sm w-full"
        @click="store.close"
      >
        Sign in to Slime City
      </NuxtLink>

      <nav
        v-if="!slimeCityStandalone"
        class="flex flex-col gap-1 rounded-xl border border-base-300 bg-base-200/50 p-2"
        aria-label="Your pages"
      >
        <div class="grid grid-cols-2 gap-1">
          <NuxtLink
            v-for="link in primaryLinks"
            :key="link.route"
            :to="link.route"
            class="flex min-h-10 items-center gap-2 rounded-lg px-2 text-xs font-bold hover:bg-base-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            @click="store.close"
          >
            <Icon :name="link.icon" class="h-4 w-4 shrink-0 text-primary" />
            {{ link.label }}
          </NuxtLink>
        </div>
        <button
          type="button"
          class="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-xs font-bold hover:bg-base-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          :aria-expanded="morePagesOpen"
          aria-controls="account-hub-more-pages"
          @click="morePagesOpen = !morePagesOpen"
        >
          <span class="flex-1">More pages</span>
          <Icon
            name="kind-icon:chevron-down"
            class="h-4 w-4 shrink-0 transition-transform"
            :class="morePagesOpen ? 'rotate-180' : ''"
          />
        </button>
        <div
          v-show="morePagesOpen"
          id="account-hub-more-pages"
          class="grid grid-cols-2 gap-1 border-t border-base-300 pt-1"
        >
          <NuxtLink
            v-for="link in secondaryLinks"
            :key="link.route"
            :to="link.route"
            class="flex min-h-10 items-center gap-2 rounded-lg px-2 text-xs font-bold hover:bg-base-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            @click="store.close"
          >
            <Icon :name="link.icon" class="h-4 w-4 shrink-0 text-primary" />
            {{ link.label }}
          </NuxtLink>
        </div>
      </nav>

      <!-- 4. NOTIFICATIONS. The badge on the avatar is the summary; this is
              the thing itself. -->
      <section v-if="canSeeNotifications" class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between px-1">
          <p class="kr-text-eyebrow kr-text-dim-xs tracking-widest">
            Notifications
          </p>

          <button
            v-if="unreadCount && !slimeCityStandalone"
            type="button"
            class="kr-btn-ghost-xs-lg"
            @click="notifications.markAllRead()"
          >
            Mark all read
          </button>
        </div>

        <div class="max-h-56 overflow-y-auto rounded-2xl bg-base-200/60 p-1">
          <p
            v-if="!visibleNotifications.length"
            class="kr-text-dim-sm-50 px-2 py-4 text-center"
          >
            You're all caught up.
          </p>

          <button
            v-for="n in visibleNotifications"
            :key="n.id"
            type="button"
            class="flex w-full flex-col gap-0.5 rounded-xl px-2 py-2 text-left hover:bg-base-100"
            :class="{ 'bg-base-100/70': !n.isRead }"
            @click="openNotification(n)"
          >
            <span class="flex items-center gap-2 text-sm font-semibold">
              <span
                v-if="!n.isRead"
                class="h-2 w-2 shrink-0 rounded-full bg-primary"
                aria-hidden="true"
              />
              <span v-if="!n.isRead" class="sr-only">Unread: </span>
              {{ n.title }}
            </span>
            <span v-if="n.body" class="kr-text-dim-xs-60 line-clamp-2 pl-4">
              {{ n.body }}
            </span>
          </button>
        </div>
      </section>

      <!-- 5. MATURITY, a preference rather than an action, so it sits last.
              The card-hand switch used to live down here as a labelled row;
              it is now an icon in the tools strip above. -->
      <template v-if="!slimeCityStandalone">
        <maturity-toggle
          v-if="showDashboardMaturityToggle && userStore.isLoggedIn"
          variant="resource"
        />
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useLoginManagerStore } from '@/stores/loginStore'
import { useMaturityPreferenceStore } from '@/stores/maturityPreferenceStore'
import { useNavStore } from '@/stores/navStore'
import {
  useNotificationStore,
  type AppNotification,
} from '@/stores/notificationStore'
import { useSerendipityHeaderIconStore } from '@/stores/serendipityHeaderIcon'
import { useUserStore } from '@/stores/userStore'
import { requestFullStartupReload } from '@/utils/startupLaunch'

import {
  isSlimeCityNotificationLink,
  slimeCityLoginTarget,
} from '@/utils/slimeCity/installIdentity'

const props = defineProps<{ slimeCityStandalone?: boolean }>()
const route = useRoute()
const loginTarget = computed(() =>
  props.slimeCityStandalone ? slimeCityLoginTarget(route.fullPath) : '/login',
)

const store = useLoginManagerStore()
const userStore = useUserStore()
const notifications = useNotificationStore()
const maturityPreferenceStore = useMaturityPreferenceStore()
const navStore = useNavStore()
const serendipityIcon = useSerendipityHeaderIconStore()
const menuRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const fallbackAvatar = '/images/kindart.webp'

const personalLinks = computed(() => [
  { label: 'Explore site', route: '/', icon: 'kind-icon:home' },
  ...(userStore.isLoggedIn
    ? [
        { label: 'My account', route: '/account', icon: 'kind-icon:user' },
        {
          label: 'Achievements',
          route: '/achievements',
          icon: 'kind-icon:star',
        },
        { label: 'Wallet', route: '/wallet', icon: 'kind-icon:treasure' },
        {
          label: 'Creator earnings',
          route: '/creator-earnings',
          icon: 'kind-icon:treasure',
        },
        { label: 'Messages', route: '/messages', icon: 'kind-icon:message' },
        { label: 'Chats', route: '/chats', icon: 'kind-icon:chat' },
        { label: 'Friends', route: '/friends', icon: 'kind-icon:users' },
        { label: 'Themes', route: '/themes', icon: 'kind-icon:palette' },
        { label: 'Servers', route: '/servers', icon: 'kind-icon:server' },
        { label: 'Newsfeed', route: '/plan/newsfeed', icon: 'kind-icon:news' },
      ]
    : [
        { label: 'Sign in', route: '/login', icon: 'kind-icon:login' },
        { label: 'Register', route: '/register', icon: 'kind-icon:user' },
      ]),
  { label: 'About & support', route: '/about', icon: 'kind-icon:heart' },
  { label: 'Give', route: '/giving', icon: 'kind-icon:heart' },
  { label: 'Giftshop', route: '/sanctuary', icon: 'kind-icon:gift' },
  { label: 'Cart', route: '/cart', icon: 'kind-icon:cart' },
  { label: 'Wiki & guides', route: '/wiki', icon: 'kind-icon:book-open' },
  { label: 'Privacy', route: '/privacy', icon: 'kind-icon:shield' },
  { label: 'API docs', route: '/api-docs', icon: 'kind-icon:code' },
  { label: 'Site directory', route: '/navigation', icon: 'kind-icon:map' },
])

const primaryRoutes = new Set([
  '/',
  '/account',
  '/messages',
  '/login',
  '/register',
  '/about',
])
const primaryLinks = computed(() =>
  personalLinks.value.filter((link) => primaryRoutes.has(link.route)),
)
const secondaryLinks = computed(() =>
  personalLinks.value.filter((link) => !primaryRoutes.has(link.route)),
)

/**
 * Whether the nested account menu is showing.
 *
 * Closed by default and reset whenever the hub closes, so reopening the panel
 * always lands on the short version. Leaving it open would put the switcher
 * back beside the identity row it was moved out of.
 */
const accountMenuOpen = ref(false)
const morePagesOpen = ref(false)

const currentUserId = computed(() => {
  return userStore.isLoggedIn ? (userStore.user?.id ?? null) : null
})

const canSeeNotifications = computed(
  () => userStore.isLoggedIn && !userStore.isGuest,
)

const visibleNotifications = computed(() =>
  props.slimeCityStandalone
    ? notifications.items.filter((item) =>
        isSlimeCityNotificationLink(item.linkPath),
      )
    : notifications.items,
)
const unreadCount = computed(() => {
  if (!canSeeNotifications.value) return 0
  return props.slimeCityStandalone
    ? visibleNotifications.value.filter((item) => !item.isRead).length
    : notifications.unreadCount
})

const showDashboardMaturityToggle = computed(
  () => maturityPreferenceStore.showDashboardMaturityToggle,
)

/**
 * The button's accessible name carries the unread count.
 *
 * The badge is a positioned span, which a screen reader reads in DOM order
 * rather than as part of the button's purpose — so without this, the only
 * notification signal left on screen is invisible to anyone not looking at it.
 */
const hubLabel = computed(() => {
  const base = userStore.isLoggedIn ? 'Account and settings' : 'Log in'

  return unreadCount.value
    ? `${base} — ${unreadCount.value} unread notification${unreadCount.value === 1 ? '' : 's'}`
    : base
})

function handleEscape(event: KeyboardEvent): void {
  if (!store.isOpen) return

  const target = event.target as Node | null
  if (target instanceof Element && target.closest('dialog')) return

  event.stopPropagation()
  store.close()
  triggerRef.value?.focus()
}

function handlePointerDown(event: PointerEvent) {
  if (!store.isOpen) {
    return
  }

  /*
   * server-selector opens a <dialog> that is NOT inside menuRef -- it is a
   * modal, portalled to the top layer by the browser. A plain "clicked outside
   * the panel" test therefore counts every click inside that dialog as a click
   * away and closes the hub underneath it, which is how the picker ended up
   * dismissing the thing that opened it.
   */
  const target = event.target as Node | null
  if (target instanceof Element && target.closest('dialog')) return

  if (!menuRef.value?.contains(target)) {
    store.close()
  }
}

/**
 * The card-hand button's whole explanation, now that it has no visible text.
 *
 * It states the ACTION rather than the state, because that is what a title on
 * a toggle button is read as ("Show the card hand" while hidden); the pressed
 * styling and aria-pressed carry the state.
 */
const cardHandLabel = computed(() =>
  navStore.workspaceHandOpen
    ? 'Hide the card hand at the bottom of the page'
    : 'Show the card hand at the bottom of the page',
)

const serendipityIconLabel = computed(() =>
  serendipityIcon.shown
    ? 'Hide Serendipity in the header on this device'
    : 'Show Serendipity in the header on this device',
)

function captureCurrent() {
  store.captureCurrentSession()
}

async function addAccount(): Promise<void> {
  store.close()
  userStore.logout()
  await navigateTo(loginTarget.value)
}

function logout() {
  store.close()
  userStore.logout()
  store.clearActiveSession()
}

async function openNotification(notification: AppNotification): Promise<void> {
  await notifications.markRead(notification.id)

  if (notification.linkPath) {
    store.close()
    navigateTo(notification.linkPath)
  }
}

watch(currentUserId, (newId) => {
  if (newId) {
    store.captureCurrentSession()
    return
  }

  store.clearActiveSession()
})

/*
 * Notifications load when the panel opens rather than on mount, because the
 * bell that used to own this call was always rendered and this panel is not.
 * The badge still needs a count before the first open, though, so the mounted
 * hook below does one load for it.
 */
watch(
  () => store.isOpen,
  (isOpen) => {
    if (!isOpen) {
      accountMenuOpen.value = false
      morePagesOpen.value = false
      return
    }

    if (canSeeNotifications.value) notifications.load()
  },
)

onMounted(() => {
  store.initialize()
  maturityPreferenceStore.initialize()

  if (canSeeNotifications.value) notifications.load()

  document.addEventListener('pointerdown', handlePointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handlePointerDown)
})
</script>
