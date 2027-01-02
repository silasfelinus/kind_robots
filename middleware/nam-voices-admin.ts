import { useUserStore } from '~/stores/userStore'

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return
  const account = useUserStore()
  await account.initialize()
  if (account.isAdmin) return
  if (!account.isLoggedIn)
    return navigateTo({
      path: '/login',
      query: { redirect: to.fullPath },
      replace: true,
    })
  return navigateTo({
    path: '/',
    query: { access: 'denied' },
    replace: true,
  })
})
