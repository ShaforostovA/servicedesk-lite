<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { $auth } = useNuxtApp()
const user = $auth.user
function signOut() {
  $auth.logout()
  return navigateTo('/login', { replace: true })
}

const links: NavigationMenuItem[] = [
  { to: '/', label: 'Обзор', exact: true },
  { to: '/tickets', label: 'Заявки' },
  { to: '/employees', label: 'Сотрудники' },
  { to: '/categories', label: 'Категории' },
  { to: '/demo', label: 'Демонстрация Vue' },
]

const ticketStore = useTicketStore()
const employeeStore = useEmployeeStore()
const categoryStore = useCategoryStore()
const stops: Array<() => void> = []
onMounted(() => {
  // Подписки живут вместе с layout и фиксируют изменения на всех страницах.
  stops.push(ticketStore.$subscribe((mutation, state) => console.log('[Pinia/tickets]', mutation.type, JSON.stringify(state))))
  stops.push(employeeStore.$subscribe((mutation, state) => console.log('[Pinia/employees]', mutation.type, JSON.stringify(state))))
  stops.push(categoryStore.$subscribe((mutation, state) => console.log('[Pinia/categories]', mutation.type, JSON.stringify(state))))
})
onUnmounted(() => { stops.forEach(stop => stop()) })
</script>

<template>
  <div class="sd-layout">
    <aside class="sd-sidebar">
      <ULink to="/" class="sd-brand"><span class="sd-logo">SD</span><span>ServiceDesk Lite<small>Рабочее пространство</small></span></ULink>
      <p class="sd-nav-caption">УПРАВЛЕНИЕ</p>
      <UNavigationMenu :items="links" orientation="vertical" color="info" variant="pill" class="sd-nav" aria-label="Основное меню" />
      <p class="sd-sidebar-note">Учебный проект · Lab 05</p>
    </aside>
    <div class="sd-workspace">
      <header class="sd-header"><span>Техническая поддержка / Рабочий стол</span><div class="sd-actions"><UBadge v-if="user" color="info" variant="subtle">{{ user.name }} · {{ user.role }}</UBadge><UButton color="neutral" variant="outline" size="sm" @click="signOut">Выйти</UButton></div></header>
      <UMain class="sd-main"><slot /></UMain>
      <footer class="sd-footer">ServiceDesk Lite · Локальное хранение данных</footer>
    </div>
  </div>
</template>

<style>
.sd-layout { --sd-bg:#0d1422; --sd-panel:#151f30; --sd-border:#2a384e; --sd-text:#e5edf8; --sd-muted:#9cacc1; --sd-accent:#7cb5ff; min-height:100vh; display:flex; background:var(--sd-bg); color:var(--sd-text); font-family:system-ui,sans-serif; }
.sd-sidebar { width:240px; flex-shrink:0; display:flex; flex-direction:column; padding:24px 16px; background:#101a2a; border-right:1px solid var(--sd-border); }
.sd-brand { display:flex; gap:12px; align-items:center; font-weight:700; font-size:17px; color:inherit; text-decoration:none; }
.sd-brand small { display:block; font-size:11px; color:var(--sd-muted); font-weight:400; margin-top:3px; }
.sd-logo { display:grid; place-items:center; width:40px; height:40px; border-radius:12px; background:#2563eb; color:white; font-size:15px; flex-shrink:0; }
.sd-nav-caption { margin:40px 10px 12px; font-size:11px; letter-spacing:.12em; color:var(--sd-muted); }
.sd-nav { width:100%; }
.sd-sidebar-note { margin-top:auto; padding-top:40px; font-size:12px; color:var(--sd-muted); }
.sd-workspace { flex:1; min-width:0; display:flex; flex-direction:column; }
.sd-header { min-height:64px; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 28px; border-bottom:1px solid var(--sd-border); font-size:13px; color:var(--sd-muted); }
.sd-user { color:var(--sd-text); white-space:nowrap; }
.sd-main { min-height:0; flex:1; width:100%; max-width:1440px; margin:0 auto; padding:32px 28px; }
.sd-footer { padding:16px 28px; color:var(--sd-muted); font-size:12px; border-top:1px solid var(--sd-border); }
.sd-page-heading { margin-bottom:28px; }
.sd-eyebrow { font-size:11px; color:var(--sd-accent); text-transform:uppercase; letter-spacing:.14em; font-weight:600; }
.sd-page-heading h1 { font-size:30px; font-weight:700; margin:8px 0; }
.sd-page-heading p { color:var(--sd-muted); font-size:14px; }
.sd-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:16px; }
.sd-card { min-width:0; background:var(--sd-panel); border:1px solid var(--sd-border); border-radius:12px; color:var(--sd-text); }
.sd-card-body { display:flex; flex-direction:column; align-items:flex-start; gap:12px; height:100%; }
.sd-card h2 { font-size:16px; font-weight:600; overflow-wrap:anywhere; }
.sd-card p { color:var(--sd-muted); font-size:13px; }
.sd-card strong { font-size:32px; font-weight:700; }
.sd-actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.sd-note { color:var(--sd-muted); font-size:13px; margin:12px 0; overflow-wrap:anywhere; }
.sd-compare { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr)); gap:16px; margin-top:16px; }
.sd-compare > div { min-width:0; }
.sd-compare .sd-actions { margin-bottom:12px; }
.sd-demo { margin-top:24px; }
@media (max-width:760px) { .sd-layout { flex-direction:column; } .sd-sidebar { width:100%; border-right:0; border-bottom:1px solid var(--sd-border); padding:16px; } .sd-nav-caption { margin-top:20px; } .sd-sidebar-note { display:none; } .sd-header,.sd-main,.sd-footer { padding-left:16px; padding-right:16px; } }
/* Semantic colors and responsive overview. */
.sd-metric-total { color:#e5edf8; }
.sd-metric-new { color:#60a5fa; }
.sd-metric-progress { color:#fbbf24; }
.sd-metric-resolved { color:#4ade80; }
.sd-metric-overdue { color:#f87171; }
.sd-card.sd-overdue { border-color:#a84550; }
.sd-card p.sd-overdue-text { color:#fca5a5; }
.sd-overview-grid { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,1fr); gap:16px; }
.sd-section-heading,.sd-overview-row { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.sd-overview-list { margin-top:12px; }
.sd-overview-row { padding:12px 0; border-top:1px solid var(--sd-border); }
.sd-overview-row > div { min-width:0; overflow-wrap:anywhere; }
.sd-overview-row > :last-child { flex-shrink:0; }
@media (max-width:1000px) { .sd-overview-grid { grid-template-columns:1fr; } }
</style>
