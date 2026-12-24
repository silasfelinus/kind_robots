<template>
  <div class="courses kr-scroll" data-courses-panel>
    <div class="courses-row" role="group" aria-label="Course lists">
      <button
        v-for="list in lists"
        :key="list.id"
        type="button"
        :aria-pressed="courses.scope === list.id && !courses.focus"
        :data-scope="list.id"
        @click="courses.show(list.id)"
      >
        {{ list.label }}
      </button>
    </div>

    <p v-if="courses.error" class="courses-error" role="alert">
      {{ courses.error }}
    </p>
    <p v-else-if="courses.notice" class="courses-notice" role="status">
      {{ courses.notice }}
    </p>

    <article v-if="course" class="courses-card" data-course-detail>
      <ArcadePlumberMakerMap
        :code="hidden ? null : course.level"
        :theme="course.theme"
      />
      <p v-if="hidden" class="courses-small">
        ◌ SPOILERS: clear it to see its map.
      </p>
      <strong class="courses-title">{{ course.title }}</strong>
      <span class="courses-small">
        by {{ course.builder }} · code {{ course.code }} · version
        {{ course.opened }}
      </span>
      <span v-if="course.forkedFrom" class="courses-small">
        Built from “{{ course.forkedFrom.title }}”
      </span>
      <p v-if="course.summary" class="courses-words">{{ course.summary }}</p>
      <p v-if="course.tags.length" class="courses-small">
        {{ course.tags.map((tag) => '#' + tag).join(' ') }}
      </p>
      <dl class="courses-stats">
        <div v-for="stat in stats" :key="stat.label">
          <dt>{{ stat.label }}</dt>
          <dd>{{ stat.value }}</dd>
        </div>
      </dl>
      <p v-if="course.removed" class="courses-error">
        A moderator took this down.
        {{ course.removedNote }}
      </p>
      <div class="courses-row">
        <button
          type="button"
          class="courses-main"
          :disabled="!!courses.busy"
          @click="open(true)"
        >
          ▶ PLAY
        </button>
        <button
          v-if="course.mine"
          type="button"
          :disabled="!!courses.busy"
          @click="open(false)"
        >
          ✎ EDIT
        </button>
        <button
          v-else-if="course.forkable && courses.signedIn"
          type="button"
          :disabled="!!courses.busy"
          @click="emit('fork', course.code)"
        >
          ⑂ COPY TO MINE
        </button>
        <button type="button" @click="copyLink">↗ LINK</button>
      </div>

      <template v-if="course.mine">
        <section class="courses-box" aria-label="Publishing">
          <p class="courses-small">
            {{
              course.published
                ? courses.released
                  ? 'PUBLISHED'
                  : 'READY · player courses are not open to the public yet'
                : 'PRIVATE · only you can see it'
            }}
          </p>
          <p v-if="!course.published && !course.proven" class="courses-words">
            {{
              clear
                ? 'You cleared this version. The server will watch that run, then publish.'
                : 'Clear this version once, start to finish, to publish it.'
            }}
          </p>
          <button
            v-if="course.published"
            type="button"
            :disabled="!!courses.busy"
            @click="courses.publish(course, false)"
          >
            MAKE PRIVATE
          </button>
          <button
            v-else
            type="button"
            class="courses-main"
            :disabled="
              !!courses.busy || course.removed || (!course.proven && !clear)
            "
            data-publish
            @click="courses.publish(course, true)"
          >
            {{ courses.busy === 'publish' ? 'CHECKING THE RUN…' : 'PUBLISH' }}
          </button>
        </section>

        <form class="courses-box" @submit.prevent="saveDetails">
          <label>
            DESCRIPTION
            <textarea v-model="draft.summary" maxlength="240" rows="2" />
          </label>
          <fieldset>
            <legend>TAGS · UP TO 3</legend>
            <label v-for="tag in PLUMBER_COURSE_TAGS" :key="tag">
              <input
                v-model="draft.tags"
                type="checkbox"
                :value="tag"
                :disabled="draft.tags.length >= 3 && !draft.tags.includes(tag)"
              />
              {{ tag }}
            </label>
          </fieldset>
          <label class="courses-tick">
            <input v-model="draft.spoiler" type="checkbox" />
            Hide its map and comments until cleared
          </label>
          <label class="courses-tick">
            <input v-model="draft.forkable" type="checkbox" />
            Players may copy and change it
          </label>
          <button type="submit" :disabled="!!courses.busy">SAVE DETAILS</button>
        </form>

        <section
          v-if="course.versions.length > 1"
          class="courses-box"
          aria-label="Versions"
        >
          <p class="courses-small">VERSIONS</p>
          <div class="courses-row">
            <button
              v-for="version in course.versions.slice(0, 12)"
              :key="version.version"
              type="button"
              :title="new Date(version.savedAt).toLocaleString()"
              :aria-pressed="version.version === course.opened"
              @click="courses.look(course.code, version.version)"
            >
              {{ version.version }}{{ version.proven ? ' ✓' : '' }}
            </button>
          </div>
        </section>
        <button
          type="button"
          class="courses-danger"
          :disabled="!!courses.busy"
          @click="remove"
        >
          DELETE FROM ACCOUNT
        </button>
      </template>

      <details v-else-if="courses.signedIn" class="courses-box">
        <summary>⚑ REPORT</summary>
        <form @submit.prevent="sendReport">
          <label>
            WHAT IS WRONG?
            <select v-model="reason">
              <option
                v-for="option in PLUMBER_COURSE_REPORT_REASONS"
                :key="option.id"
                :value="option.id"
              >
                {{ option.label }}
              </option>
            </select>
          </label>
          <label>
            NOTE (OPTIONAL)
            <textarea v-model="detail" maxlength="500" rows="2" />
          </label>
          <button type="submit" :disabled="!!courses.busy">SEND REPORT</button>
        </form>
      </details>

      <div v-if="courses.isAdmin" class="courses-row" data-moderation>
        <button
          type="button"
          class="courses-danger"
          @click="moderate(course.removed ? 'restore' : 'remove')"
        >
          {{ course.removed ? 'PUT BACK' : 'TAKE DOWN' }}
        </button>
      </div>
    </article>

    <template v-else-if="courses.scope === 'reports'">
      <p v-if="!courses.reports.length" class="courses-words">
        No open reports.
      </p>
      <article
        v-for="report in courses.reports"
        :key="report.id"
        class="courses-card"
      >
        <strong>{{ report.course.title }}</strong>
        <span class="courses-small"
          >by {{ report.course.builder }} · reported by
          {{ report.reporter }}</span
        >
        <p class="courses-words">
          {{ reasonLabel(report.reason)
          }}{{ report.detail ? ': ' + report.detail : '' }}
        </p>
        <div class="courses-row">
          <button type="button" @click="courses.look(report.course.code)">
            LOOK
          </button>
          <button
            type="button"
            @click="courses.moderate(report.course.code, 'dismiss')"
          >
            DISMISS
          </button>
        </div>
      </article>
    </template>

    <template v-else>
      <div v-if="courses.scope === 'mine'" class="courses-row">
        <button
          v-if="courses.signedIn"
          type="button"
          class="courses-main"
          :disabled="!!courses.busy"
          data-save-account
          @click="courses.saveToAccount()"
        >
          {{
            courses.busy === 'save'
              ? 'SAVING…'
              : maker.hosted
                ? '☁ SAVE A NEW VERSION'
                : '☁ SAVE TO ACCOUNT'
          }}
        </button>
        <button
          v-if="courses.signedIn && maker.hosted"
          type="button"
          :disabled="!!courses.busy"
          @click="courses.saveToAccount(true)"
        >
          AS A NEW COURSE
        </button>
        <p v-if="!courses.signedIn" class="courses-words">
          Sign in to keep courses on your account, with their older versions.
        </p>
      </div>
      <p v-else-if="!courses.released" class="courses-words">
        Player courses are not open to the public yet. Until then you find only
        your own here.
      </p>

      <form
        v-if="courses.scope === 'browse' || courses.signedIn"
        class="courses-find"
        @submit.prevent="courses.load()"
      >
        <input
          v-model="courses.query.q"
          type="search"
          maxlength="64"
          placeholder="Name, builder or code"
          aria-label="Search courses"
          @change="courses.load()"
        />
        <select
          v-model="courses.query.sort"
          aria-label="Order"
          @change="courses.load()"
        >
          <option
            v-for="sort in PLUMBER_COURSE_SORTS"
            :key="sort.id"
            :value="sort.id"
          >
            {{ sort.label }}
          </option>
        </select>
        <select
          v-model.number="courses.query.theme"
          aria-label="World"
          @change="courses.load()"
        >
          <option :value="0">Any world</option>
          <option
            v-for="world in PLUMBER_WORLDS"
            :key="world.id"
            :value="world.id"
          >
            {{ world.name }}
          </option>
        </select>
        <select
          v-model="courses.query.tag"
          aria-label="Tag"
          @change="courses.load()"
        >
          <option value="">Any tag</option>
          <option v-for="tag in PLUMBER_COURSE_TAGS" :key="tag" :value="tag">
            {{ tag }}
          </option>
        </select>
        <label
          v-if="courses.scope === 'browse' && courses.signedIn"
          class="courses-tick"
        >
          <input
            v-model="courses.query.uncleared"
            type="checkbox"
            @change="courses.load()"
          />
          Not cleared yet
        </label>
      </form>

      <p v-if="courses.loading" class="courses-words">Loading…</p>
      <p v-else-if="!courses.courses.length" class="courses-words">
        {{
          courses.scope === 'mine'
            ? courses.signedIn
              ? 'No courses on your account match.'
              : ''
            : 'No courses found.'
        }}
      </p>
      <button
        v-for="item in courses.courses"
        :key="item.code"
        type="button"
        class="courses-card courses-pick"
        :data-course="item.code"
        @click="courses.look(item.code)"
      >
        <ArcadePlumberMakerMap :code="item.level" :theme="item.theme" />
        <strong>{{ item.title }}</strong>
        <span class="courses-small">
          {{ badge(item) }} · ★
          {{ item.ratings ? item.rating.toFixed(1) : '—' }} ·
          {{ clearRate(item) }}
        </span>
      </button>
      <div
        v-if="courses.page > 1 || courses.more"
        class="courses-row"
        role="group"
        aria-label="Pages"
      >
        <button
          type="button"
          :disabled="courses.page <= 1"
          @click="courses.load(courses.page - 1)"
        >
          ‹ BACK
        </button>
        <button
          type="button"
          :disabled="!courses.more"
          @click="courses.load(courses.page + 1)"
        >
          MORE ›
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import ArcadePlumberMakerMap from '~/components/arcade/plumber-maker-map.vue'
import { useSavePlumberCourseStore } from '~/stores/savePlumberCourseStore'
import { useSavePlumberMakerStore } from '~/stores/savePlumberMakerStore'
import {
  PLUMBER_COURSE_REPORT_REASONS,
  PLUMBER_COURSE_SORTS,
  PLUMBER_COURSE_TAGS,
  type HostedCourse,
  type PlumberCourseTag,
} from '~/utils/arcade/games/savePlumberHosting'
import { formatMakerTime } from '~/utils/arcade/games/savePlumberMakerTrial'
import { PLUMBER_WORLDS } from '~/utils/arcade/games/savePlumberWorlds'

const emit = defineEmits<{
  (
    event: 'open',
    course: { code: string; version?: number; play?: boolean },
  ): void
  (event: 'fork', code: string): void
  (event: 'play'): void
}>()
const courses = useSavePlumberCourseStore()
const maker = useSavePlumberMakerStore()

const lists = computed(() => [
  { id: 'mine' as const, label: '⌂ MINE' },
  { id: 'browse' as const, label: '⌕ FIND' },
  ...(courses.isAdmin ? [{ id: 'reports' as const, label: '⚑ REPORTS' }] : []),
])
const course = computed(() => courses.focus)
const hidden = computed(
  () => !!course.value?.spoiler && !course.value.mine && !course.value.cleared,
)
const clear = computed(() =>
  course.value ? courses.clearFor(course.value) : null,
)
const clearRate = (item: HostedCourse) =>
  item.attempts
    ? `${Math.round((100 * item.clears) / item.attempts)}% cleared`
    : 'no runs yet'
const badge = (item: HostedCourse) =>
  item.mine
    ? item.removed
      ? 'TAKEN DOWN'
      : item.published
        ? 'PUBLISHED'
        : 'PRIVATE'
    : 'by ' + item.builder
const stats = computed(() => {
  const now = course.value
  if (!now) return []
  return [
    {
      label: 'RATING',
      value: now.ratings
        ? `★ ${now.rating.toFixed(1)} (${now.ratings})`
        : 'none',
    },
    { label: 'CLEARED', value: now.attempts ? clearRate(now) : 'no runs' },
    { label: 'RUNS', value: String(now.attempts) },
    {
      label: 'BEST',
      value: now.bestTicks === null ? '—' : formatMakerTime(now.bestTicks),
    },
  ]
})
const reasonLabel = (id: string) =>
  PLUMBER_COURSE_REPORT_REASONS.find((r) => r.id === id)?.label ?? id

const draft = reactive<{
  summary: string
  tags: PlumberCourseTag[]
  spoiler: boolean
  forkable: boolean
}>({ summary: '', tags: [], spoiler: false, forkable: true })
const reason = ref<string>(PLUMBER_COURSE_REPORT_REASONS[0].id)
const detail = ref('')
watch(
  course,
  (now) => {
    if (!now) return
    draft.summary = now.summary
    draft.tags = PLUMBER_COURSE_TAGS.filter((tag) => now.tags.includes(tag))
    draft.spoiler = now.spoiler
    draft.forkable = now.forkable
  },
  { immediate: true },
)

function open(play: boolean) {
  const now = course.value
  if (!now) return
  emit('open', {
    code: now.code,
    version: now.opened === now.version ? undefined : now.opened,
    play,
  })
}
async function saveDetails() {
  if (!course.value) return
  if (await courses.changeDetails(course.value.code, { ...draft }))
    courses.notice = 'Details saved.'
}
async function copyLink() {
  if (!course.value) return
  try {
    await navigator.clipboard.writeText(
      maker.siteLink('course=' + course.value.code),
    )
    courses.notice = course.value.published
      ? 'Link copied.'
      : 'Link copied. It opens for others once the course is public.'
  } catch {
    courses.notice = 'Its code is ' + course.value.code + '.'
  }
}
async function sendReport() {
  if (!course.value) return
  if (await courses.report(course.value.code, reason.value, detail.value))
    detail.value = ''
}
async function moderate(action: 'remove' | 'restore') {
  const code = course.value?.code
  if (!code) return
  const note =
    action === 'remove' ? window.prompt('Why? Its builder will read this.') : ''
  if (note === null) return
  if (await courses.moderate(code, action, note)) await courses.look(code)
}
async function remove() {
  const now = course.value
  if (
    now &&
    window.confirm(
      `Delete “${now.title}” and all its versions from your account?`,
    )
  )
    await courses.remove(now.code)
}

watch(
  () => courses.signedIn,
  () => void courses.load(),
)
onMounted(() => void courses.load())
</script>

<style scoped>
.courses {
  display: grid;
  align-content: start;
  gap: 0.6rem;
}
.courses-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}
button,
summary {
  cursor: pointer;
}
button {
  min-height: 2.2rem;
  padding: 0.25rem 0.55rem;
  font: inherit;
  font-size: 0.7rem;
  color: #fff7df;
  background: #25495c;
  border: 1px solid #69949f;
  border-radius: 0.45rem;
}
.courses-row > button {
  flex: 1;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
button[aria-pressed='true'],
.courses-main {
  color: #152a35;
  background: #e5ad59;
  border-color: #ffeab1;
}
.courses-danger {
  color: #ffe1d9;
  background: #7a3434;
  border-color: #d98a7c;
}
:is(button, input, select, textarea, summary):focus-visible {
  outline: 3px solid #fff1a8;
  outline-offset: 1px;
}
.courses-card {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
  padding: 0.5rem;
  overflow-wrap: anywhere;
  background: #244253;
  border-radius: 0.55rem;
}
.courses-pick {
  width: 100%;
  text-align: left;
  font-size: 0.78rem;
}
.courses-title {
  font-size: 1rem;
}
.courses-small,
.courses-words {
  margin: 0;
  font-size: 0.7rem;
  line-height: 1.4;
  color: #c3dfda;
}
.courses-words {
  font-size: 0.75rem;
  font-weight: 500;
}
.courses-error,
.courses-notice {
  margin: 0;
  padding: 0.4rem 0.5rem;
  font-size: 0.75rem;
  background: #5c2f2f;
  border-radius: 0.4rem;
}
.courses-notice {
  background: #2c4a3f;
}
.courses-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.3rem;
  margin: 0;
}
.courses-stats div {
  padding: 0.3rem 0.4rem;
  background: #17303f;
  border-radius: 0.35rem;
}
.courses-stats dt {
  font-size: 0.6rem;
  color: #e9d4a0;
}
.courses-stats dd {
  margin: 0;
  font-size: 0.8rem;
}
.courses-box,
.courses-box form {
  display: grid;
  gap: 0.45rem;
}
.courses-box {
  padding: 0.5rem;
  background: #17303f;
  border-radius: 0.45rem;
}
.courses-find {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr));
  gap: 0.3rem;
}
.courses-find input[type='search'] {
  grid-column: 1 / -1;
}
label {
  display: grid;
  gap: 0.2rem;
  font-size: 0.7rem;
  color: #dfd49d;
}
input:not([type='checkbox']),
select,
textarea {
  width: 100%;
  min-width: 0;
  min-height: 2.2rem;
  padding: 0.35rem;
  font: 500 0.8rem system-ui;
  color: #162c38;
  background: #eaf2e4;
  border: 1px solid #9db9b2;
  border-radius: 0.35rem;
}
input[type='checkbox'] {
  flex: none;
  width: 1.1rem;
  height: 1.1rem;
}
fieldset {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5rem, 1fr));
  gap: 0.25rem;
  font-size: 0.7rem;
  color: #dfd49d;
}
fieldset label,
.courses-tick {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 1.7rem;
}
</style>
