<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="villain-tactics-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:cards" class="size-4 text-primary" />
        <span class="truncate">VILLAIN TACTICS</span>
        <NuxtLink
          to="/admin/villain-tactics-bible"
          class="btn btn-ghost btn-xs"
          data-testid="villain-tactics-open-bible"
        >
          Cast bible
        </NuxtLink>
        <div
          class="ml-auto flex shrink-0 gap-1"
          role="tablist"
          aria-label="Villain Tactics"
        >
          <button
            type="button"
            role="tab"
            class="btn btn-xs"
            :class="store.screen === 'title' ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="store.screen === 'title'"
            @click="store.open('title')"
          >
            Title
          </button>
          <button
            type="button"
            role="tab"
            class="btn btn-xs"
            :class="store.screen === 'versus' ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="store.screen === 'versus'"
            @click="store.open('versus')"
          >
            Versus
          </button>
          <button
            type="button"
            role="tab"
            class="btn btn-xs"
            :class="store.screen === 'graduation' ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="store.screen === 'graduation'"
            @click="store.open('graduation')"
          >
            Graduation
          </button>
          <button
            v-if="store.battle"
            type="button"
            role="tab"
            class="btn btn-xs"
            :class="store.screen === 'battle' ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="store.screen === 'battle'"
            @click="store.open('battle')"
          >
            Battle
          </button>
        </div>
      </div>
    </header-page-bar>
    <div class="min-h-0 flex-1">
      <villain-tactics-title v-if="store.screen === 'title'" />
      <villain-tactics-versus v-else-if="store.screen === 'versus'" />
      <villain-tactics-graduation v-else-if="store.screen === 'graduation'" />
      <villain-tactics-board v-else-if="store.battle" />
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useVillainTacticsStore } from '~/stores/villainTacticsStore'

const store = useVillainTacticsStore()
onMounted(() => store.load())
</script>
