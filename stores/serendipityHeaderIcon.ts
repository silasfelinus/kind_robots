// stores/serendipityHeaderIcon.ts
//
// Whether this device shows Serendipity's icon in the header. Kept apart from
// chatFriendDockStore so the header can ask without loading the chat stores
// for visitors who have no chats.
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  headerIconShown,
  parseHeaderIconChoice,
  SERENDIPITY_ICON_KEY,
} from '@/utils/chatFriendDock'

export const useSerendipityHeaderIconStore = defineStore(
  'serendipityHeaderIcon',
  () => {
    const user = useUserStore()
    const choice = ref<boolean | null>(null)
    const hydrated = ref(false)

    const allowed = computed(
      () => user.isLoggedIn && (user.isAdmin || user.isFamily),
    )
    const shown = computed(
      () =>
        hydrated.value &&
        headerIconShown({
          allowed: allowed.value,
          deviceChoice: choice.value,
          accountDefault: user.user?.showChatButton,
        }),
    )

    function hydrate(): void {
      if (hydrated.value || typeof window === 'undefined') return
      try {
        choice.value = parseHeaderIconChoice(
          window.localStorage.getItem(SERENDIPITY_ICON_KEY),
        )
      } catch {
        // Blocked storage: the icon follows its default for this visit.
      }
      hydrated.value = true
    }

    function setShown(next: boolean): void {
      hydrate()
      choice.value = next
      if (typeof window === 'undefined') return
      try {
        window.localStorage.setItem(SERENDIPITY_ICON_KEY, next ? 'on' : 'off')
      } catch {
        // Private mode or full storage: the choice applies for this visit.
      }
    }

    function toggle(): void {
      setShown(!shown.value)
    }

    return { allowed, shown, hydrated, hydrate, setShown, toggle }
  },
)
