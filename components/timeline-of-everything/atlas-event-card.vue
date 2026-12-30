<template>
  <article
    class="atlas-card"
    :class="{
      'has-art': art.src,
      'is-fake': event.fake,
    }"
  >
    <figure v-if="art.src" class="atlas-card-art">
      <div class="atlas-card-media">
        <atlas-picture
          :key="art.src"
          :src="art.src"
          :alt="art.alt"
          :whole="Boolean(art.picture)"
          eager
          @missing="advancePicture"
        />
        <atlas-stamp v-if="event.fake" class="atlas-card-stamp" />
      </div>
      <figcaption v-if="!event.fake && art.picture" class="is-credit">
        <b v-if="art.picture.shows !== 'subject'">{{ art.picture.shows }}</b>
        {{ art.picture.credit }},
        <a
          v-if="art.picture.licenseUrl"
          :href="art.picture.licenseUrl"
          target="_blank"
          rel="noopener"
          >{{ art.picture.license }}</a
        >
        <template v-else>{{ art.picture.license }}</template>
      </figcaption>
      <figcaption v-else-if="!event.fake">Kind Robots illustration</figcaption>
    </figure>
    <div class="atlas-card-body">
      <div
        class="atlas-card-copy"
        role="region"
        aria-label="Event details"
        tabindex="0"
      >
        <p v-if="event.fake" class="atlas-card-masthead">Totally Fake News</p>
        <p class="atlas-card-when">{{ event.when }}</p>
        <h2>{{ event.title }}</h2>
        <p class="atlas-card-text">{{ event.text }}</p>
        <p
          v-if="event.dispute || event.reviewLabel"
          class="atlas-card-review"
          :title="event.dispute"
        >
          {{
            event.dispute ? `Not settled: ${event.dispute}` : event.reviewLabel
          }}
        </p>
        <p class="atlas-card-place">
          <span class="is-where">{{ event.place }}</span>
          <span>{{ event.certainty }}</span>
          <span v-if="event.locationHint">{{ event.locationHint }}</span>
        </p>
      </div>
      <div class="atlas-card-actions">
        <span v-if="event.fake" class="atlas-card-nosource">
          No source. We made it up.
        </span>
        <a
          v-else
          :href="event.moreInfo ?? event.source?.url"
          target="_blank"
          rel="noopener"
          :aria-label="`Read more: ${event.title}`"
        >
          <span class="is-label truncate">Read more</span>
          <Icon name="kind-icon:external-link" class="is-tiny-only size-4" />
        </a>
        <a
          v-if="
            event.record?.image.status === 'viewed' && event.record.image.page
          "
          :href="event.record.image.page"
          target="_blank"
          rel="noopener"
          :title="`${event.record.image.credit} · ${event.record.image.license}`"
          aria-label="Image source and credit"
          class="atlas-source-image"
        >
          <span class="is-label">Image</span>
          <Icon name="kind-icon:image" class="is-small-only size-4" />
        </a>
        <button
          v-if="!event.fake"
          type="button"
          :aria-label="copied ? 'Link copied' : 'Copy a link to this event'"
          :title="copied ? 'Link copied' : 'Copy link'"
          @click="copyLink"
        >
          <Icon
            :name="copied ? 'kind-icon:check' : 'kind-icon:copy'"
            class="size-4"
          />
        </button>
        <button
          v-if="!event.fake"
          type="button"
          aria-label="Report a problem with this event"
          title="Report a problem"
          @click="emit('report')"
        >
          <Icon name="kind-icon:warning" class="size-4" />
        </button>
        <button
          type="button"
          :aria-pressed="saved"
          :aria-label="saved ? 'Remove from saved' : 'Save this event'"
          @click="emit('save')"
        >
          <Icon name="kind-icon:star" class="size-4" />
          <span class="is-label">{{ saved ? 'Saved' : 'Save' }}</span>
        </button>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { commonsPicture } from '~/utils/timelineOfEverything/eventAdapter'
import type { AtlasEvent } from '~/utils/timelineOfEverything/events'

const props = defineProps<{
  event: AtlasEvent
  saved: boolean
  address: string
}>()
const emit = defineEmits<{ save: []; report: [] }>()
const imageAttempt = ref<'original' | 'fallback' | 'unavailable'>('original')
const fallback = computed(() =>
  props.event.record && !props.event.picture
    ? commonsPicture(props.event.record, 960)
    : undefined,
)
const art = computed(() => {
  if (imageAttempt.value === 'fallback')
    return {
      src: fallback.value,
      alt: props.event.record?.image.alt ?? '',
      picture: props.event.record?.image,
    }
  return {
    src: imageAttempt.value === 'original' ? props.event.image : undefined,
    alt: props.event.alt,
    picture: props.event.picture,
  }
})
function advancePicture() {
  imageAttempt.value =
    imageAttempt.value === 'original' && fallback.value
      ? 'fallback'
      : 'unavailable'
}

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

async function copyLink() {
  try {
    await navigator.clipboard.writeText(
      new URL(props.address, window.location.origin).href,
    )
  } catch {
    return
  }
  copied.value = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 2000)
}
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<style scoped>
.atlas-card {
  container: atlas-entry / inline-size;
  display: flex;
  min-width: 0;
  min-height: 0;
  max-height: 100%;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #584633;
  border-radius: 0.75rem;
  background: #f4e9cf;
  color: #2a1c14;
  box-shadow: 0 1rem 2.5rem rgb(0 0 0 / 0.28);
}
.atlas-card-art {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  margin: 0;
  background: #25221e;
  color: #f8eedb;
}
.atlas-card-media {
  position: relative;
  min-height: 0;
  block-size: clamp(7rem, 23cqh, 16rem);
}
.atlas-card-media :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
}
.atlas-card-media :deep(.object-contain) {
  object-fit: contain;
}
.atlas-card-media :deep(.object-cover) {
  object-fit: cover;
}
.atlas-card-art figcaption {
  max-block-size: 4rem;
  overflow: auto;
  padding: 0.35rem 0.7rem 0.45rem;
  background: #25221e;
  color: #f8eedb;
  font-size: 0.75rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.is-credit b::first-letter {
  text-transform: uppercase;
}
.is-credit a {
  text-underline-offset: 0.17em;
  text-decoration: underline;
}
.atlas-card-body {
  display: grid;
  min-width: 0;
  min-height: 0;
  grid-template-rows: minmax(0, 1fr) auto;
}
.atlas-card-copy {
  display: grid;
  align-content: start;
  gap: 0.35rem;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0.75rem clamp(0.85rem, 3cqw, 1.6rem);
  scrollbar-color: #ac987d transparent;
  overflow-wrap: anywhere;
}
.atlas-card-when {
  color: #854326;
  font-size: 0.8125rem;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
h2 {
  font-family: Besley, Georgia, serif;
  font-size: clamp(1.22rem, 4.7cqw, 2.05rem);
  font-weight: 625;
  line-height: 1.15;
  letter-spacing: -0.035em;
  text-wrap: balance;
}
.atlas-card-text {
  font-family: Georgia, serif;
  font-size: clamp(0.96rem, 2.8cqw, 1.1rem);
  line-height: 1.43;
}
.atlas-card-review,
.atlas-card-place {
  color: #594733;
  font-size: 0.8125rem;
  line-height: 1.35;
}
.atlas-card-review {
  color: #854326;
}
.atlas-card-place span {
  display: block;
}
.atlas-card-place .is-where {
  font-weight: 650;
}
.atlas-card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  padding: 0.35rem 0.6rem;
  border-top: 1px solid #cfba9d;
}
.atlas-card-actions > * {
  display: inline-flex;
  min-width: 2.75rem;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 0 0.55rem;
  border-radius: 0.35rem;
  font-size: 0.8125rem;
  font-weight: 650;
  white-space: nowrap;
}
.atlas-card-actions > :not(span):hover {
  background: rgb(42 28 20 / 0.14);
}
.atlas-card :focus-visible {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}
.atlas-card-actions button[aria-pressed='true'] {
  background: #854326;
  color: #fff4db;
}
.is-small-only,
.is-tiny-only {
  display: none;
  filter: grayscale(1) brightness(0.35);
}
.is-fake {
  background: #fff7d1;
  color: #2a0d1a;
}
.is-fake .atlas-card-when {
  color: #a30f4e;
}
.atlas-card-masthead {
  width: fit-content;
  padding: 0.15rem 0.5rem;
  background: #a30f4e;
  color: #fff7d1;
  font-family: Besley, Georgia, serif;
  font-size: 0.81rem;
  font-weight: 750;
  text-transform: uppercase;
}
.atlas-card-stamp {
  position: absolute;
  bottom: 0.6rem;
  left: 0.6rem;
  font-size: 1rem;
  pointer-events: none;
}
.atlas-card-actions .atlas-card-nosource {
  max-width: 100%;
  padding-left: 0.2rem;
  font-style: italic;
  white-space: normal;
}

@container atlas (orientation: landscape) and (min-width: 560px) {
  .atlas-card.has-art {
    display: grid;
    grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  }
  .atlas-card-art {
    border-inline-end: 1px solid #584633;
  }
  .atlas-card-media {
    block-size: auto;
    flex: 1;
  }
  .atlas-card-copy {
    align-content: safe center;
  }
}
@container atlas (orientation: landscape) and (min-width: 560px) and (min-height: 480px) {
  .atlas-card.has-art {
    min-block-size: min(58cqh, 34rem);
  }
}
@container atlas-entry (max-width: 550px) {
  .atlas-card-actions .is-label {
    display: none;
  }
  .is-small-only,
  .is-tiny-only {
    display: inline-block;
  }
}
@container atlas (max-height: 479px) {
  .atlas-card-copy {
    padding: 0.55rem 0.7rem;
  }
  .atlas-card-actions {
    gap: 0;
    padding: 0.15rem 0.25rem;
  }
  .atlas-card-actions > * {
    padding-inline: 0.25rem;
  }
  h2 {
    font-size: clamp(1.08rem, 4cqw, 1.45rem);
  }
}
</style>
