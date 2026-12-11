// /plugins/00.storage-fallback.client.ts
//
// kind-radio/t-017 (storage disabled): when a browser blocks site storage
// (for example Chrome or Firefox set to block all cookies), merely reading
// `window.localStorage` throws a SecurityError. Several unguarded readers,
// including @vite-pwa/nuxt's client plugin (`installPrompt` reads its
// dismissal key during plugin setup) and stores/helpers/userHelper.ts, then
// abort start-up and every page renders the 500 Lost & Found Room.
//
// This plugin runs before every other plugin. Where storage is readable it
// does nothing. Where it throws, it installs an in-memory Storage for the
// visit, so the site, its radio and its games work and simply forget their
// choices when the tab closes, which is what a visitor who blocked storage
// asked for.
import { installMemoryStorageFallback } from '@/utils/memoryStorage'

export default defineNuxtPlugin({
  name: 'storage-fallback',
  enforce: 'pre',
  setup() {
    installMemoryStorageFallback(window)
  },
})
