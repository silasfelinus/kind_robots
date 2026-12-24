// WizBattle on the site: who somebody is in a match among people, and the link that brings a friend into one.
import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useUserStore } from '~/stores/userStore'

const PAGE = '/play/wizbattle'

export type WizPass = { origin: string; room: string; bearer: string }

export const useWizBattleStore = defineStore('wizBattle', () => {
  const user = useUserStore()
  const signedIn = computed(() => user.isLoggedIn && Boolean(user.token))

  const inviteIn = (value: unknown) =>
    typeof value === 'string' && /^[a-z2-7]{4,32}$/.test(value) ? value : null

  /** Somebody signed in goes in as themselves. A guest needs the match they were invited to. */
  function pass(match: string | null): WizPass | null {
    const { origin } = window.location
    if (signedIn.value)
      return { origin, room: 'kind-robots', bearer: user.token! }
    return match ? { origin, room: `match:${match}`, bearer: 'guest' } : null
  }

  const linkTo = (match: string) =>
    `${window.location.origin}${PAGE}?match=${match}`

  /** 'copied' or 'shared' when the link is on its way, null when this browser allows neither. */
  async function invite(match: string): Promise<'copied' | 'shared' | null> {
    const url = linkTo(match)
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'WizBattle', url })
        return 'shared'
      }
      await navigator.clipboard.writeText(url)
      return 'copied'
    } catch {
      return null
    }
  }

  return { signedIn, inviteIn, pass, linkTo, invite }
})
