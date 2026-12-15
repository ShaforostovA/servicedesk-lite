import { localDate, isOverdue } from '../utils/deadlines'
import { employeeCapacity } from '../utils/teamRules'
import { sortUrgent, countByStatus } from '../utils/serviceDesk'
export function useTicketStatistics() {
  const store=useTicketStore(); const employees=useEmployeeStore(); const categories=useCategoryStore()
  const platform=usePlatformStore();const mounted=ref(false);const ready=computed(()=>platform.ready&&mounted.value); const today=ref(''); let timer:ReturnType<typeof setInterval>|undefined
  onMounted(()=>{today.value=localDate();mounted.value=true;timer=setInterval(()=>{today.value=localDate()},60_000)})
  onUnmounted(()=>{if(timer!==undefined)clearInterval(timer)})
  const openTickets=computed(()=>store.items.filter(t=>!['resolved','closed'].includes(t.status)))
  const overdue=computed(()=>store.items.filter(t=>isOverdue(t,today.value)).length)
  const openCount=computed(()=>openTickets.value.length)
  const urgentTickets=computed(()=>sortUrgent(openTickets.value).slice(0,6))
  const statusCounts=computed(()=>countByStatus(store.items))
  const load=computed(()=>employees.items.map(e=>({id:e.id,name:e.name,available:e.available,capacity:employeeCapacity(e),count:openTickets.value.filter(t=>t.employeeId===e.id).length})).sort((a,b)=>b.count-a.count))
  const unassigned=computed(()=>openTickets.value.filter(t=>!employees.items.some(e=>e.id===t.employeeId)).length)
  const categoryCounts=computed(()=>[...categories.items.map(c=>({name:c.name,count:store.items.filter(t=>t.categoryId===c.id).length})),{name:'Без категории',count:store.items.filter(t=>!categories.items.some(c=>c.id===t.categoryId)).length}].sort((a,b)=>b.count-a.count))
  const items=computed(()=>[{title:'Всего заявок',tone:'total',count:store.total},{title:'Новые',tone:'new',count:store.newCount},{title:'В работе',tone:'progress',count:store.inProgressCount},{title:'Решённые',tone:'resolved',count:store.resolvedCount},{title:'Просроченные',tone:'overdue',count:overdue.value}])
  return {ready,today,overdue,openCount,openTickets,urgentTickets,statusCounts,load,unassigned,categoryCounts,items}
}
