export default defineNuxtRouteMiddleware(async to=>{
 const {$auth}=useNuxtApp(),p=usePlatformStore()
 if(!await $auth.refresh())return navigateTo('/login',{replace:true})
 if($auth.user.value?.mustChange&&to.path!=='/profile')return navigateTo('/profile',{replace:true})
 if(to.path==='/profile')return
 const action=to.path==='/'?'dashboard.read':to.path==='/tickets/new'?'ticket.create':to.path.startsWith('/tickets')||to.path==='/kanban'?'ticket.read':to.path==='/employees'?'employee.read':to.path==='/categories'?'category.read':to.path==='/analytics'?'analytics.read':to.path==='/knowledge'?'knowledge.read':to.path==='/audit'?'audit.read':to.path==='/settings'?'settings.manage':to.path==='/sla'?'settings.manage':null
 if(action&&!$auth.has(action))return navigateTo($auth.landing()===to.path?'/profile':$auth.landing(),{replace:true})
 if(to.path==='/administration'&&!['account.read','account.create','role.read','role.assign','role.manage','settings.manage'].some($auth.has))return navigateTo('/profile')
 try{await p.refresh()}catch{/* UI shows refresh error; API remains authoritative. */}
})
