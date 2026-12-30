<!-- /pages/users/[id].vue -->
<template>
  <section class="kr-surface">
    <div class="kr-scroll kr-container max-w-2xl p-4 sm:p-6">
      <NuxtLink
        :to="isOwnProfile ? '/dashboard' : '/friends'"
        class="btn btn-ghost btn-sm mb-4 rounded-xl"
      >
        <Icon name="kind-icon:arrow-left" class="kr-icon-4" />
        {{ isOwnProfile ? 'Back to dashboard' : 'Find friends' }}
      </NuxtLink>

      <article
        v-if="user"
        class="overflow-hidden rounded-3xl kr-panel-flat shadow-lg"
      >
        <div
          class="h-28 bg-linear-to-br from-primary/25 via-secondary/15 to-accent/20"
        />
        <div class="px-5 pb-6 sm:px-8">
          <div
            class="-mt-14 flex size-28 items-center justify-center overflow-hidden rounded-3xl border-4 border-base-100 bg-base-200 shadow-md"
          >
            <img
              v-if="user.avatarImage"
              :src="normalizeImagePath(user.avatarImage)"
              :alt="displayName"
              class="kr-img-cover"
            />
            <Icon
              v-else
              name="kind-icon:user"
              class="size-12 text-primary/60"
            />
          </div>

          <div class="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="kr-text-eyebrow text-xs tracking-widest text-primary">
                {{
                  publicUser
                    ? 'Public Kind Robots profile'
                    : 'Private profile preview'
                }}
              </p>
              <h1 class="mt-1 break-words text-3xl font-black">
                {{ displayName }}
              </h1>
              <p
                v-if="user.username"
                class="mt-1 text-sm font-semibold text-base-content/55"
              >
                @{{ user.username }}
              </p>
            </div>
            <span v-if="user.Role" class="kr-badge-outline rounded-xl">
              {{ formatRole(user.Role) }}
            </span>
          </div>

          <p
            class="kr-text-dim-sm-70 mt-5 rounded-2xl bg-base-200/70 p-4 leading-relaxed"
          >
            {{
              publicUser
                ? 'Anyone can view this profile.'
                : 'Only you can see this preview.'
            }}
          </p>
          <div v-if="isOwnProfile" class="mt-4 flex flex-wrap gap-2">
            <NuxtLink
              to="/dashboard#edit-profile"
              class="btn btn-primary min-h-11 rounded-xl"
            >
              Edit profile
            </NuxtLink>
            <NuxtLink
              to="/account#profile-privacy"
              class="btn btn-outline min-h-11 rounded-xl"
            >
              Profile privacy settings
            </NuxtLink>
          </div>
        </div>
      </article>

      <div
        v-else-if="status === 'pending'"
        class="flex min-h-64 items-center justify-center rounded-3xl kr-panel-flat"
      >
        <span class="kr-spinner-lg-primary" />
      </div>

      <div
        v-else
        class="flex min-h-64 flex-col items-center justify-center gap-3 rounded-3xl border border-warning/40 bg-warning/5 p-6 text-center"
      >
        <Icon name="kind-icon:user" class="size-12 text-warning" />
        <p class="kr-text-black-xl">Public profile unavailable</p>
        <p class="max-w-md text-sm text-base-content/65">
          {{ errorMessage }}
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from '#app'
import { useUserStore } from '@/stores/userStore'

type PublicUser = {
  id: number
  username: string | null
  name: string | null
  avatarImage: string | null
  artImageId: number | null
  designerName: string | null
  Role: string | null
  isPublic: boolean
}

type PublicUserResponse = {
  success: boolean
  data?: PublicUser
  message: string
  statusCode?: number
}

const route = useRoute()
const userStore = useUserStore()
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
useResponseHeader('Cache-Control').value = 'private, no-store'
const userId = computed(() => {
  const raw = Array.isArray(route.params.id)
    ? route.params.id[0]
    : route.params.id
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed !== 10
    ? parsed
    : 0
})
const asyncKey = computed(() => `public-user:${userId.value}`)

const { data, status } = await useAsyncData<PublicUserResponse>(
  asyncKey,
  () =>
    $fetch<PublicUserResponse, string>(
      `/api/users/public/${userId.value}`,
    ).catch(
      (error) =>
        (error?.data as PublicUserResponse | undefined) ?? {
          success: false,
          message: 'This profile is private or does not exist.',
        },
    ),
  {
    getCachedData: (key, app) =>
      app.isHydrating ? app.payload.data[key] : undefined,
  },
)

const publicUser = computed(() =>
  data.value?.success && data.value.data?.id === userId.value
    ? data.value.data
    : null,
)
const isOwnProfile = computed(
  () =>
    mounted.value &&
    userStore.isLoggedIn &&
    userStore.user?.id === userId.value,
)
const user = computed(
  () =>
    publicUser.value ??
    (isOwnProfile.value && status.value !== 'pending' ? userStore.user : null),
)
const displayName = computed(
  () =>
    user.value?.designerName?.trim() ||
    user.value?.name?.trim() ||
    user.value?.username?.trim() ||
    'Kind Robots member',
)
const errorMessage = computed(
  () => data.value?.message || 'This profile is private or does not exist.',
)

useSeoMeta({
  title: () =>
    publicUser.value
      ? `${displayName.value} · Kind Robots`
      : 'Member profile · Kind Robots',
  description: 'Member profiles on Kind Robots.',
  robots: () => (publicUser.value ? 'index, follow' : 'noindex, nofollow'),
})

function normalizeImagePath(value: string): string {
  if (value.startsWith('/') || value.startsWith('http')) return value
  return `/images/${value}`
}

function formatRole(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase()
}
</script>
