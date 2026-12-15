<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
const { $auth } = useNuxtApp(); const user=$auth.user
const colorMode=useColorMode(); const route=useRoute(); const mobileOpen=ref(false)
const platform=usePlatformStore(),toast=useToast()
const workItems=[{to:'/',label:'Обзор',icon:'i-lucide-layout-dashboard',exact:true,action:'dashboard.read'},{to:'/tickets?mine=1',label:'Мои заявки',icon:'i-lucide-inbox',action:'ticket.read'},{to:'/tickets',label:'Заявки',icon:'i-lucide-ticket',action:'ticket.read'},{to:'/kanban',label:'Kanban',icon:'i-lucide-columns-3',action:'ticket.read'},{to:'/analytics',label:'Аналитика',icon:'i-lucide-chart-no-axes-combined',action:'analytics.read'},{to:'/knowledge',label:'База знаний',icon:'i-lucide-book-open',action:'knowledge.read'}]
const manageItems=[{to:'/employees',label:'Сотрудники',icon:'i-lucide-users',action:'employee.read'},{to:'/categories',label:'Категории',icon:'i-lucide-layers',action:'category.read'},{to:'/sla',label:'Политики SLA',icon:'i-lucide-clock',action:'settings.manage'}]
const adminItems=[{to:'/administration',label:'Пользователи и роли',icon:'i-lucide-shield-check',action:'account.read'},{to:'/audit',label:'Журнал действий',icon:'i-lucide-history',action:'audit.read'},{to:'/settings',label:'Настройки',icon:'i-lucide-settings',action:'settings.manage'}]
const links=computed<NavigationMenuItem[]>(()=>user.value?.mustChange?[]:workItems.filter(i=>$auth.has(i.action)))
const management=computed<NavigationMenuItem[]>(()=>user.value?.mustChange?[]:manageItems.filter(i=>$auth.has(i.action)))
const settings=computed<NavigationMenuItem[]>(()=>user.value?.mustChange?[]:adminItems.filter(i=>$auth.has(i.action)||i.to==='/administration'&&['account.create','role.read','role.assign','role.manage','settings.manage'].some($auth.has)))
const personal=computed<NavigationMenuItem[]>(()=>[{to:'/profile',label:'Мой профиль',icon:'i-lucide-user'},...(!user.value?.mustChange?[{to:'/notifications',label:'Уведомления',icon:'i-lucide-bell'}]:[])])
const pageName=computed(()=>route.path.startsWith('/tickets/')?'Карточка заявки':[...links.value,...management.value,...settings.value,...personal.value].find(l=>l.to===route.path)?.label??'Рабочее пространство')
watch(()=>route.path,()=>{mobileOpen.value=false})
async function signOut(){try{await $auth.logout();return navigateTo('/login',{replace:true})}catch{toast.add({title:'Не удалось завершить сеанс',color:'error'})}}
async function reload(){try{if(await $auth.refresh()&&!user.value?.mustChange)await platform.refresh();else if(!user.value)await navigateTo('/login')}catch{}}
function toggleTheme(){colorMode.preference=colorMode.value==='dark'?'light':'dark'}
const ticketStore=useTicketStore();const employeeStore=useEmployeeStore();const categoryStore=useCategoryStore();const stops:Array<()=>void>=[]
onMounted(()=>{stops.push(ticketStore.$subscribe(m=>console.log('[Pinia/tickets]',m.type)),employeeStore.$subscribe(m=>console.log('[Pinia/employees]',m.type)),categoryStore.$subscribe(m=>console.log('[Pinia/categories]',m.type)))})
onUnmounted(()=>stops.forEach(stop=>stop()))
</script>
<template>
  <div class="sd-layout">
    <aside class="sd-sidebar" :class="{'sd-sidebar-open':mobileOpen}">
      <NuxtLink to="/" class="sd-brand"><span class="sd-logo">SD</span><span>ServiceDesk Lite<small>Рабочее пространство</small></span></NuxtLink>
      <p class="sd-nav-caption">РАБОЧАЯ ОБЛАСТЬ</p><UNavigationMenu :items="links" orientation="vertical" color="info" variant="pill" class="sd-nav" aria-label="Рабочая область"/>
      <template v-if="management.length"><p class="sd-nav-caption">УПРАВЛЕНИЕ</p><UNavigationMenu :items="management" orientation="vertical" color="info" variant="pill" class="sd-nav"/></template><template v-if="settings.length"><p class="sd-nav-caption sd-nav-system">АДМИНИСТРИРОВАНИЕ</p><UNavigationMenu :items="settings" orientation="vertical" color="info" variant="pill" class="sd-nav" aria-label="Система"/></template><p class="sd-nav-caption">ЛИЧНОЕ</p><UNavigationMenu :items="personal" orientation="vertical" color="info" variant="pill" class="sd-nav"/>
      <div class="sd-sidebar-note"><span class="sd-online-dot"/> Серверный режим <small>1.0 RC Server · ServiceDesk Lite</small></div>
    </aside>
    <div class="sd-workspace">
      <header class="sd-header"><div class="sd-actions"><UButton class="sd-mobile-toggle" icon="i-lucide-menu" variant="ghost" color="neutral" aria-label="Открыть меню" @click="mobileOpen=!mobileOpen"/><span>Рабочее пространство</span><span class="sd-breadcrumb">/ {{pageName}}</span></div><div class="sd-actions"><ClientOnly><UButton :icon="colorMode.value==='dark'?'i-lucide-sun':'i-lucide-moon'" color="neutral" variant="ghost" aria-label="Переключить тему" @click="toggleTheme"/></ClientOnly><span v-if="user" class="sd-avatar" :title="user.role">{{user.name.slice(0,2).toUpperCase()}}</span><span class="sd-user">{{user?.name}}</span><UButton v-if="!user?.mustChange" color="neutral" variant="ghost" icon="i-lucide-refresh-cw" aria-label="Обновить данные" @click="reload"/><UButton color="neutral" variant="ghost" icon="i-lucide-log-out" aria-label="Выйти" @click="signOut"/></div></header>
      <UMain class="sd-main"><div v-if="platform.error" class="sd-card p-4 mb-4"><p class="sd-error">{{platform.error}}</p><UButton @click="reload" color="info" variant="outline" class="mt-2">Повторить запрос</UButton></div><slot/></UMain>
      <footer class="sd-footer">ServiceDesk Lite · Серверный прототип · PostgreSQL</footer>
    </div>
  </div>
</template>
