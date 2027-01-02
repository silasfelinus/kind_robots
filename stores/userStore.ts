// /stores/userStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '~/prisma/generated/prisma/client'
import { performFetch, handleError } from './utils'
import {
  createEarnedKarmaTracker,
  type KarmaEarnedRow,
} from './helpers/earnedKarmaHelper'
import type { KarmaRefType } from '@/utils/karmaRefTypes'
import { mergeRecordsById } from './helpers/recordMerge'
import { useAchievementStore } from './achievementStore'
import { generateUsername } from '@/utils/generateUsername'
import {
  effectiveShowMature,
  hasUserRole,
  isMaturityRestricted as clientIsMaturityRestricted,
  isUserAdmin,
  primaryUserRole,
  resolveUserRoles,
} from '@/utils/userRoles'
import { useArtStore } from './artStore'
import {
  getFromLocalStorage,
  saveToLocalStorage,
  removeFromLocalStorage,
  startLoading,
  stopLoading,
} from './helpers/userHelper'

type LoginCredentials = {
  username: string
  password?: string
}

type RegisterUserData = {
  username: string
  email?: string
  password?: string
}

/**
 * The user as the API actually sends it. `roles` is the complete set from the
 * UserRole join table; Prisma's generated `User` only knows the scalar column.
 *
 * Optional on purpose -- an endpoint that has not been taught to send `roles`
 * yet, or a cached payload from before the multi-role rollout, still resolves
 * correctly through the primary column (see utils/userRoles.ts).
 */
type StoredUser = User & { roles?: string[] }

type UserPatch = Partial<StoredUser>

type InitializeOptions = {
  token?: string
  force?: boolean
}

// 'invalid' means the server definitively rejected the token; 'unavailable'
// means we couldn't get an answer (timeout, network, database down). Only
// 'invalid' may cost the user their stored session.
type TokenValidation = 'valid' | 'invalid' | 'unavailable'

const fallbackAvatar = '/images/kindart.webp'

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`
  }

  if (value && typeof value === 'object') {
    const sorted = Object.keys(value)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = (value as Record<string, unknown>)[key]
        return acc
      }, {})

    return JSON.stringify(sorted)
  }

  return JSON.stringify(value)
}

function valuesMatch(a: unknown, b: unknown): boolean {
  return stableStringify(a) === stableStringify(b)
}

function cleanPatch(fields: UserPatch): UserPatch {
  return Object.entries(fields).reduce<UserPatch>((patch, [key, value]) => {
    if (value !== undefined) {
      ;(patch as Record<string, unknown>)[key] = value
    }

    return patch
  }, {})
}

export const useUserStore = defineStore('userStore', () => {
  const user = ref<StoredUser | null>(null)
  const token = ref<string | undefined>()
  const loading = ref(false)
  const lastError = ref<string | null>(null)
  const stayLoggedIn = ref(true)
  const achievements = ref<number[]>([])
  const users = ref<StoredUser[]>([])
  const recipient = ref<User | null>(null)
  const googleToken = ref(false)
  const initialized = ref(false)

  const initializePromise = ref<Promise<void> | null>(null)
  const validatePromise = ref<Promise<TokenValidation> | null>(null)
  const fetchUsersPromise = ref<Promise<User[]> | null>(null)
  const patchUserPromise = ref<Promise<User | null> | null>(null)
  const queuedUserPatch = ref<UserPatch>({})
  const lastPatchSignature = ref<string | null>(null)
  const userByIdPromises = ref<Record<number, Promise<User | null>>>({})

  const isGuest = computed(() => !user.value || user.value.id === 10)
  const isLoggedIn = computed(() => !!user.value && user.value.id !== 10)
  const userId = computed<number | null>(() => user.value?.id ?? null)
  const authenticatedUserId = computed<number | null>(() =>
    isLoggedIn.value ? (user.value?.id ?? null) : null,
  )
  const username = computed(() => user.value?.username ?? 'Kind Guest')
  const karma = computed(() => user.value?.karma ?? 0)
  const mana = computed(() => user.value?.mana ?? 0)
  // kind-economy/t-006: the paid resource and the creator-payout-eligible
  // balance, split out from `mana` (free/given-away). See
  // server/utils/mana.ts for the resource-vs-reason routing.
  const tokens = computed(() => user.value?.tokens ?? 0)
  const earnedTokens = computed(() => user.value?.earnedTokens ?? 0)
  // `role` stays the PRIMARY/display role -- it is what labels and the
  // single-valued `requiredRole` in content frontmatter compare against.
  // Capability questions must go through `roles`/isAdmin/isFamily instead,
  // which read the whole set: an admin whose primary role is CHILD or FAMILY is
  // still an admin.
  const role = computed(() => primaryUserRole(user.value))
  const roles = computed(() => [...resolveUserRoles(user.value)])
  const isAdmin = computed(() => isUserAdmin(user.value))
  const isFamily = computed(() => hasUserRole(user.value, 'FAMILY'))
  const isChild = computed(() => hasUserRole(user.value, 'CHILD'))
  const isMember = computed(
    () =>
      user.value?.isMember === true &&
      (!user.value?.memberUntil ||
        new Date(user.value.memberUntil) > new Date()),
  )
  const avatarImage = computed(() => user.value?.avatarImage ?? 'default')
  // Restriction applied: a CHILD reads false even with showMature set, and even
  // when they are also an ADMIN. Mirrors the server's effectiveShowMature so the
  // UI does not offer content the API will refuse.
  const showMature = computed(() => effectiveShowMature(user.value))
  const isMaturityRestricted = computed(() =>
    clientIsMaturityRestricted(user.value),
  )
  const matchRecord = computed(() => user.value?.matchRecord ?? 0)
  const clickRecord = computed(() => user.value?.clickRecord ?? 0)

  // with the other *Promise refs near the top of the store
  const promotePromise = ref<Promise<{
    success: boolean
    userId: number | null
    promoted: boolean
    message?: string
  }> | null>(null)

  function readStoredStayLoggedIn(): boolean {
    const storedStay = getFromLocalStorage('stayLoggedIn')
    return storedStay === null ? true : storedStay === 'true'
  }

  function cacheUser(u: User) {
    const index = users.value.findIndex(
      (existingUser) => existingUser.id === u.id,
    )

    if (index !== -1) {
      users.value.splice(index, 1, u)
    } else {
      users.value.push(u)
    }

    if (user.value?.id === u.id) {
      user.value = u
    }
  }

  function readStoredGoogleFlag(): boolean {
    return getFromLocalStorage('googleToken') === 'true'
  }

  function readStoredToken(): string | undefined {
    const storedToken = getFromLocalStorage('token')
    return storedToken || undefined
  }

  function setLoading(val: boolean) {
    loading.value = val
  }

  function setStayLoggedIn(val: boolean) {
    stayLoggedIn.value = val
    saveToLocalStorage('stayLoggedIn', val.toString())
  }

  function setGoogleToken(val: boolean) {
    googleToken.value = val

    if (val) {
      setStayLoggedIn(true)
    }

    saveToLocalStorage('googleToken', val.toString())
  }

  function setToken(newToken: string) {
    token.value = newToken || undefined

    if (newToken) {
      saveToLocalStorage('token', newToken)
    } else {
      removeFromLocalStorage('token')
    }
  }

  function clearAuthStorage() {
    removeFromLocalStorage('token')
    removeFromLocalStorage('googleToken')
  }

  function resetSessionState(clearError = true) {
    user.value = null
    token.value = undefined
    googleToken.value = false
    recipient.value = null

    if (clearError) {
      lastError.value = null
    }
  }

  function updateUserInList(u: User) {
    const index = users.value.findIndex(
      (existingUser) => existingUser.id === u.id,
    )

    if (index !== -1) {
      users.value.splice(index, 1, u)
    } else {
      users.value.push(u)
    }
  }

  async function setUser(u: StoredUser) {
    user.value = u
    updateUserInList(u)
  }

  function getChangedUserFields(fields: UserPatch): UserPatch {
    const cleaned = cleanPatch(fields)
    if (!user.value) return {}

    // Avatar identity fields must always survive the diff — the local
    // user record is frequently stale or stores a normalized variant.
    const alwaysSend = new Set(['artImageId', 'avatarImage'])

    return Object.entries(cleaned).reduce<UserPatch>((patch, [key, value]) => {
      const currentValue = (user.value as Record<string, unknown>)[key]
      if (alwaysSend.has(key) || !valuesMatch(currentValue, value)) {
        ;(patch as Record<string, unknown>)[key] = value
      }
      return patch
    }, {})
  }

  function queueUserPatch(fields: UserPatch) {
    queuedUserPatch.value = {
      ...queuedUserPatch.value,
      ...cleanPatch(fields),
    }
  }

  async function flushUserPatchQueue(): Promise<User | null> {
    if (patchUserPromise.value) {
      return patchUserPromise.value
    }

    patchUserPromise.value = (async () => {
      let latestUser: User | null = null

      try {
        while (Object.keys(queuedUserPatch.value).length > 0) {
          if (!user.value || user.value.id === 10) {
            queuedUserPatch.value = {}
            return null
          }

          const patch = getChangedUserFields(queuedUserPatch.value)
          queuedUserPatch.value = {}

          if (!Object.keys(patch).length) {
            continue
          }

          const signature = stableStringify(patch)

          if (signature === lastPatchSignature.value) {
            continue
          }

          lastPatchSignature.value = signature

          const res = await performFetch<User>(`/api/users/${user.value.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
          })

          if (!res.success || !res.data) {
            throw new Error(res.message || 'Failed to update user')
          }

          await setUser(res.data)
          latestUser = res.data
          lastError.value = null
        }

        return latestUser
      } catch (error) {
        handleError(error, 'flushUserPatchQueue')
        lastError.value =
          error instanceof Error ? error.message : 'Failed to update user'
        return null
      } finally {
        patchUserPromise.value = null
        lastPatchSignature.value = null
      }
    })()

    return patchUserPromise.value
  }

  // Promote a Kind Guest into a real, persisted User so they can own
  // generations and hold a mana balance. Idempotent: a real user passes through
  // untouched. Returns the active user id (real one after promotion).
  // Called by generation stores before any chargeable work.
  async function ensureRealUser(): Promise<{
    success: boolean
    userId: number | null
    promoted: boolean
    message?: string
  }> {
    // Already a real, logged-in user — nothing to do.
    if (isLoggedIn.value && user.value) {
      return { success: true, userId: user.value.id, promoted: false }
    }

    // Guard against concurrent generate clicks racing two registrations.
    if (promotePromise.value) {
      return promotePromise.value
    }

    promotePromise.value = (async () => {
      try {
        // Pick a username that isn't already taken.
        const taken = new Set(await getUsernames())
        let candidate = generateUsername()
        let attempts = 0

        while (taken.has(candidate) && attempts < 10) {
          candidate = generateUsername()
          attempts++
        }

        if (taken.has(candidate)) {
          // Extremely unlikely; salt with a suffix.
          candidate = `${candidate}-${Math.floor(Math.random() * 10000)}`
        }

        const res = await register({ username: candidate })

        if (!res.success || !user.value?.id) {
          const message = res.message || 'Could not create your account.'
          lastError.value = message
          return {
            success: false,
            userId: userId.value,
            promoted: false,
            message,
          }
        }

        return { success: true, userId: user.value.id, promoted: true }
      } catch (error) {
        handleError(error, 'ensureRealUser')
        const message =
          error instanceof Error ? error.message : 'Account creation failed.'
        lastError.value = message
        return {
          success: false,
          userId: userId.value,
          promoted: false,
          message,
        }
      } finally {
        promotePromise.value = null
      }
    })()

    return promotePromise.value
  }

  async function initialize(
    options: InitializeOptions | string = {},
  ): Promise<void> {
    const normalizedOptions =
      typeof options === 'string' ? { token: options } : options

    if (initialized.value && !normalizedOptions.force) {
      return
    }

    if (initializePromise.value && !normalizedOptions.force) {
      return initializePromise.value
    }

    initializePromise.value = (async () => {
      try {
        loading.value = true
        lastError.value = null

        const shouldStayLoggedIn = readStoredStayLoggedIn()
        const storedToken = readStoredToken()
        const tokenToUse = normalizedOptions.token || storedToken

        stayLoggedIn.value = shouldStayLoggedIn
        googleToken.value = readStoredGoogleFlag()

        if (!tokenToUse) {
          resetSessionState()
          initialized.value = true
          return
        }

        token.value = tokenToUse

        const validation = await validateAndFetchUserData()

        if (validation === 'invalid') {
          clearAuthStorage()
          resetSessionState(false)
          initialized.value = true
          return
        }

        if (validation === 'unavailable') {
          // Server or database is unreachable — keep the stored token so the
          // session survives the outage. The user browses as a guest until a
          // later validateAndFetchUserData call succeeds.
          initialized.value = true
          return
        }

        if (normalizedOptions.token && stayLoggedIn.value) {
          saveToLocalStorage('token', normalizedOptions.token)
        }

        initialized.value = true
      } catch (error) {
        initialized.value = false
        handleError(error, 'initialize user store')
        lastError.value =
          error instanceof Error ? error.message : 'Failed to initialize user'
        throw error
      } finally {
        loading.value = false
        initializePromise.value = null
      }
    })()

    return initializePromise.value
  }

  async function validateAndFetchUserData(): Promise<TokenValidation> {
    if (!token.value) {
      return 'invalid'
    }

    if (validatePromise.value) {
      return validatePromise.value
    }

    validatePromise.value = (async () => {
      try {
        const res = await performFetch<User>('/api/auth/validate/token', {
          method: 'POST',
          body: JSON.stringify({ token: token.value }),
          headers: { 'Content-Type': 'application/json' },
        })

        if (res.success && res.data) {
          if (res.data.id === 10) {
            lastError.value = 'Guest sessions are not authenticated.'
            return 'invalid'
          }

          await setUser(res.data)

          if (stayLoggedIn.value && token.value) {
            saveToLocalStorage('token', token.value)
          }

          lastError.value = null
          return 'valid'
        }

        lastError.value = res.message || 'Invalid token'

        // 400/401/403/404 are definitive rejections. Timeouts (408), server
        // errors (5xx), and circuit-breaker skips (503) are outages — the
        // token may still be perfectly good.
        const status = res.status ?? 0
        const definitivelyRejected =
          status >= 400 && status < 500 && status !== 408

        return definitivelyRejected ? 'invalid' : 'unavailable'
      } catch (error) {
        handleError(error, 'validateAndFetchUserData')
        lastError.value = 'Validation error'
        return 'unavailable'
      } finally {
        validatePromise.value = null
      }
    })()

    return validatePromise.value
  }

  async function fetchUsers(force = false): Promise<User[]> {
    if (!force && users.value.length) {
      return users.value
    }

    if (fetchUsersPromise.value) {
      return fetchUsersPromise.value
    }

    fetchUsersPromise.value = (async () => {
      try {
        const response = await performFetch<User[]>('/api/users')

        if (response.success && response.data) {
          users.value = mergeRecordsById(users.value, response.data)
          lastError.value = null
          return users.value
        }

        throw new Error(response.message || 'Failed to fetch users')
      } catch (error) {
        handleError(error, 'fetching users')
        lastError.value =
          error instanceof Error ? error.message : 'Failed to fetch users'
        return users.value
      } finally {
        fetchUsersPromise.value = null
      }
    })()

    return fetchUsersPromise.value
  }

  async function userImage(userIdOverride?: number): Promise<string> {
    const resolvedId = userIdOverride ?? userId.value
    if (!resolvedId) return fallbackAvatar

    const target =
      user.value?.id === resolvedId
        ? user.value
        : (users.value.find((u) => u.id === resolvedId) ??
          (await getUserById(resolvedId)))

    const artImageId = target?.artImageId
    if (!artImageId) return target?.avatarImage || fallbackAvatar

    const artStore = useArtStore()

    try {
      const artImage = await artStore.getArtImageById(artImageId, {
        includeImageData: true,
        includeThumbnailData: true,
      })

      const data =
        artImage?.imageData ||
        artImage?.imagePath ||
        artImage?.path ||
        artImage?.thumbnailData

      if (!data) return target?.avatarImage || fallbackAvatar

      if (
        data.startsWith('/') ||
        data.startsWith('http://') ||
        data.startsWith('https://') ||
        data.startsWith('data:')
      ) {
        return data
      }

      return `data:image/png;base64,${data}`
    } catch (error) {
      handleError(error, 'userImage')
      return target?.avatarImage || fallbackAvatar
    }
  }

  async function getUserById(id: number | null): Promise<User | null> {
    if (id === null) return null

    if (user.value?.id === id) {
      return user.value
    }

    const existing = users.value.find((u) => u.id === id)

    if (existing) {
      return existing
    }

    if (userByIdPromises.value[id]) {
      return userByIdPromises.value[id]
    }

    userByIdPromises.value[id] = (async () => {
      try {
        const response = await performFetch<User>(`/api/users/${id}`)

        if (!response.success || !response.data) {
          throw new Error(response.message || `Failed to fetch user ${id}`)
        }

        cacheUser(response.data)

        return response.data
      } catch (error) {
        handleError(error, 'getUserById')
        return null
      } finally {
        delete userByIdPromises.value[id]
      }
    })()

    return userByIdPromises.value[id]
  }

  async function getUserNameByUserId(
    id: number | null,
  ): Promise<string | null> {
    if (id === null) return null

    if (user.value?.id === id) {
      return user.value.username
    }

    const existing = users.value.find((u) => u.id === id)

    if (existing) {
      return existing.username
    }

    const fetched = await getUserById(id)

    return fetched?.username ?? null
  }

  function logout() {
    // The HttpOnly kind-session cookie is the browser's proof of login for
    // gated art files; only the server can clear it.
    void performFetch('/api/auth/logout', { method: 'POST' })
    resetSessionState()
    initialized.value = false
    initializePromise.value = null
    validatePromise.value = null
    fetchUsersPromise.value = null
    patchUserPromise.value = null
    queuedUserPatch.value = {}
    lastPatchSignature.value = null
    users.value = []
    clearAuthStorage()
    removeFromLocalStorage('user')
    removeFromLocalStorage('stayLoggedIn')
  }

  type LoginResponseData =
    | (User & { token?: string })
    | {
        user: User
        token?: string
      }

  function normalizeLoginData(data: LoginResponseData): {
    user: User | null
    token?: string
  } {
    if ('user' in data) {
      return {
        user: data.user,
        token: data.token,
      }
    }

    return {
      user: data,
      token: data.token,
    }
  }

  async function login(
    credentials: LoginCredentials,
    options: { newlyRegistered?: boolean } = {},
  ) {
    startLoading(setLoading)

    try {
      lastError.value = null

      const res = await performFetch<LoginResponseData>('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      })

      if (!res.success || !res.data) {
        const message = res.message || 'Login failed'
        handleError(new Error(message), 'login')
        lastError.value = message
        return { success: false, message }
      }

      const loginData = normalizeLoginData(res.data)

      if (!loginData.user?.id || loginData.user.id === 10) {
        const message =
          loginData.user?.id === 10
            ? 'Kind Guest is not a login account.'
            : 'Login response did not include a valid user.'
        handleError(new Error(message), 'login')
        lastError.value = message
        return { success: false, message }
      }

      if (!loginData.token) {
        const message = 'Login response did not include a token.'
        handleError(new Error(message), 'login')
        lastError.value = message
        return { success: false, message }
      }

      await setUser(loginData.user)
      setToken(loginData.token)

      const { useLoginManagerStore } = await import('@/stores/loginStore')
      useLoginManagerStore().captureCurrentSession()

      initialized.value = true
      lastError.value = null

      // Achievement: "Welcome Back" for logging in (deduped).
      void useAchievementStore().rewardAchievementByCode('welcome-back')
      if (options.newlyRegistered) {
        void useAchievementStore().rewardAchievementByCode('Dashboard')
      }

      return {
        success: true,
        message: 'Login successful.',
      }
    } catch (error) {
      handleError(error, 'login')
      const message = error instanceof Error ? error.message : 'Login failed'
      lastError.value = message

      return {
        success: false,
        message,
      }
    } finally {
      stopLoading(setLoading)
    }
  }

  async function completeGoogleLogin() {
    startLoading(setLoading)

    try {
      lastError.value = null

      const res = await performFetch<LoginResponseData>(
        '/api/auth/google/session',
        {
          method: 'POST',
          credentials: 'same-origin',
        },
      )

      if (!res.success || !res.data) {
        const message = res.message || 'Google login failed'
        handleError(new Error(message), 'completeGoogleLogin')
        lastError.value = message
        return { success: false, message }
      }

      const loginData = normalizeLoginData(res.data)

      if (!loginData.user?.id || loginData.user.id === 10) {
        const message =
          loginData.user?.id === 10
            ? 'Kind Guest is not a login account.'
            : 'Google login response did not include a valid user.'
        handleError(new Error(message), 'completeGoogleLogin')
        lastError.value = message
        return { success: false, message }
      }

      if (!loginData.token) {
        const message = 'Google login response did not include a token.'
        handleError(new Error(message), 'completeGoogleLogin')
        lastError.value = message
        return { success: false, message }
      }

      await setUser(loginData.user)
      setGoogleToken(true)
      setToken(loginData.token)

      const { useLoginManagerStore } = await import('@/stores/loginStore')
      useLoginManagerStore().captureCurrentSession()

      initialized.value = true
      lastError.value = null

      return {
        success: true,
        message: 'Google login successful.',
      }
    } catch (error) {
      handleError(error, 'completeGoogleLogin')
      const message =
        error instanceof Error ? error.message : 'Google login failed'
      lastError.value = message

      return {
        success: false,
        message,
      }
    } finally {
      stopLoading(setLoading)
    }
  }

  async function register(userData: RegisterUserData) {
    try {
      const res = await performFetch<{ user: User }>('/api/users/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      })

      if (!res.success) {
        const message = res.message || 'Registration failed.'
        lastError.value = message
        return { success: false, message }
      }

      if (!res.data?.user?.id) {
        const message =
          'The server did not confirm the new account. Try signing in before registering again.'
        lastError.value = message
        return { success: false, message }
      }

      // Registration creates the account; /api/auth/login owns the session.
      // Do not cache an absent registration token as an authenticated session.
      lastError.value = null
      return { success: true, message: res.message, user: res.data.user }
    } catch (error) {
      handleError(error, 'register')
      const message =
        error instanceof Error ? error.message : 'Registration request failed.'
      lastError.value = message
      return { success: false, message }
    }
  }

  async function updateUserToken(newToken: string) {
    if (!newToken) {
      return
    }

    token.value = newToken

    if (stayLoggedIn.value) {
      saveToLocalStorage('token', newToken)
    }

    await updateUser({ token: newToken } as UserPatch)
  }

  async function updateUser(fields: UserPatch) {
    if (!user.value || user.value.id === 10) {
      return
    }

    queueUserPatch(fields)
    await flushUserPatchQueue()

    // Achievement: "Face of Kindness" for setting a profile avatar (deduped).
    if (
      ('avatarImage' in fields && fields.avatarImage) ||
      ('artImageId' in fields && fields.artImageId)
    ) {
      void useAchievementStore().rewardAchievementByCode('profile-avatar')
    }
  }

  async function updateUserInfo(info: UserPatch) {
    await updateUser(info)
  }

  async function getUsernames(): Promise<string[]> {
    try {
      const res = await performFetch<string[]>('/api/users/usernames')
      return res.success && res.data ? res.data : []
    } catch (error) {
      handleError(error, 'getUsernames')
      return []
    }
  }

  function trackEarnedKarma(
    refType: KarmaRefType,
    visibleIds: () => ReadonlyArray<number | string | null | undefined>,
  ) {
    return createEarnedKarmaTracker(refType, visibleIds, async (type, ids) => {
      const res = await performFetch<KarmaEarnedRow[]>(
        '/api/economy/karma-earned',
        {
          method: 'POST',
          body: JSON.stringify({
            items: ids.map((id) => ({ refType: type, refId: id })),
          }),
        },
      )

      return res.success && Array.isArray(res.data) ? res.data : null
    })
  }

  return {
    user,
    token,
    loading,
    lastError,
    stayLoggedIn,
    achievements,
    users,
    recipient,
    googleToken,
    initialized,
    /*
     * Promise refs are deliberately NOT returned. In a Pinia setup store a
     * returned ref becomes state, Nuxt serializes state into the SSR payload
     * with devalue, and devalue cannot stringify a Promise -- which returned
     * 500 on every page of the site. They stay private; re-entrancy is
     * unaffected because the functions return the promise VALUE to callers.
     * Guarded by utils/scripts/verifyNoPromiseInStoreState.ts.
     */
    isGuest,
    isLoggedIn,
    userId,
    authenticatedUserId,
    username,
    karma,
    mana,
    tokens,
    earnedTokens,
    role,
    roles,
    isAdmin,
    isFamily,
    isChild,
    isMaturityRestricted,
    isMember,
    avatarImage,
    showMature,
    matchRecord,
    clickRecord,
    trackEarnedKarma,
    initialize,
    login,
    completeGoogleLogin,
    logout,
    register,
    fetchUsers,
    getUsernames,
    setUser,
    setToken,
    setGoogleToken,
    setStayLoggedIn,
    validateAndFetchUserData,
    updateUser,
    updateUserInfo,
    updateUserToken,
    getFromLocalStorage,
    userImage,
    getUserNameByUserId,
    getUserById,
    ensureRealUser,
  }
})

export type { User }
