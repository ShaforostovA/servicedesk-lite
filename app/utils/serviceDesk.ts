import { priorities, statusLabels, addEvent, isFinished } from './ticketWorkflow'
import type { Priority, TicketEvent } from './ticketWorkflow'
export type TicketStatus = keyof typeof statusLabels
export interface Ticket {
  id: string; title: string; status: TicketStatus; dueDate: string
  description?: string; priority?: Priority; employeeId?: string; categoryId?: string; history?: TicketEvent[]
  requester?: string; resolution?: string; createdAt?: string; updatedAt?: string; resolvedAt?: string; closedAt?: string; waitingReason?: string
}
export interface TicketFields { teamId?: string; title: string; requester: string; description: string; dueDate: string; priority: Priority; employeeId: string; categoryId: string }
export interface Directory { employees: {id:string;name:string;available:boolean}[]; categories: {id:string;name:string;enabled:boolean}[] }
export type Result = {ok:true} | {ok:false;error:string}
export const ok = (): Result => ({ok:true})
export const fail = (error:string): Result => ({ok:false,error})
export function validateFields(fields: Partial<TicketFields>, directory: Directory, previous?: Ticket): Result {
  if ((fields.title !== undefined && (!fields.title.trim() || fields.title.length > 150)) || (!previous && !fields.title)) return fail('Укажите тему обращения (до 150 символов).')
  if ((!previous && !fields.requester?.trim()) || (fields.requester !== undefined && (fields.requester.length > 120 || (!fields.requester.trim() && !!previous?.requester?.trim())))) return fail('Укажите заявителя (до 120 символов).')
  if ((!previous && !fields.description?.trim()) || (fields.description !== undefined && (fields.description.length > 4000 || (!fields.description.trim() && !!previous?.description?.trim())))) return fail('Укажите описание проблемы (до 4000 символов).')
  if (fields.dueDate && (!/^\d{4}-\d{2}-\d{2}$/.test(fields.dueDate) || Number.isNaN(Date.parse(fields.dueDate)) || new Date(fields.dueDate).toISOString().slice(0,10) !== fields.dueDate)) return fail('Некорректный срок исполнения.')
  if (fields.priority !== undefined && !Object.hasOwn(priorities,fields.priority)) return fail('Некорректный приоритет.')
  if (fields.employeeId && fields.employeeId !== previous?.employeeId && !directory.employees.some(e => e.id === fields.employeeId && e.available)) return fail('Выберите доступного исполнителя.')
  if (fields.categoryId && fields.categoryId !== previous?.categoryId && !directory.categories.some(c => c.id === fields.categoryId && c.enabled)) return fail('Выберите активную категорию.')
  if (previous && ['assigned','in-progress','waiting'].includes(previous.status)) {
    if (!directory.employees.some(e=>e.id === (fields.employeeId ?? previous.employeeId)) || !directory.categories.some(c=>c.id === (fields.categoryId ?? previous.categoryId))) return fail('У заявки в работе должны быть исполнитель и категория.')
  }
  return ok()
}
export function validateTransition(ticket: Ticket, next: TicketStatus, directory: Directory, resolution = ''): Result {
  if (ticket.status === next) return ok()
  const allowed:Record<TicketStatus,TicketStatus[]>={new:['assigned','in-progress'],assigned:['new','in-progress'],'in-progress':['new','waiting','resolved'],waiting:['new','in-progress','resolved'],resolved:['new','closed'],closed:['new']}
  if (!allowed[ticket.status]?.includes(next)) return fail('Недопустимый переход между статусами.')
  if (['assigned','in-progress','resolved','waiting'].includes(next)) {
    const activeRequired=next==='assigned'||next==='in-progress'
    if (!directory.employees.some(e => e.id === ticket.employeeId && (!activeRequired || e.available))) return fail('Сначала назначьте доступного исполнителя.')
    if (!directory.categories.some(c => c.id === ticket.categoryId && (!activeRequired || c.enabled))) return fail('Сначала укажите активную категорию.')
  }
  if (next === 'resolved' && (!resolution.trim() || resolution.length > 4000)) return fail('Укажите выполненное решение (до 4000 символов).')
  if (next === 'waiting' && (!resolution.trim() || resolution.length > 4000)) return fail('Укажите причину ожидания.')
  return ok()
}
export function changeStatus(ticket: Ticket, next: TicketStatus, directory: Directory, resolution = '', now = new Date().toISOString()): Result {
  const result = validateTransition(ticket,next,directory,resolution)
  if (!result.ok || ticket.status === next) return result
  addEvent(ticket, `Статус: ${statusLabels[ticket.status]} → ${statusLabels[next]}`, now)
  if (next === 'resolved') { ticket.resolution = resolution.trim(); ticket.resolvedAt = now; addEvent(ticket, `Решение: ${ticket.resolution}`, now) }
  else if (next==='closed') { ticket.closedAt=now }
  else if (isFinished(ticket.status)) { ticket.resolution = ''; ticket.resolvedAt = undefined; ticket.closedAt=undefined }
  if(next==='waiting'){ticket.waitingReason=resolution.trim();addEvent(ticket,`Причина ожидания: ${ticket.waitingReason}`,now)}else if(ticket.status==='waiting')ticket.waitingReason=undefined
  ticket.status = next; ticket.updatedAt = now
  return ok()
}
export function countByStatus(tickets: readonly Ticket[]) { const result={new:0,assigned:0,'in-progress':0,waiting:0,resolved:0,closed:0};for(const ticket of tickets)if(Object.hasOwn(result,ticket.status))result[ticket.status]++;return result }

export function isReferenced(tickets: readonly Ticket[], key:'employeeId'|'categoryId', id:string) { return tickets.some(t=>t[key]===id) }
export function getNextNumber(tickets: readonly Ticket[], next:number) { return Math.max(1, Number.isFinite(next) ? Math.floor(next) : 1, ...tickets.map(t=>/^SD-\d+$/.test(t.id) ? Number(t.id.slice(3))+1 : 1)) }
export function sortUrgent(tickets: readonly Ticket[]) { const rank:Record<Priority,number>={critical:0,high:1,normal:2,low:3}; return [...tickets].sort((a,b)=>(a.dueDate||'9999-12-31').localeCompare(b.dueDate||'9999-12-31') || rank[a.priority??'normal']-rank[b.priority??'normal'] || a.id.localeCompare(b.id)) }
