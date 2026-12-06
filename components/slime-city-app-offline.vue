<template>
  <dialog
    ref="sign"
    class="slime-offline"
    role="alertdialog"
    aria-live="assertive"
    aria-labelledby="slime-offline-title"
    @cancel.prevent
  >
    <div
      class="slime-offline__sign flex flex-col items-center gap-4 text-center"
    >
      <p class="slime-offline__flicker">NO SIGNAL</p>
      <h2 id="slime-offline-title" class="slime-offline__title">
        The city went dark
      </h2>
      <p class="slime-offline__copy">
        Your cards, Meat and duels are safe on the server. Slime City comes back
        on its own when you reconnect.
      </p>
      <button type="button" class="slime-offline__retry" @click="retry">
        Try the line again
      </button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { useSlimeCityInstallStore } from '@/stores/slimeCityInstall'

const install = useSlimeCityInstallStore()
const sign = ref<HTMLDialogElement | null>(null)

const offline = computed(() => install.active && !install.online)

function syncSign(): void {
  const dialog = sign.value
  if (!dialog) return
  if (offline.value && !dialog.open) dialog.showModal()
  if (!offline.value && dialog.open) dialog.close()
}

watch(offline, syncSign, { flush: 'post' })
onMounted(syncSign)

function retry(): void {
  install.setOnline(navigator.onLine)
  if (navigator.onLine) window.location.reload()
}
</script>

<style scoped>
.slime-offline {
  max-width: none;
  max-height: none;
  width: 100%;
  height: 100%;
  border: 0;
  padding: 1.5rem;
  margin: 0;
  color: inherit;
  background: transparent;
}
.slime-offline[open] {
  display: flex;
  align-items: center;
  justify-content: center;
}
.slime-offline::backdrop {
  background:
    radial-gradient(circle at 50% 35%, rgb(160 255 90 / 0.14), transparent 55%),
    rgb(12 8 16 / 0.94);
}
.slime-offline__sign {
  max-width: 22rem;
  padding: 2rem 1.75rem;
  border-radius: 1.5rem;
  border: 3px solid #b6ff5a;
  box-shadow:
    0 0 24px rgb(182 255 90 / 0.45),
    inset 0 0 18px rgb(255 79 200 / 0.25);
  background: #18121e;
}
.slime-offline__flicker {
  font-weight: 900;
  letter-spacing: 0.4em;
  color: #ff4fc8;
  text-shadow: 0 0 12px #ff4fc8;
  animation: slime-offline-flicker 2.4s infinite;
}
.slime-offline__title {
  font-size: 1.75rem;
  font-weight: 900;
  color: #b6ff5a;
  text-transform: uppercase;
}
.slime-offline__copy {
  color: #e8e0ef;
}
.slime-offline__retry {
  min-height: 3rem;
  padding: 0 1.5rem;
  border-radius: 999px;
  font-weight: 800;
  text-transform: uppercase;
  color: #18121e;
  background: #b6ff5a;
  box-shadow: 0 4px 0 #5c8f1f;
}
.slime-offline__retry:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 #5c8f1f;
}
@keyframes slime-offline-flicker {
  0%,
  92%,
  100% {
    opacity: 1;
  }
  94%,
  97% {
    opacity: 0.35;
  }
}
</style>

<style>
html.slime-city-native .kr-shell {
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
}
</style>
