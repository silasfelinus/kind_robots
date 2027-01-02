<!-- /components/navigation/workspace-sheet.vue -->
<template>
  <div class="flex min-h-0 flex-col gap-4 overflow-y-auto p-1">
    <button
      v-if="navStore.pageHelpLabel"
      type="button"
      class="btn btn-primary btn-block justify-between rounded-2xl"
      data-testid="workspace-page-help"
      @click="navStore.openPageHelp()"
    >
      <span class="flex items-center gap-2">
        <Icon name="kind-icon:question" class="kr-icon-5" />
        {{ navStore.pageHelpLabel }}
      </span>
      <Icon name="kind-icon:arrow-right" class="kr-icon-4" />
    </button>
    <game-startup-toggle
      v-if="gameExperienceStore.activeKey"
      :game-key="gameExperienceStore.activeKey"
    />
    <section v-if="pageTutorial" class="overflow-hidden kr-panel p-0">
      <div class="relative overflow-hidden bg-base-300">
        <img
          v-if="tutorialImage"
          :src="tutorialImage"
          :alt="`${pageTutorial.title} tutorial illustration`"
          class="block h-auto w-full"
          @error="chaosArt.fail"
        />

        <div
          v-else
          class="flex aspect-4/3 w-full items-center justify-center p-6"
        >
          <Icon :name="pageTutorialIcon" class="h-16 w-16 text-primary/25" />
        </div>

        <div class="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
          <p
            class="kr-text-black-sm inline-flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-base-100/85 px-3 py-1 uppercase tracking-widest text-primary shadow-sm backdrop-blur"
          >
            <Icon :name="pageTutorialIcon" class="kr-icon-4 shrink-0" />
            <span class="truncate">{{ pageTutorialLabel }}</span>
          </p>
        </div>
      </div>

      <div
        v-if="tutorialLocation?.tab?.tabKey === 'slime-city'"
        class="flex flex-col gap-2 border-b border-warning/30 bg-warning/10 p-4 text-sm leading-relaxed text-base-content sm:p-5"
        data-testid="slime-alpha-notice"
      >
        <strong class="font-black uppercase tracking-widest">Alpha</strong>
        <p>
          This game is in Alpha and in highly active development. Any cards and
          rules are subject to change.
        </p>
        <p>
          Feedback, Requests, Extortion letters and Death Threats can be sent
          <NuxtLink
            to="/play/slime-city-feedback"
            class="font-bold text-primary underline"
            >here</NuxtLink
          >.
        </p>
      </div>

      <div class="flex flex-col gap-3 p-4 sm:p-5">
        <h2
          class="text-3xl font-black leading-none tracking-tight text-base-content sm:text-4xl"
        >
          {{ pageTutorial.title }}
        </h2>

        <p
          class="text-base font-semibold leading-relaxed text-base-content/75 sm:text-lg"
        >
          {{ pageTutorial.body }}
        </p>
      </div>

      <!-- A page tutorial's own illustrated steps (its tutorial.sections) -->
      <ol
        v-if="pageTutorial.steps?.length"
        class="flex flex-col gap-3 border-t border-primary/15 p-4 sm:p-5"
      >
        <li
          v-for="step in pageTutorial.steps"
          :key="step.key"
          class="flex flex-col overflow-hidden rounded-xl border border-base-content/10 bg-base-100"
        >
          <img
            v-if="step.image"
            :src="step.image"
            :alt="`${step.title} illustration`"
            loading="lazy"
            class="aspect-video w-full object-cover"
          />
          <div class="flex min-w-0 flex-col gap-1 p-3">
            <h3 class="text-lg font-black leading-tight text-base-content">
              {{ step.title }}
            </h3>
            <dl v-if="step.key === 'slime-city-glossary'" class="flex flex-col gap-3">
              <div v-for="entry in CLASH_GLOSSARY" :key="entry.term">
                <dt class="font-bold text-base-content">
                  <SlimeCityAbilityIcon :term="entry.aliases[0]!" />
                  {{ entry.term }}
                </dt>
                <dd class="text-sm leading-relaxed text-base-content/80">{{ entry.definition }}</dd>
              </div>
            </dl>
            <p v-else class="font-semibold leading-relaxed text-base-content/70">
              {{ step.body }}
            </p>
          </div>
        </li>
      </ol>
    </section>

    <div v-else class="overflow-hidden kr-panel p-0">
      <div
        class="relative overflow-hidden bg-base-300"
        :class="{ 'aspect-4/3': !imagePath }"
      >
        <img
          v-if="imagePath"
          :src="imagePath"
          :alt="title"
          class="block h-auto w-full transition-transform duration-500 hover:scale-105"
        />

        <div
          v-else
          class="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <Icon :name="placeholderIcon" class="h-16 w-16 text-primary/25" />

          <p class="text-base font-bold italic text-base-content/40">
            Sheet waiting for its portrait era.
          </p>
        </div>

        <div
          class="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-base-100 via-base-100/50 to-transparent"
        />

        <div class="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
          <p
            class="kr-text-black-sm inline-flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-base-100/85 px-3 py-1 uppercase tracking-widest text-primary shadow-sm backdrop-blur"
          >
            <Icon :name="placeholderIcon" class="kr-icon-4 shrink-0" />
            <span class="truncate">{{ label }}</span>
          </p>
        </div>
      </div>

      <div class="flex flex-col gap-3 p-4 sm:p-5">
        <h2
          class="text-3xl font-black leading-none tracking-tight text-base-content sm:text-4xl"
        >
          {{ title }}
        </h2>

        <p
          v-if="narrative"
          class="text-base font-semibold leading-relaxed text-base-content/70 sm:text-lg"
        >
          {{ narrative }}
        </p>

        <p
          v-if="showDebugPath"
          class="kr-text-dim-xs-45 break-all rounded-xl bg-base-200 px-3 py-2 font-semibold"
        >
          {{ imagePath || 'No image path resolved' }}
        </p>
      </div>
    </div>

    <!-- Tutorial: collapsed by default, toggled open -->
    <template v-if="tutorialChannelKey">
      <button
        type="button"
        class="flex items-center justify-between gap-3 kr-panel-flat px-4 py-3 text-left shadow-sm transition hover:border-primary/40"
        :aria-expanded="showTutorial"
        @click="showTutorial = !showTutorial"
      >
        <span class="flex items-center gap-2">
          <Icon name="kind-icon:info" class="kr-icon-primary-5" />
          <span class="kr-text-eyebrow kr-text-dim-sm-70 tracking-widest">
            {{ tutorialToggleLabel }}
          </span>
        </span>
        <Icon
          :name="
            showTutorial ? 'kind-icon:chevron-up' : 'kind-icon:chevron-down'
          "
          class="h-5 w-5 shrink-0 text-base-content/45"
        />
      </button>

      <tutorial-flyer
        v-if="showTutorial"
        :channel="tutorialChannelKey"
        :tab="pageTutorial ? undefined : tutorialTabKey || undefined"
        inline
      />
    </template>

    <section
      v-if="tutorialChannelKey || pageTutorial || currentAdvertGameSlug"
      class="kr-panel p-4"
      data-testid="workspace-silas-says"
    >
      <div class="mb-2 flex items-center gap-2">
        <Icon name="kind-icon:comment" class="kr-icon-primary-5" />
        <h2 class="text-lg font-black">Silas Says</h2>
        <button
          v-if="userStore.isAdmin"
          type="button"
          class="kr-btn-ghost-xs ml-auto"
          data-testid="silas-says-edit"
          :disabled="tutorialNotesStore.loading"
          @click="toggleNoteEditor"
        >
          {{ editingNote ? 'Close editor' : 'Write / edit' }}
        </button>
      </div>
      <div v-if="editingNote" class="mb-3 space-y-2">
        <label class="block text-sm font-bold" for="silas-note-draft">
          Your developer note for this page
        </label>
        <textarea
          id="silas-note-draft"
          v-model="noteDraft"
          maxlength="5000"
          rows="6"
          class="textarea textarea-bordered w-full"
          placeholder="What is happening behind the scenes? What comes next?"
        />
        <p class="text-xs text-base-content/60">
          {{ noteDraft.length }}/5000 characters. Saving a draft does not
          publish it. Publish explicitly to show your writing to visitors.
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-sm btn-outline"
            :disabled="tutorialNotesStore.saving"
            data-testid="silas-says-save-draft"
            @click="saveNote('draft')"
          >
            Save draft
          </button>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            :disabled="tutorialNotesStore.saving || !noteDraft.trim()"
            data-testid="silas-says-publish"
            @click="saveNote('publish')"
          >
            Publish note
          </button>
          <button
            v-if="tutorialNotesStore.editorNotes[route.path]?.publishedText"
            type="button"
            class="btn btn-sm btn-ghost text-error"
            :disabled="tutorialNotesStore.saving"
            @click="saveNote('unpublish')"
          >
            Unpublish
          </button>
        </div>
        <p v-if="tutorialNotesStore.error" class="text-sm text-error" role="alert">
          {{ tutorialNotesStore.error }}
        </p>
        <p v-if="tutorialNotesStore.notice" class="text-sm text-success" role="status">
          {{ tutorialNotesStore.notice }}
        </p>
      </div>
      <p v-if="silasNote" class="whitespace-pre-line text-sm leading-relaxed">
        {{ silasNote }}
      </p>
      <p v-else class="text-sm leading-relaxed text-base-content/65">
        Developer notes, behind-the-scenes stories and plans for this corner
        of Kind Robots will appear here as they're written.
      </p>
    </section>

    <section
      v-if="tutorialChannelKey || pageTutorial || currentAdvertGameSlug"
      class="kr-panel p-4"
      data-testid="workspace-conversation"
    >
      <h2 class="mb-2 text-lg font-black">Reactions &amp; comments</h2>
      <template v-if="discussionProject">
        <p class="mb-3 text-sm text-base-content/65">
          Tell us what you think about {{ discussionProject.title }}.
        </p>
        <reaction-card
          :key="discussionProject.id"
          :target-id="discussionProject.id"
          target-type="project"
          reaction-category="PROJECT"
          :target-title="discussionProject.title"
          compact
          :show-header="false"
          @submitted="refreshDiscussion"
        />
        <div v-if="discussionComments.length" class="mt-3 space-y-2">
          <p class="text-xs font-black uppercase tracking-wider text-base-content/60">
            Community comments
          </p>
          <p
            v-for="reaction in discussionComments"
            :key="reaction.id"
            class="rounded-xl bg-base-200 p-3 text-sm leading-relaxed"
          >
            {{ reaction.comment }}
          </p>
        </div>
      </template>
      <p v-else class="text-sm leading-relaxed text-base-content/65">
        This area doesn't have its own project discussion yet.
        <NuxtLink to="/forum" class="font-bold text-primary hover:underline">
          Join the community conversation.
        </NuxtLink>
      </p>
    </section>

    <GameAchievementStrip
      v-if="routeAchievementGame"
      :game="routeAchievementGame"
      class="kr-panel-flat p-4"
    />

    <template v-if="isBuilder">
      <div class="kr-panel p-4">
        <div class="mb-3 flex items-center justify-between gap-3">
          <p
            class="kr-text-black-sm flex items-center gap-2 uppercase tracking-widest text-base-content/45"
          >
            <Icon name="kind-icon:sparkles" class="h-4 w-4 text-primary/70" />
            Progress
          </p>

          <p class="kr-text-black-sm tabular-nums text-primary">
            {{ completedCount }}/{{ requiredCount }}
          </p>
        </div>

        <div
          class="h-2.5 overflow-hidden rounded-full bg-base-300"
          role="progressbar"
          :aria-valuenow="progressPct"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`Builder progress: ${completedCount} of ${requiredCount}`"
        >
          <div
            class="h-full rounded-full bg-primary transition-all duration-500"
            :style="{ width: `${progressPct}%` }"
          />
        </div>
      </div>

      <div
        v-if="builderStore.completedCardList.length"
        class="flex flex-col gap-3"
      >
        <section
          v-for="card in builderStore.completedCardList"
          :key="card.key"
          class="group relative overflow-hidden kr-panel p-0 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
        >
          <div
            v-if="cardImagePath(card)"
            class="relative aspect-video overflow-hidden bg-base-300"
          >
            <img
              :src="cardImagePath(card)"
              :alt="card.label"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />

            <div
              class="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-base-100 via-base-100/45 to-transparent"
            />

            <button
              type="button"
              class="btn btn-sm btn-circle absolute right-3 top-3 border-none bg-base-100/80 text-error shadow-sm backdrop-blur hover:bg-base-100"
              :aria-label="`Remove ${card.label}`"
              :title="`Remove ${card.label}`"
              @click="builderStore.removeSection(card.key)"
            >
              <Icon name="kind-icon:trash" class="kr-icon-4" />
            </button>

            <div class="absolute inset-x-0 bottom-0 flex items-end gap-3 p-4">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-base-100/85 shadow-sm backdrop-blur"
              >
                <Icon :name="card.icon" class="kr-icon-primary-6" />
              </div>

              <div class="min-w-0 flex-1">
                <p
                  class="kr-text-black-2xl truncate leading-none tracking-tight text-base-content drop-shadow-sm"
                >
                  {{ card.label }}
                </p>

                <p
                  class="mt-1 line-clamp-1 text-sm font-semibold leading-snug text-base-content/65"
                >
                  {{ completedCardSummary(card) }}
                </p>
              </div>
            </div>
          </div>

          <div
            v-else
            class="flex items-center justify-between gap-3 border-b border-base-300/60 p-4"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="kr-icon-12 flex shrink-0 items-center justify-center rounded-2xl border border-base-300 bg-base-200 shadow-sm"
              >
                <Icon :name="card.icon" class="h-7 w-7 text-primary/60" />
              </div>

              <div class="min-w-0">
                <p
                  class="kr-text-black-xl truncate leading-tight text-base-content"
                >
                  {{ card.label }}
                </p>

                <p
                  class="mt-0.5 line-clamp-1 text-sm font-semibold leading-snug text-base-content/55"
                >
                  {{ completedCardSummary(card) }}
                </p>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-sm btn-ghost shrink-0 rounded-xl text-error"
              @click="builderStore.removeSection(card.key)"
            >
              Clear
            </button>
          </div>

          <div class="flex flex-col gap-2 p-3">
            <template
              v-for="field in visibleFields(card.restoresFields)"
              :key="field.key"
            >
              <button
                v-if="field.imagePath"
                type="button"
                class="group/field relative aspect-video overflow-hidden rounded-2xl border border-base-300/60 bg-base-300 text-left"
                :aria-expanded="isFieldOpen(card.key, field.key)"
                @click="toggleFieldDetails(card.key, field.key)"
              >
                <img
                  :src="field.imagePath"
                  :alt="field.title || field.key"
                  class="h-full w-full object-cover transition-transform duration-500 group-hover/field:scale-105"
                />

                <div
                  class="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-base-100/95 via-base-100/40 to-transparent"
                />

                <div class="absolute inset-x-0 bottom-0 p-3">
                  <div class="flex items-end justify-between gap-3">
                    <div class="min-w-0">
                      <p
                        class="kr-text-eyebrow text-xs tracking-widest text-primary drop-shadow-sm"
                      >
                        {{ formatFieldKey(field.key) }}
                      </p>

                      <p
                        v-if="field.value.trim()"
                        class="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-base-content/85 drop-shadow-sm"
                      >
                        {{ field.value }}
                      </p>
                    </div>

                    <Icon
                      :name="
                        isFieldOpen(card.key, field.key)
                          ? 'kind-icon:chevron-up'
                          : 'kind-icon:info'
                      "
                      class="kr-icon-primary-4 shrink-0"
                    />
                  </div>

                  <div
                    v-if="isFieldOpen(card.key, field.key)"
                    class="kr-text-dim-sm-70 mt-3 rounded-2xl border border-base-300/60 bg-base-100/90 p-3 font-semibold leading-relaxed shadow-sm backdrop-blur"
                  >
                    {{ fieldDetails(field) }}
                  </div>
                </div>
              </button>

              <button
                v-else
                type="button"
                class="rounded-2xl border border-base-300/60 bg-base-200/80 px-3 py-2.5 text-left transition hover:border-primary/40 hover:bg-base-200"
                :aria-expanded="isFieldOpen(card.key, field.key)"
                @click="toggleFieldDetails(card.key, field.key)"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <p
                      class="kr-text-eyebrow text-xs tracking-widest text-base-content/35"
                    >
                      {{ formatFieldKey(field.key) }}
                    </p>

                    <p
                      class="mt-1 text-sm font-semibold leading-relaxed text-base-content/75"
                    >
                      {{ field.value }}
                    </p>
                  </div>

                  <Icon
                    :name="
                      isFieldOpen(card.key, field.key)
                        ? 'kind-icon:chevron-up'
                        : 'kind-icon:info'
                    "
                    class="mt-1 h-4 w-4 shrink-0 text-primary/60"
                  />
                </div>

                <p
                  v-if="isFieldOpen(card.key, field.key)"
                  class="mt-3 rounded-xl bg-base-100 px-3 py-2 text-sm font-semibold leading-relaxed text-base-content/65"
                >
                  {{ fieldDetails(field) }}
                </p>
              </button>
            </template>
          </div>
        </section>
      </div>

      <div v-else class="kr-panel border-dashed text-center">
        <Icon
          name="kind-icon:cards"
          class="mx-auto h-12 w-12 text-base-content/25"
        />

        <p class="kr-text-black-base mt-3 text-base-content/65">
          No completed cards yet.
        </p>

        <p class="mt-1 text-sm font-semibold text-base-content/40">
          The character sheet goblin is waiting patiently.
        </p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useCheckmateChaosWorkspaceArt } from '~/stores/helpers/useCheckmateChaosWorkspaceArt'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { CLASH_GLOSSARY } from '~/utils/slimeCity/glossary'
import { achievementGameForPath } from '~/utils/achievements/gameAchievements'
import { useBuilderStore } from '@/stores/builderStore'
import { useChannelContentStore } from '@/stores/channelContentStore'
import { useNavStore } from '@/stores/navStore'
import { useGameExperienceStore } from '@/stores/gameExperienceStore'
import { ADVERT_POSTERS, advertPlayPath } from '@/utils/adverts/posters'
import { useProjectStore } from '@/stores/projectStore'
import { useReactionStore } from '@/stores/reactionStore'
import { useTutorialNotesStore } from '@/stores/tutorialNotesStore'
import { useUserStore } from '@/stores/userStore'
import { usePageStore } from '@/stores/pageStore'
import { useSheetStore } from '@/stores/sheetStore'
import { NAV_CARDS } from '@/stores/helpers/navCards'
import type { BuilderCard } from '@/stores/helpers/builderCards'
import { resolveLegacyTutorialChannel } from '@/stores/helpers/tutorialCards'

type ImageCard = BuilderCard & {
  image?: string
  imagePath?: string
  splashImage?: string
  heroImage?: string
  deckImage?: string
  narrative?: string
  tagline?: string
  payload?: Record<string, unknown>
}

type ImageRecord = Record<string, unknown>

type VisibleField = {
  key: string
  value: string
  imagePath: string
  title: string
  description: string
  narrative: string
}

const BUILDER_DEFAULT_IMAGE_FIELD_PRIORITY = [
  'species',
  'gender',
  'class',
  'alignment',
  'personality',
  'backstory',
  'quirks',
  'imagePath',
  'artPrompt',
] as const

const route = useRoute()
const routeAchievementGame = computed(() => achievementGameForPath(route.path))
const builderStore = useBuilderStore()
const channelContentStore = useChannelContentStore()
const navStore = useNavStore()
const gameExperienceStore = useGameExperienceStore()
const projectStore = useProjectStore()
const reactionStore = useReactionStore()
const tutorialNotesStore = useTutorialNotesStore()
const userStore = useUserStore()
const editingNote = ref(false)
const noteDraft = ref('')
const pageStore = usePageStore()
const sheetStore = useSheetStore()

const currentAdvertGameSlug = computed(
  () =>
    ADVERT_POSTERS.find((poster) => advertPlayPath(poster) === route.path)
      ?.conductorSlug ?? '',
)

const silasNote = computed(
  () =>
    tutorialNotesStore.overrides[route.path]
      ? (tutorialNotesStore.publicNotes[route.path] ?? '')
      : tutorialLocation.value?.tab?.silasSays ||
        tutorialLocation.value?.channel?.silasSays ||
        '',
)

async function toggleNoteEditor(): Promise<void> {
  if (editingNote.value) {
    editingNote.value = false
    return
  }
  const path = route.path
  const note = await tutorialNotesStore.loadEditor(path)
  if (!note || route.path !== path) return
  noteDraft.value = note.draftText ?? silasNote.value
  editingNote.value = true
}

async function saveNote(
  action: 'draft' | 'publish' | 'unpublish',
): Promise<void> {
  const success = await tutorialNotesStore.save(
    route.path,
    noteDraft.value,
    action,
  )
  if (success && action === 'publish') editingNote.value = false
}

watch(
  () => route.path,
  (path) => {
    editingNote.value = false
    noteDraft.value = ''
    if (import.meta.client) void tutorialNotesStore.loadPublic(path)
  },
  { immediate: true },
)

function projectRoutePath(href: string | null | undefined): string {
  if (!href) return ''
  if (href.startsWith('/')) return href.split('?')[0] ?? ''
  try {
    const url = new URL(href)
    if (url.hostname !== 'kindrobots.org' && url.hostname !== 'www.kindrobots.org') {
      return ''
    }
    return url.pathname.replace(/[/]+$/, '') || '/'
  } catch {
    return ''
  }
}

const discussionProject = computed(() => {
  const match =
    projectStore.projects.find(
      (project) => projectRoutePath(project.liveUrl) === route.path,
    ) ??
    projectStore.projectForSlug(currentAdvertGameSlug.value) ??
    projectStore.projectForSlug(tutorialLocation.value?.tab?.tabKey)

  return match?.isPublic && !match.isMature && match.allowReviews
    ? match
    : null
})

const discussionComments = computed(() => {
  const id = discussionProject.value?.id
  if (!id) return []
  return reactionStore
    .getReactionsByTarget('project', id)
    .filter((reaction) => Boolean(reaction.comment?.trim()))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 8)
})

function refreshDiscussion(): void {
  const id = discussionProject.value?.id
  if (id) void reactionStore.fetchReactionsByTarget('project', id, true)
}

onMounted(() => {
  void projectStore.fetchProjects().catch(() => {})
})

watch(
  () => discussionProject.value?.id,
  (id) => {
    if (import.meta.client && id) {
      void reactionStore.fetchReactionsByTarget('project', id)
    }
  },
  { immediate: true },
)

const showDebugPath = ref(false)
const showTutorial = ref(false)
const openFieldKey = ref('')

/*
 * Route first, like workspace-header and channel-select. Only content pages
 * call setPage, so on a dedicated page (/admin/worlds/zuzu, /artjob) pageStore
 * and the sheet override it set still describe the last content page visited:
 * an Admin tab showed the Home Dashboard card and the Home tutorial.
 */
const routeLocation = computed(() =>
  channelContentStore.resolveActiveLocation({ path: route.path }),
)

const routeTabOutrunsPage = computed(() => {
  if (!routeLocation.value?.tab) return false

  return !pageStore.describesPath(route.path)
})

const routeTab = computed(() =>
  routeTabOutrunsPage.value ? (routeLocation.value?.tab ?? null) : null,
)

const override = computed(() => {
  const current = sheetStore.override
  if (
    routeTab.value &&
    (!current || current.source?.startsWith('dashboard-tab'))
  ) {
    return {
      source: `route-tab:${routeTab.value.tabKey}`,
      label: routeTab.value.label,
      title: routeTab.value.title || routeTab.value.label,
      narrative:
        routeTab.value.summary ||
        routeTab.value.description ||
        routeTab.value.narrative,
      imagePath: routeTab.value.image,
      artImageId: null,
      icon: routeTab.value.icon,
    }
  }

  return current
})

const tutorialLocation = computed(() =>
  routeTabOutrunsPage.value
    ? routeLocation.value
    : {
        channel: pageStore.resolvedChannel,
        tab: pageStore.resolvedTab,
      },
)

/*
 * Content channels own every current destination's help. The legacy map is
 * reached only for a route no channel the viewer can see resolves -- never for
 * a current channel tab, and never as a way round role filtering.
 */
const tutorialChannelKey = computed(() => {
  const modernChannel =
    tutorialLocation.value?.channel ?? routeLocation.value?.channel
  if (modernChannel?.tutorial) return modernChannel.channelKey
  if (modernChannel) return ''

  return resolveLegacyTutorialChannel(route.path) ?? ''
})

const tutorialTabKey = computed(() => {
  const modernChannel = tutorialLocation.value?.channel
  if (!modernChannel || modernChannel.channelKey !== tutorialChannelKey.value) {
    return ''
  }

  return tutorialLocation.value?.tab?.tabKey || ''
})

/*
 * THE PAGE'S OWN HELP IS THE SHEET. Silas, 2026-10-09: "since most of our
 * tutorial pages will be focused on a single tab, we don't need the intro image
 * and then the toggle to show the tutorial, we should just show the tutorial
 * image and then info for that page." So on an ordinary page the sheet opens
 * on the active tab's tutorial image and copy, and the channel's conceptual
 * tutorial moves behind the toggle as "About <channel>". Builders and sheets a
 * page set deliberately (a chosen Scenario, artwork) keep their own card.
 */
const pageTutorial = computed(() => {
  if (isBuilder.value) return null

  const source = sheetStore.override?.source || ''
  if (sheetStore.override && !source.startsWith('dashboard-tab')) return null

  return tutorialLocation.value?.tab?.tutorial ?? null
})

const chaosArt = useCheckmateChaosWorkspaceArt(
  () => route.path === '/play/checkmate-chaos' && Boolean(pageTutorial.value),
)
const tutorialImage = computed(
  () => chaosArt.source(route.path, 'hero') || pageTutorial.value?.image || '',
)

const pageTutorialIcon = computed(
  () =>
    tutorialLocation.value?.tab?.icon ||
    tutorialLocation.value?.channel?.icon ||
    'kind-icon:info',
)

const pageTutorialLabel = computed(
  () =>
    tutorialLocation.value?.tab?.label ||
    tutorialLocation.value?.channel?.label ||
    '',
)

const tutorialToggleLabel = computed(() => {
  if (pageTutorial.value) {
    const channelLabel = tutorialLocation.value?.channel?.label
    return channelLabel ? `About ${channelLabel}` : 'About this area'
  }

  return showTutorial.value ? 'Hide tutorial' : 'Show tutorial'
})

const isBuilder = computed(() => {
  return pageStore.cardsKey === 'builderCards' && builderStore.cards.length > 0
})

const builderCards = computed<BuilderCard[]>(() => {
  return builderStore.visibleCards.length
    ? builderStore.visibleCards
    : builderStore.cards
})

const sourceCards = computed<BuilderCard[]>(() => {
  if (isBuilder.value && builderCards.value.length) {
    return builderCards.value
  }

  if (pageStore.cards.length) {
    return pageStore.cards
  }

  return NAV_CARDS
})

const routeCardKey = computed(() => {
  return (
    sourceCards.value.find((card) => getCardPath(card) === route.path)?.key ??
    sourceCards.value[0]?.key ??
    ''
  )
})

const activeCardKey = computed(() => {
  if (isBuilder.value) {
    return builderStore.activeCardKey || sourceCards.value[0]?.key || ''
  }

  return pageStore.workspaceCardKey || routeCardKey.value
})

const activeCard = computed(() => {
  return (
    sourceCards.value.find((card) => card.key === activeCardKey.value) ?? null
  )
})

const activeImageCard = computed(() => {
  return activeCard.value as ImageCard | null
})

const title = computed(() => {
  if (override.value?.title) {
    return override.value.title
  }

  if (isBuilder.value) {
    return String(
      builderStore.sheet.name ||
        builderStore.sheet.title ||
        activeCard.value?.title ||
        builderStore.activeConfig.title ||
        pageStore.title,
    )
  }

  return activeCard.value?.title || pageStore.title
})

const label = computed(() => {
  if (override.value?.label) {
    return override.value.label
  }

  if (isBuilder.value) {
    return activeCard.value?.label || builderStore.activeConfig.label
  }

  return activeCard.value?.label || pageStore.room
})

const narrative = computed(() => {
  if (override.value?.narrative) {
    return override.value.narrative
  }

  if (isBuilder.value) {
    return String(
      builderStore.sheet.narrative ||
        builderStore.sheet.description ||
        activeSelectedFieldInfo.value?.description ||
        activeSelectedFieldInfo.value?.narrative ||
        builderStore.activeConfig.splash?.description ||
        pageStore.description,
    )
  }

  return (
    activeImageCard.value?.narrative ||
    activeImageCard.value?.tagline ||
    pageStore.description ||
    pageStore.subtitle
  )
})

const activeSelectedFieldInfo = computed(() => {
  if (!isBuilder.value) return null

  const activeFields = activeCard.value?.restoresFields ?? []
  const activeField = activeFields
    .map((key) => visibleFieldFromKey(key))
    .find((field) => field.imagePath)

  if (activeField) return activeField

  const completedFields = builderStore.completedCardList.flatMap((card) => {
    return visibleFields(card.restoresFields)
  })

  return completedFields.find((field) => field.imagePath) ?? null
})

function selectionPreviewImagePath(): string {
  const preview = builderStore.activeSelectionPreview

  if (!preview) return ''

  return imagePathFromRecord(preview as ImageRecord)
}

const imagePath = computed(() => {
  if (override.value?.imagePath) {
    const overrideImage = override.value.imagePath

    return overrideImage.startsWith('data:')
      ? overrideImage
      : normalizeImagePath(overrideImage)
  }

  if (isBuilder.value) {
    const sheetImage = builderStore.sheet.imagePath

    if (typeof sheetImage === 'string' && sheetImage) {
      return normalizeImagePath(sheetImage)
    }

    return normalizeImagePath(
      firstString([
        activeSelectedFieldInfo.value?.imagePath,
        builderCompletedDefaultImagePath(),
        selectionPreviewImagePath(),
        builderStore.activeConfig.splash?.imagePath,
        pageStore.image,
      ]),
    )
  }

  return normalizeImagePath(
    firstString([cardImagePath(activeImageCard.value), pageStore.image]),
  )
})

const placeholderIcon = computed(() => {
  return (
    override.value?.icon ||
    activeCard.value?.icon ||
    pageStore.icon ||
    'kind-icon:blueprint'
  )
})

const requiredCount = computed(() => {
  return (
    builderStore.activeConfig.requiredCardKeys?.length ||
    builderStore.cards.length ||
    1
  )
})

const completedCount = computed(() => {
  const required =
    builderStore.activeConfig.requiredCardKeys ??
    builderStore.cards.map((card) => card.key)

  return required.filter((key) => builderStore.completedCards[key]).length
})

const progressPct = computed(() => {
  return Math.round((completedCount.value / requiredCount.value) * 100)
})

function getCardPath(card: BuilderCard): string {
  const path = card.payload?.path ?? card.payload?.to ?? card.payload?.href

  return typeof path === 'string' ? path : ''
}

function priorityForBuilderField(key: string): number {
  const normalizedKey = key.trim().toLowerCase()

  const index = BUILDER_DEFAULT_IMAGE_FIELD_PRIORITY.findIndex((field) => {
    return field.toLowerCase() === normalizedKey
  })

  return index === -1 ? BUILDER_DEFAULT_IMAGE_FIELD_PRIORITY.length : index
}

function builderCompletedDefaultImagePath(): string {
  if (!isBuilder.value) return ''

  const candidates = builderStore.completedCardList
    .flatMap((card) => {
      return visibleFields(card.restoresFields)
        .filter((field) => field.imagePath)
        .map((field) => ({
          key: field.key,
          imagePath: field.imagePath,
          priority: priorityForBuilderField(field.key),
        }))
    })
    .sort((a, b) => a.priority - b.priority)

  return candidates[0]?.imagePath ?? ''
}

function visibleFields(fields: string[]): VisibleField[] {
  return fields
    .map((key) => visibleFieldFromKey(key))
    .filter((entry) => entry.value.trim().length > 0 || entry.imagePath)
}

function visibleFieldFromKey(key: string): VisibleField {
  const value = builderStore.sheet[key]
  const directRecord = objectRecord(value)
  const optionRecord = resolveFieldOptionRecord(key, value)
  const record = optionRecord ?? directRecord
  const valueText = stringifyValue(value)
  const title = firstString([
    record?.label,
    record?.title,
    record?.name,
    valueText,
    formatFieldKey(key),
  ])

  return {
    key,
    value: title,
    imagePath: imagePathFromRecord(record) || imagePathFromValue(value),
    title,
    description: firstString([
      record?.description,
      record?.summary,
      record?.tagline,
      directRecord?.description,
      directRecord?.summary,
      directRecord?.tagline,
    ]),
    narrative: firstString([
      record?.narrative,
      record?.text,
      record?.content,
      directRecord?.narrative,
      directRecord?.text,
      directRecord?.content,
    ]),
  }
}

function completedCardSummary(card: BuilderCard): string {
  const fields = visibleFields(card.restoresFields)
  const firstTextField = fields.find((field) => !field.imagePath)

  if (firstTextField?.value) return firstTextField.value

  const firstImageField = fields.find((field) => field.imagePath)

  if (firstImageField?.value) return firstImageField.value

  return 'A completed piece of the sheet is ready.'
}

function cardImagePath(card: ImageCard | BuilderCard | null): string {
  const imageCard = card as ImageCard | null

  if (!imageCard) return ''

  return normalizeImagePath(
    firstString([
      imageCard.heroImage,
      imageCard.deckImage,
      imageCard.image,
      imageCard.imagePath,
      imageCard.splashImage,
      imageCard.payload?.heroImage,
      imageCard.payload?.deckImage,
      imageCard.payload?.image,
      imageCard.payload?.imagePath,
      imageCard.payload?.splashImage,
    ]),
  )
}

function imagePathFromValue(value: unknown): string {
  if (typeof value === 'string') {
    return looksLikeImagePath(value) ? normalizeImagePath(value) : ''
  }

  return imagePathFromRecord(objectRecord(value))
}

function imagePathFromRecord(record: ImageRecord | null): string {
  if (!record) return ''

  return normalizeImagePath(
    firstString([
      record.imagePath,
      record.heroImage,
      record.deckImage,
      record.image,
      record.splashImage,
      record.url,
      record.src,
      objectRecord(record.payload)?.imagePath,
      objectRecord(record.payload)?.heroImage,
      objectRecord(record.payload)?.deckImage,
      objectRecord(record.payload)?.image,
      objectRecord(record.payload)?.splashImage,
    ]),
  )
}

function resolveFieldOptionRecord(
  key: string,
  value: unknown,
): ImageRecord | null {
  const cleanValue = stringifyValue(value)

  if (!cleanValue) return null

  const matchingCards = builderStore.cards.filter((card) => {
    return card.key === key || card.restoresFields?.includes(key)
  })

  const records = matchingCards.flatMap((card) => collectImageRecords(card))

  return (
    records.find((record) => recordMatchesFieldValue(record, cleanValue)) ??
    null
  )
}

function collectImageRecords(value: unknown, depth = 0): ImageRecord[] {
  if (depth > 7) return []

  if (Array.isArray(value)) {
    return value.flatMap((entry) => collectImageRecords(entry, depth + 1))
  }

  const record = objectRecord(value)

  if (!record) return []

  const nestedKeys = [
    'options',
    'choices',
    'items',
    'cards',
    'steps',
    'fields',
    'values',
    'payload',
    'data',
    'reward',
  ]

  const self =
    hasOptionIdentity(record) || imagePathFromRecord(record) ? [record] : []

  const nested = nestedKeys.flatMap((nestedKey) => {
    return collectImageRecords(record[nestedKey], depth + 1)
  })

  return [...self, ...nested]
}

function hasOptionIdentity(record: ImageRecord): boolean {
  return Boolean(
    firstString([
      record.id,
      record.key,
      record.value,
      record.label,
      record.title,
      record.name,
    ]),
  )
}

function recordMatchesFieldValue(record: ImageRecord, value: string): boolean {
  const normalizedValue = normalizeComparable(value)
  const identities = [
    record.id,
    record.key,
    record.value,
    record.label,
    record.title,
    record.name,
  ].map((entry) => normalizeComparable(firstString([entry])))

  return identities.includes(normalizedValue)
}

function objectRecord(value: unknown): ImageRecord | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as ImageRecord
  }

  return null
}

function toggleFieldDetails(cardKey: string, fieldKey: string): void {
  const nextKey = `${cardKey}:${fieldKey}`

  openFieldKey.value = openFieldKey.value === nextKey ? '' : nextKey
}

function isFieldOpen(cardKey: string, fieldKey: string): boolean {
  return openFieldKey.value === `${cardKey}:${fieldKey}`
}

function fieldDetails(field: VisibleField): string {
  return (
    field.description ||
    field.narrative ||
    field.value ||
    `${formatFieldKey(field.key)} has been added to this character.`
  )
}

function looksLikeImagePath(value: string): boolean {
  const cleanValue = value.trim().toLowerCase()

  return (
    cleanValue.startsWith('/images/') ||
    cleanValue.startsWith('images/') ||
    cleanValue.startsWith('/species/') ||
    cleanValue.startsWith('species/') ||
    cleanValue.startsWith('/rewards/') ||
    cleanValue.startsWith('rewards/') ||
    cleanValue.startsWith('http') ||
    cleanValue.endsWith('.png') ||
    cleanValue.endsWith('.jpg') ||
    cleanValue.endsWith('.jpeg') ||
    cleanValue.endsWith('.webp') ||
    cleanValue.endsWith('.gif') ||
    cleanValue.endsWith('.svg')
  )
}

function formatFieldKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[-_]/g, ' ')
    .trim()
}

function stringifyValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .map((entry) =>
        typeof entry === 'object' ? JSON.stringify(entry) : String(entry),
      )
      .join(', ')
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>

    return String(
      record.label ||
        record.title ||
        record.name ||
        record.value ||
        record.description ||
        record.narrative ||
        '',
    )
  }

  if (value == null) return ''

  return String(value)
}

function firstString(values: unknown[]): string {
  const found = values.find((value) => {
    return typeof value === 'string' && value.trim().length > 0
  })

  return typeof found === 'string' ? found : ''
}

function normalizeComparable(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-')
}

function normalizeImagePath(path: string): string {
  const cleanPath = path.trim()

  if (!cleanPath) return ''
  if (
    cleanPath.startsWith('/') ||
    cleanPath.startsWith('http') ||
    cleanPath.startsWith('data:')
  ) {
    return cleanPath
  }

  if (
    cleanPath.startsWith('images/') ||
    cleanPath.startsWith('species/') ||
    cleanPath.startsWith('rewards/')
  ) {
    return `/${cleanPath}`
  }

  return `/images/${cleanPath}`
}
</script>
