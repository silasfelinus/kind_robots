<!-- /components/user/user-manager-directory.vue -->
<!--
  Admin User Directory (/user-admin). Roster of every user with inline
  moderation: change role, toggle mature, force email-verify, shadow-restrict
  (auto-private), reset password, create users, and "log in as" (added to the
  login-manager directory). Admin-gated by the channel/middleware; the store's
  endpoints re-check admin server-side.
-->
<template>
  <section class="kr-container flex flex-col gap-4 p-4">
    <header
      class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
    >
      <span class="kr-badge-outline self-start sm:self-auto">
        {{ store.roster.length }} users
      </span>
      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="store.search"
          type="search"
          placeholder="Search name, email, id…"
          class="kr-input-sm w-48 bg-base-200"
        />
        <select v-model="store.roleFilter" class="kr-select-sm bg-base-200">
          <option value="ALL">All roles</option>
          <option v-for="r in ROLES" :key="r" :value="r">{{ r }}</option>
        </select>
        <button class="kr-btn-primary" @click="openCreate">
          <Icon name="kind-icon:plus" class="kr-icon-4" /> New user
        </button>
      </div>
    </header>

    <div
      v-if="store.lastMessage"
      class="kr-note kr-note-success rounded-xl p-2 font-normal"
    >
      {{ store.lastMessage }}
    </div>
    <div
      v-if="store.lastError"
      class="kr-note kr-note-error rounded-xl p-2 font-normal"
    >
      {{ store.lastError }}
    </div>

    <div class="overflow-x-auto kr-panel-flat">
      <table class="table table-sm">
        <thead>
          <tr>
            <th>User</th>
            <th>Roles</th>
            <th>Email</th>
            <th class="text-center">Mature</th>
            <th class="text-center">Restricted</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="store.isLoading">
            <td colspan="6" class="py-6 text-center">
              <span class="loading loading-spinner" />
            </td>
          </tr>
          <tr v-for="u in store.filtered" :key="u.id" class="hover">
            <td>
              <div class="flex items-center gap-2">
                <div class="avatar">
                  <div class="kr-icon-8 rounded-full bg-base-300">
                    <img
                      v-if="u.avatarImage"
                      :src="u.avatarImage"
                      :alt="u.username"
                    />
                  </div>
                </div>
                <div class="min-w-0">
                  <div class="truncate font-semibold">{{ u.username }}</div>
                  <div class="kr-text-dim-xs">#{{ u.id }}</div>
                </div>
              </div>
            </td>
            <td>
              <button
                class="btn btn-outline btn-sm h-auto min-h-9 whitespace-normal rounded-lg"
                :disabled="store.isSaving"
                :aria-label="`Edit roles for ${u.username}`"
                @click="openRoles(u)"
              >
                {{ (u.roles ?? [u.Role]).join(' + ') }}
              </button>
            </td>
            <td>
              <div class="flex items-center gap-1 text-sm">
                <span class="max-w-[12rem] truncate">{{ u.email || '—' }}</span>
                <Icon
                  v-if="u.email"
                  :name="
                    u.emailVerified ? 'kind-icon:check' : 'kind-icon:message'
                  "
                  class="kr-icon-4 shrink-0"
                  :class="u.emailVerified ? 'text-success' : 'text-warning'"
                  :title="
                    u.emailVerified ? 'Verified' : 'Click to force-verify'
                  "
                  role="button"
                  @click="!u.emailVerified && onForceVerify(u.id)"
                />
              </div>
            </td>
            <td class="text-center">
              <input
                type="checkbox"
                class="kr-toggle-primary-xs"
                :checked="u.showMature"
                :disabled="store.isSaving"
                @change="onMature(u.id, $event)"
              />
            </td>
            <td class="text-center">
              <input
                type="checkbox"
                class="kr-toggle-error-xs"
                :checked="u.isRestricted"
                :disabled="store.isSaving"
                :title="
                  u.restrictedReason ||
                  'Shadow-restrict: auto-private everything'
                "
                @change="onRestrict(u)"
              />
            </td>
            <td>
              <div class="flex items-center justify-end gap-1">
                <button
                  class="kr-btn-ghost-xs-lg"
                  title="Reset password"
                  @click="openPassword(u)"
                >
                  <Icon name="kind-icon:lock" class="kr-icon-4" />
                </button>
                <button
                  class="btn btn-outline btn-xs rounded-lg"
                  :disabled="store.isSaving"
                  title="Log in as this user"
                  @click="onLoginAs(u)"
                >
                  <Icon name="kind-icon:login" class="kr-icon-4" /> Login as
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="!store.isLoading && store.filtered.length === 0">
            <td colspan="6" class="py-6 text-center text-base-content/50">
              No users match.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create user modal -->
    <dialog ref="createDialog" class="modal">
      <div class="modal-box rounded-2xl">
        <h3 class="kr-text-black-lg mb-3">Create user</h3>
        <div class="flex flex-col gap-3">
          <input
            v-model="createForm.username"
            placeholder="username"
            class="kr-input-rounded-xl bg-base-200"
          />
          <input
            v-model="createForm.email"
            type="email"
            placeholder="email (optional)"
            class="kr-input-rounded-xl bg-base-200"
          />
          <input
            v-model="createForm.password"
            type="password"
            placeholder="password (optional, min 8)"
            class="kr-input-rounded-xl bg-base-200"
          />
          <user-role-picker v-model="createForm.roles" :options="ROLES" />
          <div class="flex items-center gap-3">
            <label class="label cursor-pointer gap-2">
              <span class="label-text">Mature</span>
              <input
                v-model="createForm.showMature"
                type="checkbox"
                class="kr-toggle-primary-sm"
              />
            </label>
          </div>
          <p v-if="createError" class="kr-text-error-sm">{{ createError }}</p>
        </div>
        <div class="modal-action">
          <button class="kr-btn-ghost-md" @click="closeCreate">Cancel</button>
          <button
            class="kr-btn-primary-md"
            :disabled="store.isSaving || !createForm.username"
            @click="onCreate"
          >
            Create
          </button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <dialog ref="rolesDialog" class="modal">
      <div class="modal-box rounded-2xl">
        <h3 class="kr-text-black-lg mb-3">
          Edit roles for {{ roleTarget?.username }}
        </h3>
        <user-role-picker v-model="roleDraft" :options="ROLES" />
        <p v-if="roleError" class="kr-text-error-sm mt-2">{{ roleError }}</p>
        <div class="modal-action">
          <button class="kr-btn-ghost-md" @click="closeRoles">Cancel</button>
          <button
            class="kr-btn-primary-md"
            :disabled="store.isSaving || !roleDraft.length"
            @click="saveRoles"
          >
            Save roles
          </button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>

    <!-- Reset password modal -->
    <dialog ref="passwordDialog" class="modal">
      <div class="modal-box rounded-2xl">
        <h3 class="kr-text-black-lg mb-1">Reset password</h3>
        <p class="kr-text-dim-sm-70 mb-3">
          Set a new password for <strong>{{ pwTarget?.username }}</strong
          >.
        </p>
        <input
          v-model="newPassword"
          type="password"
          placeholder="New password (min 8)"
          class="kr-input-muted rounded-xl"
        />
        <p v-if="pwError" class="kr-text-error-sm mt-2">{{ pwError }}</p>
        <div class="modal-action">
          <button class="kr-btn-ghost-md" @click="closePassword">Cancel</button>
          <button
            class="kr-btn-primary-md"
            :disabled="store.isSaving || newPassword.length < 8"
            @click="onSetPassword"
          >
            Save password
          </button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop"><button>close</button></form>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useUserAdminStore, type AdminUser } from '@/stores/userAdminStore'

const ROLES = [
  'USER',
  'ADMIN',
  'FAMILY',
  'CHILD',
  'DESIGNER',
  'ASSISTANT',
  'BOT',
  'GUEST',
  'SYSTEM',
]

const store = useUserAdminStore()

const createDialog = ref<HTMLDialogElement>()
const passwordDialog = ref<HTMLDialogElement>()
const rolesDialog = ref<HTMLDialogElement>()
const roleTarget = ref<AdminUser | null>(null)
const roleDraft = ref<string[]>([])
const roleError = ref('')

const createForm = reactive({
  username: '',
  email: '',
  password: '',
  roles: ['USER'],
  showMature: false,
})
const createError = ref('')

const pwTarget = ref<AdminUser | null>(null)
const newPassword = ref('')
const pwError = ref('')

onMounted(() => store.loadRoster())

function openRoles(user: AdminUser) {
  roleTarget.value = user
  roleDraft.value = [...new Set([user.Role, ...(user.roles ?? [])])]
  roleError.value = ''
  rolesDialog.value?.showModal()
}

function closeRoles() {
  rolesDialog.value?.close()
}

async function saveRoles() {
  if (!roleTarget.value || !roleDraft.value.length) return
  roleError.value = ''
  const res = await store.updateAdmin(roleTarget.value.id, {
    roles: roleDraft.value,
  })
  if (res.success) closeRoles()
  else roleError.value = res.message
}
function onMature(userId: number, evt: Event) {
  store.updateAdmin(userId, {
    showMature: (evt.target as HTMLInputElement).checked,
  })
}
function onForceVerify(userId: number) {
  store.updateAdmin(userId, { emailVerified: true })
}
async function onRestrict(u: AdminUser) {
  if (u.isRestricted) {
    await store.unrestrict(u.id)
  } else {
    const reason = window.prompt(
      `Restrict ${u.username}? This makes all their content private. Optional reason:`,
      '',
    )
    if (reason === null) {
      await store.loadRoster() // user cancelled — resync the toggle
      return
    }
    await store.restrict(u.id, reason || undefined)
  }
}

function openCreate() {
  createError.value = ''
  Object.assign(createForm, {
    username: '',
    email: '',
    password: '',
    roles: ['USER'],
    showMature: false,
  })
  createDialog.value?.showModal()
}
function closeCreate() {
  createDialog.value?.close()
}
async function onCreate() {
  createError.value = ''
  const res = await store.createUser({
    username: createForm.username.trim(),
    email: createForm.email.trim() || undefined,
    password: createForm.password || undefined,
    roles: createForm.roles,
    showMature: createForm.showMature,
  })
  if (res.success) closeCreate()
  else createError.value = res.message
}

function openPassword(u: AdminUser) {
  pwTarget.value = u
  newPassword.value = ''
  pwError.value = ''
  passwordDialog.value?.showModal()
}
function closePassword() {
  passwordDialog.value?.close()
}
async function onSetPassword() {
  if (!pwTarget.value) return
  pwError.value = ''
  const res = await store.setPassword(pwTarget.value.id, newPassword.value)
  if (res.success) closePassword()
  else pwError.value = res.message
}

async function onLoginAs(u: AdminUser) {
  const res = await store.loginAs(u.id)
  if (res.success) navigateTo('/dashboard')
}
</script>
