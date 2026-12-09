import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import { sfValidateCityDraft } from '~/utils/superfamous/citySave'
import { sfNewLegacyRun, sfLegacyView } from '~/utils/superfamous/legacyRun'
import {
  SF_LEGACY_SAVE_KEY,
  sfAppendLegacySave,
  sfNewLegacySave,
  sfParseLegacySave,
  type SfLegacySave,
} from '~/utils/superfamous/legacySave'
import type { SfLegacyRun } from '~/utils/superfamous/legacyRun'

export const useSuperfamousLegacyStore = defineStore(
  'superfamousLegacy',
  () => {
    const journal = shallowRef<SfLegacySave | null>(null)
    const run = shallowRef<SfLegacyRun | null>(null)
    const loaded = ref(false)
    const unreadable = ref(false)
    const warning = ref('')
    const view = computed(() => (run.value ? sfLegacyView(run.value) : null))

    function load(force = false) {
      if (!import.meta.client || (loaded.value && !force)) return
      loaded.value = true
      journal.value = null
      run.value = null
      unreadable.value = false
      warning.value = ''
      try {
        const raw = localStorage.getItem(SF_LEGACY_SAVE_KEY)
        if (raw === null) return
        const parsed = sfParseLegacySave(raw)
        if (!parsed) {
          unreadable.value = true
          warning.value =
            'Unreadable Legacy save preserved. Reset to replace it.'
          return
        }
        journal.value = parsed.save
        run.value = parsed.run
      } catch {
        unreadable.value = true
        warning.value =
          'Legacy storage is unavailable. Existing save preserved.'
      }
    }

    function persist() {
      if (!import.meta.client || !journal.value) return
      try {
        localStorage.setItem(SF_LEGACY_SAVE_KEY, JSON.stringify(journal.value))
        warning.value = ''
      } catch {
        warning.value = 'Legacy progress could not be saved on this device.'
      }
    }

    function start(seed: number, hero: SignaturePowerId, confirmed = false) {
      if (!loaded.value || ((journal.value || unreadable.value) && !confirmed))
        return false
      try {
        const next = sfNewLegacyRun(seed, hero)
        journal.value = sfNewLegacySave(seed, hero)
        run.value = next
        unreadable.value = false
        persist()
        return true
      } catch {
        return false
      }
    }

    function apply(event: unknown) {
      if (!journal.value || !run.value || unreadable.value) return false
      const next = sfAppendLegacySave(journal.value, run.value, event)
      if (!next) return false
      journal.value = next.save
      run.value = next.run
      persist()
      return true
    }

    function snapshot() {
      return run.value ? structuredClone(run.value.game) : null
    }

    function saveDraft(value: unknown) {
      if (!journal.value || !run.value || unreadable.value) return false
      const draft = sfValidateCityDraft(value, run.value.game, 1)
      if (!draft && value !== null) return false
      if (draft) journal.value = { ...journal.value, draft }
      else {
        const { draft: _draft, ...accepted } = journal.value
        journal.value = accepted
      }
      persist()
      return true
    }

    function reset(confirmed: boolean) {
      if (!confirmed || !import.meta.client || !loaded.value) return false
      try {
        localStorage.removeItem(SF_LEGACY_SAVE_KEY)
        journal.value = null
        run.value = null
        unreadable.value = false
        warning.value = ''
        return true
      } catch {
        warning.value = 'Legacy save could not be removed.'
        return false
      }
    }

    return {
      journal,
      view,
      loaded,
      unreadable,
      warning,
      load,
      start,
      apply,
      saveDraft,
      snapshot,
      reset,
    }
  },
)
