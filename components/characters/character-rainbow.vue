<!-- /components/characters/character-rainbow.vue -->
<!-- What shaped a character, what it makes and who it is on Rainbow
     Butterflies, each in one place. Its card, its page and Serendipity all show
     this panel, so there is one way in and one place to change it. -->
<template>
  <section
    class="@container flex flex-col gap-4"
    aria-label="Beliefs, crafts and Rainbow Butterflies"
    data-testid="character-rainbow"
  >
    <p v-if="creative.error" class="text-sm text-error" role="alert">
      {{ creative.error }}
    </p>
    <p
      v-else-if="creative.notice"
      class="text-sm font-semibold text-success"
      role="status"
    >
      {{ creative.notice }}
    </p>
    <div v-if="!view && creative.loading" class="grid p-4">
      <span class="loading loading-spinner mx-auto" aria-label="Loading" />
    </div>

    <template v-if="view">
      <character-mind v-if="view.mind" :mind="view.mind" />

      <div>
        <h3 class="mb-1.5 flex items-center gap-1.5 text-sm font-black">
          <icon name="kind-icon:sparkles" class="size-4 text-primary" />
          Makes
        </h3>
        <div
          class="flex gap-1 rounded-2xl bg-base-300/60 p-1"
          role="tablist"
          aria-label="What they make"
        >
          <button
            v-for="entry in creative.crafts"
            :key="entry.kind"
            type="button"
            role="tab"
            class="btn btn-sm min-h-11 flex-1 rounded-xl"
            :class="entry.kind === current?.kind ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="entry.kind === current?.kind"
            @click="open(entry.kind)"
          >
            <icon :name="entry.icon" class="size-4" />
            {{ entry.makes }}
          </button>
        </div>

        <form
          v-if="current && editing"
          class="mt-3 flex flex-col gap-3"
          data-testid="character-craft-form"
          @submit.prevent="save"
        >
          <label class="flex flex-col gap-1 text-sm font-bold">
            Influences
            <textarea
              v-model="draft.inspirations"
              class="textarea textarea-bordered w-full text-base"
              rows="2"
              required
              :maxlength="CREATIVE_INFLUENCES_MAX"
              :placeholder="current.influences"
            />
          </label>
          <label class="flex flex-col gap-1 text-sm font-bold">
            {{ current.style }}
            <textarea
              v-model="draft.style"
              class="textarea textarea-bordered w-full text-base"
              rows="2"
              :required="current.kind !== 'TEXT'"
              :maxlength="CREATIVE_STYLE_MAX"
            />
          </label>
          <label class="flex flex-col gap-1 text-sm font-bold">
            What they say about it
            <textarea
              v-model="draft.statement"
              class="textarea textarea-bordered w-full text-base"
              rows="2"
              :maxlength="CREATIVE_STATEMENT_MAX"
            />
          </label>
          <div class="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              class="btn btn-ghost me-auto min-h-11"
              @click="Object.assign(draft, creative.surprise(current.kind))"
            >
              <icon name="kind-icon:dice" class="size-5" />
              Surprise me
            </button>
            <button
              type="button"
              class="btn btn-ghost min-h-11"
              @click="editing = false"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="btn btn-primary min-h-11"
              :disabled="
                creative.saving || draft.inspirations.trim().length < 3
              "
            >
              {{ creative.saving ? 'Saving…' : 'Save' }}
            </button>
          </div>
        </form>

        <div v-else-if="current" class="mt-3 flex flex-col gap-2 text-sm">
          <ul class="flex flex-wrap gap-1.5" aria-label="Influences">
            <li
              v-for="name in namesIn(current.craft.inspirations)"
              :key="name"
              class="badge badge-secondary badge-outline h-auto py-1"
            >
              {{ name }}
            </li>
          </ul>
          <p v-if="current.craft.style">{{ current.craft.style }}</p>
          <p v-if="current.craft.statement" class="italic">
            “{{ current.craft.statement }}”
          </p>
          <button
            v-if="view.rainbow?.mine"
            type="button"
            class="btn btn-outline btn-sm min-h-11 self-start"
            @click="edit"
          >
            <icon name="kind-icon:pencil" class="size-4" />
            Change this
          </button>
        </div>
      </div>

      <div
        v-if="view.rainbow || view.canBring"
        class="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-3"
        data-testid="character-on-rainbow"
      >
        <div class="flex items-center gap-2">
          <icon name="kind-icon:butterfly" class="size-7 shrink-0" />
          <div class="min-w-0 flex-1">
            <h3 class="font-black">
              {{
                view.rainbow
                  ? 'On Rainbow Butterflies'
                  : 'Not on Rainbow Butterflies yet'
              }}
            </h3>
            <p class="text-sm opacity-75">{{ standing }}</p>
          </div>
        </div>
        <button
          v-if="!view.rainbow"
          type="button"
          class="btn btn-primary min-h-11 self-start"
          :disabled="creative.saving"
          data-testid="character-bring"
          @click="creative.bringThis()"
        >
          {{
            creative.saving ? 'Bringing them over…' : `Bring ${view.name} over`
          }}
        </button>
        <template v-else>
          <label
            v-if="view.rainbow.mine && view.canShare"
            class="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
          >
            <input
              type="checkbox"
              class="toggle toggle-success"
              :checked="view.rainbow.isPublic"
              :disabled="creative.saving"
              @change="share"
            />
            <span><b>Shared.</b> Others can meet them.</span>
          </label>
          <div class="flex flex-wrap gap-2">
            <a
              class="btn btn-primary min-h-11"
              :href="rainbowPage"
              target="_blank"
              rel="noopener"
            >
              {{
                view.rainbow.mine && !jobs
                  ? 'Give them a job'
                  : 'See their work'
              }}
            </a>
            <button
              v-if="view.rainbow.mine"
              type="button"
              class="btn btn-ghost ms-auto min-h-11 text-error"
              :disabled="creative.saving"
              @click="leave"
            >
              {{ confirming ? 'Tap again to take them off' : 'Take off' }}
            </button>
          </div>
        </template>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  useCreativeProfileStore,
  type CreativePartner,
} from '@/stores/creativeProfileStore'
import {
  CREATIVE_INFLUENCES_MAX,
  CREATIVE_STATEMENT_MAX,
  CREATIVE_STYLE_MAX,
} from '@/utils/creativeProfiles'
import { namesIn } from '@/utils/forumBotMind'

const props = defineProps<{ partner: CreativePartner }>()

const creative = useCreativeProfileStore()
const kind = ref('')
const editing = ref(false)
const confirming = ref(false)
const draft = reactive({ inspirations: '', style: '', statement: '' })

const view = computed(() =>
  creative.view?.partnerKind === props.partner.kind &&
  creative.view.partnerId === props.partner.id
    ? creative.view
    : null,
)
const current = computed(
  () =>
    creative.crafts.find((entry) => entry.kind === kind.value) ??
    creative.crafts[0] ??
    null,
)
const jobs = computed(
  () => view.value?.crafts.reduce((sum, craft) => sum + craft.jobs, 0) ?? 0,
)
const rainbowPage = computed(() => {
  const { rainbow } = view.value ?? {}
  if (!rainbow) return ''
  const page = `https://rainbowbutterflies.org/characters/${rainbow.id}`
  return rainbow.mine && !jobs.value ? page + '?tab=edit' : page
})
const standing = computed(() => {
  const { rainbow, canShare, needsApproval } = view.value ?? {}
  if (!rainbow) {
    return needsApproval
      ? 'They would write, make art and make films there once an admin has said yes.'
      : 'They would write, make art and make films there, with jobs you give them.'
  }
  if (!rainbow.mine) return `Brought over by ${rainbow.madeBy}.`
  if (!rainbow.approved) return 'Waiting for an admin to say yes.'
  if (!canShare) return 'Private there, as they are here.'
  if (!jobs.value) return 'They have no job yet.'
  return jobs.value === 1 ? 'They have a job.' : `They have ${jobs.value} jobs.`
})

function open(next: string) {
  kind.value = next
  editing.value = false
}

function edit() {
  if (!current.value) return
  const { inspirations, style, statement } = current.value.craft
  Object.assign(draft, { inspirations, style, statement })
  editing.value = true
}

async function save() {
  if (!current.value) return
  if (await creative.save({ kind: current.value.kind, ...draft })) {
    editing.value = false
  }
}

function share(event: Event) {
  void creative.share((event.target as HTMLInputElement).checked)
}

async function leave() {
  if (!view.value?.rainbow) return
  if (!confirming.value) {
    confirming.value = true
    return
  }
  confirming.value = false
  await creative.remove(view.value.rainbow.id)
}

watch(
  () => [props.partner.kind, props.partner.id],
  () => {
    kind.value = ''
    editing.value = false
    confirming.value = false
    void creative.show(props.partner)
  },
  { immediate: true },
)
</script>
