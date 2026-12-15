import type { Ticket, Result } from './serviceDesk'
import { fail, ok } from './serviceDesk'
import { isOverdue } from './deadlines'
export const supportLines = ['L1','L2','L3'] as const
export interface EmployeeProfile {
  name:string; available:boolean; position?:string; line?:string; email?:string; phone?:string; capacity?:number
}
export function employeeCapacity(e:EmployeeProfile) { return e.capacity && Number.isInteger(e.capacity) && e.capacity > 0 ? e.capacity : 8 }
export function validateEmployee(e:EmployeeProfile, others:readonly (EmployeeProfile & {id:string})[], id=''):Result {
  if (!e.name.trim() || e.name.trim().length>100) return fail('Укажите ФИО (до 100 символов).')
  if ((e.position??'').length>100 || (e.phone??'').length>40) return fail('Слишком длинные контактные данные или должность.')
  if (e.line && !supportLines.some(l=>l===e.line)) return fail('Выберите линию поддержки.')
  if (e.capacity!==undefined && (!Number.isInteger(e.capacity)||e.capacity<1||e.capacity>100)) return fail('Лимит нагрузки: целое число от 1 до 100.')
  const email=e.email?.trim().toLowerCase()
  if (email && (email.length>150||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email))) return fail('Проверьте адрес электронной почты.')
  if (email && others.some(x=>x.id!==id&&x.email?.trim().toLowerCase()===email)) return fail('Такой адрес уже используется.')
  return ok()
}
export function employeeMetrics(tickets:readonly Ticket[], id:string, today:string) {
  const assigned=tickets.filter(t=>t.employeeId===id)
  const open=assigned.filter(t=>!['resolved','closed'].includes(t.status))
  return {total:assigned.length,open:open.length,newCount:open.filter(t=>t.status==='new').length,inProgress:open.filter(t=>t.status==='in-progress').length,resolved:assigned.length-open.length,overdue:open.filter(t=>isOverdue(t,today)).length,critical:open.filter(t=>t.priority==='critical').length}
}
export function validateCategory(name:string, description:string, targetDays:number, others:readonly {id:string;name:string}[], id=''):Result {
  if (!name.trim()||name.trim().length>100) return fail('Укажите название (до 100 символов).')
  if (description.length>1000) return fail('Описание: до 1000 символов.')
  if (!Number.isInteger(targetDays)||targetDays<1||targetDays>365) return fail('Рекомендуемый срок: от 1 до 365 календарных дней.')
  if (others.some(c=>c.id!==id&&c.name.trim().toLowerCase()===name.trim().toLowerCase())) return fail('Такая категория уже существует.')
  return ok()
}
