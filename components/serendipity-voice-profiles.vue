<template>
  <section
    class="@container flex flex-col gap-3"
    data-testid="serendipity-voice-profiles"
  >
    <div class="flex items-center justify-between gap-2">
      <p class="font-semibold">Character voices</p>
      <button
        class="btn btn-xs"
        type="button"
        :disabled="settings.busy"
        @click="search"
      >
        Reload
      </button>
    </div>
    <p class="kr-text-dim-xs">
      Private account preferences. Saving does not generate audio or change
      published recordings.
    </p>
    <form class="flex gap-2" @submit.prevent="search">
      <input
        v-model="query"
        class="kr-input-sm min-w-0 flex-1"
        maxlength="100"
        placeholder="Find a bot, character or radio host"
        aria-label="Search voice characters"
      />
      <button class="btn btn-sm" :disabled="settings.busy" type="submit">
        Search
      </button>
    </form>
    <p class="kr-text-dim-xs" role="status">
      {{ settings.choices.length }} companions
      {{ settings.more ? 'loaded so far' : 'available' }}.
      {{ settings.busy && settings.more ? 'Loading remaining pages…' : '' }}
    </p>
    <p v-if="settings.error" class="kr-text-error-xs" role="alert">
      {{ settings.error }}
    </p>
    <form
      v-if="draft"
      class="grid grid-cols-[minmax(0,1fr)] gap-3 @sm:grid-cols-[minmax(100px,180px)_minmax(0,1fr)]"
      @submit.prevent="save"
    >
      <div
        class="aspect-[3/4] max-h-48 w-full max-w-48 overflow-hidden rounded-xl bg-base-200 sm:max-h-none"
      >
        <img
          v-if="selectedPortrait && !failedPortraits.has(selectedPortrait)"
          :src="selectedPortrait"
          :alt="draft.displayName"
          class="size-full object-cover object-top"
          @error="failedPortraits.add(selectedPortrait)"
        />
        <span v-else class="grid size-full place-items-center"
          ><Icon name="kind-icon:butterfly" class="size-16 opacity-40"
        /></span>
      </div>
      <fieldset
        class="flex flex-col gap-3"
        :disabled="settings.saving || !settings.loaded"
      >
        <p class="text-sm font-bold">
          {{ draft.displayName }} ·
          {{
            expectedRevision ? 'Revision ' + expectedRevision : 'New preference'
          }}
        </p>
        <label class="flex flex-col gap-1 text-xs font-semibold">
          Speech engine
          <select
            v-model="engineKind"
            class="select select-bordered w-full"
            @change="changeEngine"
          >
            <option value="device">Local device</option>
            <option value="kokoro">Kokoro (in this browser)</option>
            <option value="qwen-custom">
              Qwen stock voice (planned local backend)
            </option>
            <option v-if="engineKind === 'openai'" value="openai">
              Existing provider voice (not invoked here)
            </option>
          </select>
        </label>
        <div v-if="draft.engine.kind === 'device'" class="flex flex-col gap-1">
          <label class="text-xs font-semibold"
            >Device voice
            <select
              v-model="draft.engine.voiceId"
              class="select select-bordered w-full"
            >
              <option value="">Choose a local voice</option>
              <option
                v-if="draft.engine.voiceId && !deviceVoicePresent"
                :value="draft.engine.voiceId"
              >
                {{ draft.engine.voiceId }} (saved / unavailable)
              </option>
              <option
                v-for="item in settings.deviceVoices"
                :key="item.id"
                :value="item.id"
              >
                {{ item.name }}
              </option>
            </select>
          </label>
          <button
            class="btn btn-xs self-start"
            type="button"
            @click="settings.scanDeviceVoices()"
          >
            Refresh local voices
          </button>
        </div>
        <div
          v-else-if="draft.engine.kind === 'kokoro'"
          class="flex flex-col gap-1"
        >
          <label class="text-xs font-semibold"
            >Kokoro voice
            <select
              v-model="draft.engine.voiceId"
              class="select select-bordered w-full"
            >
              <option
                v-for="item in CHAT_CALL_VOICES"
                :key="item.id"
                :value="item.id"
              >
                {{ item.label }}
              </option>
            </select>
          </label>
          <p class="kr-text-dim-xs">
            {{
              draft.subject.kind === 'assistant'
                ? 'Reads replies aloud in chat, on any device.'
                : 'Also used for calls with this character in Chat Friend unless that chat picks its own voice.'
            }}
          </p>
        </div>
        <template v-else-if="draft.engine.kind === 'qwen-custom'">
          <label class="text-xs font-semibold"
            >Model
            <select
              v-model="modelSize"
              class="select select-bordered w-full"
              @change="changeModel"
            >
              <option value="0.6B">0.6B</option>
              <option value="1.7B">1.7B</option>
            </select>
          </label>
          <label class="text-xs font-semibold"
            >Speaker
            <select
              v-model="draft.engine.voiceId"
              class="select select-bordered w-full"
            >
              <option v-for="speaker in QWEN_CUSTOM_SPEAKERS" :key="speaker">
                {{ speaker }}
              </option>
            </select>
          </label>
          <p class="kr-text-dim-xs">
            Saved preference only; local neural rendering is not yet available.
          </p>
        </template>
        <p v-else-if="draft.engine.kind === 'openai'" class="kr-text-dim-xs">
          Existing provider voice: {{ draft.engine.voiceId }}. No paid request
          is made.
        </p>
        <details class="rounded-lg border border-base-300 p-2">
          <summary class="cursor-pointer text-xs font-semibold">
            Speaking presets and advanced settings
          </summary>
          <div class="mt-2 flex flex-wrap gap-1" aria-label="Speaking presets">
            <button
              v-for="preset in CHARACTER_VOICE_PRESETS"
              :key="preset.name"
              class="btn btn-xs"
              type="button"
              @click="applyPreset(preset)"
            >
              {{ preset.name }}
            </button>
          </div>
          <p class="kr-text-dim-xs">
            Presets adjust rate and pitch without replacing character acting
            direction.
          </p>
          <div class="grid grid-cols-2 gap-2">
            <label class="text-xs font-semibold"
              >Rate
              <input
                v-model.number="draft.rate"
                class="kr-input-sm w-full"
                type="number"
                min="0.5"
                max="2"
                step="0.05"
                required
              />
            </label>
            <label class="text-xs font-semibold"
              >Pitch
              <input
                v-model.number="draft.pitch"
                class="kr-input-sm w-full"
                type="number"
                min="0"
                max="2"
                step="0.05"
                required
              />
            </label>
          </div>
          <label class="text-xs font-semibold"
            >Language
            <input
              v-model="draft.language"
              class="kr-input-sm w-full"
              maxlength="35"
              required
            />
          </label>
          <label class="text-xs font-semibold"
            >Acting direction
            <textarea
              v-model="draft.instructions"
              class="textarea textarea-bordered w-full"
              maxlength="4000"
              rows="3"
            />
          </label>
          <p class="kr-text-dim-xs">
            Reference audio and audio LoRA require verified local resources.
          </p>
        </details>
        <div
          v-if="draft.engine.kind === 'kokoro'"
          class="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="!validDraft || callVoice.live"
            @click="previewKokoro"
          >
            Preview voice
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="callVoice.live"
            @click="callVoice.stopSample()"
          >
            Stop
          </button>
          <p class="kr-text-dim-xs" role="status">
            {{
              callVoice.live
                ? 'Finish the call to preview voices.'
                : callVoice.voiceState === 'loading'
                  ? 'Loading Kokoro ' + callVoice.voiceProgress + '%'
                  : callVoice.voiceEngine === 'device' &&
                      callVoice.voiceState === 'ready'
                    ? 'Kokoro unavailable here; using the device voice.'
                    : 'Runs in this browser. The first preview downloads the model.'
            }}
          </p>
        </div>
        <div
          v-else-if="draft.engine.kind === 'device'"
          class="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="
              !deviceVoicePresent ||
              !validDraft ||
              !voice.connected ||
              voice.playbackBusy
            "
            @click="preview"
          >
            Preview voice
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="!voice.playbackBusy"
            @click="voice.stopPlayback('Playback stopped.')"
          >
            Stop
          </button>
          <p v-if="voice.playbackMessage" class="kr-text-dim-xs" role="status">
            {{ voice.playbackMessage }}
          </p>
          <p v-else class="kr-text-dim-xs">
            Connect the relay and pause the microphone to preview locally.
          </p>
        </div>
        <button
          class="btn btn-primary btn-sm self-start"
          type="submit"
          :disabled="!validDraft"
        >
          Save private voice profile
        </button>
      </fieldset>
    </form>
    <div class="flex items-center justify-between gap-2">
      <p class="font-semibold">Choose your companion</p>
      <div class="flex gap-1">
        <button
          class="btn btn-xs"
          type="button"
          aria-label="Previous characters"
          @click="slide(-1)"
        >
          ‹
        </button>
        <button
          class="btn btn-xs"
          type="button"
          aria-label="Next characters"
          @click="slide(1)"
        >
          ›
        </button>
      </div>
    </div>
    <div
      ref="gallery"
      class="kr-scroll flex shrink-0 snap-x gap-2 overflow-x-auto pb-2"
      aria-label="Character portrait gallery"
      data-testid="serendipity-character-gallery"
    >
      <button
        v-for="item in settings.choices"
        :key="characterVoiceKey(item)"
        type="button"
        class="relative w-24 shrink-0 snap-start overflow-hidden rounded-xl border-2 bg-base-200 text-left sm:w-28"
        :class="
          selectedKey === characterVoiceKey(item)
            ? 'border-primary'
            : 'border-base-300'
        "
        :aria-pressed="selectedKey === characterVoiceKey(item)"
        :disabled="settings.saving || !settings.loaded"
        @click="choose(characterVoiceKey(item))"
      >
        <span class="relative block aspect-[3/4] overflow-hidden">
          <img
            v-if="portraitOf(item) && !failedPortraits.has(portraitOf(item))"
            :src="portraitOf(item)"
            :alt="item.name"
            class="size-full object-cover object-top"
            loading="lazy"
            @error="failedPortraits.add(portraitOf(item))"
          />
          <span
            v-else
            class="grid size-full place-items-center bg-base-300 text-base-content/40"
            ><Icon name="kind-icon:butterfly" class="size-12"
          /></span>
        </span>
        <span class="block truncate px-2 py-1 text-xs font-bold">{{
          item.name
        }}</span>
        <span class="block px-2 pb-1 text-xs opacity-70"
          >{{ item.kind
          }}{{ savedKeys.has(characterVoiceKey(item)) ? ' · saved' : '' }}</span
        >
      </button>
    </div>
    <button
      v-if="settings.more && !settings.busy"
      class="btn btn-outline btn-xs self-start"
      type="button"
      @click="loadMore"
    >
      Retry remaining companions
    </button>
    <div
      v-if="savedBot"
      class="flex flex-col gap-2 rounded-xl border border-base-300 p-3"
    >
      <p class="font-semibold">Talk to {{ savedBot.displayName }}</p>
      <p class="kr-text-dim-xs">
        Uses the saved voice profile, not unsaved edits.
      </p>
      <form class="flex gap-2" @submit.prevent="ask">
        <input
          v-model="question"
          class="kr-input-sm min-w-0 flex-1"
          maxlength="1800"
          placeholder="Ask your character…"
          aria-label="Character question"
          required
        />
        <button
          class="btn btn-primary btn-sm"
          type="submit"
          :disabled="!voice.connected || voice.sending || !question.trim()"
        >
          Ask
        </button>
      </form>
      <label
        v-if="savedBot.engine.kind === 'device'"
        class="flex items-center gap-2 text-xs"
      >
        <input v-model="speakReply" type="checkbox" class="toggle toggle-xs" />
        Speak completed replies with the saved device voice
      </label>
      <p
        v-if="voice.characterReplyMessage"
        class="kr-text-dim-xs"
        role="status"
      >
        {{ voice.characterReplyMessage }}
      </p>
      <p
        v-if="voice.characterReply?.state === 'done'"
        class="whitespace-pre-wrap text-sm"
      >
        {{ voice.characterReply.text }}
      </p>
      <p v-if="voice.playbackMessage" class="kr-text-dim-xs" role="status">
        {{ voice.playbackMessage }}
      </p>
      <button
        v-if="voice.characterWaiting || voice.playbackBusy"
        type="button"
        class="btn btn-ghost btn-xs self-start"
        @click="voice.cancelCharacterReply()"
      >
        Stop following / speaking
      </button>
    </div>
    <p v-if="message" class="kr-text-dim-xs" role="status">{{ message }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSerendipityVoiceStore } from '@/stores/serendipityVoiceStore'
import {
  useSerendipityVoiceProfileStore,
  type VoiceCatalogChoice,
} from '@/stores/serendipityVoiceProfileStore'
import { useSerendipityStageArtStore } from '@/stores/serendipityStageArtStore'
import { useChatFriendCallStore } from '@/stores/chatFriendCallStore'
import { CHAT_CALL_VOICES } from '@/utils/chatFriendCall'
import {
  characterVoiceKey,
  CHARACTER_VOICE_PRESETS,
  QWEN_CUSTOM_SPEAKERS,
  type CharacterVoiceProfile,
  type VoicePreset,
} from '@/utils/characterVoiceProfile'
import { DEFAULT_SERENDIPITY_KEY } from '@/utils/serendipityPortrait'
import { DEFAULT_REPLY_VOICE } from '@/utils/serendipityReplySpeech'
import { parseVoiceSettingSave } from '@/utils/characterVoiceStorage'
import { radioVoiceProfile, voiceCard } from '@/utils/slimeCity/radio/voices'

const settings = useSerendipityVoiceProfileStore()
const stageArt = useSerendipityStageArtStore()
const voice = useSerendipityVoiceStore()
const callVoice = useChatFriendCallStore()
const query = ref('')
const selectedKey = ref('')
const gallery = ref<HTMLElement | null>(null)
const failedPortraits = ref(new Set<string>())
function portraitOf(item: VoiceCatalogChoice) {
  if (item.kind !== 'assistant') return item.portrait
  return (
    (item.id === 'sabrina'
      ? stageArt.images.sabrina
      : stageArt.images.serendipity) || ''
  )
}
const selectedChoice = computed(() =>
  settings.choices.find(
    (item) => characterVoiceKey(item) === selectedKey.value,
  ),
)
const selectedPortrait = computed(() =>
  selectedChoice.value ? portraitOf(selectedChoice.value) : '',
)
function slide(direction: number) {
  const el = gallery.value
  if (el)
    el.scrollBy({
      left: direction * Math.max(140, el.clientWidth * 0.85),
      behavior: 'smooth',
    })
}
function startingKey() {
  const focus = settings.takeFocus()
  return focus &&
    settings.choices.some((item) => characterVoiceKey(item) === focus)
    ? focus
    : DEFAULT_SERENDIPITY_KEY
}
function choose(key: string) {
  selectedKey.value = key
  select()
}
async function loadMore() {
  if (await settings.loadRemaining()) {
    if (!selectedKey.value) {
      selectedKey.value = DEFAULT_SERENDIPITY_KEY
      select()
    }
  }
}
const draft = ref<CharacterVoiceProfile | null>(null)
const expectedRevision = ref(0)
const engineKind = ref<'device' | 'kokoro' | 'qwen-custom' | 'openai'>('device')
const modelSize = ref<'0.6B' | '1.7B'>('0.6B')
const message = ref('')
const question = ref('')
const speakReply = ref(false)
const savedBot = computed(() =>
  settings.loaded
    ? settings.profiles.find(
        (item) =>
          item.subject.kind === 'bot' &&
          characterVoiceKey(item.subject) === selectedKey.value,
      )
    : undefined,
)
async function ask() {
  if (!savedBot.value || !question.value.trim()) return
  await voice.askCharacter(savedBot.value, question.value, speakReply.value)
}
const revisions = {
  '0.6B': '85e237c12c027371202489a0ec509ded67b5e4b5',
  '1.7B': '0c0e3051f131929182e2c023b9537f8b1c68adfe',
} as const
const savedKeys = computed(
  () =>
    new Set(settings.profiles.map((item) => characterVoiceKey(item.subject))),
)
const deviceVoicePresent = computed(() => {
  const engine = draft.value?.engine
  return (
    engine?.kind === 'device' &&
    settings.deviceVoices.some((item) => item.id === engine.voiceId)
  )
})
const validDraft = computed(() => {
  try {
    return (
      !!draft.value &&
      !!parseVoiceSettingSave({
        profile: draft.value,
        expectedRevision: expectedRevision.value,
      })
    )
  } catch {
    return false
  }
})
async function search() {
  voice.cancelCharacterReply()
  question.value = ''
  speakReply.value = false
  selectedKey.value = ''
  draft.value = null
  message.value = ''
  if (await settings.refresh(query.value)) selectStarting()
}
function selectStarting() {
  if (selectedKey.value || !settings.loaded) return
  selectedKey.value = startingKey()
  select()
}
watch(() => settings.loaded, selectStarting)
function select() {
  voice.cancelCharacterReply()
  question.value = ''
  speakReply.value = false
  message.value = ''
  const choice = settings.choices.find(
    (item) => characterVoiceKey(item) === selectedKey.value,
  )
  if (!choice) {
    draft.value = null
    return
  }
  const saved = settings.profiles.find(
    (item) => characterVoiceKey(item.subject) === selectedKey.value,
  )
  const card = choice.kind === 'radio' ? voiceCard(choice.id) : null
  const initial: CharacterVoiceProfile =
    saved ??
    (card
      ? radioVoiceProfile(card)
      : {
          version: 1,
          revision: 1,
          subject: { kind: choice.kind, id: choice.id },
          displayName: choice.name,
          engine:
            choice.kind === 'assistant'
              ? { kind: 'kokoro', voiceId: DEFAULT_REPLY_VOICE }
              : {
                  kind: 'device',
                  voiceId: settings.deviceVoices[0]?.id ?? '',
                },
          instructions: '',
          language: 'en',
          rate: 1,
          pitch: 1,
        })
  expectedRevision.value = saved?.revision ?? 0
  draft.value = {
    ...(JSON.parse(JSON.stringify(initial)) as CharacterVoiceProfile),
    revision: expectedRevision.value + 1,
  }
  if (draft.value.engine.kind === 'qwen-reference' || draft.value.adapter) {
    draft.value = null
    message.value =
      'This reference or adapter requires the verified resource editor.'
    return
  }
  engineKind.value = draft.value.engine.kind
  if (draft.value.engine.kind === 'qwen-custom')
    modelSize.value = draft.value.engine.model
}
function changeEngine() {
  voice.stopPlayback()
  callVoice.stopSample()
  if (!draft.value) return
  if (engineKind.value === 'device')
    draft.value.engine = {
      kind: 'device',
      voiceId: settings.deviceVoices[0]?.id ?? '',
    }
  else if (engineKind.value === 'kokoro')
    draft.value.engine = { kind: 'kokoro', voiceId: 'af_heart' }
  else if (engineKind.value === 'qwen-custom')
    draft.value.engine = {
      kind: 'qwen-custom',
      model: modelSize.value,
      revision: revisions[modelSize.value],
      voiceId: 'Ryan',
    }
}
function changeModel() {
  if (draft.value?.engine.kind !== 'qwen-custom') return
  draft.value.engine = {
    ...draft.value.engine,
    model: modelSize.value,
    revision: revisions[modelSize.value],
  }
}
function applyPreset(preset: VoicePreset) {
  if (!draft.value) return
  draft.value.rate = preset.rate
  draft.value.pitch = preset.pitch
}
async function save() {
  if (!draft.value || !validDraft.value) return
  message.value = ''
  if (await settings.save(draft.value, expectedRevision.value)) {
    select()
    message.value = 'Private voice profile saved.'
  }
}
function previewKokoro() {
  if (draft.value?.engine.kind !== 'kokoro' || !validDraft.value) return
  voice.stopPlayback()
  callVoice.sampleVoice(
    draft.value.engine.voiceId,
    'Hello! This is ' + draft.value.displayName + '.',
    draft.value.rate,
  )
}
function preview() {
  if (draft.value && validDraft.value)
    void voice.playDeviceVoice(
      draft.value,
      'Hello! This is a sample of my Serendipity voice.',
    )
}
watch(
  () => settings.deviceVoices,
  (voices) => {
    if (
      draft.value?.engine.kind === 'device' &&
      !draft.value.engine.voiceId &&
      expectedRevision.value === 0 &&
      voices[0]
    )
      draft.value.engine.voiceId = voices[0].id
  },
)
onBeforeUnmount(() => {
  voice.cancelCharacterReply()
  callVoice.stopSample()
  if (import.meta.client)
    window.speechSynthesis?.removeEventListener(
      'voiceschanged',
      settings.scanDeviceVoices,
    )
})
onMounted(() => {
  window.speechSynthesis?.addEventListener(
    'voiceschanged',
    settings.scanDeviceVoices,
  )
  settings.scanDeviceVoices()
  void settings.open()
  selectStarting()
})
</script>
