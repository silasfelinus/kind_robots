<template>
  <main class="kr-surface">
    <div class="kr-scroll">
      <div
        class="flex min-h-full items-center justify-center p-6 text-center text-info"
      >
        Logging you in via Google…
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { useRouter } from '#app'
import { useUserStore } from '@/stores/userStore'
import { onMounted } from 'vue'

const router = useRouter()
const userStore = useUserStore()

onMounted(async () => {
  try {
    const result = await userStore.completeGoogleLogin()

    if (result.success && userStore.isLoggedIn) {
      await router.replace('/dashboard')
    } else {
      await router.replace('/login')
    }
  } catch (err) {
    console.error('[auth/google] ❌ Exception:', err)
    await router.replace('/login')
  }
})
</script>
