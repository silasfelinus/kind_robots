<!-- /components/user/friends-panel.vue -->
<!--
  Friends & people. Real UI over the existing UserRelation backend (friendStore):
  incoming requests, your friends, a consent-aware directory search, and blocks.
  "Message" hands off to the threaded messenger via conversationStore.
-->
<template>
  <section class="kr-container max-w-3xl flex flex-col gap-6 p-4">
    <!-- Incoming requests -->
    <div v-if="friends.allIncomingRequests.length" class="kr-panel-flat p-4">
      <h2 class="kr-text-black-lg mb-3">Requests</h2>
      <div class="flex flex-col gap-2">
        <div
          v-for="r in friends.allIncomingRequests"
          :key="r.id"
          class="flex items-center justify-between gap-2 rounded-xl bg-base-200 p-2"
        >
          <span class="font-semibold"
            >{{ nameFor(r.userId) }} · {{ r.type.toLowerCase() }}</span
          >
          <div class="flex gap-1">
            <button
              class="kr-btn-primary-xs-lg"
              @click="friends.confirmRequest(r.id)"
            >
              Accept
            </button>
            <button
              class="kr-btn-ghost-xs-lg"
              @click="friends.rejectRequest(r.id)"
            >
              Decline
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Your friends -->
    <div class="kr-panel-flat p-4">
      <h2 class="kr-text-black-lg mb-3">
        Your friends ({{ friends.friendCount }})
      </h2>
      <p v-if="!friends.friendIds.length" class="kr-text-dim-sm-50">
        No friends yet — find some below.
      </p>
      <div class="flex flex-col gap-2">
        <div
          v-for="id in friends.friendIds"
          :key="id"
          class="flex items-center justify-between gap-2 rounded-xl bg-base-200 p-2"
        >
          <component
            :is="friends.publicFriendIds.includes(id) ? NuxtLink : 'div'"
            v-bind="
              friends.publicFriendIds.includes(id)
                ? {
                    to: `/users/${id}`,
                    noPrefetch: true,
                    'aria-label': `View ${nameFor(id)}’s profile`,
                  }
                : {}
            "
            class="flex min-w-0 items-center gap-2 rounded-lg"
            :class="{
              'hover:underline focus-visible:outline-2':
                friends.publicFriendIds.includes(id),
            }"
          >
            <div class="avatar">
              <div class="kr-icon-8 rounded-full bg-base-300">
                <img
                  v-if="avatarFor(id)"
                  :src="avatarFor(id)"
                  :alt="nameFor(id)"
                />
              </div>
            </div>
            <span class="truncate font-semibold">{{ nameFor(id) }}</span>
          </component>
          <div class="flex gap-1">
            <button class="kr-btn-primary-xs-lg" @click="message(id)">
              Message
            </button>
            <button
              class="kr-btn-ghost-xs-lg"
              @click="friends.removeFriend(id)"
            >
              Remove
            </button>
            <button
              class="btn btn-ghost btn-xs rounded-lg text-error"
              @click="friends.blockUser(id)"
            >
              Block
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Find people -->
    <div class="kr-panel-flat p-4">
      <h2 class="kr-text-black-lg mb-3">Find people</h2>
      <input
        v-model="search"
        type="search"
        placeholder="Search the directory…"
        class="kr-input-muted mb-3 rounded-xl"
        @input="onSearch"
      />
      <p v-if="isSearching" class="kr-text-dim-sm-50">Searching…</p>
      <div class="flex flex-col gap-2">
        <div
          v-for="u in directory"
          :key="u.id"
          class="flex items-center justify-between gap-2 rounded-xl bg-base-200 p-2"
        >
          <div class="flex items-center gap-2">
            <div class="avatar">
              <div class="kr-icon-8 rounded-full bg-base-300">
                <img
                  v-if="u.avatarImage"
                  :src="u.avatarImage"
                  :alt="u.username"
                />
              </div>
            </div>
            <span class="font-semibold">{{
              u.designerName || u.username
            }}</span>
          </div>
          <div class="flex gap-1">
            <button
              v-if="
                friends.relationship(u.id) === 'none' && u.allowFriendRequests
              "
              class="kr-btn-primary-xs-lg"
              @click="friends.sendFriendRequest(u.id)"
            >
              Add friend
            </button>
            <span
              v-else-if="friends.relationship(u.id) === 'outgoing'"
              class="kr-badge-ghost-sm"
              >Requested</span
            >
            <span
              v-else-if="friends.relationship(u.id) === 'friend'"
              class="kr-badge-success-sm"
              >Friend</span
            >
            <button
              v-if="u.messagePolicy !== 'NONE'"
              class="kr-btn-ghost-xs-lg"
              @click="message(u.id)"
            >
              Message
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Blocked -->
    <div v-if="friends.blockedIds.length" class="kr-panel-flat p-4">
      <h2 class="kr-text-black-lg mb-3">Blocked</h2>
      <div class="flex flex-col gap-2">
        <div
          v-for="id in friends.blockedIds"
          :key="id"
          class="flex items-center justify-between gap-2 rounded-xl bg-base-200 p-2"
        >
          <span class="font-semibold">{{ nameFor(id) }}</span>
          <button class="kr-btn-ghost-xs-lg" @click="friends.unblockUser(id)">
            Unblock
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { NuxtLink } from '#components'
import { useUserStore } from '@/stores/userStore'
import { useFriendStore } from '@/stores/friendStore'
import { useConversationStore } from '@/stores/conversationStore'
import { performFetch } from '@/stores/utils'

type DirectoryUser = {
  id: number
  username: string
  designerName?: string | null
  avatarImage?: string | null
  bio?: string | null
  allowFriendRequests: boolean
  messagePolicy: string
}

const userStore = useUserStore()
const friends = useFriendStore()
const convo = useConversationStore()

const search = ref('')
const directory = ref<DirectoryUser[]>([])
const isSearching = ref(false)
let searchTimer: ReturnType<typeof setTimeout> | null = null

// Resolve ids to display info from the fetched user list.
const usersById = computed(() => {
  const map = new Map<
    number,
    { username: string; avatarImage?: string | null }
  >()
  for (const u of userStore.users) {
    if (u.id != null)
      map.set(u.id, {
        username: u.username ?? `user#${u.id}`,
        avatarImage: u.avatarImage,
      })
  }
  return map
})
function nameFor(id: number): string {
  return usersById.value.get(id)?.username ?? `user#${id}`
}
function avatarFor(id: number): string {
  return usersById.value.get(id)?.avatarImage ?? ''
}

async function runSearch() {
  isSearching.value = true
  try {
    const q = search.value.trim()
    const res = await performFetch<DirectoryUser[]>(
      `/api/users/directory${q ? `?search=${encodeURIComponent(q)}` : ''}`,
    )
    directory.value = res.success && Array.isArray(res.data) ? res.data : []
  } finally {
    isSearching.value = false
  }
}
function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(runSearch, 300)
}

async function message(userId: number) {
  const id = await convo.startWith(userId)
  if (id) navigateTo(`/messages?c=${id}`)
}

onMounted(async () => {
  await Promise.all([friends.load(true), userStore.fetchUsers()])
  await runSearch()
})
</script>
