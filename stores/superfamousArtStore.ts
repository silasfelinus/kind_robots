import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { useUserStore } from './userStore'
import {
  SF_ART_IDS,
  SF_EVENT_ART_IDS,
  SF_FRONT_ART_IDS,
  SF_FORM_ART_IDS,
  sfPilotFormArtKey,
  type SfArtKey,
} from '~/utils/superfamous/art'
import { SF_BOARD_ART_IDS } from '~/utils/superfamous/boardArt'
import { SF_CARD_ART_IDS, sfTokenArtKey } from '~/utils/superfamous/cardArt'
import {
  sfFormArt,
  type SfFormId,
  type SfSide,
} from '~/utils/superfamous/starter'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'

type SfImages = Partial<Record<SfArtKey, string>>

export const useSuperfamousArtStore = defineStore('superfamousArt', () => {
  const images = shallowRef<SfImages>({})
  let generation = 0
  let tokenUsed = ''
  const requested = new Set<SfArtKey>()
  const remaining: SfArtKey[] = []
  let running = 0

  function clear() {
    generation += 1
    if (import.meta.client)
      for (const src of Object.values(images.value))
        if (src) URL.revokeObjectURL(src)
    images.value = {}
    tokenUsed = ''
    requested.clear()
    remaining.length = 0
    running = 0
  }

  function src(key: SfArtKey): string | null {
    return images.value[key] ?? null
  }

  function formArt(identity: SignaturePowerId, form: SfFormId, side: SfSide) {
    const fallback = sfFormArt(identity, form, side)
    const key = sfPilotFormArtKey(identity, form, side)
    if (!key) return fallback
    const image = src(key)
    return image
      ? { url: image, pending: false }
      : { ...fallback, pending: true }
  }

  function cssImage(key: SfArtKey): string | undefined {
    const image = src(key)
    return image ? `url("${image}")` : undefined
  }

  async function worker(requestGeneration: number, token: string) {
    try {
      while (requestGeneration === generation && remaining.length) {
        const key = remaining.shift()!
        let url = ''
        try {
          const response = await fetch(
            `/api/art/images/${SF_ART_IDS[key]}/file`,
            // Game art is published to guests (Silas, 2026-12-11); a signed-in
            // player still sends their token.
            token ? { headers: { Authorization: `Bearer ${token}` } } : {},
          )
          if (requestGeneration !== generation) return
          if (
            !response.ok ||
            !(response.headers.get('content-type') ?? '').startsWith('image/')
          )
            continue
          const bytes = await response.blob()
          if (requestGeneration !== generation) return
          url = URL.createObjectURL(bytes)
          const image = new Image()
          image.src = url
          await image.decode()
          if (requestGeneration !== generation) {
            URL.revokeObjectURL(url)
            return
          }
          images.value = { ...images.value, [key]: url }
        } catch {
          if (url) URL.revokeObjectURL(url)
        }
      }
    } finally {
      if (requestGeneration === generation) running -= 1
    }
  }

  function load(
    group: 'front' | 'board' | 'events' | 'forms' | 'cards' | 'all' = 'front',
  ) {
    const registry =
      group === 'front'
        ? SF_FRONT_ART_IDS
        : group === 'board'
          ? SF_BOARD_ART_IDS
          : group === 'events'
            ? SF_EVENT_ART_IDS
            : group === 'forms'
              ? SF_FORM_ART_IDS
              : group === 'cards'
                ? SF_CARD_ART_IDS
                : SF_ART_IDS
    loadKeys(Object.keys(registry) as SfArtKey[])
  }

  function loadTokens(identities: readonly SignaturePowerId[]) {
    loadKeys(identities.map(sfTokenArtKey))
  }

  function loadKeys(keys: readonly SfArtKey[]) {
    if (!import.meta.client) return
    const user = useUserStore()
    const token = user.token || user.user?.token || ''
    if (token !== tokenUsed) {
      clear()
      tokenUsed = token
    }
    for (const key of keys) {
      if (requested.has(key)) continue
      requested.add(key)
      remaining.push(key)
    }
    while (remaining.length && running < 3) {
      running += 1
      void worker(generation, token)
    }
  }

  return { images, src, formArt, cssImage, load, loadTokens, clear }
})
