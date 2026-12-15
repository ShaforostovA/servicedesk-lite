export default defineNuxtRouteMiddleware((to, from) => {
  // Не дублируем серверные сообщения в консоли браузера.
  if (import.meta.server) return
  console.log('[Navigation]', from.path, '→', to.path)
})
