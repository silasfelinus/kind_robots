//stores/loginStore.ts

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { User } from '~/prisma/generated/prisma/client'
import { useUserStore } from '@/stores/userStore'
import {
  getFromLocalStorage,
  saveToLocalStorage,
  removeFromLocalStorage,
} from '@/stores/helpers/userHelper'

export type LoginRelationship =
  | 'main'
  | 'alt'
  | 'child'
  | 'parent'
  | 'friend'
  | 'blocked'
  | 'testing'

export type ManagedLogin = {
  userId: number
  username: string
  /** Primary/display role. Always present, including on records persisted
   *  before multi-role shipped. */
  role: string
  /** The full role set, when known. OPTIONAL because this record is persisted
   *  to localStorage: accounts saved before multi-role have only `role`, and a
   *  required field would make every one of them fail to read back. Callers
   *  fall back to `[role]`. */
  roles?: string[]
  token: string
  googleToken: boolean
  avatarImage?: string | null
  artImageId?: number | null
  label?: string
  relationship: LoginRelationship
  lastUsedAt: string
}

const loginStorageKey = 'kindLoginAccounts'
const activeLoginStorageKey = 'kindActiveLoginUserId'
const fallbackAvatar = '/images/kindart.webp'

function parseAccounts(value: string | null): ManagedLogin[] {
  if (!value) {
    return []
  }

  try {
    const parsed = JSON.parse(value)

    if (!Array.isArray(parsed)) {
      return []
    }

    const accounts = parsed.filter((account): account is ManagedLogin => {
      return (
        typeof account === 'object' &&
        account !== null &&
        typeof account.userId === 'number' &&
        account.userId !== 10 &&
        typeof account.username === 'string' &&
        typeof account.token === 'string' &&
        account.token.trim().length > 0
      )
    })
    for (const account of accounts) {
      if (account.label === 'admin login-as') delete account.label
    }
    return accounts
  } catch {
    return []
  }
}

function safeAvatar(user: User | null): string {
  if (!user?.avatarImage || user.avatarImage === 'default') {
    return fallbackAvatar
  }

  return user.avatarImage
}

export const useLoginManagerStore = defineStore('loginManagerStore', () => {
  const accounts = ref<ManagedLogin[]>([])
  const activeUserId = ref<number | null>(null)
  const isOpen = ref(false)
  const isSwitching = ref(false)
  const lastError = ref<string | null>(null)

  const userStore = useUserStore()
  const currentUserId = computed(() => {
    return userStore.isLoggedIn ? (userStore.user?.id ?? null) : null
  })

  const activeAccount = computed(() => {
    return (
      accounts.value.find((account) => account.userId === activeUserId.value) ??
      null
    )
  })

  const otherAccounts = computed(() => {
    return accounts.value
      .filter((account) => account.userId !== currentUserId.value)
      .sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt))
  })

  const currentAvatar = computed(() => safeAvatar(userStore.user))

  const hasAccounts = computed(() => accounts.value.length > 0)

  function persist() {
    saveToLocalStorage(loginStorageKey, JSON.stringify(accounts.value))

    if (activeUserId.value) {
      saveToLocalStorage(activeLoginStorageKey, String(activeUserId.value))
    } else {
      removeFromLocalStorage(activeLoginStorageKey)
    }
  }

  function initialize() {
    accounts.value = parseAccounts(getFromLocalStorage(loginStorageKey))

    activeUserId.value = currentUserId.value

    if (currentUserId.value && userStore.token) {
      captureCurrentSession()
      return
    }

    persist()
  }

  function open() {
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  function toggle() {
    isOpen.value = !isOpen.value
  }

  function captureCurrentSession(relationship: LoginRelationship = 'testing') {
    const currentUser = userStore.user

    if (!userStore.isLoggedIn || !currentUser || !userStore.token) {
      return
    }

    const now = new Date().toISOString()
    const existing = accounts.value.find(
      (account) => account.userId === currentUser.id,
    )

    const managedLogin: ManagedLogin = {
      userId: currentUser.id,
      username: currentUser.username,
      role: currentUser.Role ?? 'USER',
      roles: userStore.roles.length ? [...userStore.roles] : undefined,
      token: userStore.token,
      googleToken: userStore.googleToken,
      avatarImage: currentUser.avatarImage,
      artImageId: currentUser.artImageId,
      label: existing?.label,
      relationship: existing?.relationship ?? relationship,
      lastUsedAt: now,
    }

    if (existing) {
      Object.assign(existing, managedLogin)
    } else {
      accounts.value.push(managedLogin)
    }

    activeUserId.value = managedLogin.userId
    persist()
  }
  async function switchToAccount(userId: number) {
    const account = accounts.value.find(
      (candidate) => candidate.userId === userId,
    )

    if (!account) {
      lastError.value = 'Saved login was not found.'
      return { success: false, message: lastError.value }
    }

    isSwitching.value = true
    lastError.value = null

    try {
      userStore.setGoogleToken(account.googleToken)
      userStore.setToken(account.token)

      await userStore.initialize({
        token: account.token,
        force: true,
      })

      if (
        !userStore.isLoggedIn ||
        !userStore.user ||
        userStore.user.id !== account.userId
      ) {
        throw new Error('That saved login is no longer valid.')
      }

      account.username = userStore.user.username
      account.role = userStore.user.Role ?? account.role
      if (userStore.roles.length) account.roles = [...userStore.roles]
      account.avatarImage = userStore.user.avatarImage
      account.artImageId = userStore.user.artImageId
      account.lastUsedAt = new Date().toISOString()

      activeUserId.value = account.userId
      persist()
      close()

      return { success: true, message: `Switched to ${account.username}.` }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to switch accounts.'

      lastError.value = message

      return { success: false, message }
    } finally {
      isSwitching.value = false
    }
  }

  // Register (or refresh) a managed login without switching to it yet — used by
  // admin "log in as", which mints a token server-side then switches.
  function addAccount(input: {
    userId: number
    username: string
    role?: string
    roles?: string[]
    token: string
    googleToken?: boolean
    avatarImage?: string | null
    artImageId?: number | null
    relationship?: LoginRelationship
    label?: string
  }) {
    if (!input.token || input.userId === 10) return

    const now = new Date().toISOString()
    const existing = accounts.value.find((a) => a.userId === input.userId)

    const managed: ManagedLogin = {
      userId: input.userId,
      username: input.username,
      role: input.role ?? existing?.role ?? 'USER',
      roles: input.roles ?? existing?.roles,
      token: input.token,
      googleToken: input.googleToken ?? false,
      avatarImage: input.avatarImage ?? existing?.avatarImage ?? null,
      artImageId: input.artImageId ?? existing?.artImageId ?? null,
      label: input.label ?? existing?.label,
      relationship: input.relationship ?? existing?.relationship ?? 'testing',
      lastUsedAt: now,
    }

    if (existing) Object.assign(existing, managed)
    else accounts.value.push(managed)

    persist()
  }

  function updateAccountRelationship(
    userId: number,
    relationship: LoginRelationship,
  ) {
    const account = accounts.value.find(
      (candidate) => candidate.userId === userId,
    )

    if (!account) {
      return
    }

    account.relationship = relationship
    persist()
  }

  function updateAccountLabel(userId: number, label: string) {
    const account = accounts.value.find(
      (candidate) => candidate.userId === userId,
    )

    if (!account) {
      return
    }

    account.label = label.trim() || undefined
    persist()
  }

  function removeAccount(userId: number) {
    accounts.value = accounts.value.filter(
      (account) => account.userId !== userId,
    )

    if (activeUserId.value === userId) {
      activeUserId.value = currentUserId.value
    }

    persist()
  }

  function clearActiveSession() {
    activeUserId.value = null
    persist()
  }

  function clearSavedAccounts() {
    accounts.value = []
    activeUserId.value = null
    removeFromLocalStorage(loginStorageKey)
    removeFromLocalStorage(activeLoginStorageKey)
  }

  return {
    accounts,
    activeUserId,
    activeAccount,
    otherAccounts,
    currentAvatar,
    hasAccounts,
    isOpen,
    isSwitching,
    lastError,
    initialize,
    open,
    close,
    toggle,
    captureCurrentSession,
    addAccount,
    switchToAccount,
    updateAccountRelationship,
    updateAccountLabel,
    removeAccount,
    clearActiveSession,
    clearSavedAccounts,
  }
})
