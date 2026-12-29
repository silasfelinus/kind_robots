<!-- /components/characters/character-gallery.vue -->
<template>
  <section
    class="flex h-full w-full flex-col gap-3 rounded-2xl bg-base-300 p-3"
  >
    <section
      v-if="showCharacterForm"
      class="shrink-0 rounded-2xl border border-primary/30 bg-base-100 p-3 shadow-md"
    >
      <div class="mb-3 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h3 class="kr-text-black-base truncate text-primary">
            {{ formTitle }}
          </h3>

          <p class="kr-text-dim-sm">
            {{ formSubtitle }}
          </p>
        </div>

        <button class="kr-btn-ghost" type="button" @click="closeCharacterForm">
          <Icon name="kind-icon:x" class="kr-icon-4" />
          <span class="hidden sm:inline">Close</span>
        </button>
      </div>

      <add-character
        :mode="formMode"
        @saved="handleCharacterSaved"
        @cancel="closeCharacterForm"
      />
    </section>

    <kr-card-flip
      v-model="infoCharacterOpen"
      :label="infoCharacter?.name || 'Character'"
    >
      <template #back="{ close, commit }">
        <kr-card-back
          v-if="infoCharacter"
          v-model:editing="infoCharacterEditing"
          entity-type="character"
          :title="infoCharacter.name || 'Unnamed Character'"
          :subtitle="infoCharacterSubtitle"
          :source="infoCharacter"
          :art-src="infoCharacter.imagePath || ''"
          :badges="infoCharacterBadges"
          :can-interact="true"
          interact-label="Chat"
          :can-review="infoCharacter.allowReviews !== false"
          @back="commit"
          @interact="interactWithInfoCharacter"
        >
          <template #details>
            <character-profile :character="infoCharacter" />
          </template>

          <template #actions>
            <button
              v-if="canEditInfoCharacter"
              type="button"
              class="kr-btn btn-outline"
              @click="editInfoCharacter"
            >
              <Icon name="kind-icon:edit" class="kr-icon-4" />
              Edit
            </button>
          </template>

          <!--
            REVIEWS LIVE ON THE BACK. Silas, 2026-08-10: "back: the rest of the
            info, image, those buttons, and the review section."

            They were not deleted, they were stranded -- reactable-card gates
            its reaction button on `props.selected`, and since the card back
            landed, clicking a tile sets the info id rather than the store's
            current record, so nothing in a grid is ever "selected". Exactly
            the same gate that hid edit/clone/delete.

            allowReviews is still honoured, now through `:can-review` on the
            card back rather than a v-if in here -- an owner who opted out loses
            the button, and POST /api/reactions refuses the write as well.
          -->
          <template #reviews>
            <!--
              The list first, then the form. Reviews were write-only until now:
              nothing rendered what had already been left, so a review could be
              submitted and never seen again.
            -->
            <review-list
              class="mb-3"
              target-type="character"
              :target-id="infoCharacter.id"
            />

            <reaction-card
              :target-id="infoCharacter.id"
              target-type="character"
              reaction-category="CHARACTER"
              :target-title="infoCharacter.name || 'Unnamed Character'"
              compact
            />
          </template>
        </kr-card-back>

        <div v-else class="p-6 text-center text-sm opacity-60">
          <p>That Character is no longer available.</p>
          <button
            type="button"
            class="btn btn-ghost btn-sm mt-3 rounded-xl"
            @click="close"
          >
            Close
          </button>
        </div>
      </template>
    </kr-card-flip>

    <section class="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1">
      <div
        v-if="isLoading || characterStore.loading"
        class="flex h-full items-center justify-center py-12"
      >
        <span class="kr-spinner-lg-primary"></span>
      </div>

      <div
        v-else-if="characterStore.error"
        class="flex h-full items-center justify-center rounded-2xl border border-error/40 bg-error/10 p-6 text-center text-error"
      >
        <p class="kr-text-bold-lg">
          {{ characterStore.error }}
        </p>
      </div>

      <div v-else-if="isDropdownMode" class="flex flex-col gap-3">
        <div class="flex flex-col gap-3 kr-panel-flat p-3">
          <div class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 items-start gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-base-300 bg-primary/10"
              >
                <Icon name="kind-icon:person" class="kr-icon-primary-6" />
              </div>

              <div class="min-w-0">
                <p class="kr-text-eyebrow-bold kr-text-dim-xs">
                  Current Character
                </p>

                <h3 class="kr-text-black-base truncate text-base-content">
                  {{ selectedCharacterTitle }}
                </h3>

                <p class="kr-text-dim-sm truncate">
                  {{ selectedCharacterSubtitle }}
                </p>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-2">
              <button
                v-if="canCloneSelected"
                class="btn btn-accent btn-sm rounded-xl"
                type="button"
                @click="cloneSelectedCharacter"
              >
                <Icon name="kind-icon:copy" class="kr-icon-4" />
                <span class="hidden sm:inline">Clone</span>
              </button>

              <button
                v-if="canEditSelected"
                class="kr-btn-secondary"
                type="button"
                @click="startEditingSelectedCharacter"
              >
                <Icon name="kind-icon:pencil" class="kr-icon-4" />
                <span class="hidden sm:inline">Edit</span>
              </button>
            </div>
          </div>

          <select
            class="kr-select-muted"
            :value="characterStore.selectedCharacter?.id ?? ''"
            aria-label="Select character"
            @change="selectCharacterFromEvent"
          >
            <option value="">Choose a character</option>

            <option
              v-for="character in filteredCharacters"
              :key="character.id"
              :value="character.id"
            >
              {{ getCharacterTitle(character) }}
            </option>

            <option v-if="allowAdd" disabled>──────────</option>

            <option v-if="allowAdd" value="__add__">Add Character</option>
          </select>

          <div
            v-if="characterStore.selectedCharacter"
            class="kr-text-dim-xs-70 kr-panel-muted-sm"
          >
            <p class="line-clamp-3">
              {{ selectedCharacterDescription }}
            </p>

            <div class="mt-3 flex flex-wrap gap-2">
              <span
                v-if="characterStore.selectedCharacter.isPublic"
                class="badge badge-info badge-sm"
              >
                Public
              </span>

              <span v-else class="kr-badge-ghost-sm"> Private </span>

              <span
                v-if="characterStore.selectedCharacter.isMature"
                class="kr-badge-warning-sm"
              >
                Mature
              </span>

              <span
                v-if="characterStore.selectedCharacter.genre"
                class="kr-badge-outline-sm"
              >
                {{ characterStore.selectedCharacter.genre }}
              </span>

              <span
                v-if="characterStore.selectedCharacter.level"
                class="kr-badge-secondary-sm"
              >
                Level {{ characterStore.selectedCharacter.level }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div
        v-else-if="filteredCharacters.length === 0"
        class="flex h-full flex-col items-center justify-center gap-3 kr-panel-muted text-center text-base-content/60"
      >
        <Icon name="kind-icon:theater" class="kr-icon-primary-12" />

        <div class="max-w-2xl">
          <p class="kr-text-bold-lg">
            {{ emptyStateTitle }}
          </p>

          <div class="mt-3 flex flex-col gap-2 text-sm">
            <p
              v-for="reason in emptyStateDetails"
              :key="reason"
              class="kr-panel-flat px-3 py-2 text-left"
            >
              {{ reason }}
            </p>
          </div>

          <div
            v-if="characterStore.browseCharacters.length > 0"
            class="mt-3 flex flex-wrap justify-center gap-2 text-xs"
          >
            <span class="kr-badge-ghost">
              Loaded: {{ exclusionSummary.total }}
            </span>

            <span
              v-if="exclusionSummary.hiddenByOwnership"
              class="kr-badge-warning"
            >
              Private: {{ exclusionSummary.hiddenByOwnership }}
            </span>

            <span
              v-if="exclusionSummary.hiddenByMature"
              class="kr-badge-warning"
            >
              Mature: {{ exclusionSummary.hiddenByMature }}
            </span>

            <span
              v-if="exclusionSummary.hiddenByGenre"
              class="badge badge-info"
            >
              Genre: {{ exclusionSummary.hiddenByGenre }}
            </span>

            <span
              v-if="exclusionSummary.hiddenBySearch"
              class="kr-badge-secondary"
            >
              Search: {{ exclusionSummary.hiddenBySearch }}
            </span>
          </div>
        </div>

        <button
          v-if="allowAdd"
          class="kr-btn-primary"
          type="button"
          @click="startAddingCharacter"
        >
          <Icon name="kind-icon:plus" class="kr-icon-4" />
          Make the first weirdo
        </button>
      </div>

      <!-- Row stays bespoke: a horizontal filmstrip is not one of kr-gallery's
           cards/heroes/icons grids. -->
      <div v-else-if="isRowMode" :class="layoutClass">
        <character-card
          v-for="character in filteredCharacters"
          :key="character.id"
          :character="character"
          :selected="characterStore.selectedCharacter?.id === character.id"
          :is-selected="characterStore.selectedCharacter?.id === character.id"
          :earned-karma="earnedKarmaByCharacterId[character.id]"
          v-bind="characterCardProps"
          @edit="startEditingCharacterById"
          @clone="cloneCharacterById"
          @delete="handleCharacterDeleted"
          @open="openCharacter"
        />
      </div>

      <!-- t-060: the shared shell owns the grid and the Cards/Heroes/Icons bar;
           character-card stays the card. -->
      <kr-gallery
        v-else
        :items="galleryItems"
        :mode="galleryMode"
        empty-label="characters"
        @update:mode="galleryMode = $event"
      >
        <template #toolbar>
          <div class="flex flex-wrap items-center gap-2">
            <label
              class="input input-bordered input-sm flex min-w-40 flex-1 items-center gap-2 rounded-xl"
            >
              <Icon name="kind-icon:search" class="kr-icon-4 opacity-60" />
              <input
                v-model="searchQuery"
                type="search"
                class="w-full text-base"
                placeholder="Find a character"
                aria-label="Find a character"
              />
            </label>
            <select
              v-model="selectedGenre"
              class="select select-bordered select-sm max-w-44 rounded-xl"
              aria-label="Which world"
            >
              <option value="all">Every world</option>
              <option
                v-for="genre in characterGenres"
                :key="genre"
                :value="genre"
              >
                {{ genre }}
              </option>
            </select>
            <template v-if="isEditable">
              <button
                v-if="allowAdd"
                type="button"
                class="btn btn-sm btn-ghost rounded-xl"
                @click="startAddingCharacter"
              >
                <Icon name="kind-icon:plus" class="kr-icon-4" />
                New
              </button>
              <button
                type="button"
                class="btn btn-sm rounded-xl"
                :class="choosing ? 'btn-secondary' : 'btn-outline'"
                :aria-pressed="choosing"
                data-testid="character-choose"
                @click="toggleChoosing"
              >
                <Icon name="kind-icon:butterfly" class="kr-icon-4" />
                {{ choosing ? 'Cancel' : 'Bring to Rainbow' }}
              </button>
            </template>
          </div>
          <div
            v-if="choosing || creative.brought || creative.error"
            class="mt-2 flex flex-wrap items-center gap-2 rounded-2xl bg-secondary/15 p-2 text-sm"
            role="status"
          >
            <template v-if="choosing">
              <span class="min-w-0 flex-1">
                {{
                  chosen.size
                    ? `${chosen.size} chosen`
                    : 'Tap everyone who should come.'
                }}
              </span>
              <button
                type="button"
                class="btn btn-sm btn-primary min-h-11 rounded-xl"
                :disabled="!chosen.size || creative.saving"
                data-testid="character-bring-chosen"
                @click="bringChosen"
              >
                {{
                  creative.saving ? 'Bringing them over…' : 'Bring them over'
                }}
              </button>
            </template>
            <template v-else-if="creative.brought">
              <span class="min-w-0 flex-1">
                {{ broughtLine }}
                <template
                  v-for="row in creative.brought.skipped"
                  :key="row.name"
                >
                  <br />{{ row.name }}: {{ row.reason }}
                </template>
              </span>
              <a
                v-if="creative.brought.joined.length"
                class="btn btn-sm btn-primary min-h-11 rounded-xl"
                href="https://rainbowbutterflies.org/characters?show=mine"
                target="_blank"
                rel="noopener"
              >
                Give them jobs
              </a>
              <button
                type="button"
                class="btn btn-sm btn-ghost min-h-11 rounded-xl"
                @click="creative.brought = null"
              >
                Done
              </button>
            </template>
            <span v-if="creative.error" class="w-full text-error" role="alert">
              {{ creative.error }}
            </span>
          </div>
        </template>
        <template #item="{ item }">
          <div
            v-if="characterById.get(Number(item.id))"
            class="relative h-full"
          >
            <character-card
              :character="characterById.get(Number(item.id))!"
              :selected="characterStore.selectedCharacter?.id === item.id"
              :is-selected="characterStore.selectedCharacter?.id === item.id"
              :earned-karma="earnedKarmaByCharacterId[Number(item.id)]"
              :variant="MODE_VARIANT[galleryMode]"
              :on-rainbow="Boolean(creative.there[Number(item.id)])"
              v-bind="characterCardProps"
              @edit="startEditingCharacterById"
              @clone="cloneCharacterById"
              @delete="handleCharacterDeleted"
              @open="openCharacter"
            />
            <button
              v-if="choosing"
              type="button"
              class="absolute inset-0 z-10 flex items-start justify-end rounded-2xl p-2"
              :class="
                chosen.has(Number(item.id))
                  ? 'ring-4 ring-secondary'
                  : canChoose(Number(item.id))
                    ? ''
                    : 'cursor-not-allowed bg-base-300/70'
              "
              :disabled="!canChoose(Number(item.id))"
              :aria-pressed="chosen.has(Number(item.id))"
              :aria-label="'Bring ' + item.title"
              @click="choose(Number(item.id))"
            >
              <span
                class="grid size-9 place-items-center rounded-full border-2 border-white shadow"
                :class="
                  chosen.has(Number(item.id)) ? 'bg-secondary' : 'bg-black/40'
                "
              >
                <Icon
                  v-if="chosen.has(Number(item.id))"
                  name="kind-icon:check"
                  class="kr-icon-4 text-secondary-content"
                />
              </span>
            </button>
          </div>
        </template>
      </kr-gallery>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Character } from '~/prisma/generated/prisma/client'
import type { GalleryItem } from '@/components/gallery/kr-gallery.vue'
import { MODE_VARIANT, type GalleryMode } from '@/utils/galleryVocabulary'
import {
  useCharacterStore,
  type CharacterBrowse,
} from '@/stores/characterStore'
import { useAccountStore } from '@/stores/accountStore'
import { useUserStore } from '@/stores/userStore'
import { useCreativeProfileStore } from '@/stores/creativeProfileStore'
import { FORUM_BOTS_AT_ONCE } from '@/utils/forumBots'

type GalleryVariant = 'dashboard' | 'row' | 'dropdown'

const props = withDefaults(
  defineProps<{
    /*
     * NO title/subtitle/showHeader. They were declared here with defaults and
     * rendered NOWHERE -- three callers passed strings into a void, most
     * visibly character-interact's "Choose Your Character".
     *
     * Deleted rather than wired up, on Silas's call. /characters is the page he
     * pointed at as closest to ideal ("this just has cards, heroes, icons, and
     * it's a lot closer to ideal"), and that is true BECAUSE the header never
     * rendered. Honouring the props would have added the band every other
     * gallery just spent this stage removing -- so the props were the bug, not
     * the missing markup.
     */
    variant?: GalleryVariant
    showImages?: boolean
    showControls?: boolean
    showCardActions?: boolean
    showDescriptions?: boolean
    showMeta?: boolean
    showStats?: boolean
    showDebug?: boolean
    showModeButtons?: boolean
    allowAdd?: boolean
    allowEdit?: boolean
    allowClone?: boolean
    allowDelete?: boolean
    allowRefresh?: boolean
    compact?: boolean
    autoLoad?: boolean
  }>(),
  {
    variant: 'dashboard',
    showImages: true,
    showControls: true,
    showCardActions: true,
    showDescriptions: true,
    showMeta: true,
    showStats: false,
    showDebug: false,
    showModeButtons: false,
    allowAdd: true,
    allowEdit: true,
    allowClone: true,
    allowDelete: true,
    allowRefresh: true,
    compact: false,
    autoLoad: true,
  },
)

const characterStore = useCharacterStore()
const creative = useCreativeProfileStore()
const userStore = useUserStore()
const accountStore = useAccountStore()

const selectedGenre = ref('all')
const searchQuery = ref('')
const isLoading = ref(false)
const showCharacterForm = ref(false)
const formMode = ref<'add' | 'edit'>('add')

const isDropdownMode = computed(() => props.variant === 'dropdown')
const isRowMode = computed(() => props.variant === 'row')

/** Which of Cards/Heroes/Icons the shared grid is showing. */
const galleryMode = ref<GalleryMode>('cards')

const isCompact = computed(() => {
  return props.compact || props.variant === 'row' || isDropdownMode.value
})

const layoutClass = computed(() => {
  return props.variant === 'row' ? 'character-row' : 'character-grid'
})

const currentUserId = computed(() => {
  return userStore.userId ?? userStore.user?.id ?? null
})

/*
 * Reads the restriction-aware preference and writes through accountStore, which
 * persists to /api/users/me/consent AND refetches the content stores.
 *
 * It used to read `userStore.user?.showMature` raw -- bypassing
 * effectiveShowMature, so a CHILD who set the flag read `true` -- and write
 * through userStore.updateUser, which persists but triggers no refetch. That
 * was survivable while the client did the filtering: the list was already in
 * memory and the filter just re-ran. Now the SERVER decides what arrives, so a
 * toggle that does not refetch changes nothing on screen.
 */
const showMature = computed({
  get: () => userStore.showMature,
  set: async (value: boolean) => {
    if (!userStore.user) return

    await accountStore.updateConsent({ showMature: value })
  },
})

const selectedCharacter = computed(() => {
  return characterStore.selectedCharacter
})

const selectedCharacterTitle = computed(() => {
  return selectedCharacter.value
    ? getCharacterTitle(selectedCharacter.value)
    : 'No character selected'
})

const selectedCharacterSubtitle = computed(() => {
  const character = selectedCharacter.value

  if (!character) return 'Choose a character or add a new one.'

  return (
    [character.species, character.class, character.honorific, character.genre]
      .filter(Boolean)
      .join(' / ') || 'Character selected.'
  )
})

const selectedCharacterDescription = computed(() => {
  const character = selectedCharacter.value

  if (!character) return 'No character selected.'

  return (
    character.backstory ||
    character.personality ||
    character.drive ||
    character.quirks ||
    character.achievements ||
    'No character description yet.'
  )
})

const formTitle = computed(() => {
  return formMode.value === 'edit' ? 'Edit Character' : 'Add Character'
})

const formSubtitle = computed(() => {
  return formMode.value === 'edit'
    ? 'Tune this cast member before they steal the whole scene.'
    : 'Create a new cast member for stories, dreams, and chaos.'
})

const canEditSelected = computed(() => {
  const character = selectedCharacter.value

  if (!props.allowEdit || !character?.id) return false
  if (userStore.isAdmin) return true

  return character.userId === currentUserId.value
})

const canCloneSelected = computed(() => {
  return Boolean(props.allowClone && selectedCharacter.value?.id)
})

const galleryCharacters = computed<CharacterBrowse[]>(() => {
  let characters = characterStore.browseCharacters ?? []

  if (!userStore.isAdmin && currentUserId.value !== null) {
    characters = characters.filter((character) => {
      return character.isPublic || character.userId === currentUserId.value
    })
  }

  /*
   * NO CLIENT-SIDE MATURITY FILTER. The API decides now (viewerShowsMature:
   * logged in, not a CHILD, opted in), so a row the viewer may not see never
   * arrives and there is nothing here to drop. Silas, 2026-09-18: "it doesn't
   * matter how many front end pieces are doing it one way, the backend is the
   * proper place to gate this behavior."
   */

  return characters
})

const characterGenres = computed(() => {
  const set = new Set<string>()

  for (const character of galleryCharacters.value) {
    const genre = character.genre?.trim()

    if (genre) {
      set.add(genre)
    }
  }

  return Array.from(set).sort()
})

/*
 * interface-vision t-060 — grid renders through the shared kr-gallery shell
 * while character-card stays the card, so the reactions, karma and
 * edit/clone/archive actions from t-064 survive the adoption.
 */
const galleryItems = computed<GalleryItem[]>(() =>
  filteredCharacters.value.map((character) => ({
    id: character.id,
    title: character.name || `Character ${character.id}`,
    source: character,
  })),
)

/** Slot props give back a GalleryItem, so map the id to the real record. */
const characterById = computed(
  () => new Map(filteredCharacters.value.map((c) => [c.id, c])),
)

/**
 * The card's shared props in one place, so the bespoke row layout and the
 * kr-gallery slot cannot drift when one of them gains another.
 */
/*
 * Icons is a browse view: a text-forward row whose art is a 3rem square.
 * Three floating action circles over that is the "cramped displays" Silas
 * photographed -- the buttons were larger than the artwork. Actions stay on
 * Cards and Heroes, where there is room for them.
 */
const characterCardProps = computed(() => ({
  compact: isCompact.value,
  showImage: props.showImages,
  showActions: props.showCardActions && galleryMode.value !== 'icons',
  showDescription: props.showDescriptions,
  showMeta: props.showMeta,
  showStats: props.showStats,
  showDebug: props.showDebug,
  allowEdit: props.allowEdit,
  allowClone: props.allowClone,
  allowDelete: props.allowDelete,
  imageFit: 'contain' as const,
}))

const filteredCharacters = computed<CharacterBrowse[]>(() => {
  let characters = galleryCharacters.value

  if (selectedGenre.value !== 'all') {
    characters = characters.filter((character) => {
      return character.genre === selectedGenre.value
    })
  }

  const query = searchQuery.value.trim().toLowerCase()

  if (query) {
    characters = characters.filter((character) => {
      return characterMatchesSearch(character, query)
    })
  }

  return characters
})

// interface-vision/t-066: earned karma for the rendered set, batched through
// the shared userStore earned-karma tracker. Scoped to
// filteredCharacters — the set the grid actually renders.
const { earnedKarma: earnedKarmaByCharacterId } = userStore.trackEarnedKarma(
  'character',
  () => filteredCharacters.value.map((character) => character.id),
)

const exclusionSummary = computed(() => {
  const allCharacters = characterStore.browseCharacters ?? []
  const currentId = currentUserId.value
  const query = searchQuery.value.trim().toLowerCase()

  const counts = {
    total: allCharacters.length,
    hiddenByOwnership: 0,
    hiddenByMature: 0,
    hiddenByGenre: 0,
    hiddenBySearch: 0,
    visibleBeforeGenreSearch: 0,
  }

  for (const character of allCharacters) {
    const hiddenByOwnership =
      !userStore.isAdmin &&
      currentId !== null &&
      !character.isPublic &&
      character.userId !== currentId

    if (hiddenByOwnership) {
      counts.hiddenByOwnership++
      continue
    }

    const hiddenByMature = !showMature.value && character.isMature

    if (hiddenByMature) {
      counts.hiddenByMature++
      continue
    }

    counts.visibleBeforeGenreSearch++

    const hiddenByGenre =
      selectedGenre.value !== 'all' && character.genre !== selectedGenre.value

    if (hiddenByGenre) {
      counts.hiddenByGenre++
      continue
    }

    if (query && !characterMatchesSearch(character, query)) {
      counts.hiddenBySearch++
    }
  }

  return counts
})

const emptyStateTitle = computed(() => {
  if (characterStore.browseCharacters.length === 0) {
    return 'No characters loaded.'
  }

  return `${characterStore.browseCharacters.length} characters loaded, but none match this gallery.`
})

const emptyStateDetails = computed(() => {
  const summary = exclusionSummary.value
  const reasons: string[] = []

  if (summary.hiddenByOwnership > 0) {
    reasons.push(
      `${summary.hiddenByOwnership} hidden because they are private and not owned by the current user.`,
    )
  }

  if (summary.hiddenByMature > 0) {
    reasons.push(
      `${summary.hiddenByMature} hidden because mature content is turned off.`,
    )
  }

  if (summary.hiddenByGenre > 0) {
    reasons.push(
      `${summary.hiddenByGenre} hidden by the selected genre filter: ${selectedGenre.value}.`,
    )
  }

  if (summary.hiddenBySearch > 0) {
    reasons.push(
      `${summary.hiddenBySearch} hidden because they do not match the search: "${searchQuery.value.trim()}".`,
    )
  }

  if (!currentUserId.value && !userStore.isAdmin) {
    reasons.push(
      'The current user is not loaded yet, so owned private characters may be unavailable.',
    )
  }

  if (reasons.length === 0 && characterStore.browseCharacters.length > 0) {
    reasons.push(
      'Characters are loaded, but the visible list is empty. Check whether the store data uses unexpected values for isPublic, isMature, genre, or userId.',
    )
  }

  return reasons
})

onMounted(async () => {
  if (!isDropdownMode.value) void creative.loadThere()
  if (props.autoLoad) {
    await refreshCharacters()
  }
})

function characterMatchesSearch(character: CharacterBrowse, query: string) {
  const haystack = [
    character.name,
    character.honorific,
    character.title,
    character.role,
    character.species,
    character.class,
    character.gender,
    character.presentation,
    character.genre,
    character.alignment,
    character.designer,
    character.slug,
    character.theme,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return haystack.includes(query)
}

function getCharacterTitle(character: Character | CharacterBrowse) {
  if (
    character.name &&
    character.honorific &&
    character.honorific !== 'adventurer'
  ) {
    return `${character.name} the ${character.honorific}`
  }

  return character.name || character.honorific || `Character ${character.id}`
}

async function refreshCharacters(force = false) {
  isLoading.value = true

  try {
    const shouldForceFetch =
      force || characterStore.browseCharacters.length === 0

    await characterStore.initialize({
      force: shouldForceFetch,
      fetchRemote: true,
      createDefaultForm: true,
    })
  } finally {
    isLoading.value = false
  }
}

/*
 * character-card used to call characterStore.selectCharacter() itself. It emits
 * now, so the gallery owns the consequence -- which is what lets a picker
 * variant interpret the same click differently.
 */
async function openCharacter(id: number) {
  if (isDropdownMode.value) {
    await characterStore.selectCharacter(id)
    return
  }

  // The catalog row is intentionally lightweight. Hydrate the real Character
  // before opening the info back so biography/reviews/actions never see a
  // partial record masquerading as full detail.
  const detail = await characterStore.fetchCharacterById(id)
  if (detail) infoCharacterId.value = id
}

/* Interact LEAVES: the chat surface is a working space, not a panel. */
function interactWithInfoCharacter() {
  const id = infoCharacterId.value
  infoCharacterOpen.value = false
  if (id) void characterStore.selectCharacter(id)
}

/*
 * BRINGING SEVERAL TO RAINBOW BUTTERFLIES. Choosing puts a tick over every card
 * that may go; who is there already, or belongs to somebody else, is dimmed.
 */
const isEditable = computed(
  () => props.variant === 'dashboard' && currentUserId.value !== null,
)
const choosing = ref(false)
const chosen = ref(new Set<number>())

const broughtLine = computed(() => {
  const count = creative.brought?.joined.length ?? 0
  if (!count) return 'Nobody new came over.'
  return count === 1
    ? `${creative.brought!.joined[0]!.name} joined Rainbow Butterflies.`
    : `${count} characters joined Rainbow Butterflies.`
})

function canChoose(id: number) {
  const character = characterById.value.get(id)
  return Boolean(
    character &&
    !creative.there[id] &&
    (character.userId === currentUserId.value ||
      (userStore.isAdmin && character.isPublic)),
  )
}

function toggleChoosing() {
  choosing.value = !choosing.value
  chosen.value = new Set()
  creative.brought = null
  creative.error = ''
}

function choose(id: number) {
  const next = new Set(chosen.value)
  if (!next.delete(id) && next.size < FORUM_BOTS_AT_ONCE) next.add(id)
  chosen.value = next
}

async function bringChosen() {
  const partners = [...chosen.value].map((id) => ({
    kind: 'CHARACTER' as const,
    id,
  }))
  if (!(await creative.bring(partners))) return
  choosing.value = false
  chosen.value = new Set()
}

/*
 * INFO FIRST, INTERACTION AFTER -- the same frame Bots, Resources, Rewards and
 * Scenarios use, and the reason kr-card-back is one component rather than one
 * per gallery.
 *
 * THE DROPDOWN BRANCH COMES FIRST. This gallery is also embedded as a PICKER,
 * where a click has to pick and nothing else. verifyCardActionContract puts
 * that decision in the gallery -- "A card is an entry point. It emits; the
 * gallery decides what that means" -- which is what lets browse and picker
 * disagree about the same click.
 */
const infoCharacterId = ref<number | null>(null)
const infoCharacterEditing = ref(false)

const infoCharacter = computed(
  () =>
    characterStore.characters.find(
      (entry) => entry.id === infoCharacterId.value,
    ) ?? null,
)

const infoCharacterSubtitle = computed(() => {
  const honorific = infoCharacter.value?.honorific?.trim() ?? ''
  return honorific === 'adventurer' ? '' : honorific
})

const canEditInfoCharacter = computed(() =>
  Boolean(
    props.allowEdit &&
    infoCharacter.value &&
    (userStore.isAdmin || infoCharacter.value.userId === currentUserId.value),
  ),
)

function editInfoCharacter() {
  const id = infoCharacterId.value
  infoCharacterOpen.value = false
  if (id) void startEditingCharacterById(id)
}

const infoCharacterOpen = computed({
  get: () => infoCharacterId.value !== null,
  set: (value: boolean) => {
    if (!value) {
      infoCharacterId.value = null
      infoCharacterEditing.value = false
    }
  },
})

const infoCharacterBadges = computed(() => {
  const character = infoCharacter.value
  if (!character) return []

  return [
    character.genre ?? '',
    character.isPublic ? '' : 'Private',
    character.isMature ? 'Mature' : '',
  ].filter(Boolean)
})

function selectCharacterFromEvent(event: Event) {
  const target = event.target as HTMLSelectElement

  if (target.value === '__add__') {
    startAddingCharacter()
    return
  }

  const id = Number(target.value)

  if (!Number.isInteger(id) || id <= 0) {
    clearSelectedCharacter()
    return
  }

  void characterStore.selectCharacter(id)
}

/* On the characters page the editor takes the whole surface: opening it
 * selects the character, and that leaves this gallery (character-interact). */
function openForm(mode: 'add' | 'edit') {
  if (props.variant === 'dashboard') {
    characterStore.editorMode = mode
    return
  }
  formMode.value = mode
  showCharacterForm.value = true
}

function startAddingCharacter() {
  characterStore.startAddingCharacter()
  openForm('add')
}

async function startEditingSelectedCharacter() {
  const id = characterStore.selectedCharacter?.id

  if (!id) return

  await startEditingCharacterById(id)
}

async function startEditingCharacterById(id: number) {
  const character = await characterStore.startEditingCharacter(id)

  if (!character) return

  openForm('edit')
}

function cloneSelectedCharacter() {
  const id = characterStore.selectedCharacter?.id

  if (!id) return

  void cloneCharacterById(id)
}

async function cloneCharacterById(id: number) {
  const character = await characterStore.startCloningCharacter(id)

  if (!character) return

  openForm('add')
}

function clearSelectedCharacter() {
  characterStore.deselectCharacter()
  showCharacterForm.value = false
}

function closeCharacterForm() {
  showCharacterForm.value = false
}

async function handleCharacterSaved() {
  showCharacterForm.value = false
  await refreshCharacters(true)
}

function handleCharacterDeleted(id: number) {
  if (characterStore.selectedCharacter?.id === id) {
    characterStore.deselectCharacter()
  }
}
</script>

<style scoped>
.character-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(180px, 100%), 1fr));
  gap: 0.75rem;
}

.character-row {
  display: flex;
  gap: 0.75rem;
  overflow-x: auto;
  padding-bottom: 0.5rem;
}

.character-row > * {
  min-width: min(200px, 80vw);
  max-width: 280px;
}
</style>
