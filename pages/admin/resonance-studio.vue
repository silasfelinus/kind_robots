<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="resonance-studio-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <Icon name="kind-icon:music" class="size-5 shrink-0 text-primary" />
        <span class="truncate font-bold">RESONANCE STUDIO</span>
      </div>
    </header-page-bar>
    <div
      v-if="!user.isAdmin"
      class="grid min-h-0 flex-1 place-items-center p-5 text-center"
    >
      <p class="max-w-sm text-sm opacity-80" role="status">
        Administrator access is required to open the Resonance Studio.
      </p>
    </div>
    <section
      v-else
      class="kr-scroll grid min-h-0 flex-1 place-items-center overflow-y-auto p-4"
    >
      <article
        class="w-full max-w-xl space-y-4 rounded-2xl border border-primary/30 bg-base-200 p-5 sm:p-8"
      >
        <img
          src="/title-art/admin-holodeck.webp"
          alt="Holodeck"
          class="max-h-48 w-full rounded-xl object-cover"
        />
        <h2 class="text-2xl font-bold">Tune the living music worlds</h2>
        <p class="text-sm opacity-80">
          Open Holodeck's live Studio to listen to a track and adjust effects
          while you see the world respond. It uses the same engine, settings
          and saved profiles as your headset.
        </p>
        <a
          class="btn btn-primary w-full"
          href="https://holodeck.kindrobots.org/?studio=1"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open live Studio in Holodeck
          <Icon name="kind-icon:music" class="size-5" />
        </a>
        <p class="text-xs opacity-70">
          Sign in as an administrator in Holodeck.
        </p>
      </article>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/userStore'

const user = useUserStore()
useHead({ title: 'Resonance Studio' })
</script>
