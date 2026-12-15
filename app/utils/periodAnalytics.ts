import type { Ticket } from './serviceDesk'
import { countByStatus } from './serviceDesk'
import { localDate, isOverdue } from './deadlines'
export interface DateRange { from:string; to:string }
export function timestampDay(value?:string):string { if(!value)return '';const time=new Date(value);return Number.isFinite(time.getTime())?localDate(time):'' }
export function dateRangeValid(range:DateRange){return (!range.from||!range.to||range.from<=range.to)&&[range.from,range.to].every(d=>!d||(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d))}
export function inDateRange(value:string|undefined, range:DateRange){if(!dateRangeValid(range))return false;if(!range.from&&!range.to)return true;const d=timestampDay(value);return !!d&&(!range.from||d>=range.from)&&(!range.to||d<=range.to)}
export function selectCohort(tickets:readonly Ticket[],range:DateRange){return tickets.filter(t=>inDateRange(t.createdAt,range))}
export function periodMetrics(tickets:readonly Ticket[],range:DateRange,today:string){
  const cohort=selectCohort(tickets,range);const resolved=tickets.filter(t=>['resolved','closed'].includes(t.status)&&!!timestampDay(t.resolvedAt)&&inDateRange(t.resolvedAt,range));
  const durations=resolved.filter(t=>!!timestampDay(t.createdAt)&&Date.parse(t.resolvedAt!)>=Date.parse(t.createdAt!)).map(t=>(Date.parse(t.resolvedAt!)-Date.parse(t.createdAt!))/3600000)
  const withDeadline=resolved.filter(t=>!!t.dueDate)
  const onTime=withDeadline.filter(t=>timestampDay(t.resolvedAt)<=t.dueDate).length
  const open=cohort.filter(t=>!['resolved','closed'].includes(t.status))
  return {cohort,created:cohort.filter(t=>!!timestampDay(t.createdAt)).length,resolvedInPeriod:resolved.length,statusCounts:countByStatus(cohort),open:open.length,overdue:open.filter(t=>isOverdue(t,today)).length,meanHours:durations.length?durations.reduce((a,b)=>a+b,0)/durations.length:null,durationCount:durations.length,onTime,deadlineCount:withDeadline.length,unknownCreated:tickets.filter(t=>!timestampDay(t.createdAt)).length,unknownResolved:tickets.filter(t=>['resolved','closed'].includes(t.status)&&!timestampDay(t.resolvedAt)).length}
}
// Calendar buckets: days for short ranges, months for long ranges. No fabricated dates for legacy tickets.
export function periodTrend(tickets:readonly Ticket[],range:DateRange,today:string){
  if(!dateRangeValid(range))return []
  const dates=tickets.flatMap(t=>[timestampDay(t.createdAt),['resolved','closed'].includes(t.status)?timestampDay(t.resolvedAt):'']).filter(Boolean).sort()
  const start=range.from||dates[0]||today;const end=range.to||[today,dates[dates.length-1]||today].sort().at(-1)||today
  if(!start||!end||start>end)return []
  const span=(Date.parse(end)-Date.parse(start))/86400000;const mode=span<=45?'day':span<=730?'month':'year';const key=(d:string)=>d.slice(0,mode==='day'?10:mode==='month'?7:4)
  const buckets=new Map<string,{key:string;created:number;resolved:number}>()
  const cursor=new Date(start+'T00:00:00Z');if(mode!=='day')cursor.setUTCDate(1);if(mode==='year')cursor.setUTCMonth(0)
  while(cursor.toISOString().slice(0,10)<=end&&buckets.size<500){const k=key(cursor.toISOString());buckets.set(k,{key:k,created:0,resolved:0});if(mode==='day')cursor.setUTCDate(cursor.getUTCDate()+1);else if(mode==='month')cursor.setUTCMonth(cursor.getUTCMonth()+1);else cursor.setUTCFullYear(cursor.getUTCFullYear()+1)}
  for(const t of tickets){const a=timestampDay(t.createdAt);const b=['resolved','closed'].includes(t.status)?timestampDay(t.resolvedAt):'';if(a&&a>=start&&a<=end){const row=buckets.get(key(a));if(row)row.created++}if(b&&b>=start&&b<=end){const row=buckets.get(key(b));if(row)row.resolved++}}
  return [...buckets.values()]
}
