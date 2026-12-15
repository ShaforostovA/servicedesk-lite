// Учебная авторизация: проверка известных демонстрационных данных.
// Cookie не является защищённым серверным токеном.
export default defineNuxtPlugin(() => {
  const session = useCookie<string | null>('sd_demo_session', {
    default: () => null,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  })
  const marker = 'operator-demo-v1'
  const user = computed(() => session.value === marker
    ? { username: 'operator', name: 'АО', role: 'Оператор' }
    : null)

  function isAuthenticated() {
    return user.value !== null
  }
  function login(username: string, password: string): boolean {
    if (username.trim() !== 'operator' || password !== 'demo123') return false
    session.value = marker
    return true
  }
  function logout() {
    session.value = null
  }
  return { provide: { auth: { user, isAuthenticated, login, logout } } }
})
