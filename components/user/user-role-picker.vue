<template>
  <fieldset class="flex flex-col gap-3">
    <legend class="font-semibold">Assigned roles</legend>
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
      <label
        v-for="role in options"
        :key="role"
        class="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-base-300 p-2"
      >
        <input
          type="checkbox"
          class="checkbox checkbox-primary checkbox-sm"
          :checked="roles.includes(role)"
          :disabled="roles.length === 1 && roles.includes(role)"
          @change="toggleRole(role)"
        />
        <span>{{ role }}</span>
      </label>
    </div>
    <label class="flex flex-col gap-1">
      <span class="font-semibold">Primary role</span>
      <select
        class="select select-bordered w-full rounded-xl bg-base-200"
        :value="roles[0]"
        @change="setPrimary(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="role in roles" :key="role" :value="role">
          {{ role }}
        </option>
      </select>
    </label>
  </fieldset>
</template>

<script setup lang="ts">
defineProps<{ options: string[] }>()

const roles = defineModel<string[]>({ required: true })

function toggleRole(role: string) {
  if (roles.value.includes(role)) {
    if (roles.value.length > 1)
      roles.value = roles.value.filter((entry) => entry !== role)
  } else {
    roles.value = [...roles.value, role]
  }
}

function setPrimary(role: string) {
  if (roles.value.includes(role))
    roles.value = [role, ...roles.value.filter((entry) => entry !== role)]
}
</script>
