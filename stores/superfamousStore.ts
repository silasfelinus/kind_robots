import { defineStore } from 'pinia'
import { useSuperfamousArtStore } from './superfamousArtStore'
import { computed, reactive, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import {
  SF_NPC_DECK,
  sfDrawHand,
  type SfNpc,
  type SfRoleId,
} from '~/utils/superfamous/deck'
import {
  parseSfSettings,
  SF_DEFAULT_SETTINGS,
  type SfScreen,
  type SfSettings,
} from '~/utils/superfamous/frontEnd'
import {
  parseSfProfile,
  sfAssignFriend,
  sfProfileCanInvest,
  sfProfileRizzLeft,
  sfEmptyTopFriends,
  sfOpenSlot,
  sfRemoveFriend,
  sfRoleStatus,
  sfSlotOf,
  sfTopFriendEntries,
  sfVillainOfDay,
  type SfSlotId,
  type SfTopFriends,
  type SfTopSize,
} from '~/utils/superfamous/profile'
import { sfPowerLine } from '~/utils/superfamous/powers'
import type { SfReviewKind } from '~/utils/superfamous/review'
import {
  parseSfReviewed,
  SF_REVIEWED_KEY,
  sfReviewDeck,
  sfSetReviewed,
  type SfReviewFilter,
} from '~/utils/superfamous/reviewProgress'
import {
  SF_FORMS,
  sfStarter,
  sfStarterDeal,
  sfStarterSignature,
  type SfSide,
} from '~/utils/superfamous/starter'
import type {
  PowerAffinityId,
  PowerOriginId,
  SignaturePowerId,
} from '~/utils/cometAcademy/specialPowers'

export const SF_SETTINGS_KEY = 'kr-superfamous-settings-v1'
export const SF_PROFILE_KEY = 'kr-superfamous-profile-v1'

interface ReviewDraft {
  note: string
  submitting: boolean
  error: string
  receipt: number | null
}

export const useSuperfamousStore = defineStore('superfamous', () => {
  const screen = ref<SfScreen>('title')
  const settings = reactive<SfSettings>({ ...SF_DEFAULT_SETTINGS })
  const storageWarning = ref('')
  const loaded = ref(false)

  const search = ref('')
  const selected = ref<SignaturePowerId>(SF_NPC_DECK[0]!.signature)
  const role = ref<SfRoleId>('sidekick')
  const drawSeed = ref(1)
  const drafts = reactive<Record<string, ReviewDraft>>({})

  const selectedNpc = computed<SfNpc>(
    () =>
      SF_NPC_DECK.find((npc) => npc.signature === selected.value) ??
      SF_NPC_DECK[0]!,
  )
  const filteredDeck = computed(() => {
    const term = search.value.trim().toLowerCase()
    if (!term) return SF_NPC_DECK
    return SF_NPC_DECK.filter((npc) =>
      [npc.alias, npc.villainAlias, npc.realName, npc.power, npc.attribute]
        .join(' ')
        .toLowerCase()
        .includes(term),
    )
  })
  const drawnHand = computed(() => sfDrawHand(drawSeed.value))
  const reviewed = ref<SignaturePowerId[]>([])
  const reviewFilter = ref<SfReviewFilter>('all')
  const reviewWarning = ref('')
  const reviewDeck = computed(() =>
    sfReviewDeck(filteredDeck.value, reviewed.value, reviewFilter.value),
  )

  function loadReviewProgress() {
    if (!import.meta.client) return
    try {
      reviewed.value = parseSfReviewed(localStorage.getItem(SF_REVIEWED_KEY))
    } catch {
      reviewWarning.value =
        'Review progress could not be loaded on this device.'
    }
  }

  function setReviewed(signature: SignaturePowerId, checked: boolean) {
    reviewed.value = sfSetReviewed(reviewed.value, signature, checked)
    if (!import.meta.client) return
    try {
      localStorage.setItem(SF_REVIEWED_KEY, JSON.stringify(reviewed.value))
      reviewWarning.value = ''
    } catch {
      reviewWarning.value = 'Review progress could not be saved on this device.'
    }
  }

  function nextUnreviewed() {
    const index = SF_NPC_DECK.findIndex(
      (npc) => npc.signature === selected.value,
    )
    const ordered = [
      ...SF_NPC_DECK.slice(index + 1),
      ...SF_NPC_DECK.slice(0, index + 1),
    ]
    const next = ordered.find((npc) => !reviewed.value.includes(npc.signature))
    if (!next) return
    search.value = ''
    reviewFilter.value = 'unreviewed'
    selected.value = next.signature
  }

  const topSize = ref<SfTopSize>(4)
  const friends = reactive<SfTopFriends>(sfEmptyTopFriends())
  const reinforced = ref<SfSlotId[]>([])
  const previewRizz = ref(3)
  const rolePoints = ref<Partial<Record<SfSlotId, number>>>({})
  const previewRizzLeft = computed(() =>
    sfProfileRizzLeft(previewRizz.value, rolePoints.value),
  )
  const villainDay = ref(0)
  const me = ref<SignaturePowerId | null>(null)
  const starterSeed = ref(1)
  const pickOrigin = ref<PowerOriginId | null>(null)
  const pickAffinity = ref<PowerAffinityId | null>(null)
  const side = ref<SfSide>('hero')
  const starterHand = computed(() => sfStarterDeal(starterSeed.value)[0]!)
  const starterPick = computed(() =>
    pickOrigin.value && pickAffinity.value
      ? sfStarter(sfStarterSignature(pickOrigin.value, pickAffinity.value))
      : null,
  )
  const formArtStore = useSuperfamousArtStore()
  const myStarter = computed(() => (me.value ? sfStarter(me.value) : null))
  const myForms = computed(() =>
    me.value
      ? SF_FORMS.map((form, index) => ({
          form,
          art: formArtStore.formArt(me.value!, form.id, side.value),
          power: sfPowerLine(me.value!)[index]!,
        }))
      : [],
  )
  const villain = computed(() => {
    const today = sfVillainOfDay(villainDay.value)
    return today.signature === me.value
      ? sfVillainOfDay(villainDay.value + 1)
      : today
  })
  const topFriends = computed(() =>
    sfTopFriendEntries(
      {
        size: topSize.value,
        friends,
        reinforced: reinforced.value,
        previewRizz: previewRizz.value,
        rolePoints: rolePoints.value,
      },
      villain.value,
    ),
  )
  const friendComments = computed(() =>
    topFriends.value.filter((entry) => entry.npc),
  )
  const selectedSlot = computed(() => sfSlotOf(friends, selected.value))
  const selectedReinforced = computed(() =>
    Boolean(
      selectedSlot.value && reinforced.value.includes(selectedSlot.value.id),
    ),
  )
  const selectedRoleStatus = computed(() =>
    sfRoleStatus(friends, selected.value, role.value),
  )

  function load(force = false) {
    if ((loaded.value && !force) || !import.meta.client) return
    loaded.value = true
    villainDay.value = Math.floor(Date.now() / 86_400_000)
    try {
      Object.assign(
        settings,
        parseSfSettings(localStorage.getItem(SF_SETTINGS_KEY)),
      )
      const profile = parseSfProfile(localStorage.getItem(SF_PROFILE_KEY))
      topSize.value = profile.size
      Object.assign(friends, profile.friends)
      reinforced.value = profile.reinforced
      previewRizz.value = profile.previewRizz
      rolePoints.value = profile.rolePoints
      me.value = profile.me
    } catch {
      storageWarning.value =
        'Device storage unavailable. Settings last only for this visit.'
    }
  }

  function saveSettings(patch: Partial<SfSettings>) {
    Object.assign(settings, patch)
    if (!import.meta.client) return
    try {
      localStorage.setItem(SF_SETTINGS_KEY, JSON.stringify(settings))
      storageWarning.value = ''
    } catch {
      storageWarning.value = 'Could not save settings to this device.'
    }
  }

  function resetSettings() {
    saveSettings({ ...SF_DEFAULT_SETTINGS })
  }

  function saveProfile() {
    if (!import.meta.client) return
    try {
      localStorage.setItem(
        SF_PROFILE_KEY,
        JSON.stringify({
          size: topSize.value,
          friends,
          me: me.value,
          reinforced: reinforced.value,
          previewRizz: previewRizz.value,
          rolePoints: rolePoints.value,
        }),
      )
      storageWarning.value = ''
    } catch {
      storageWarning.value = 'Could not save your Top Friends to this device.'
    }
  }

  function setTopSize(size: SfTopSize) {
    topSize.value = size
    saveProfile()
  }

  function addFriend(signature: SignaturePowerId, roleId: SfRoleId) {
    const slot = sfOpenSlot(friends, roleId)
    if (!slot || signature === me.value) return
    if (slot.top > topSize.value) topSize.value = slot.top
    Object.assign(friends, sfAssignFriend(friends, slot.id, signature))
    saveProfile()
  }

  function clearFriends() {
    Object.assign(friends, sfEmptyTopFriends())
    reinforced.value = []
    rolePoints.value = {}
    saveProfile()
  }

  function reinforce(slotId: SfSlotId) {
    if (
      !sfProfileCanInvest(friends, rolePoints.value, previewRizz.value, slotId)
    )
      return
    rolePoints.value[slotId] = (rolePoints.value[slotId] ?? 0) + 1
    if (!reinforced.value.includes(slotId))
      reinforced.value = [...reinforced.value, slotId]
    saveProfile()
  }

  function setPreviewRizz(value: number) {
    if (!Number.isInteger(value) || value < 0 || value > 5) return
    const spent = Object.values(rolePoints.value).reduce((a, b) => a + b, 0)
    if (value < spent) return
    previewRizz.value = value
    saveProfile()
  }

  function dealStarter() {
    starterSeed.value += 1
    pickOrigin.value = null
    pickAffinity.value = null
  }

  function chooseStarter() {
    if (!starterPick.value) return
    const signature = starterPick.value.npc.signature
    const held = sfSlotOf(friends, signature)
    if (held) {
      Object.assign(friends, sfRemoveFriend(friends, held.id))
      reinforced.value = reinforced.value.filter((id) => id !== held.id)
      rolePoints.value = Object.fromEntries(
        Object.entries(rolePoints.value).filter(([key]) => key !== held.id),
      )
    }
    me.value = signature
    saveProfile()
  }

  function resetStarter() {
    me.value = null
    pickOrigin.value = null
    pickAffinity.value = null
    saveProfile()
  }

  function visit(signature: SignaturePowerId | null, roleId: SfRoleId) {
    if (signature) selected.value = signature
    role.value = roleId
    screen.value = 'deck'
  }

  function open(next: SfScreen) {
    screen.value = next
  }

  function select(signature: SignaturePowerId) {
    selected.value = signature
  }

  function drawAgain() {
    drawSeed.value += 1
  }

  function draftKey(
    kind: SfReviewKind,
    signature: string | null,
    roleId: string | null,
  ) {
    return [kind, signature ?? 'general', roleId ?? 'general'].join(':')
  }

  function draft(
    kind: SfReviewKind,
    signature: string | null,
    roleId: string | null,
    initial = '',
  ): ReviewDraft {
    const key = draftKey(kind, signature, roleId)
    drafts[key] ??= {
      note: initial,
      submitting: false,
      error: '',
      receipt: null,
    }
    return drafts[key]!
  }

  async function submitReview(
    kind: SfReviewKind,
    signature: string | null,
    roleId: string | null,
  ) {
    const entry = draft(kind, signature, roleId)
    if (entry.submitting || !entry.note.trim()) return
    entry.submitting = true
    entry.error = ''
    entry.receipt = null
    try {
      const result = await performFetch<{ id: number }>(
        '/api/superfamous/admin-review',
        {
          method: 'POST',
          body: JSON.stringify({
            kind,
            signature,
            role: roleId,
            note: entry.note.trim(),
          }),
        },
      )
      if (!result.success || !result.data?.id) {
        entry.error = result.message || 'Could not send the note.'
        return
      }
      entry.receipt = result.data.id
      if (kind === 'character') entry.note = ''
    } finally {
      entry.submitting = false
    }
  }

  return {
    screen,
    settings,
    storageWarning,
    search,
    selected,
    role,
    selectedNpc,
    filteredDeck,
    drawnHand,
    reviewed,
    reviewFilter,
    reviewWarning,
    reviewDeck,
    loadReviewProgress,
    setReviewed,
    nextUnreviewed,
    topSize,
    me,
    pickOrigin,
    pickAffinity,
    side,
    starterHand,
    starterPick,
    myStarter,
    myForms,
    villain,
    topFriends,
    friendComments,
    selectedSlot,
    selectedReinforced,
    previewRizz,
    previewRizzLeft,
    rolePoints,
    setPreviewRizz,
    selectedRoleStatus,
    load,
    saveSettings,
    resetSettings,
    open,
    select,
    drawAgain,
    setTopSize,
    addFriend,
    clearFriends,
    reinforce,
    dealStarter,
    chooseStarter,
    resetStarter,
    visit,
    draft,
    submitReview,
  }
})
