<!-- /components/content/achievements/achievement-popup.vue -->
<template>
  <div
    v-if="achievement && !userStore.isGuest"
    ref="dialogRef"
    class="pointer-events-auto fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    aria-labelledby="achievement-popup"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    @keydown="onDialogKeydown"
  >
    <div
      class="pointer-events-auto kr-container max-w-md overflow-hidden rounded-2xl border border-accent/40 bg-base-100 shadow-2xl shadow-accent/20"
      @click.stop
    >
      <!-- Coloured top band -->
      <div
        class="bg-linear-to-r from-primary via-secondary to-accent px-6 py-5 text-center"
      >
        <span
          class="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white/20 ring-2 ring-white/30"
        >
          <img
            v-if="achievement.imagePath"
            :src="achievement.imagePath"
            :alt="achievement.label"
            class="kr-img-cover"
          />
          <Icon
            v-else
            :name="achievement.icon ?? 'kind-icon:map'"
            class="h-9 w-9 text-white drop-shadow"
          />
        </span>
        <h2
          id="achievement-popup"
          class="kr-text-black-2xl mt-3 text-white drop-shadow"
        >
          Achievement Unlocked!
        </h2>
        <p class="mt-0.5 text-sm font-semibold text-white/80">
          {{ userStore.username }}
        </p>
      </div>

      <!-- Body -->
      <div class="p-6 text-center">
        <p class="kr-text-black-xl text-base-content">
          {{ achievement.label }}
        </p>

        <p
          v-if="achievement.message"
          class="mt-3 text-sm leading-relaxed text-base-content/65"
        >
          {{ achievement.message }}
        </p>

        <!-- Karma / jellybean reward -->
        <div
          class="mx-auto mt-5 flex max-w-xs items-center justify-center gap-4 rounded-2xl border border-accent/30 bg-accent/8 px-5 py-4"
        >
          <Icon name="kind-icon:jellybean" class="h-10 w-10 text-accent" />
          <div class="text-left">
            <p
              class="kr-text-eyebrow text-xs tracking-wider text-accent/70"
            >
              Reward
            </p>
            <p class="kr-text-black-lg text-accent">
              +{{ achievement.karma ?? 0 }} karma
            </p>
            <p class="kr-text-dim-xs-55">
              You found 1 Jellybean (+1 mana)!
            </p>
          </div>
        </div>

        <button
          type="button"
          class="btn btn-primary mt-6 w-full rounded-2xl font-black shadow-lg shadow-primary/25 hover:-translate-y-0.5 hover:shadow-primary/40 active:translate-y-0"
          @click.stop="acknowledgeAchievement"
        >
          <Icon name="kind-icon:check" class="kr-icon-5" />
          Awesome, thanks!
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import confetti from 'canvas-confetti'
import { useUserStore } from '@/stores/userStore'
import { useAchievementStore } from '@/stores/achievementStore'
import {
  focusFirstElement,
  restoreFocus,
  trapFocusKeydown,
} from '@/utils/focusTrap'

type AchievementLike = {
  id: number
  label: string
  message?: string | null
  icon?: string | null
  imagePath?: string | null
  karma?: number | null
}

const userStore = useUserStore()
const achievementStore = useAchievementStore()

const dialogRef = ref<HTMLElement | null>(null)
let previousFocusedElement: HTMLElement | null = null
let isDialogActive = false

const achievement = computed<AchievementLike | null>(() => {
  const m = achievementStore.unconfirmedAchievements?.[0]
  return (m ?? null) as AchievementLike | null
})

const isOpen = computed(() => Boolean(achievement.value && !userStore.isGuest))

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
}

function triggerConfetti(label: string): void {
  if (prefersReducedMotion()) return
  confetti({
    particleCount: 150,
    spread: 90,
    origin: { y: 0.6 },
    disableForReducedMotion: true,
  })
  console.log(`[achievement-popup] Confetti triggered for ${label}`)
}

async function handleDialogOpen(label: string): Promise<void> {
  if (isDialogActive) return
  isDialogActive = true

  if (typeof document !== 'undefined') {
    const active = document.activeElement as HTMLElement | null
    previousFocusedElement =
      active && !dialogRef.value?.contains(active) ? active : null
  }

  await nextTick()
  if (!isOpen.value || !isDialogActive || !dialogRef.value) return
  focusFirstElement(dialogRef.value)
  triggerConfetti(label)
}

async function handleDialogClose(): Promise<void> {
  isDialogActive = false
  const returnTarget = previousFocusedElement
  previousFocusedElement = null
  await nextTick()
  if (!isOpen.value) {
    restoreFocus(returnTarget)
  }
}

watch(isOpen, async (open, wasOpen) => {
  if (open && !wasOpen && achievement.value) {
    await handleDialogOpen(achievement.value.label)
  } else if (!open && wasOpen) {
    await handleDialogClose()
  }
})

const acknowledgeAchievement = async (): Promise<void> => {
  const current = achievement.value
  if (!current) {
    console.warn(
      '[achievement-popup] Tried to acknowledge, but no achievement found',
    )
    return
  }
  console.log(
    `[achievement-popup] Acknowledging achievement: ${current.label} (id: ${current.id})`,
  )
  await achievementStore.confirmAchievement(current.id)
}

function handleEscapeKeydown(event: KeyboardEvent): boolean {
  if (event.key !== 'Escape') return false
  event.preventDefault()
  event.stopPropagation()
  if (!event.repeat) {
    void acknowledgeAchievement()
  }
  return true
}

function onDialogKeydown(event: KeyboardEvent): void {
  if (handleEscapeKeydown(event)) return
  trapFocusKeydown(event, dialogRef.value)
}

function onWindowKeydown(event: KeyboardEvent): void {
  if (!isOpen.value) return
  if (handleEscapeKeydown(event)) return

  if (event.key === 'Tab' && dialogRef.value) {
    const targetInsideDialog =
      typeof Node !== 'undefined' &&
      event.target instanceof Node &&
      dialogRef.value.contains(event.target)
    if (!targetInsideDialog) {
      trapFocusKeydown(event, dialogRef.value)
    }
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onWindowKeydown)
  }
  if (isOpen.value && achievement.value) {
    void handleDialogOpen(achievement.value.label)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', onWindowKeydown)
  }
  isDialogActive = false
  const returnTarget = previousFocusedElement
  previousFocusedElement = null
  restoreFocus(returnTarget)
})
</script>
