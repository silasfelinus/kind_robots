<template>
  <section
    class="kr-surface kr-scroll relative isolate h-full min-h-0 overflow-y-auto bg-[#140e1b] text-[#fff4d9]"
  >
    <SlimeCityArtwork
      class="pointer-events-none absolute inset-0 -z-10 opacity-30 [&_img]:h-full [&_img]:w-full [&_img]:object-cover"
      :image-id="slimeArtId('ui', 'title-splash')"
      :fallback-image-id="slimeArtId('districts', 'pitworks')"
      alt=""
      compact
      aria-hidden="true"
    />
    <header-page-bar console-theme="slime-city">
      <NuxtLink to="/play/slime-city" class="btn btn-ghost btn-sm">
        Back to Slime City
      </NuxtLink>
    </header-page-bar>
    <div class="mx-auto flex min-h-full max-w-2xl flex-col justify-center p-4">
      <div
        class="border-2 border-[#ff299e] bg-[#140e1bf2] p-4 shadow-[5px_5px_0_#ff299e] sm:p-6"
      >
        <p class="text-xs font-black tracking-widest text-[#ff91d2]">
          SLIME CITY · ALPHA
        </p>
        <h2 class="text-3xl font-black italic text-[#d5ff22] sm:text-5xl">
          Letters from the gutter
        </h2>
        <p class="mt-2 text-sm">
          Bugs, balance complaints, card ideas, requests and other dispatches.
          Your message goes privately to the developer. No Meat required.
        </p>
        <form class="mt-4 grid gap-3" @submit.prevent="feedback.submit()">
          <label class="grid gap-1 text-sm font-bold">
            Your message
            <textarea
              v-model="feedback.message"
              class="textarea textarea-bordered w-full bg-[#20132a] text-[#fff4d9]"
              rows="5"
              required
              maxlength="4000"
              placeholder="What's happening in the city?"
              :disabled="feedback.submitting"
              data-testid="slime-feedback-message"
              @input="feedback.clearStatus()"
            />
          </label>
          <label class="grid gap-1 text-sm font-bold">
            Reply email (optional)
            <input
              v-model="feedback.replyEmail"
              class="input input-bordered w-full bg-[#20132a] text-[#fff4d9]"
              type="email"
              maxlength="254"
              autocomplete="email"
              :disabled="feedback.submitting"
              @input="feedback.clearStatus()"
            />
          </label>
          <div class="hidden" aria-hidden="true">
            <label>
              Leave this blank
              <input
                v-model="feedback.website"
                tabindex="-1"
                autocomplete="off"
              />
            </label>
          </div>
          <p v-if="feedback.error" role="alert" class="text-sm text-[#ff91d2]">
            {{ feedback.error }}
          </p>
          <p
            v-if="feedback.sent"
            role="status"
            class="text-sm font-bold text-[#d5ff22]"
          >
            Dispatch delivered. Thanks for helping shape Slime City!
          </p>
          <button
            type="submit"
            class="btn w-full border-[#d5ff22] bg-[#d5ff22] font-black text-[#140e1b]"
            :disabled="feedback.submitting || !feedback.message.trim()"
            data-testid="slime-feedback-submit"
          >
            {{ feedback.submitting ? 'Sending…' : 'Send to the developer' }}
          </button>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useSlimeCityFeedbackStore } from '~/stores/slimeCityFeedback'
import { slimeArtId } from '~/utils/slimeCity/artManifest'

const feedback = useSlimeCityFeedbackStore()
</script>
