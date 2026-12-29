<!-- /components/characters/add-character.vue -->
<!-- Writing a character, one page for each side of it: who they are, their
     story, what shaped them, their stats and the settings. What they make on
     Rainbow Butterflies is changed on their own page (character-rainbow). -->
<template>
  <section class="kr-container-wide flex flex-col gap-4 kr-panel-muted p-4">
    <header class="flex flex-wrap items-center gap-2">
      <h1 class="kr-text-black-xl min-w-0 flex-1 truncate">
        {{ characterStore.characterForm.name || title }}
      </h1>
      <button
        v-if="mode === 'add'"
        class="kr-btn-secondary"
        type="button"
        @click="seedCharacter"
      >
        <Icon name="kind-icon:dice" class="kr-icon-4" />
        Fill in ideas
      </button>
    </header>

    <div
      v-if="mode === 'edit' && !characterStore.selectedCharacter"
      class="kr-note kr-note-warning"
    >
      Select a character before editing.
    </div>

    <template v-else>
      <div
        class="flex gap-1 overflow-x-auto rounded-2xl bg-base-300/60 p-1"
        role="tablist"
        aria-label="Sides of the character"
      >
        <button
          v-for="entry in TABS"
          :key="entry.key"
          type="button"
          role="tab"
          class="btn btn-sm min-h-11 flex-1 rounded-xl"
          :class="tab === entry.key ? 'btn-primary' : 'btn-ghost'"
          :aria-selected="tab === entry.key"
          @click="tab = entry.key"
        >
          <Icon :name="entry.icon" class="kr-icon-4" />
          {{ entry.label }}
        </button>
      </div>

      <section
        v-if="tab === 'who'"
        class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div class="kr-panel-flat p-4">
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label class="form-control">
              <span class="kr-label-bold">Name</span>
              <input
                v-model="characterStore.characterForm.name"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="Moss Lantern"
              />
            </label>
            <label class="form-control">
              <span class="kr-label-bold">Honorific</span>
              <input
                v-model="characterStore.characterForm.honorific"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="the Unreasonably Prepared"
              />
            </label>
            <label class="form-control">
              <span class="kr-label-bold">Role</span>
              <input
                v-model="characterStore.characterForm.role"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="guide, rival, archivist..."
              />
            </label>
            <label class="form-control">
              <span class="kr-label-bold">Title</span>
              <input
                v-model="characterStore.characterForm.title"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="Keeper of the Last Teacup"
              />
            </label>
            <label class="form-control">
              <span class="kr-label-bold">Class</span>
              <input
                v-model="characterStore.characterForm.class"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="storm librarian"
              />
            </label>
            <label class="form-control">
              <span class="kr-label-bold">Species</span>
              <input
                v-model="characterStore.characterForm.species"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="human, robot, mothfolk..."
              />
            </label>
            <label class="form-control">
              <span class="kr-label-bold">World or genre</span>
              <input
                v-model="characterStore.characterForm.genre"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="cozy fantasy"
              />
            </label>
            <label class="form-control">
              <span class="kr-label-bold">Gender</span>
              <input
                v-model="characterStore.characterForm.gender"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="Optional"
              />
            </label>
            <label class="form-control md:col-span-2">
              <span class="kr-label-bold">Presentation</span>
              <input
                v-model="characterStore.characterForm.presentation"
                type="text"
                class="kr-input-muted mt-1"
                placeholder="How they present visually and socially"
              />
            </label>
          </div>
        </div>

        <aside class="kr-panel-flat p-4">
          <img
            :src="characterImage"
            :alt="characterStore.characterForm.name || 'Character portrait'"
            class="h-72 w-full rounded-2xl border border-base-300 bg-base-300 object-cover"
          />

          <image-upload class="mt-4" />

          <label class="form-control mt-4">
            <span class="kr-label-bold">Art prompt</span>
            <textarea
              v-model="characterStore.characterForm.artPrompt"
              class="kr-textarea-muted mt-1 min-h-28"
              placeholder="Describe the portrait you want..."
            />
          </label>

          <div class="mt-4 grid gap-2">
            <button
              class="btn btn-accent rounded-xl"
              type="button"
              :disabled="characterStore.isGeneratingArt"
              @click="generatePortrait"
            >
              <span
                v-if="characterStore.isGeneratingArt"
                class="kr-spinner-sm"
              />
              <Icon v-else name="kind-icon:magic" class="kr-icon-4" />
              Generate portrait
            </button>

            <button
              class="kr-btn-secondary-md"
              type="button"
              @click="useRandomArtImage"
            >
              <Icon name="kind-icon:dice" class="kr-icon-4" />
              Random gallery image
            </button>
          </div>
        </aside>
      </section>

      <section v-else-if="tab === 'story'" class="kr-panel-flat p-4">
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <label class="form-control">
            <span class="kr-label-bold">Backstory</span>
            <textarea
              v-model="characterStore.characterForm.backstory"
              class="kr-textarea-muted mt-1 min-h-36"
              placeholder="Where they came from and what still follows them"
            />
          </label>
          <label class="form-control">
            <span class="kr-label-bold">Personality</span>
            <textarea
              v-model="characterStore.characterForm.personality"
              class="kr-textarea-muted mt-1 min-h-36"
              placeholder="Temperament, habits, contradictions..."
            />
          </label>
          <label class="form-control">
            <span class="kr-label-bold">Quirks</span>
            <textarea
              v-model="characterStore.characterForm.quirks"
              class="kr-textarea-muted mt-1 min-h-28"
              placeholder="Odd rules, tells, comforts, and tiny disasters"
            />
          </label>
          <label class="form-control">
            <span class="kr-label-bold">Drive</span>
            <textarea
              v-model="characterStore.characterForm.drive"
              class="kr-textarea-muted mt-1 min-h-28"
              placeholder="What they want badly enough to act"
            />
          </label>
          <label class="form-control">
            <span class="kr-label-bold">Voice</span>
            <textarea
              v-model="characterStore.characterForm.voice"
              class="kr-textarea-muted mt-1 min-h-28"
              placeholder="How this character sounds"
            />
          </label>
          <label class="form-control">
            <span class="kr-label-bold">A line of theirs</span>
            <textarea
              v-model="characterStore.characterForm.sampleResponse"
              class="kr-textarea-muted mt-1 min-h-28"
              placeholder="A line that sounds unmistakably like them"
            />
          </label>
        </div>
      </section>

      <section
        v-else-if="tab === 'beliefs'"
        class="kr-panel-flat flex flex-col gap-4 p-4"
      >
        <div class="flex flex-wrap items-center gap-2">
          <p class="kr-text-dim-sm-70 min-w-0 flex-1">
            What they quietly bring to everything they say and make. Their
            influences are something else and belong to each craft.
          </p>
          <button class="kr-btn-secondary" type="button" @click="suggestMind">
            <Icon name="kind-icon:dice" class="kr-icon-4" />
            Suggest some
          </button>
        </div>
        <label class="form-control">
          <span class="kr-label-bold">Beliefs</span>
          <textarea
            v-model="characterStore.characterForm.philosophies"
            class="kr-textarea-muted mt-1 min-h-28"
            placeholder="Stoicism: mind the sail and let the wind be the wind; Hospitality: set a place before you ask who it is for"
            :maxlength="FORUM_BOT_MIND_MOST.philosophies"
          />
        </label>
        <label class="form-control">
          <span class="kr-label-bold">Thinkers</span>
          <input
            v-model="characterStore.characterForm.philosophers"
            type="text"
            class="kr-input-muted mt-1"
            placeholder="Hypatia, Zhuangzi, bell hooks"
            :maxlength="FORUM_BOT_MIND_MOST.philosophers"
          />
        </label>
        <label class="form-control">
          <span class="kr-label-bold">Education</span>
          <textarea
            v-model="characterStore.characterForm.education"
            class="kr-textarea-muted mt-1 min-h-28"
            placeholder="Where or how they learned what they know"
            :maxlength="FORUM_BOT_MIND_MOST.education"
          />
        </label>
        <character-mind :mind="characterStore.characterForm" />
      </section>

      <template v-else-if="tab === 'stats'">
        <section class="kr-panel-flat p-4">
          <div class="mb-4 flex justify-end">
            <button
              class="kr-btn-secondary"
              type="button"
              @click="characterStore.rerollCharacterStats"
            >
              <Icon name="kind-icon:dice" class="kr-icon-4" />
              Reroll stats
            </button>
          </div>

          <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <label
              v-for="stat in statFields"
              :key="stat.key"
              class="form-control"
            >
              <span class="kr-label-bold">{{ stat.label }}</span>
              <select
                v-model="characterStore.characterForm[stat.key]"
                class="select select-bordered mt-1 w-full bg-base-200"
              >
                <option
                  v-for="rarity in rarities"
                  :key="rarity"
                  :value="rarity"
                >
                  {{ rarity }}
                </option>
              </select>
            </label>
          </div>
        </section>
      </template>

      <section v-else class="kr-panel-flat flex flex-col gap-4 p-4">
        <allow-reviews-toggle
          v-if="mode === 'edit' && characterStore.selectedCharacter"
          :allow-reviews="
            Boolean(characterStore.selectedCharacter.allowReviews)
          "
          :saving="reviewsSaving"
          @toggle="toggleAllowReviews"
        />
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          <label class="form-control">
            <span class="kr-label-bold">Level</span>
            <input
              v-model.number="characterStore.characterForm.level"
              type="number"
              min="1"
              class="kr-input-muted mt-1"
            />
          </label>

          <label class="form-control">
            <span class="kr-label-bold">Experience</span>
            <input
              v-model.number="characterStore.characterForm.experience"
              type="number"
              min="0"
              class="kr-input-muted mt-1"
            />
          </label>

          <label class="form-control">
            <span class="kr-label-bold">Designer</span>
            <input
              v-model="characterStore.characterForm.designer"
              type="text"
              class="kr-input-muted mt-1"
            />
          </label>

          <label
            class="flex items-center justify-between gap-3 kr-panel-muted-sm"
          >
            <span class="font-bold">Public</span>
            <input
              v-model="characterStore.characterForm.isPublic"
              type="checkbox"
              class="kr-toggle-primary"
            />
          </label>

          <label
            class="flex items-center justify-between gap-3 kr-panel-muted-sm"
          >
            <span class="font-bold">Mature</span>
            <input
              v-model="characterStore.characterForm.isMature"
              type="checkbox"
              class="kr-toggle-warning"
            />
          </label>
        </div>
      </section>

      <div v-show="tab === 'stats'">
        <owner-facet-picker
          v-model="characterFacetIds"
          kind="character"
          :owner-id="currentCharacterId"
        />
      </div>

      <div v-if="characterStore.lastError" class="kr-note kr-note-error">
        {{ characterStore.lastError }}
      </div>

      <div
        v-if="statusMessage"
        class="kr-note"
        :class="statusTone === 'error' ? 'kr-note-error' : 'kr-note-success'"
      >
        {{ statusMessage }}
      </div>

      <footer
        class="sticky bottom-0 z-10 flex flex-wrap justify-end gap-2 rounded-2xl bg-base-200/95 p-2 backdrop-blur"
      >
        <button class="kr-btn-ghost-md" type="button" @click="emit('cancel')">
          Cancel
        </button>

        <button
          class="kr-btn-secondary-md"
          type="button"
          @click="mode === 'edit' ? resetFromSelected() : resetForAdd()"
        >
          {{ mode === 'edit' ? 'Revert' : 'Reset' }}
        </button>

        <button
          class="kr-btn-primary-md"
          type="button"
          :disabled="characterStore.isSaving || !canSave"
          @click="saveCharacter"
        >
          <span v-if="characterStore.isSaving" class="kr-spinner-sm" />
          {{ saveLabel }}
        </button>
      </footer>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Rarity } from '~/prisma/generated/prisma/client'
import { useArtStore } from '@/stores/artStore'
import { useCharacterStore } from '@/stores/characterStore'
import { useCharacterFacetStore } from '@/stores/characterFacetStore'
import { useUploadStore } from '@/stores/uploadStore'
import { CHARACTER_PLACEHOLDER } from '@/utils/characterFields'
import { characterFacts, creativeBio } from '@/utils/creativeProfiles'
import { FORUM_BOT_MIND_MOST, suggestForumBotMind } from '@/utils/forumBotMind'

type CharacterStatKey =
  'luck' | 'might' | 'wits' | 'grace' | 'charm' | 'empathy'

const props = withDefaults(
  defineProps<{
    mode?: 'add' | 'edit'
  }>(),
  {
    mode: 'add',
  },
)

const emit = defineEmits<{
  saved: []
  cancel: []
}>()

const characterStore = useCharacterStore()
const artStore = useArtStore()
const uploadStore = useUploadStore()
const characterFacetStore = useCharacterFacetStore()
const statusMessage = ref('')
const statusTone = ref<'success' | 'error'>('success')
const characterFacetIds = ref<number[]>([])
const reviewsSaving = ref(false)

const mode = computed(() => props.mode)

const TABS = [
  { key: 'who', label: 'Who', icon: 'kind-icon:person' },
  { key: 'story', label: 'Story', icon: 'kind-icon:book' },
  { key: 'beliefs', label: 'Beliefs', icon: 'kind-icon:compass' },
  { key: 'stats', label: 'Stats', icon: 'kind-icon:chart' },
  { key: 'settings', label: 'Settings', icon: 'kind-icon:settings' },
] as const
const tab = ref<(typeof TABS)[number]['key']>('who')

const title = computed(() =>
  mode.value === 'edit' ? 'Edit Character' : 'Create Character',
)
const saveLabel = computed(() =>
  mode.value === 'edit' ? 'Save Character' : 'Create Character',
)
const canSave = computed(() =>
  Boolean(characterStore.characterForm.name?.trim()),
)
const characterImage = computed(() => {
  return (
    characterStore.artImagePath ||
    characterStore.characterForm.imagePath ||
    CHARACTER_PLACEHOLDER
  )
})
const currentCharacterId = computed(
  () =>
    characterStore.selectedCharacter?.id ??
    characterStore.characterForm.id ??
    null,
)

const rarities: Rarity[] = [
  'COMMON',
  'UNCOMMON',
  'RARE',
  'EPIC',
  'LEGENDARY',
  'MYTHIC',
]

const statFields: Array<{ key: CharacterStatKey; label: string }> = [
  { key: 'luck', label: 'Luck' },
  { key: 'might', label: 'Might' },
  { key: 'wits', label: 'Wits' },
  { key: 'grace', label: 'Grace' },
  { key: 'charm', label: 'Charm' },
  { key: 'empathy', label: 'Empathy' },
]

onMounted(async () => {
  await Promise.all([
    characterStore.initialize({
      fetchRemote: true,
      createDefaultForm: true,
    }),
    artStore.initialize({
      fetchRemote: true,
      hydrateImages: true,
    }),
  ])

  await prepareForm()
  configureCharacterImageUpload()
})

onUnmounted(() => {
  uploadStore.clearTarget()
})

watch(
  () => props.mode,
  async () => {
    await prepareForm()
    configureCharacterImageUpload()
  },
)

watch(
  () => characterStore.selectedCharacter?.id,
  () => {
    configureCharacterImageUpload()
  },
)

async function prepareForm(): Promise<void> {
  statusMessage.value = ''

  if (mode.value === 'edit') {
    await resetFromSelected()
    return
  }

  if (Object.keys(characterStore.characterForm || {}).length === 0) {
    resetForAdd()
  }
}

function configureCharacterImageUpload(): void {
  uploadStore.setTarget({
    model: 'Character',
    modelId:
      characterStore.selectedCharacter?.id ??
      characterStore.characterForm.id ??
      null,
    galleryName: 'characterUploads',
    collectionLabel: 'characters',
    promptString: characterStore.characterForm.artPrompt || '[CharacterImage]',
    path: '[CharacterImage]',
    buttonLabel: 'Upload character portrait',
    icon: 'kind-icon:person',
    showPreview: false,
    applyImage: async ({ artImageId }) => {
      characterStore.setArtImageId(artImageId)

      if (mode.value === 'edit' && characterStore.selectedCharacter?.id) {
        const result = await characterStore.saveCharacter()

        if (!result.success) {
          statusTone.value = 'error'
          statusMessage.value =
            result.message || 'Image uploaded, but character update failed.'
          return
        }

        statusTone.value = 'success'
        statusMessage.value = 'Character portrait updated.'
        return
      }

      statusTone.value = 'success'
      statusMessage.value = 'Character portrait added to the form.'
    },
  })
}

function resetForAdd(): void {
  characterStore.startAddingCharacter()
  characterFacetIds.value = []
  statusMessage.value = ''
}

async function resetFromSelected(): Promise<void> {
  await characterStore.startEditingCharacter()
  statusMessage.value = ''
}

function seedCharacter(): void {
  const generated = characterStore.generateDefaultCharacter()
  const current = characterStore.characterForm

  characterStore.setCharacterForm({
    ...generated,
    name: current.name || generated.name,
    honorific: current.honorific || generated.honorific,
    class: current.class || generated.class,
    species: current.species || generated.species,
    genre: current.genre || generated.genre,
    personality: current.personality || generated.personality,
    backstory: current.backstory || generated.backstory,
    quirks: current.quirks || generated.quirks,
  })

  statusTone.value = 'success'
  statusMessage.value = 'Ideas filled in where nothing was written.'
}

/** Something that suits the story they have so far. */
function suggestMind(): void {
  const form = characterStore.characterForm
  const name = form.name?.trim() || 'They'
  const bio = creativeBio(name, characterFacts(form))
  characterStore.setCharacterForm(suggestForumBotMind({ name, bio }))
}

async function useRandomArtImage(): Promise<void> {
  const images = artStore.safeArtImages.length
    ? artStore.safeArtImages
    : artStore.artImages
  const image = images[Math.floor(Math.random() * images.length)]

  if (!image) {
    statusTone.value = 'error'
    statusMessage.value = 'No gallery image was available.'
    return
  }

  characterStore.setCharacterForm({
    artImageId: image.id,
    imagePath: image.imagePath || image.path || null,
  })
  await characterStore.updateArtImagePath()
  statusTone.value = 'success'
  statusMessage.value = 'Random portrait applied.'
}

async function generatePortrait(): Promise<void> {
  statusMessage.value = ''
  await characterStore.generateArtImage()

  if (characterStore.lastError) {
    statusTone.value = 'error'
    statusMessage.value = characterStore.lastError
    return
  }

  statusTone.value = 'success'
  statusMessage.value = 'Character portrait generated.'
}

async function toggleAllowReviews() {
  const character = characterStore.selectedCharacter
  if (!character) return

  reviewsSaving.value = true
  statusMessage.value = ''

  try {
    const updated = await characterStore.updateCharacter(character.id, {
      allowReviews: !character.allowReviews,
    })

    if (!updated) {
      statusTone.value = 'error'
      statusMessage.value =
        characterStore.lastError || 'Failed to update reviews.'
      return
    }

    statusTone.value = 'success'
    statusMessage.value = updated.allowReviews
      ? 'Reviews enabled.'
      : 'Reviews disabled.'
  } finally {
    reviewsSaving.value = false
  }
}

async function saveCharacter(): Promise<void> {
  const wasAdding = mode.value === 'add'
  const result = await characterStore.saveCharacter()

  if (!result.success) {
    statusTone.value = 'error'
    statusMessage.value = result.message
    return
  }

  // In add mode, Facets picked before the Character had an ID are only
  // staged locally by owner-facet-picker.vue (it no-ops persistence
  // without a characterId). Attach them now that saveCharacter() resolved
  // a real ID, mirroring reward-manager.vue's deferred-persist handling.
  if (wasAdding && characterFacetIds.value.length && currentCharacterId.value) {
    const facetResult = await characterFacetStore.replaceFacets(
      currentCharacterId.value,
      characterFacetIds.value,
    )
    if (!facetResult.success) {
      statusTone.value = 'error'
      statusMessage.value =
        facetResult.message ||
        'Character saved, but Facets could not be attached.'
      return
    }
  }

  statusTone.value = 'success'
  statusMessage.value = result.message
  emit('saved')
}
</script>
