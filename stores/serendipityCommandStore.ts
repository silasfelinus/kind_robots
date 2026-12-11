import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  parseCommandMapping,
  type CommandMapping,
} from '@/utils/serendipityCommands'

export const useSerendipityCommandStore = defineStore(
  'serendipityCommands',
  () => {
    const user = useUserStore()
    const commands = ref<CommandMapping[]>([])
    const loaded = ref(false)
    const busy = ref(false)
    const error = ref('')
    let generation = 0
    function clear() {
      generation++
      commands.value = []
      loaded.value = false
      busy.value = false
      error.value = ''
    }
    function owner() {
      return user.isLoggedIn && (user.isAdmin || user.isFamily)
        ? user.user?.id
        : null
    }
    async function refresh() {
      if (busy.value) return false
      const accountId = owner()
      if (!accountId) return false
      const session = generation
      busy.value = true
      loaded.value = false
      error.value = ''
      try {
        const result = await performFetch<{
          userId: number
          commands: CommandMapping[]
        }>('/api/serendipity/commands', {
          cache: 'no-store',
          redirect: 'error',
        })
        if (session !== generation || owner() !== accountId) return false
        if (
          !result.success ||
          result.data?.userId !== accountId ||
          !Array.isArray(result.data.commands) ||
          result.data.commands.length > 100
        )
          throw new Error('Invalid command registry receipt.')
        const entries = result.data.commands.map(parseCommandMapping)
        if (
          new Set(entries.map((entry) => entry.phrase)).size !== entries.length
        )
          throw new Error('Duplicate command mapping.')
        commands.value = entries
        loaded.value = true
        return true
      } catch {
        if (session === generation)
          error.value = 'Could not load your command mappings.'
        return false
      } finally {
        if (session === generation) busy.value = false
      }
    }
    async function save(input: CommandMapping) {
      if (busy.value) return false
      const accountId = owner()
      if (!accountId) return false
      const session = generation
      busy.value = true
      error.value = ''
      try {
        const command = parseCommandMapping(input)
        const result = await performFetch<{
          userId: number
          command: CommandMapping
        }>(
          '/api/serendipity/commands',
          {
            method: 'POST',
            body: JSON.stringify(command),
            cache: 'no-store',
            redirect: 'error',
          },
          1,
        )
        if (session !== generation || owner() !== accountId) return false
        if (
          !result.success ||
          result.data?.userId !== accountId ||
          JSON.stringify(parseCommandMapping(result.data.command)) !==
            JSON.stringify(command)
        )
          throw new Error('Invalid command save receipt.')
        commands.value = [
          ...commands.value.filter((item) => item.phrase !== command.phrase),
          command,
        ].sort((a, b) => a.phrase.localeCompare(b.phrase))
        return true
      } catch {
        if (session === generation)
          error.value =
            'Mapping not confirmed. Refresh or save the same phrase again.'
        return false
      } finally {
        if (session === generation) busy.value = false
      }
    }
    return { commands, loaded, busy, error, clear, refresh, save }
  },
)
