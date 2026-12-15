import { defineStore } from 'pinia'
import type { TicketFields,TicketStatus,Result } from '../utils/serviceDesk'
export const useTicketStore=defineStore('tickets',()=>{
 const p=usePlatformStore(),items=computed(()=>p.tickets.filter(t=>!t.archivedAt)),total=computed(()=>items.value.length),newCount=computed(()=>items.value.filter(t=>t.status==='new').length),inProgressCount=computed(()=>items.value.filter(t=>t.status==='in-progress').length),resolvedCount=computed(()=>items.value.filter(t=>['resolved','closed'].includes(t.status)).length)
 function create(fields:TicketFields){return p.mutate('tickets/create',{...fields})}
 function run(id:string,op:string,fields:Record<string,unknown>={}):Promise<Result>{const t=items.value.find(x=>x.id===id);if(!t)return Promise.resolve({ok:false,error:'Заявка не найдена.'});return p.mutate(`tickets/${encodeURIComponent(id)}/${op}`,{...fields,revision:t.revision})}
 function update(id:string,fields:Partial<TicketFields>){return run(id,'edit',{...fields})}
 function transition(id:string,status:TicketStatus,resolution=''){return run(id,'transition',{status,resolution})}
 function comment(id:string,text:string){return run(id,'comment',{text})}
 function remove(id:string){return run(id,'archive')}
 function bulkAssign(ids:string[],employeeId:string){return p.mutate('tickets/bulk',{employeeId,items:ids.map(id=>({id,revision:items.value.find(t=>t.id===id)?.revision}))})}
 return {items,total,newCount,inProgressCount,resolvedCount,create,update,transition,comment,remove,bulkAssign}
})
