<template>
  <div
    class="grid min-w-0 gap-2"
    :class="effectiveColumns === 2 ? 'grid-cols-2' : 'grid-cols-1'"
  >
    <section
      v-for="(group, index) in groups"
      :key="group.key"
      class="min-w-0"
      :class="{
        'border-t border-base-300/70 pt-2': index > 0 && effectiveColumns === 1,
        'border-l border-base-300/70 pl-2': index > 0 && effectiveColumns === 2,
      }"
      :aria-label="group.label || channel.label + ' tabs'"
    >
      <p
        v-if="group.label"
        class="kr-text-eyebrow px-3 pb-1 text-[0.65rem] tracking-[0.18em] text-base-content/45"
      >
        {{ group.label }}
      </p>

      <ul class="menu w-full gap-1 p-0" :class="tabListClass">
        <li v-for="tab in group.tabs" :key="tab.tabKey" class="min-w-0">
          <button
            type="button"
            class="flex min-h-11 w-full items-center gap-2 rounded-xl text-left"
            :class="
              isActiveTab(tab)
                ? 'active bg-secondary text-secondary-content'
                : isActiveBranch(tab)
                  ? 'bg-base-200'
                  : ''
            "
            :aria-expanded="
              hasSubtabs(tab) ? expandedParentKey === tab.tabKey : undefined
            "
            :aria-controls="hasSubtabs(tab) ? subtabsDomId(tab) : undefined"
            :aria-current="
              !hasSubtabs(tab) && isActiveTab(tab) ? 'page' : undefined
            "
            @click="selectOrToggle(tab)"
          >
            <span
              class="kr-icon-8 relative flex shrink-0 overflow-hidden rounded-lg bg-base-200"
              aria-hidden="true"
            >
              <img
                v-if="tab.image && !hasSubtabs(tab)"
                :src="tab.image"
                alt=""
                class="kr-img-cover"
              />
              <span
                class="absolute inset-0 flex items-center justify-center bg-base-content/20"
              >
                <Icon
                  :name="tab.icon || channel.icon"
                  class="h-4 w-4 text-base-100 drop-shadow"
                />
              </span>
            </span>

            <span
              class="flex min-w-0 flex-1 flex-col items-start leading-tight"
            >
              <span class="flex w-full max-w-full items-center gap-1">
                <span class="kr-text-black-sm min-w-0 truncate">
                  {{ tab.label }}
                </span>
                <span
                  v-if="isAdminOnlyTab(channel, tab)"
                  class="kr-text-eyebrow-bold kr-badge-warning-xs shrink-0"
                  title="Admin-only page"
                >
                  Admin
                </span>
              </span>
              <span
                v-if="tab.summary || tab.description"
                class="w-full whitespace-nowrap text-[0.7rem] font-medium tracking-tight opacity-65"
              >
                {{ tab.summary || tab.description }}
              </span>
            </span>

            <Icon
              v-if="hasSubtabs(tab)"
              name="kind-icon:chevron-right"
              class="kr-icon-4 shrink-0 transition-transform"
              :class="expandedParentKey === tab.tabKey ? 'rotate-90' : ''"
            />
          </button>

          <ul
            v-if="hasSubtabs(tab) && expandedParentKey === tab.tabKey"
            :id="subtabsDomId(tab)"
            class="ms-5 mt-1 flex flex-col gap-1 rounded-xl border border-base-300/70 border-s-2 border-s-primary/40 bg-base-200/45 p-1"
            :aria-label="tab.label + ' subtabs'"
          >
            <li v-if="tab.route">
              <button
                type="button"
                class="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left font-bold text-primary hover:bg-base-100"
                :aria-label="`Open ${tab.label}`"
                @click="emit('select', tab)"
              >
                <Icon
                  :name="tab.icon || channel.icon"
                  class="h-4 w-4 shrink-0"
                />
                Open {{ tab.label }}
                <Icon
                  name="kind-icon:arrow-right"
                  class="ml-auto h-3.5 w-3.5"
                />
              </button>
            </li>
            <li v-for="subtab in subtabsFor(tab)" :key="subtab.tabKey">
              <button
                type="button"
                class="flex min-h-10 w-full items-center gap-2 rounded-lg text-left"
                :class="
                  isActiveTab(subtab)
                    ? 'active bg-secondary text-secondary-content'
                    : ''
                "
                :aria-current="isActiveTab(subtab) ? 'page' : undefined"
                @click="emit('select', subtab)"
              >
                <span
                  class="relative flex h-7 w-7 shrink-0 overflow-hidden rounded-md bg-base-200"
                  aria-hidden="true"
                >
                  <img
                    v-if="subtab.image"
                    :src="subtab.image"
                    alt=""
                    class="kr-img-cover"
                  />
                  <span
                    class="absolute inset-0 flex items-center justify-center bg-base-content/20"
                  >
                    <Icon
                      :name="subtab.icon || tab.icon || channel.icon"
                      class="h-3.5 w-3.5 text-base-100 drop-shadow"
                    />
                  </span>
                </span>

                <span
                  class="flex min-w-0 flex-1 flex-col items-start leading-tight"
                >
                  <span class="kr-text-black-sm w-full min-w-0 truncate">
                    {{ subtab.label }}
                  </span>
                  <span
                    v-if="subtab.summary || subtab.description"
                    class="w-full whitespace-nowrap text-[0.7rem] font-medium tracking-tight opacity-65"
                  >
                    {{ subtab.summary || subtab.description }}
                  </span>
                </span>
              </button>
            </li>
          </ul>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import type {
  ResolvedChannel,
  ResolvedTab,
} from '@/stores/helpers/channelContent'
import {
  channelTabGroups,
  isAdminOnlyTab,
  navigationSubtabs,
} from '@/utils/channelTabGroups'

const props = withDefaults(
  defineProps<{
    channel: ResolvedChannel
    activeChannelKey?: string
    activeTabKey?: string
    columns?: 1 | 2
    tabColumns?: 1 | 2 | 3
    resetSubtabsToken?: number
  }>(),
  {
    activeChannelKey: '',
    activeTabKey: '',
    columns: 1,
    tabColumns: 1,
    resetSubtabsToken: 0,
  },
)

const TAB_LIST_CLASSES = {
  1: 'flex-nowrap',
  2: 'grid grid-cols-2',
  3: 'grid grid-cols-3',
} as const

const emit = defineEmits<{
  select: [tab: ResolvedTab]
}>()

const expandedParentKey = ref('')
const instanceId = useId()
const groups = computed(() => channelTabGroups(props.channel))
const effectiveColumns = computed<1 | 2>(() => {
  return props.columns === 2 && groups.value.length > 1 ? 2 : 1
})
const tabListClass = computed(
  () => TAB_LIST_CLASSES[effectiveColumns.value === 2 ? 1 : props.tabColumns],
)

function subtabsFor(tab: ResolvedTab): ResolvedTab[] {
  return navigationSubtabs(props.channel, tab)
}

function hasSubtabs(tab: ResolvedTab): boolean {
  return subtabsFor(tab).length > 0
}

function subtabsDomId(tab: ResolvedTab): string {
  const safeChannel = props.channel.channelKey.replace(/[^\w-]+/g, '-')
  const safeTab = tab.tabKey.replace(/[^\w-]+/g, '-')
  return `${instanceId}-channel-subtabs-${safeChannel}-${safeTab}`
}

function isActiveTab(tab: ResolvedTab): boolean {
  return (
    props.activeChannelKey === props.channel.channelKey &&
    props.activeTabKey === tab.tabKey
  )
}

function isActiveBranch(tab: ResolvedTab): boolean {
  return (
    props.activeChannelKey === props.channel.channelKey &&
    subtabsFor(tab).some((subtab) => subtab.tabKey === props.activeTabKey)
  )
}

function selectOrToggle(tab: ResolvedTab): void {
  if (!hasSubtabs(tab)) {
    emit('select', tab)
    return
  }

  expandedParentKey.value =
    expandedParentKey.value === tab.tabKey ? '' : tab.tabKey
}

function syncExpandedParent(): void {
  if (props.activeChannelKey !== props.channel.channelKey) return

  const active = props.channel.tabs.find(
    (tab) => tab.tabKey === props.activeTabKey,
  )
  if (active?.parentTabKey) {
    expandedParentKey.value = active.parentTabKey
  }
}

watch(
  () => props.resetSubtabsToken,
  () => {
    expandedParentKey.value = ''
  },
)

watch(
  [
    () => props.activeChannelKey,
    () => props.activeTabKey,
    () => props.channel.channelKey,
    () => props.channel.tabs.length,
  ],
  syncExpandedParent,
  { immediate: true },
)
</script>
