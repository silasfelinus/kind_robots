<template>
  <article
    class="atlas-card"
    :class="{
      'is-scene': event.scene && !event.picture,
      'is-fake': event.fake,
    }"
  >
    <figure
      v-if="event.image && (!event.scene || event.picture)"
      class="atlas-card-art"
    >
      <atlas-picture
        :key="event.id"
        :src="event.image"
        :alt="event.alt"
        :whole="Boolean(event.picture)"
      />
      <atlas-stamp v-if="event.fake" class="atlas-card-stamp" />
      <figcaption v-else-if="event.picture" class="is-credit">
        <b v-if="event.picture.shows !== 'subject'">{{
          event.picture.shows
        }}</b>
        {{ event.picture.credit }},
        <a
          v-if="event.picture.licenseUrl"
          :href="event.picture.licenseUrl"
          target="_blank"
          rel="noopener"
          >{{ event.picture.license }}</a
        >
        <template v-else>{{ event.picture.license }}</template>
      </figcaption>
      <figcaption v-else>Kind Robots illustration</figcaption>
    </figure>
    <div class="atlas-card-body">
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
          aria-label="View the credited source image"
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
import { onBeforeUnmount, ref } from 'vue'
import type { AtlasEvent } from '~/utils/timelineOfEverything/events'

const props = defineProps<{
  event: AtlasEvent
  saved: boolean
  address: string
}>()
const emit = defineEmits<{ save: []; report: [] }>()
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
  display: flex;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  border-radius: 1rem;
  background: #f4e9cf;
  color: #2a1c14;
  box-shadow: 0 1.25rem 3rem rgb(0 0 0 / 0.4);
}
.atlas-card-art {
  position: relative;
  aspect-ratio: 3 / 2;
  min-height: 0;
  background: #d8c79c;
}
.atlas-card-art figcaption {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background: rgb(32 19 12 / 0.72);
  color: #f4e9cf;
  font-size: 0.6875rem;
}
.atlas-card-art .is-credit {
  display: -webkit-box;
  max-width: calc(100% - 1rem);
  overflow: hidden;
  border-radius: 0.5rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}
.is-credit b {
  display: block;
}
.is-credit b::first-letter {
  text-transform: uppercase;
}
.is-credit a {
  text-decoration: underline;
}
.atlas-card-body {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.9rem 1rem 1rem;
}
.atlas-card-when {
  color: #8d3a1d;
  font-size: 0.8125rem;
  font-weight: 700;
}
h2 {
  font-family: Besley, Georgia, serif;
  font-size: 1.375rem;
  font-weight: 700;
  line-height: 1.15;
  text-wrap: balance;
}
.atlas-card-text {
  font-size: 0.9375rem;
  line-height: 1.45;
}
.atlas-card-review {
  color: #8d3a1d;
  font-size: 0.6875rem;
  font-weight: 600;
}
.atlas-card-place {
  color: #5c4735;
  font-size: 0.8125rem;
  line-height: 1.35;
}
.atlas-card-place span {
  display: block;
}
.atlas-card-actions {
  display: flex;
  gap: 0.4rem;
  margin-top: 0.25rem;
}
.atlas-card-actions > * {
  display: inline-flex;
  min-width: 0;
  min-height: 2.5rem;
  align-items: center;
  gap: 0.35rem;
  padding: 0 0.6rem;
  border-radius: 0.6rem;
  background: rgb(42 28 20 / 0.09);
  font-size: 0.8125rem;
  font-weight: 600;
}
.atlas-card-actions > :not(span):hover {
  background: rgb(42 28 20 / 0.17);
}
.atlas-card-actions > :focus-visible {
  outline: 3px solid #8d3a1d;
}
.atlas-card-actions button {
  flex-shrink: 0;
}
.atlas-card-actions > * {
  white-space: nowrap;
}
.atlas-card-actions a + button,
.atlas-card-actions span + button {
  margin-left: auto;
}
.atlas-card-actions button[aria-pressed='true'] {
  background: #8d3a1d;
  color: #f4e9cf;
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
.is-fake h2 {
  font-weight: 800;
}
.atlas-card-masthead {
  padding: 0.1rem 0.5rem 0.2rem;
  background: #c2155f;
  color: #fff7d1;
  font-family: Besley, Georgia, serif;
  font-size: 0.9375rem;
  font-weight: 800;
  text-align: center;
  text-transform: uppercase;
}
.atlas-card-stamp {
  position: absolute;
  bottom: 0.9rem;
  left: 0.8rem;
  font-size: 1.25rem;
}
.atlas-card-actions .atlas-card-nosource {
  padding-left: 0;
  background: none;
  font-style: italic;
}

@container atlas (max-width: 1023px) {
  .atlas-card {
    flex-direction: row;
  }
  .atlas-card-art {
    width: 38%;
    flex-shrink: 0;
    aspect-ratio: auto;
  }
  .atlas-card-body {
    min-width: 0;
    flex: 1;
  }
}
@container atlas (max-width: 639px) {
  .atlas-card-art {
    width: 30%;
  }
  .atlas-card-actions > * {
    padding: 0 0.45rem;
  }
  .atlas-card-masthead {
    font-size: 0.75rem;
  }
  .atlas-card-stamp {
    bottom: 0.6rem;
    left: 0.4rem;
    font-size: 0.75rem;
  }
  .atlas-source-image .is-label,
  .atlas-card-actions button .is-label {
    display: none;
  }
  .is-small-only {
    display: inline-block;
  }
  .atlas-card-art figcaption {
    right: auto;
    left: 0.35rem;
    bottom: 0.35rem;
    font-size: 0.625rem;
  }
  .atlas-card-body {
    gap: 0.25rem;
    padding: 0.65rem 0.75rem 0.7rem;
  }
  h2 {
    font-size: 1.0625rem;
  }
  .atlas-card-when {
    font-size: 0.75rem;
  }
  .atlas-card-text {
    font-size: 0.8125rem;
    line-height: 1.4;
  }
  .atlas-card-review {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .atlas-card-place {
    font-size: 0.75rem;
    line-height: 1.25;
  }
  .atlas-card-place .is-where {
    display: none;
  }
  .atlas-card-place span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
@container atlas (max-height: 479px) and (min-width: 560px) {
  .atlas-card-art,
  .atlas-card-place .is-where {
    display: none;
  }
  .atlas-card-body {
    gap: 0.2rem;
    padding: 0.6rem 0.8rem;
  }
  h2 {
    font-size: 1.0625rem;
  }
  .atlas-card-text {
    font-size: 0.8125rem;
    line-height: 1.35;
  }
  .atlas-card-actions > * {
    min-height: 2.25rem;
  }
}
@container atlas ((max-width: 639px) and (max-height: 599px)) or (max-height: 479px) {
  .atlas-card-art {
    width: 24%;
  }
  .atlas-card-body {
    display: grid;
    align-items: center;
    column-gap: 0.4rem;
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .atlas-card-body > :nth-child(-n + 4) {
    grid-column: 1 / -1;
  }
  .atlas-card-actions {
    gap: 0.35rem;
    margin: 0;
  }
  .atlas-card-actions .is-label {
    display: none;
  }
  .is-small-only,
  .is-tiny-only {
    display: inline-block;
  }
}
</style>
