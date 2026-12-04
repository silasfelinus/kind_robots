<!-- /components/content/weird/rebel-button.vue -->
<template>
  <main class="kr-unbound">
    <header-page-bar v-if="reviewerMode">
      <h2 class="kr-text-black-base flex min-w-0 items-center gap-2 px-1">
        <Icon name="kind-icon:button" class="kr-icon-5 shrink-0 text-primary" />
        <span class="truncate">Art Reviewer</span>
      </h2>
    </header-page-bar>
    <div
      v-if="reviewerMode"
      class="flex flex-col gap-4 m-2 p-2 rounded-2xl border bg-(--kr-surface-sunken)"
    >
      <button
        class="btn btn-ghost self-start"
        type="button"
        @click="returnToFinale"
      >
        Back to the finale
      </button>
      <rebel-art-reviewer />
      <div class="bg-base-300 p-4 rounded-2xl shadow-lg">
        <click-leaderboard class="rounded-2xl m-2 p-2" />
      </div>
    </div>
    <div
      v-else
      class="hero flex flex-col items-center justify-center bg-(--kr-surface-sunken) rounded-2xl border m-2 min-h-full w-full"
    >
      <div
        class="flex flex-col md:flex-row items-center justify-center w-full h-full space-y-4 md:space-y-0 md:space-x-4"
      >
        <!-- Left Section -->
        <div
          class="flex flex-col items-center w-full md:w-1/3 space-y-4 m-2 p-2"
        >
          <div class="bg-base-300 p-4 rounded-2xl shadow-lg">
            <click-leaderboard class="rounded-2xl m-2 p-2" />
          </div>
          <transition name="slide-fade">
            <div
              v-if="state.topScore >= 20 && state.pressCount >= 1"
              class="bg-accent p-4 rounded-2xl shadow-lg border m-2"
            >
              <h2 class="text-xl">Last Achievement</h2>
              <p class="text-lg">
                {{ state.lastAchievement }}
              </p>
            </div>
          </transition>
          <transition name="slide-fade-slow">
            <div
              v-if="state.topScore >= 21 && state.pressCount >= 1"
              class="bg-base-300 p-4 rounded-2xl shadow-lg border m-2"
            >
              <p class="text-lg">
                Previous message: {{ state.previousMessage }}
              </p>
            </div>
          </transition>
        </div>

        <!-- Center Section -->
        <div class="flex flex-col items-center w-full md:w-1/3 space-y-4">
          <section
            v-if="finaleOpen"
            class="w-full rounded-2xl border bg-base-200 p-4 space-y-3"
            aria-labelledby="rebel-finale-title"
            data-testid="rebel-finale"
          >
            <h2 id="rebel-finale-title" class="text-xl font-bold">
              You beat the button!
            </h2>
            <p>100 presses. What will you rebel against next?</p>
            <div class="grid gap-2">
              <button
                class="btn btn-primary"
                type="button"
                @click="continueRun"
              >
                Keep pressing for a high score
              </button>
              <button
                class="btn btn-secondary"
                type="button"
                :disabled="reviewOpening"
                @click="openReviewer"
              >
                Rate art
              </button>
              <button
                class="btn btn-outline"
                type="button"
                @click="shareOpen = !shareOpen"
              >
                Share the malaria-net fundraiser
              </button>
              <a
                class="btn btn-outline"
                :href="fundraiserUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                Donate to fight malaria
              </a>
            </div>
            <p v-if="reviewMessage" role="status">{{ reviewMessage }}</p>
            <div v-if="shareOpen" class="space-y-2">
              <label for="rebel-share-post" class="block font-bold">
                Your ready-to-share post
              </label>
              <textarea
                id="rebel-share-post"
                class="textarea textarea-bordered w-full"
                :value="fundraiserPost"
                readonly
                rows="4"
              />
              <button class="btn btn-sm" type="button" @click="copyFundraiser">
                Copy post
              </button>
              <p v-if="shareMessage" role="status">{{ shareMessage }}</p>
              <p class="text-sm">
                Paste it into your own social account. Nothing is posted
                automatically.
              </p>
            </div>
          </section>
          <div
            v-else
            class="relative w-full h-60 overflow-hidden rounded-lg"
            data-testid="rebel-stage"
          >
            <div
              ref="buttonRef"
              :class="`button absolute w-full h-60 rounded-lg flex items-center justify-center transition-all duration-500 text-2xl border font-bold shadow-lg p-2 cursor-pointer ${
                state.pressed
                  ? 'bg-accent text-default'
                  : 'bg-primary text-default'
              }`"
              :style="buttonStyle"
              @click="pressedButton"
            >
              {{ state.buttonText }}
            </div>
            <div
              v-for="n in rebelStore.stage.walls"
              :key="n"
              class="absolute inset-y-0 w-3 bg-base-content/70 rounded pointer-events-none"
              :style="{ left: `${n * 18}%` }"
              aria-hidden="true"
            ></div>
            <rebel-encounter
              v-if="rebelStore.activeEncounter"
              :kind="rebelStore.activeEncounter"
              :seed="rebelStore.seed"
              @done="rebelStore.resolveEncounter"
            />
          </div>
          <button
            v-if="!finaleOpen && state.topScore >= ART_REVIEW_UNLOCK_CLICKS"
            class="btn btn-ghost btn-sm"
            type="button"
            @click="finaleOpen = true"
          >
            Return to the finale
          </button>
          <div v-if="state.pressed" class="text-center">
            <button
              class="btn btn-ghost btn-sm rounded-xl mb-4"
              @click="openResetPopup"
            >
              Reset
            </button>
            <p class="text-lg">
              Button has been pressed {{ state.pressCount }} times.
            </p>
          </div>
        </div>

        <!-- Right Section -->
        <div class="flex flex-col items-center w-full md:w-1/3 space-y-4">
          <transition name="slide-fade">
            <div
              v-if="state.showLeaderboard && state.topScore >= 10"
              class="bg-accent p-4 rounded-2xl shadow-lg border m-2"
            >
              <h2 class="text-2xl mb-2">Leaderboard</h2>
              <p class="text-lg">Top Score: {{ state.topScore }}</p>
            </div>
          </transition>
          <transition name="slide-fade-slow">
            <div
              v-if="state.topScore >= 30"
              class="bg-base-300 p-4 rounded-2xl shadow-lg border m-2"
            >
              <!-- Butterfly Toggle Component -->
              You've unlocked our mascot AMI - The Anti-Malaria Intelligence.
              AMI's job is to flutter around (for now), but eventually she'll
              help raise funds to fight malaria.
              <swarm-icon />
            </div>
          </transition>
          <transition name="slide-fade-slow">
            <div
              v-if="state.topScore >= 40"
              class="bg-base-300 p-4 rounded-2xl shadow-lg border m-2"
            >
              <!-- Theme Select -->
              Feel free to change the theme!
              <theme-toggle />
            </div>
          </transition>
        </div>
      </div>
      <!-- Reset Popup -->
      <transition name="slide-fade">
        <div
          v-if="state.showResetPopup"
          class="pointer-events-auto fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          @click.self="state.showResetPopup = false"
        >
          <div class="w-full max-w-sm kr-panel-flat p-6 shadow-2xl">
            <p>Are you sure you want to reset the leaderboard?</p>
            <div class="flex justify-end space-x-4 mt-4">
              <button
                class="kr-btn-ghost-md"
                @click="state.showResetPopup = false"
              >
                Cancel
              </button>
              <button class="btn btn-error rounded-xl" @click="reset">
                Confirm
              </button>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </main>
</template>

<script setup lang="ts">
import { reactive, onMounted, ref, computed, watch } from 'vue'
import confetti from 'canvas-confetti'
import responses from '../../assets/buttonResponses'
import achievements from '../../assets/buttonAchievements'
import { useUserStore } from '../../stores/userStore'
import { useAchievementStore } from '@/stores/achievementStore'
import { useRebelButtonStore } from '@/stores/rebelButtonStore'
import { ART_REVIEW_UNLOCK_CLICKS } from '@/utils/artReview'

const userStore = useUserStore()

const achievementStore = useAchievementStore()

const rebelStore = useRebelButtonStore()

const state = reactive({
  pressed: false,
  pressCount: computed({
    get: () => rebelStore.pressCount,
    set: (v: number) => (rebelStore.pressCount = v),
  }),
  topScore: computed({
    get: () => rebelStore.topScore,
    set: (v: number) => (rebelStore.topScore = v),
  }),
  buttonText: 'Do Not Press this Button',
  showLeaderboard: true,
  showResetPopup: false,
  resetConfirmed: false,
  previousMessage: '',
  lastAchievement: '',
})
const buttonRef = ref<HTMLElement | null>(null)
const reviewerMode = ref(false)
const finaleOpen = ref(false)
const shareOpen = ref(false)
const shareMessage = ref('')
const reviewMessage = ref('')
const reviewOpening = ref(false)
const fundraiserUrl = 'https://againstmalaria.com/amibot'
const fundraiserPost = `I beat the Rebel Button! Help turn a little rebellion into mosquito nets that protect people from malaria: ${fundraiserUrl}`

function continueRun() {
  finaleOpen.value = false
}

function returnToFinale() {
  reviewerMode.value = false
  finaleOpen.value = true
}

async function openReviewer() {
  reviewMessage.value = ''
  if (!userStore.isLoggedIn) {
    reviewMessage.value = 'Sign in to save your score and rate art.'
    return
  }
  if (reviewOpening.value) return
  reviewOpening.value = true
  try {
    if ((userStore.clickRecord ?? 0) < ART_REVIEW_UNLOCK_CLICKS) {
      const result = await achievementStore.updateClickRecord(state.topScore)
      if (result !== 'Updated') {
        reviewMessage.value = 'Could not save your score. Please try again.'
        return
      }
    }
    reviewerMode.value = true
  } finally {
    reviewOpening.value = false
  }
}

async function copyFundraiser() {
  try {
    await navigator.clipboard.writeText(fundraiserPost)
    shareMessage.value = 'Copied. Share it wherever you like!'
  } catch {
    shareMessage.value = 'Select and copy the post above.'
  }
}

// From press 11 the button wanders its stage and shrinks (rebelButtonStage.ts).
const buttonStyle = computed(() => {
  const st = rebelStore.stage
  if (!st.rebelling) return {}
  return {
    left: `${st.x}%`,
    top: `${st.y}%`,
    width: `${Math.round(st.scale * 100)}%`,
    height: `${Math.round(st.scale * 100)}%`,
    transform: 'translate(-50%, -50%)',
  }
})

onMounted(() => {
  rebelStore.loadTopScore(userStore.clickRecord ?? 0)
})

watch(
  () => userStore.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) {
      rebelStore.loadTopScore(
        Math.max(state.topScore, userStore.clickRecord ?? 0),
      )
    } else if (reviewerMode.value) {
      returnToFinale()
    }
  },
)
const pressedButton = () => {
  if (finaleOpen.value || rebelStore.activeEncounter) return
  state.pressed = true
  rebelStore.press()

  const tempMessage = state.buttonText // Store the current message temporarily

  if (state.pressCount === ART_REVIEW_UNLOCK_CLICKS) {
    finaleOpen.value = true
    achievementStore.rewardAchievementByCode('rebel-button')
  }

  // Save to localStorage every 10 clicks to optimize performance
  if (state.pressCount % 10 === 0) {
    rebelStore.saveTopScore()

    submitTopScore()
  }

  let isAchievement = false

  achievements.forEach((achievement) => {
    if (state.pressCount === achievement.count) {
      state.buttonText = achievement.message
      state.lastAchievement = achievement.message // Store the last achievement message
      triggerConfetti()
      isAchievement = true
    }
  })

  if (!isAchievement) {
    const next =
      responses[Math.floor(Math.random() * responses.length)] ??
      'The button stares back at you.'

    state.buttonText = next
  }

  state.previousMessage = tempMessage // Set the previous message after updating the buttonText
}
const submitTopScore = async () => {
  const updateStatus = await achievementStore.updateClickRecord(state.topScore)
  if (updateStatus === 'Updated') {
    // Refresh the leaderboard
    await achievementStore.fetchHighClickScores()
  }
}

const triggerConfetti = () => {
  if (buttonRef.value) {
    const { top, left, width } = buttonRef.value.getBoundingClientRect() // This will now work
    confetti({
      particleCount: 100 + state.pressCount * 10,
      spread: 70,
      origin: {
        y: top / window.innerHeight,
        x: (left + width / 2) / window.innerWidth,
      },
    })
  }
}
const openResetPopup = () => {
  state.showResetPopup = true
}

const reset = () => {
  state.pressed = false
  state.buttonText = 'Do Not Press this Button'
  rebelStore.reset()
  finaleOpen.value = false
  shareOpen.value = false
  shareMessage.value = ''
  reviewMessage.value = ''
  state.showResetPopup = false
}
</script>

<style>
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: opacity 1s;
}
.slide-fade-enter,
.slide-fade-leave-to {
  opacity: 0;
}
.slide-fade-slow-enter-active,
.slide-fade-slow-leave-active {
  transition: opacity 2s;
}
.slide-fade-slow-enter,
.slide-fade-slow-leave-to {
  opacity: 0;
}
</style>
