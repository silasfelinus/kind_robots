<!-- /components/content/giftshop/giftshop-manager.vue -->
<template>
  <section class="kr-surface gap-0">
    <div
      v-if="isLoadingManager || managerError"
      class="mb-3 kr-toolbar justify-between kr-panel-flat p-3 text-sm shadow"
    >
      <p
        class="min-w-0 flex-1 text-base-content/70"
        :class="managerError ? 'text-error' : ''"
      >
        {{ managerError || managerSummary }}
      </p>

      <button
        type="button"
        class="kr-btn-2xl"
        :class="managerError ? 'btn-error' : 'btn-ghost'"
        :disabled="isLoadingManager"
        @click="refreshManagerData"
      >
        <Icon
          name="kind-icon:refresh"
          class="kr-icon-4"
          :class="isLoadingManager ? 'animate-spin' : ''"
        />
        Refresh
      </button>
    </div>

    <section class="kr-stage gap-4">
      <section
        v-if="
          activeTab === 'community' ||
          activeTab === 'mana' ||
          activeTab === 'forum'
        "
        class="kr-stage h-full kr-panel-flat"
      >
        <div class="kr-scroll overscroll-contain p-4">
          <template v-if="activeTab === 'community'">
            <about-page />
          </template>

          <div v-else-if="activeTab === 'mana'" class="flex flex-col gap-6">
            <div
              v-if="manaTopupNotice"
              class="rounded-xl border p-3 text-center text-sm font-medium"
              :class="
                manaTopupNotice === 'success'
                  ? 'kr-note-success'
                  : 'kr-note-warning'
              "
            >
              {{
                manaTopupNotice === 'success'
                  ? '⚡ Mana top-up complete — your balance updates below.'
                  : 'Mana top-up cancelled. No charge was made.'
              }}
            </div>
            <div
              v-if="subscriptionNotice"
              class="rounded-xl border p-3 text-center text-sm font-medium"
              :class="
                subscriptionNotice === 'success'
                  ? 'kr-note-success'
                  : 'kr-note-warning'
              "
            >
              {{
                subscriptionNotice === 'success'
                  ? '🎫 Subscription active — thank you for supporting Kind Robots!'
                  : 'Subscription checkout cancelled. No charge was made.'
              }}
            </div>
            <div
              v-if="billingNotice"
              class="flex flex-wrap items-center justify-center gap-3 rounded-xl border p-3 text-center text-sm font-medium"
              :class="
                billingNotice === 'refreshed'
                  ? 'kr-note-success'
                  : 'kr-note-warning'
              "
            >
              <span>
                {{
                  billingNotice === 'refreshed'
                    ? 'Returned from Stripe Billing — your subscription details are refreshed below.'
                    : billingNotice === 'expired'
                      ? 'Returned from Stripe Billing, but your session needs sign-in again to refresh subscription details.'
                      : 'Returned from Stripe Billing, but we could not refresh your subscription details right now.'
                }}
              </span>
              <button
                v-if="billingNotice === 'unavailable'"
                type="button"
                class="btn btn-xs btn-outline rounded-xl"
                :disabled="retryingBilling"
                @click="refreshBillingState"
              >
                <Icon
                  name="kind-icon:refresh"
                  class="kr-icon-3"
                  :class="retryingBilling ? 'animate-spin' : ''"
                />
                {{ retryingBilling ? 'Retrying...' : 'Retry' }}
              </button>
            </div>
            <mana-wallet />
            <credit-purchase />
            <subscription-manager />
          </div>

          <forum-thread v-else />
        </div>
      </section>

      <section v-else-if="activeTab === 'giftshop'" class="kr-stage h-full">
        <div class="kr-scroll">
          <giftshop-interact />
        </div>
      </section>

      <div
        v-else
        class="flex min-h-0 flex-1 items-center justify-center kr-note kr-note-warning"
      >
        The butterflies misplaced tab
        <span class="mx-1 font-bold">{{ activeTab }}</span>
        . This is why we do not let them near the router unsupervised.
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  dashboardConfigs,
  isDashboardTabKey,
} from '@/stores/helpers/dashboardHelper'
import { useCartStore } from '@/stores/cartStore'
import { useNavStore } from '@/stores/navStore'
import { useUserStore } from '@/stores/userStore'

type GiftshopTabKey = (typeof dashboardConfigs.giftshop.tabs)[number]['key']

const defaultDashboardKey = 'giftshop' as const
const dashboardConfig = dashboardConfigs[defaultDashboardKey]

const cartStore = useCartStore()
const navStore = useNavStore()
const userStore = useUserStore()
const route = useRoute()
const router = useRouter()

const isLoadingManager = ref(false)
const managerError = ref<string | null>(null)
const manaTopupNotice = ref<'success' | 'cancelled' | null>(null)
const subscriptionNotice = ref<'success' | 'cancelled' | null>(null)
const billingNotice = ref<'refreshed' | 'expired' | 'unavailable' | null>(null)
const retryingBilling = ref(false)

const dashboardKey = computed(() => {
  return navStore.dashboardShell.dashboardKey || defaultDashboardKey
})

const storedTab = computed(() => {
  const tab = navStore.getDashboardTab?.(dashboardKey.value)

  if (typeof tab === 'string' && isDashboardTabKey(defaultDashboardKey, tab)) {
    return tab as GiftshopTabKey
  }

  return dashboardConfig.defaultTab as GiftshopTabKey
})

const activeTab = computed<GiftshopTabKey>(() => storedTab.value)

const managerSummary = computed(() => {
  const cartText = cartStore.hasItems
    ? `${cartStore.totalItems} item(s), $${cartStore.formattedTotalPrice}`
    : 'cart currently empty, butterflies visibly disappointed'

  return `The butterflies run the sanctuary, shop, forum, billing, sponsorship, cart review, wallet audits, about page, and allegedly the website. Current cart: ${cartText}.`
})

onMounted(async () => {
  await refreshManagerData()

  const topupQuery = route.query.manaTopup
  if (topupQuery === 'success' || topupQuery === 'cancelled') {
    manaTopupNotice.value = topupQuery
    setTab('mana')
    const { manaTopup: _drop, ...restQuery } = route.query
    router.replace({ query: restQuery })
    return
  }

  const subscriptionQuery = route.query.subscription
  if (subscriptionQuery === 'success' || subscriptionQuery === 'cancelled') {
    subscriptionNotice.value = subscriptionQuery
    setTab('mana')
    if (subscriptionQuery === 'success') {
      await userStore.validateAndFetchUserData()
    }
    const { subscription: _drop, ...restQuery } = route.query
    router.replace({ query: restQuery })
    return
  }

  if (route.query.billing === 'returned') {
    setTab('mana')
    await refreshBillingState()
    const { billing: _drop, ...restQuery } = route.query
    router.replace({ query: restQuery })
    return
  }

  if (storedTab.value === 'mermaids') {
    await router.replace('/mermaids')
    return
  }

  if (!isDashboardTabKey(defaultDashboardKey, storedTab.value)) {
    setTab(dashboardConfig.defaultTab)
  }
})

function setTab(tab: string): void {
  const nextTab = isDashboardTabKey(defaultDashboardKey, tab)
    ? tab
    : dashboardConfig.defaultTab

  navStore.setDashboardTab?.(dashboardKey.value, nextTab)
}

async function refreshBillingState(): Promise<void> {
  retryingBilling.value = true
  try {
    const validation = await userStore.validateAndFetchUserData()
    billingNotice.value =
      validation === 'valid'
        ? 'refreshed'
        : validation === 'invalid'
          ? 'expired'
          : 'unavailable'
  } finally {
    retryingBilling.value = false
  }
}

async function refreshManagerData(): Promise<void> {
  isLoadingManager.value = true
  managerError.value = null

  try {
    await Promise.all([
      cartStore.initialize(),
      userStore.initialize?.(),
      navStore.initialize?.(),
    ])
  } catch (error) {
    managerError.value =
      error instanceof Error
        ? error.message
        : 'The butterflies dropped the dashboard state into the nectar vat.'
  } finally {
    isLoadingManager.value = false
  }
}
</script>
