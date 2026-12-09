<template>
  <form
    class="@container flex flex-col gap-3"
    data-testid="slime-radio-editor"
    @submit.prevent="save"
  >
    <div class="grid gap-2 @md:grid-cols-2">
      <label class="form-control">
        <span class="label-text text-xs font-bold">Title</span>
        <input
          v-model="draft.title"
          class="input input-bordered input-sm"
          maxlength="255"
        />
      </label>
      <label class="form-control">
        <span class="label-text text-xs font-bold">
          {{ entry.kind === 'song' ? 'Artist' : 'Cast credit' }}
        </span>
        <input
          v-model="draft.artist"
          class="input input-bordered input-sm"
          maxlength="255"
        />
      </label>
      <label class="form-control">
        <span class="label-text text-xs font-bold">Station</span>
        <select
          v-model="draft.station"
          class="select select-bordered select-sm"
        >
          <option
            v-for="station in radio.stations"
            :key="station.id"
            :value="station.id"
          >
            {{ station.name }} · {{ station.dial }}
          </option>
        </select>
      </label>
      <label v-if="entry.kind === 'segment'" class="form-control">
        <span class="label-text text-xs font-bold">Segment type</span>
        <select
          v-model="draft.segmentType"
          class="select select-bordered select-sm"
        >
          <option v-for="type in RADIO_SEGMENT_TYPES" :key="type" :value="type">
            {{ type }}
          </option>
        </select>
      </label>
      <label v-else class="form-control">
        <span class="label-text text-xs font-bold">Genre</span>
        <input
          v-model="draft.genre"
          class="input input-bordered input-sm"
          maxlength="255"
          data-testid="slime-radio-genre"
        />
      </label>
    </div>

    <label class="form-control">
      <span class="label-text text-xs font-bold">Pitch: why it is awesome</span>
      <textarea
        v-model="draft.pitch"
        class="textarea textarea-bordered text-sm"
        rows="4"
        maxlength="4000"
      />
    </label>

    <template v-if="songDoc">
      <label class="form-control">
        <span class="label-text text-xs font-bold">
          Sound (ACE-Step style tags)
        </span>
        <textarea
          v-model="draft.styleTags"
          class="textarea textarea-bordered text-xs"
          rows="2"
          maxlength="1000"
        />
      </label>
      <div class="grid grid-cols-3 gap-2">
        <label class="form-control">
          <span class="label-text text-xs font-bold">BPM</span>
          <input
            v-model.number="songDoc.bpm"
            type="number"
            min="40"
            max="220"
            class="input input-bordered input-sm"
          />
        </label>
        <label class="form-control">
          <span class="label-text text-xs font-bold">Seconds</span>
          <input
            v-model.number="songDoc.durationSec"
            type="number"
            min="30"
            max="300"
            class="input input-bordered input-sm"
          />
        </label>
        <label class="form-control">
          <span class="label-text text-xs font-bold">Key</span>
          <input
            v-model="songDoc.keyscale"
            class="input input-bordered input-sm"
            placeholder="E minor"
          />
        </label>
      </div>
      <label class="flex items-center gap-2 text-sm">
        <input
          v-model="songDoc.instrumental"
          type="checkbox"
          class="checkbox checkbox-sm"
          data-testid="slime-radio-instrumental"
        />
        Instrumental (no vocals)
      </label>
      <div
        v-if="!songDoc.instrumental"
        class="flex flex-col gap-2"
        data-testid="slime-radio-lyrics"
      >
        <div class="flex items-center gap-2">
          <strong class="text-sm">Lyrics</strong>
          <button
            type="button"
            class="btn btn-ghost btn-xs ml-auto"
            @click="songDoc.lyrics.push(emptyLyricSection())"
          >
            + Section
          </button>
        </div>
        <div
          v-for="(section, sectionIndex) in songDoc.lyrics"
          :key="sectionIndex"
          class="rounded-xl border border-base-300 bg-base-100 p-2"
        >
          <div class="mb-1 flex items-center gap-2">
            <select
              v-model="section.kind"
              class="select select-bordered select-xs"
            >
              <option
                v-for="kind in RADIO_SECTION_KINDS"
                :key="kind"
                :value="kind"
              >
                {{ kind }}
              </option>
            </select>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              :disabled="sectionIndex === 0"
              aria-label="Move section up"
              @click="move(songDoc.lyrics, sectionIndex, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs text-error ml-auto"
              @click="songDoc.lyrics.splice(sectionIndex, 1)"
            >
              Remove
            </button>
          </div>
          <div
            v-for="(_, lineIndex) in section.lines"
            :key="lineIndex"
            class="flex items-center gap-1"
          >
            <input
              v-model="section.lines[lineIndex]"
              class="input input-ghost input-xs w-full"
              maxlength="400"
            />
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              aria-label="Remove line"
              @click="section.lines.splice(lineIndex, 1)"
            >
              ×
            </button>
          </div>
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            @click="section.lines.push('')"
          >
            + Line
          </button>
        </div>
      </div>
    </template>

    <div
      v-if="segmentDoc"
      class="flex flex-col gap-2"
      data-testid="slime-radio-script"
    >
      <div class="flex flex-wrap items-center gap-2">
        <strong class="text-sm">Script</strong>
        <button
          type="button"
          class="btn btn-ghost btn-xs ml-auto"
          @click="segmentDoc.script.push(emptyScriptLine(lastSpeaker))"
        >
          + Line
        </button>
        <select
          class="select select-bordered select-xs"
          aria-label="Add sound effect"
          @change="addSfx"
        >
          <option value="">+ Effect</option>
          <option v-for="sfx in RADIO_SFX" :key="sfx" :value="sfx">
            {{ sfx }}
          </option>
        </select>
      </div>
      <div
        v-for="(line, index) in segmentDoc.script"
        :key="index"
        class="rounded-xl border border-base-300 bg-base-100 p-2"
      >
        <div class="flex items-center gap-1">
          <template v-if="'speaker' in line">
            <select
              v-model="line.speaker"
              class="select select-bordered select-xs max-w-48"
            >
              <option
                v-for="voice in radio.voices"
                :key="voice.id"
                :value="voice.id"
              >
                {{ voice.name }}
              </option>
            </select>
          </template>
          <span v-else class="badge badge-accent badge-sm">
            effect · {{ line.sfx }}
          </span>
          <button
            type="button"
            class="btn btn-ghost btn-xs ml-auto"
            :disabled="index === 0"
            aria-label="Move line up"
            @click="move(segmentDoc.script, index, -1)"
          >
            ↑
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            aria-label="Remove line"
            @click="segmentDoc.script.splice(index, 1)"
          >
            ×
          </button>
        </div>
        <template v-if="'speaker' in line">
          <textarea
            v-model="line.text"
            class="textarea textarea-ghost textarea-sm mt-1 w-full"
            rows="2"
            maxlength="400"
          />
          <input
            v-model="line.direction"
            class="input input-ghost input-xs w-full italic opacity-80"
            placeholder="Direction (optional), e.g. whispering, panicked"
            maxlength="400"
          />
        </template>
      </div>
    </div>

    <div class="sticky bottom-0 flex flex-wrap gap-2 bg-base-200 py-2">
      <button
        type="submit"
        class="btn btn-primary btn-sm"
        :disabled="radio.saving || !dirty"
        data-testid="slime-radio-save"
      >
        Save
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="!dirty"
        @click="reset"
      >
        Revert
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-sm text-error ml-auto"
        @click="confirmRemove"
      >
        Remove
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  emptyLyricSection,
  emptyScriptLine,
  useSlimeCityRadioStore,
  type RadioEntry,
  type RadioEntryDraft,
} from '~/stores/slimeCityRadioStore'
import {
  isRadioSfx,
  RADIO_SECTION_KINDS,
  RADIO_SEGMENT_TYPES,
  RADIO_SFX,
  type RadioSegmentDoc,
  type RadioSongDoc,
} from '~/utils/slimeCity/radio/doc'

const props = defineProps<{ entry: RadioEntry }>()
const radio = useSlimeCityRadioStore()

function snapshot(entry: RadioEntry): RadioEntryDraft {
  return JSON.parse(
    JSON.stringify({
      title: entry.title,
      artist: entry.artist,
      station: entry.station,
      pitch: entry.pitch,
      genre: entry.genre,
      styleTags: entry.styleTags,
      segmentType: entry.segmentType,
      doc: entry.doc,
    }),
  )
}

const draft = ref<RadioEntryDraft>(snapshot(props.entry))
const baseline = ref(JSON.stringify(draft.value))
const dirty = computed(() => JSON.stringify(draft.value) !== baseline.value)
const songDoc = computed(() =>
  props.entry.kind === 'song' ? (draft.value.doc as RadioSongDoc) : null,
)
const segmentDoc = computed(() =>
  props.entry.kind === 'segment' ? (draft.value.doc as RadioSegmentDoc) : null,
)
const lastSpeaker = computed(() => {
  const lines = segmentDoc.value?.script ?? []
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]
    if (line && 'speaker' in line) return line.speaker
  }
  return radio.voices[0]?.id ?? 'mother-static'
})

function reset() {
  draft.value = snapshot(props.entry)
  baseline.value = JSON.stringify(draft.value)
}

function move<T>(list: T[], index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= list.length) return
  const [item] = list.splice(index, 1)
  if (item !== undefined) list.splice(target, 0, item)
}

function addSfx(event: Event) {
  const select = event.target as HTMLSelectElement
  if (isRadioSfx(select.value))
    segmentDoc.value?.script.push({ sfx: select.value })
  select.value = ''
}

async function save() {
  if (await radio.save(props.entry.id, draft.value)) reset()
}

async function confirmRemove() {
  if (window.confirm(`Remove "${props.entry.title}" from the radio?`)) {
    await radio.remove(props.entry.id)
  }
}

watch(() => props.entry.id, reset)
</script>
