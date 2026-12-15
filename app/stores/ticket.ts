import { defineStore } from 'pinia'
import { addEvent } from '../utils/ticketWorkflow'
import { changeStatus, validateFields, getNextNumber, ok, fail } from '../utils/serviceDesk'
import type { Ticket, TicketFields, TicketStatus, Result } from '../utils/serviceDesk'
export const useTicketStore = defineStore('tickets', () => {
  const items = ref<Ticket[]>([
    { id: 'SD-001', title: 'Ошибка доступа', status: 'new', dueDate: '2025-01-01' },
    { id: 'SD-002', title: 'Настройка VPN', status: 'new', dueDate: '' },
    { id: 'SD-003', title: 'Сбой отчёта', status: 'resolved', dueDate: '' },
    { id: 'SD-004', title: 'Ошибка входа', status: 'new', dueDate: '' },
    { id: 'SD-005', title: 'Настройка ПО', status: 'new', dueDate: '' },
  ])
  const nextNumber = ref(6)
  const total = computed(() => items.value.length)
  const newCount = computed(() => items.value.filter(t=>t.status==='new').length)
  const inProgressCount = computed(() => items.value.filter(t=>t.status==='in-progress').length)
  const resolvedCount = computed(() => items.value.filter(t=>t.status==='resolved').length)
  function directory() { return {employees:useEmployeeStore().items,categories:useCategoryStore().items} }
  function create(fields: TicketFields): Result & {id?:string} {
    const result = validateFields(fields,directory()); if (!result.ok) return result
    const number = getNextNumber(items.value,nextNumber.value); nextNumber.value = number+1
    const id = `SD-${String(number).padStart(3,'0')}`; const now = new Date().toISOString()
    const ticket: Ticket = { ...fields, title:fields.title.trim(), requester:fields.requester.trim(), description:fields.description.trim(), id, status:'new',createdAt:now,updatedAt:now }
    addEvent(ticket,'Заявка зарегистрирована'); items.value.push(ticket); return {ok:true,id}
  }
  function update(id:string, fields:Partial<TicketFields>): Result {
    const ticket=items.value.find(t=>t.id===id); if (!ticket) return fail('Заявка не найдена.')
    if (ticket.status==='resolved') return fail('Для редактирования переоткройте заявку.')
    const result=validateFields(fields,directory(),ticket); if (!result.ok) return result
    const keys: (keyof TicketFields)[]=['title','requester','description','dueDate','priority','employeeId','categoryId']
    const labels:Record<keyof TicketFields,string>={title:'тема',requester:'заявитель',description:'описание',dueDate:'срок',priority:'приоритет',employeeId:'исполнитель',categoryId:'категория'}
    const changed:string[]=[]
    for (const key of keys) { const val=fields[key]; if (val!==undefined && val.trim()!==(ticket[key]??'')) { Object.assign(ticket,{[key]:val.trim()}); changed.push(labels[key]) } }
    if (changed.length) { ticket.updatedAt=new Date().toISOString(); addEvent(ticket,`Изменены поля: ${changed.join(', ')}`) }
    return ok()
  }
  function transition(id:string,next:TicketStatus,resolution=''): Result { const ticket=items.value.find(t=>t.id===id); return ticket ? changeStatus(ticket,next,directory(),resolution) : fail('Заявка не найдена.') }
  function comment(id:string,text:string): Result { const ticket=items.value.find(t=>t.id===id); if (!ticket || !text.trim() || text.length>2000) return fail('Введите комментарий до 2000 символов.'); addEvent(ticket,`Комментарий: ${text.trim()}`); ticket.updatedAt=new Date().toISOString(); return ok() }
  function remove(id:string): Result { const i=items.value.findIndex(t=>t.id===id); if(i<0) return fail('Заявка не найдена.'); items.value.splice(i,1); return ok() }
  return {items,nextNumber,total,newCount,inProgressCount,resolvedCount,create,update,transition,comment,remove}
}, {persist:{storage:piniaPluginPersistedstate.localStorage()}})
