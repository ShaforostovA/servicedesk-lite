export default defineNuxtRouteMiddleware(() => {
  const { $auth } = useNuxtApp()
  if (!$auth.isAuthenticated()) {
    return navigateTo('/login', { replace: true })
  }
})
