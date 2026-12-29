<template>
  <section
    class="kr-scroll @container flex min-h-0 flex-col gap-3 px-1 py-2"
    aria-label="Creative profiles"
    data-testid="chat-friend-creative-panel"
  >
    <article
      v-if="partner.kind === 'FORUM_BOT'"
      class="flex flex-col gap-3 rounded-2xl bg-base-300/60 p-3"
    >
      <p class="font-bold">
        {{ partner.name }} already works on Rainbow Butterflies as
        {{ partner.label.toLowerCase() }}.
      </p>
      <a
        class="btn btn-primary min-h-11 self-start"
        :href="botPage(partner.id)"
        target="_blank"
        rel="noopener"
      >
        <icon name="kind-icon:butterfly" class="size-5" />
        See their work
      </a>
    </article>

    <template v-else>
      <p v-if="creative.error" class="px-1 text-sm text-error" role="alert">
        {{ creative.error }}
      </p>
      <p
        v-else-if="creative.notice"
        class="px-1 text-sm font-semibold text-success"
        role="status"
      >
        {{ creative.notice }}
      </p>
      <div v-if="creative.loading && !creative.view" class="grid p-6">
        <span class="loading loading-spinner mx-auto" aria-label="Loading" />
      </div>

      <form
        v-else-if="creative.view && editing"
        class="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-base-100 p-3"
        data-testid="chat-friend-creative-form"
        @submit.prevent="save"
      >
        <div class="flex items-center gap-2">
          <icon :name="editing.icon" class="size-6 text-primary" />
          <h3 class="min-w-0 flex-1 text-lg font-black">
            {{ partner.name }}, {{ editing.label.toLowerCase() }}
          </h3>
          <button
            type="button"
            class="btn btn-outline min-h-11"
            data-testid="chat-friend-creative-surprise"
            @click="Object.assign(draft, creative.surprise(editing.kind))"
          >
            <icon name="kind-icon:dice" class="size-5" />
            Surprise me
          </button>
        </div>
        <label class="flex flex-col gap-1 font-bold">
          Influences
          <textarea
            v-model="draft.inspirations"
            class="textarea textarea-bordered w-full text-base"
            rows="2"
            required
            :maxlength="CREATIVE_INFLUENCES_MAX"
            :placeholder="editing.influences"
            data-testid="chat-friend-creative-influences"
          />
        </label>
        <p v-if="others.length" class="text-sm text-base-content/70">
          <template v-for="row in others" :key="row.kind">
            <b>{{ creativeLabel(row.kind) }}:</b> {{ row.inspirations }}.
          </template>
          Pick different ones here.
        </p>
        <label class="flex flex-col gap-1 font-bold">
          {{ editing.style }}
          <textarea
            v-model="draft.style"
            class="textarea textarea-bordered w-full text-base"
            rows="2"
            :required="editing.kind !== 'TEXT'"
            :maxlength="CREATIVE_STYLE_MAX"
          />
        </label>
        <label class="flex flex-col gap-1 font-bold">
          What they say about it
          <textarea
            v-model="draft.statement"
            class="textarea textarea-bordered w-full text-base"
            rows="2"
            :maxlength="CREATIVE_STATEMENT_MAX"
          />
        </label>
        <label
          v-if="creative.view.canShare"
          class="flex min-h-11 items-center gap-3"
        >
          <input
            v-model="draft.isPublic"
            type="checkbox"
            class="toggle toggle-success"
          />
          <span>
            <b>Shared.</b> Others can meet this profile
            {{
              creative.view.isMature
                ? 'if they turned mature content on.'
                : 'and it can work in public forums.'
            }}
          </span>
        </label>
        <p v-else class="text-sm text-base-content/70">
          {{ partner.name }} is private, so this profile is too.
        </p>
        <div class="flex flex-wrap justify-end gap-2">
          <button
            v-if="current?.isMain"
            type="button"
            class="btn btn-ghost me-auto min-h-11 text-error"
            :disabled="creative.saving"
            @click="remove"
          >
            {{
              confirming
                ? 'Tap again to take away all their creative work'
                : 'Remove'
            }}
          </button>
          <button
            type="button"
            class="btn btn-ghost min-h-11"
            @click="editing = null"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="btn btn-primary min-h-11"
            :disabled="creative.saving || draft.inspirations.trim().length < 3"
          >
            {{ creative.saving ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </form>

      <div
        v-else-if="creative.view"
        class="grid grid-cols-1 gap-3 @2xl:grid-cols-3"
      >
        <p
          v-if="creative.view.canEdit && !creative.view.profiles.length"
          class="px-1 text-sm text-base-content/70 @2xl:col-span-3"
        >
          Start with one, and {{ partner.name }} can do the other two as well.
        </p>
        <article
          v-for="card in creative.cards"
          :key="card.kind"
          class="flex flex-col gap-2 rounded-2xl border p-3"
          :class="
            card.profile
              ? 'border-primary/50 bg-primary/10'
              : 'border-dashed border-base-content/30 bg-base-100/40'
          "
          :data-testid="'chat-friend-creative-' + card.kind"
        >
          <div class="flex items-center gap-2">
            <icon :name="card.icon" class="size-6 text-primary" />
            <h3 class="min-w-0 flex-1 text-lg font-black">{{ card.label }}</h3>
            <span v-if="card.profile" class="badge">{{
              card.profile.isPublic ? 'Shared' : 'Private'
            }}</span>
          </div>
          <template v-if="card.profile">
            <ul class="flex flex-wrap gap-1" aria-label="Influences">
              <li
                v-for="name in influences(card.profile.inspirations)"
                :key="name"
                class="badge badge-secondary badge-outline h-auto py-0.5"
              >
                {{ name }}
              </li>
            </ul>
            <p v-if="card.profile.style" class="text-sm">
              {{ card.profile.style }}
            </p>
            <p v-if="card.profile.statement" class="text-sm italic">
              “{{ card.profile.statement }}”
            </p>
            <p
              v-if="card.profile.isSuggested && card.profile.mine"
              class="text-sm text-base-content/70"
            >
              Filled in to start with. Change it any way you like.
            </p>
            <p v-if="!card.profile.mine" class="text-sm text-base-content/70">
              Made by {{ card.profile.madeBy }}
            </p>
            <p
              v-else-if="!card.profile.approved"
              class="text-sm text-base-content/70"
            >
              Waiting for approval before it works in a forum.
            </p>
            <div class="mt-auto flex flex-wrap gap-2 pt-1">
              <button
                v-if="card.profile.mine"
                type="button"
                class="btn btn-sm btn-outline min-h-11 flex-1"
                @click="edit(card)"
              >
                Edit
              </button>
              <a
                class="btn btn-sm btn-primary min-h-11 flex-1"
                :href="
                  botPage(card.profile.id) +
                  (card.profile.mine && !card.profile.jobs ? '?tab=edit' : '')
                "
                target="_blank"
                rel="noopener"
              >
                {{
                  card.profile.mine && !card.profile.jobs
                    ? 'Give them a job'
                    : 'See their work'
                }}
              </a>
            </div>
          </template>
          <template v-else>
            <p class="text-sm text-base-content/70">{{ card.does }}.</p>
            <button
              v-if="creative.view.canEdit"
              type="button"
              class="btn btn-primary mt-auto min-h-11"
              @click="edit(card)"
            >
              <icon name="kind-icon:plus" class="size-4" />
              Make them {{ card.kind === 'DIRECTOR' ? 'a' : 'an' }}
              {{ card.label.toLowerCase() }}
            </button>
          </template>
        </article>
      </div>
      <p
        v-if="creative.view && !creative.view.canEdit && !editing"
        class="px-1 text-sm text-base-content/70"
      >
        Only the owner of {{ partner.name }} can add creative work.
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useCreativeProfileStore } from '@/stores/creativeProfileStore'
import type { ChatPartnerCard } from '@/utils/chatFriend'
import {
  CREATIVE_INFLUENCES_MAX,
  CREATIVE_STATEMENT_MAX,
  CREATIVE_STYLE_MAX,
  creativeLabel,
} from '@/utils/creativeProfiles'

const props = defineProps<{ partner: ChatPartnerCard }>()

const creative = useCreativeProfileStore()
type Card = (typeof creative.cards)[number]
const editing = ref<Card | null>(null)
const confirming = ref(false)
const draft = reactive({
  inspirations: '',
  style: '',
  statement: '',
  isPublic: true,
})

const current = computed(() => editing.value?.profile ?? null)
const others = computed(
  () =>
    creative.view?.profiles.filter((row) => row.kind !== editing.value?.kind) ??
    [],
)

const botPage = (id: number) => 'https://rainbowbutterflies.org/bots/' + id
const influences = (text: string) =>
  text
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)

function edit(card: Card) {
  editing.value = card
  confirming.value = false
  const { profile } = card
  Object.assign(draft, {
    inspirations: profile?.inspirations ?? '',
    style: profile?.style ?? '',
    statement: profile?.statement ?? '',
    isPublic: profile?.isPublic ?? creative.view?.canShare ?? false,
  })
}

async function save() {
  if (!editing.value) return
  if (await creative.save({ kind: editing.value.kind, ...draft }))
    editing.value = null
}

async function remove() {
  if (!current.value) return
  if (!confirming.value) {
    confirming.value = true
    return
  }
  if (await creative.remove(current.value.id)) editing.value = null
}

watch(
  () => props.partner.key,
  () => {
    editing.value = null
    void creative.show(props.partner)
  },
  { immediate: true },
)
</script>
