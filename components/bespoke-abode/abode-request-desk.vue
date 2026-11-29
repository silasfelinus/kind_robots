<template>
  <div class="desk" data-testid="abode-request-desk">
    <p v-if="!abode.isDeskUser" class="desk-note">
      The Request Desk is for the Bespoke Abode team. Sign in with an admin or
      superkate account to send requests.
    </p>
    <template v-else>
      <form class="desk-form" @submit.prevent="send">
        <div class="kind-row" role="radiogroup" aria-label="Request type">
          <button
            v-for="option in KINDS"
            :key="option.key"
            type="button"
            role="radio"
            :aria-checked="form.kind === option.key"
            class="kind"
            :class="{ active: form.kind === option.key }"
            @click="form.kind = option.key"
          >
            <abode-icon :name="option.icon" class="kind-emoji" />
            <strong>{{ option.title }}</strong>
            <small>{{ option.hint }}</small>
          </button>
        </div>
        <label class="field">
          <span>Title</span>
          <input
            v-model="form.title"
            maxlength="160"
            required
            :placeholder="
              KINDS.find((entry) => entry.key === form.kind)?.example
            "
            data-testid="abode-desk-title"
          />
        </label>
        <label class="field">
          <span>Details</span>
          <textarea
            v-model="form.description"
            maxlength="4000"
            rows="4"
            placeholder="Colours, size, how it should behave, a reference you love…"
            data-testid="abode-desk-details"
          />
        </label>
        <div class="field-row">
          <label class="field">
            <span>Style</span>
            <select v-model="form.theme">
              <option value="">Any style</option>
              <option
                v-for="entry in ABODE_THEMES"
                :key="entry.key"
                :value="entry.title"
              >
                {{ entry.title }}
              </option>
              <option value="New style">A new style</option>
            </select>
          </label>
          <label class="field">
            <span>Priority</span>
            <select v-model="form.priority">
              <option value="LOW">Someday</option>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">Soon please</option>
            </select>
          </label>
        </div>
        <div class="desk-actions">
          <button
            type="submit"
            class="send"
            :disabled="
              abode.deskStatus === 'sending' || form.title.trim().length < 3
            "
            data-testid="abode-desk-send"
          >
            {{
              abode.deskStatus === 'sending'
                ? 'Sending…'
                : 'Send to the roadmap'
            }}
          </button>
          <span v-if="abode.deskMessage" class="desk-message" role="status">{{
            abode.deskMessage
          }}</span>
        </div>
      </form>
      <section class="desk-list">
        <h4>Requests</h4>
        <p v-if="abode.deskStatus === 'loading'" class="desk-note">Loading…</p>
        <p v-else-if="!abode.requests.length" class="desk-note">
          Nothing yet. Requests land as tasks for the Conductor workers, who add
          them to the roadmap or the art queue.
        </p>
        <article
          v-for="request in abode.requests"
          :key="request.id"
          class="request"
        >
          <span class="request-kind">{{ request.kind }}</span>
          <strong>{{ request.title }}</strong>
          <span class="request-status" :data-status="request.status">{{
            request.status
          }}</span>
          <small
            >{{ when(request.createdAt)
            }}<template v-if="request.requester">
              · {{ request.requester }}</template
            ></small
          >
        </article>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import { ABODE_THEMES } from '~/utils/bespokeAbode/catalog'

const abode = useBespokeAbodeStore()

const KINDS = [
  {
    key: 'item',
    icon: 'item',
    title: 'New item',
    hint: 'A piece to decorate with',
    example: 'A rainbow salon chair with a chrome base',
  },
  {
    key: 'feature',
    icon: 'feature',
    title: 'Feature',
    hint: 'Something the game should do',
    example: 'Let me hang string lights between two walls',
  },
  {
    key: 'theme',
    icon: 'theme',
    title: 'Room style',
    hint: 'A whole new style set',
    example: 'A rainbow hair salon style',
  },
  {
    key: 'bug',
    icon: 'bug',
    title: 'Fix',
    hint: 'Something is wrong',
    example: 'The lamp floats above the table',
  },
] as const

const form = reactive({
  kind: 'item' as (typeof KINDS)[number]['key'],
  title: '',
  description: '',
  theme: '',
  priority: 'NORMAL',
})

async function send() {
  const ok = await abode.submitRequest({ ...form })
  if (ok) {
    form.title = ''
    form.description = ''
  }
}

function when(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

onMounted(() => {
  void abode.fetchRequests()
})
</script>

<style scoped>
.desk {
  display: grid;
  gap: 1rem;
  color: #fff7ee;
}
.desk-note {
  margin: 0;
  font-size: calc(0.8rem * var(--abode-text, 1));
  opacity: 0.75;
}
.desk-form {
  display: grid;
  gap: 0.7rem;
}
.kind-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
  gap: 0.45rem;
}
.kind {
  display: grid;
  justify-items: start;
  gap: 0.1rem;
  padding: 0.55rem 0.7rem;
  border-radius: 0.9rem;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: inherit;
  text-align: left;
  font-size: calc(0.8rem * var(--abode-text, 1));
}
.kind.active {
  border-color: #ff8fc8;
  background: rgba(255, 143, 200, 0.15);
}
.kind-emoji {
  font-size: calc(1.3rem * var(--abode-text, 1));
}
.kind small {
  opacity: 0.7;
  font-size: calc(0.68rem * var(--abode-text, 1));
}
.field {
  display: grid;
  gap: 0.25rem;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.field input,
.field textarea,
.field select {
  padding: 0.45rem 0.6rem;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: inherit;
  font: inherit;
  font-size: calc(0.85rem * var(--abode-text, 1));
}
.field select option {
  color: #1d1028;
}
.field-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.6rem;
}
.desk-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}
.send {
  padding: 0.5rem 1.1rem;
  border-radius: 999px;
  background: linear-gradient(135deg, #ff8fc8, #a77bd6);
  color: #1d1028;
  font-weight: 700;
}
.send:disabled {
  opacity: 0.5;
}
.desk-message {
  font-size: calc(0.78rem * var(--abode-text, 1));
}
.desk-list h4 {
  margin: 0 0 0.4rem;
  font-family: Georgia, serif;
}
.request {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.15rem 0.5rem;
  align-items: center;
  padding: 0.5rem 0.7rem;
  margin-bottom: 0.35rem;
  border-radius: 0.8rem;
  background: rgba(255, 255, 255, 0.05);
  font-size: calc(0.78rem * var(--abode-text, 1));
}
.request small {
  grid-column: 2 / -1;
  opacity: 0.6;
}
.request-kind {
  padding: 0 0.4rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  font-size: calc(0.62rem * var(--abode-text, 1));
  text-transform: uppercase;
}
.request-status {
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  background: rgba(255, 209, 102, 0.2);
  font-size: calc(0.68rem * var(--abode-text, 1));
}
.request-status[data-status='on roadmap'] {
  background: rgba(127, 183, 255, 0.25);
}
.request-status[data-status='shipped'] {
  background: rgba(125, 255, 176, 0.25);
}
</style>
