<template>
  <button
    type="button"
    class="btn btn-ghost btn-sm btn-square shrink-0"
    aria-label="Memory Dungeon settings"
    aria-haspopup="dialog"
    title="Settings"
    @click="dialog?.showModal()"
  >
    <span aria-hidden="true">⚙</span>
  </button>
  <dialog
    ref="dialog"
    aria-label="Memory Dungeon settings"
    class="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-[#9f875e] bg-[#26231d] p-4 text-[#f4ead7] shadow-2xl backdrop:bg-black/70"
    data-testid="memory-stage-settings-dialog"
  >
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-lg font-bold">Settings</h2>
      <form method="dialog">
        <button type="submit" class="btn btn-ghost btn-sm" autofocus>
          Close
        </button>
      </form>
    </div>
    <memory-dungeon-display-settings />
    <KrSavePanel game="memory-dungeon" />
  </dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import KrSavePanel from '~/components/saves/kr-save-panel.vue'
import MemoryDungeonDisplaySettings from '~/components/memory-dungeon/display-settings.vue'

const dialog = ref<HTMLDialogElement | null>(null)
</script>
