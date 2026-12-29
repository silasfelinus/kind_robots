<!-- /components/content/weird/character-card.vue -->
<template>
  <!--
    THEMED WRAPPER, matching bot-card. Silas, 2026-08-10: "each card when
    viewed should have a theme shift to distinguish it from neighbours, and the
    nice themed background border around each card."

    The wrapper rather than the card itself because `data-theme` has to sit
    ABOVE the surface that reads the theme's tokens: daisyUI resolves its
    variables on the element carrying the attribute and its descendants, so
    putting it on reactable-card would leave the card's own background painted
    from the page theme. See resolveEntityTheme for why NULL is not random.
  -->
  <div :data-theme="characterCardTheme" class="h-full rounded-2xl">
    <reactable-card
      :selected="activeSelected"
      :compact="compact"
      :show-reaction="showReaction"
      :allow-reviews="character.allowReviews"
      :target-id="character.id"
      target-type="character"
      reaction-category="CHARACTER"
      :target-title="displayName"
      :earned-karma="earnedKarma"
      @select="selectCharacter"
    >
      <template #actions>
        <button
          v-if="showActions && allowEdit && (activeSelected || compact)"
          class="rounded-full bg-base-100/90 p-2 text-primary shadow backdrop-blur transition hover:bg-primary hover:text-primary-content"
          type="button"
          title="Edit Character"
          @click.stop="emit('edit', character.id)"
        >
          <Icon name="kind-icon:pencil" class="kr-icon-4" />
        </button>

        <button
          v-if="showActions && allowClone && (activeSelected || compact)"
          class="rounded-full bg-base-100/90 p-2 text-secondary shadow backdrop-blur transition hover:bg-secondary hover:text-secondary-content"
          type="button"
          title="Clone Character"
          @click.stop="emit('clone', character.id)"
        >
          <Icon name="kind-icon:copy" class="kr-icon-4" />
        </button>

        <button
          v-if="showActions && canDelete && (activeSelected || compact)"
          class="rounded-full bg-base-100/90 p-2 text-error shadow backdrop-blur transition hover:bg-error hover:text-error-content"
          type="button"
          title="Delete Character"
          @click.stop="deleteCharacter"
        >
          <Icon name="kind-icon:trash" class="kr-icon-4" />
        </button>
      </template>

      <kr-entity-card-body
        :title="displayName"
        :source="character"
        :variant="variant"
        :fallback="artFallbackSrc"
        :show-image="showImage"
        :show-description="false"
        :compact="compact"
        :selected="activeSelected"
        :badges="badges"
        :meta="showMeta ? metaChips : []"
        shape="card"
        compact-shape="hero"
        :fit="imageFit"
        placeholder-icon="kind-icon:user"
        :pending="artPending"
      />

      <section
        v-if="
          activeSelected &&
          !compact &&
          (showDescription || showStats || showModeButtons || showDebug)
        "
        class="mt-2 grid gap-2 rounded-2xl border border-primary/20 bg-primary/5 p-3"
        @click.stop
      >
        <p
          v-if="showDescription"
          class="kr-text-dim-sm-70 line-clamp-3 leading-relaxed"
        >
          {{ descriptionText }}
        </p>

        <div v-if="showStats" class="grid grid-cols-3 gap-2 kr-panel-flat p-2">
          <div
            v-for="stat in statRows"
            :key="stat.key"
            class="kr-panel-muted-compact-xs text-center"
          >
            <div
              class="kr-text-eyebrow-bold truncate text-[10px] text-base-content/60"
            >
              {{ stat.label }}
            </div>

            <div class="kr-text-black-xs truncate text-primary">
              {{ stat.value }}
            </div>
          </div>
        </div>

        <div v-if="showModeButtons" class="grid grid-cols-2 gap-2 pt-1">
          <button
            class="kr-btn"
            :class="
              activeMode === 'chat' ? 'btn-primary text-white' : 'btn-outline'
            "
            type="button"
            @click.stop="toggleMode('chat')"
          >
            <Icon name="kind-icon:message" class="kr-icon-4" />
            Chat
          </button>

          <button
            class="kr-btn"
            :class="
              activeMode === 'adventure' ? 'btn-secondary' : 'btn-outline'
            "
            type="button"
            @click.stop="toggleMode('adventure')"
          >
            <Icon name="kind-icon:compass" class="kr-icon-4" />
            Adventure
          </button>
        </div>

        <div
          v-if="activeMode === 'chat' && showInlineInteract && richCharacter"
          class="kr-panel-flat p-3"
        >
          <weird-chat :character="richCharacter" />
        </div>

        <div
          v-if="
            activeMode === 'adventure' && showInlineInteract && richCharacter
          "
          class="kr-panel-flat p-3"
        >
          <weird-card :character="richCharacter" />
        </div>

        <details v-if="showDebug" class="kr-panel-flat p-2">
          <summary class="kr-text-dim-xs-70 cursor-pointer font-bold">
            Debug
          </summary>

          <pre class="kr-text-dim-xs-70 mt-2 max-h-48 overflow-auto">{{
            JSON.stringify(character, null, 2)
          }}</pre>
        </details>
      </section>
    </reactable-card>
  </div>
</template>

<script setup lang="ts">
import { resolveEntityTheme } from '@/utils/entityTheme'
import { computed, onMounted, ref, watch } from 'vue'
import type { Character } from '~/prisma/generated/prisma/client'
import { useArtStore, type ArtImage } from '@/stores/artStore'
import {
  resolveArtImageSrc,
  resolveArtVariantSource,
  type ArtVariant,
} from '@/utils/artImageSrc'
import { useArtPendingState } from '@/utils/useArtPendingState'
import type { EntityCardChip } from '@/components/gallery/kr-entity-card-body.vue'
import {
  useCharacterStore,
  type CharacterBrowse,
} from '@/stores/characterStore'
import { useUserStore } from '@/stores/userStore'

type CharacterMode = 'chat' | 'adventure'
type CharacterCardRecord = CharacterBrowse &
  Partial<Pick<Character, 'personality' | 'backstory'>>

const CHARACTER_FALLBACK_IMAGES = [
  '/images/characters/fallbacks/alien-01.webp',
  '/images/characters/fallbacks/alien-02.webp',
  '/images/characters/fallbacks/alien-03.webp',
  '/images/characters/fallbacks/alien-04.webp',
  '/images/characters/fallbacks/alien-05.webp',
  '/images/characters/fallbacks/alien-06.webp',
] as const

const props = withDefaults(
  defineProps<{
    character: CharacterCardRecord
    selected?: boolean
    isSelected?: boolean
    compact?: boolean
    showImage?: boolean
    showActions?: boolean
    showDescription?: boolean
    showMeta?: boolean
    showStats?: boolean
    showModeButtons?: boolean
    showInlineInteract?: boolean
    showReaction?: boolean
    showDebug?: boolean
    allowEdit?: boolean
    allowClone?: boolean
    allowDelete?: boolean
    fallbackImage?: string
    imageFit?: 'contain' | 'cover'
    /**
     * Which stored art to show, and at what aspect — the shared card/hero/icon
     * vocabulary. Hardcoding this made the gallery's mode bar decorative:
     * every mode rendered the identical portrait card. See
     * utils/scripts/verifyGalleryConsistency.ts.
     */
    variant?: ArtVariant
    /** Total karma this character has earned from reactions to it. Omit/undefined
     *  renders no badge — see components/wonderlab/reactable-card.vue. */
    earnedKarma?: number | null
    /** Whether it is on Rainbow Butterflies too. */
    onRainbow?: boolean
  }>(),
  {
    variant: 'card',
    selected: false,
    isSelected: false,
    compact: false,
    showImage: true,
    showActions: true,
    showDescription: true,
    showMeta: true,
    showStats: false,
    showModeButtons: false,
    showInlineInteract: false,
    showReaction: true,
    showDebug: false,
    allowEdit: true,
    allowClone: true,
    allowDelete: true,
    fallbackImage: '',
    imageFit: 'cover',
    earnedKarma: undefined,
    onRainbow: false,
  },
)

const characterCardTheme = computed(() => resolveEntityTheme(props.character))

const emit = defineEmits<{
  open: [id: number]
  edit: [id: number]
  clone: [id: number]
  delete: [id: number]
  chat: [id: number]
  adventure: [id: number]
}>()

const characterStore = useCharacterStore()
const userStore = useUserStore()
const artStore = useArtStore()

const artImage = ref<ArtImage | null>(null)
const activeMode = ref<CharacterMode | null>(null)

const richCharacter = computed(
  () =>
    characterStore.characters.find(
      (character) => character.id === props.character.id,
    ) ?? null,
)

const descriptionText = computed(
  () =>
    props.character.presentation ||
    props.character.personality ||
    props.character.backstory ||
    richCharacter.value?.personality ||
    richCharacter.value?.backstory ||
    'No story yet.',
)

const activeSelected = computed(() => {
  return (
    props.selected ||
    props.isSelected ||
    characterStore.selectedCharacter?.id === props.character.id
  )
})

const canDelete = computed(() => {
  return (
    props.allowDelete &&
    (userStore.isAdmin || userStore.userId === props.character.userId)
  )
})

const displayName = computed(() => {
  const name = props.character.name?.trim()
  const title = props.character.honorific?.trim()
  // Everyone starts as an "adventurer"; only a title somebody gave says anything.
  const honorific = title === 'adventurer' ? '' : title

  if (!name && !honorific) return 'Unnamed Hero'
  if (!name) return honorific || 'Unnamed Hero'
  if (!honorific) return name

  return `${name} ${honorific}`.trim()
})

const rotatingFallbackImage = computed(() => {
  if (props.fallbackImage) return props.fallbackImage

  const id = Number(props.character.id)
  const stableIndex = Number.isFinite(id)
    ? Math.abs(id) % CHARACTER_FALLBACK_IMAGES.length
    : 0

  return CHARACTER_FALLBACK_IMAGES[stableIndex]
})

/*
 * What the shared card body falls back to when the Character has no card
 * variant rendered yet: the linked ArtImage's path or base64, then imagePath,
 * then this character's stable rotating alien. kr-art-plate applies the
 * cardPath/heroPath/iconPath half itself and handles the broken-URL retreat,
 * so this file no longer needs its own hasImageError flag -- a card whose art
 * 404s now lands on this chain, and only shows the placeholder icon if the
 * chain's own last entry fails too.
 */
const artFallbackSrc = computed(() =>
  resolveArtImageSrc(
    artImage.value,
    props.character.imagePath || rotatingFallbackImage.value,
  ),
)

/**
 * Whatever src kr-entity-card-body/kr-art-plate actually attempted (the same
 * resolveArtVariantSource chain, mirrored here), so this card -- which owns
 * its own art-request state per verifyGalleryAdoption.ts -- can tell the
 * store-free shared body whether that src is queued and calm the "couldn't
 * load" reading into "on its way" (interface-vision/t-138).
 */
const attemptedArtSrc = computed(
  () =>
    resolveArtVariantSource(
      props.character,
      props.variant,
      artFallbackSrc.value,
    ).src || artFallbackSrc.value,
)
const { pending: artPending } = useArtPendingState(() => attemptedArtSrc.value)

const badges = computed<EntityCardChip[]>(() => {
  const result: EntityCardChip[] = []
  if (props.onRainbow) {
    result.push({
      label: 'Rainbow',
      icon: 'kind-icon:butterfly',
      class: 'badge-secondary',
      title: 'On Rainbow Butterflies',
    })
  }
  if (!props.character.isPublic) {
    result.push({ label: 'Private', class: 'badge-warning' })
  }
  if (activeSelected.value) {
    result.push({ label: 'Selected', class: 'badge-primary' })
  }
  return result
})

const metaChips = computed<EntityCardChip[]>(() => {
  const { beliefs, species } = props.character
  const is = props.character.class
  const result: EntityCardChip[] = []
  if (is) result.push({ label: is, class: 'badge-outline' })
  if (species) result.push({ label: species, class: 'badge-ghost' })
  for (const label of (beliefs ?? []).slice(0, 2)) {
    result.push({ label, class: 'badge-primary badge-outline' })
  }
  return result
})

const statRows = computed(() => [
  { key: 'charm', label: 'Charm', value: props.character.charm || 'COMMON' },
  {
    key: 'empathy',
    label: 'Empathy',
    value: props.character.empathy || 'COMMON',
  },
  { key: 'grace', label: 'Grace', value: props.character.grace || 'COMMON' },
  { key: 'luck', label: 'Luck', value: props.character.luck || 'COMMON' },
  { key: 'might', label: 'Might', value: props.character.might || 'COMMON' },
  { key: 'wits', label: 'Wits', value: props.character.wits || 'COMMON' },
])

/*
 * Emit only -- this used to call characterStore.selectCharacter() itself.
 *
 * A card that mutates its own domain store has decided what clicking it MEANS,
 * so a parent cannot reuse it any other way: it is why bot-gallery and
 * reward-gallery can offer a dropdown variant that selects without navigating
 * and this one could not. The gallery owns the consequence now.
 */
function selectCharacter() {
  emit('open', props.character.id)
}

async function deleteCharacter() {
  const result = await characterStore.deleteCharacter(props.character.id)

  if (result.success) {
    emit('delete', props.character.id)
  }
}

function toggleMode(mode: CharacterMode) {
  activeMode.value = activeMode.value === mode ? null : mode

  if (activeMode.value === 'chat') {
    emit('chat', props.character.id)
  }

  if (activeMode.value === 'adventure') {
    emit('adventure', props.character.id)
  }

  if (activeMode.value && props.showInlineInteract && !richCharacter.value) {
    void characterStore.fetchCharacterById(props.character.id)
  }
}

async function loadCharacterImage() {
  artImage.value = null

  if (!props.character.artImageId || !props.showImage) return

  try {
    artImage.value =
      (await artStore.getArtImageById(props.character.artImageId)) ?? null
  } catch (error) {
    console.error('Failed to load character art image:', error)
  }
}

onMounted(async () => {
  await loadCharacterImage()
})

watch(
  () => [props.character.id, props.character.artImageId, props.showImage],
  async () => {
    await loadCharacterImage()
  },
)
</script>
