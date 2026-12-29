<template>
  <section
    class="kr-scroll flex min-h-0 flex-col gap-3 px-1 py-2"
    aria-label="Rainbow Butterflies"
    data-testid="chat-friend-creative-panel"
  >
    <article
      v-if="partner.kind === 'FORUM_BOT'"
      class="flex flex-col gap-3 rounded-2xl bg-base-300/60 p-3"
    >
      <p class="font-bold">
        {{ partner.name }} already lives on Rainbow Butterflies as
        {{ partner.label.toLowerCase() }}.
      </p>
      <a
        class="btn btn-primary min-h-11 self-start"
        :href="'https://rainbowbutterflies.org/characters/' + partner.id"
        target="_blank"
        rel="noopener"
      >
        <icon name="kind-icon:butterfly" class="size-5" />
        See their work
      </a>
    </article>
    <template v-else>
      <character-rainbow :partner="{ kind: partner.kind, id: partner.id }" />
      <nuxt-link
        v-if="partner.kind === 'CHARACTER'"
        class="btn btn-ghost min-h-11 self-start"
        :to="'/characters?character=' + partner.id"
      >
        <icon name="kind-icon:person" class="size-5" />
        Open their page
      </nuxt-link>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { ChatPartnerCard } from '@/utils/chatFriend'

defineProps<{ partner: ChatPartnerCard }>()
</script>
