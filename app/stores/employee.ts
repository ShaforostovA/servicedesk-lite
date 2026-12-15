import { defineStore } from 'pinia'
import type { EmployeeProfile } from '../utils/teamRules'
export interface Employee extends EmployeeProfile {id:string;teamId:string;active:boolean}
export const useEmployeeStore=defineStore('employees',()=>{
 const p=usePlatformStore(),items=computed(()=>p.employees.filter(e=>e.active)),activeCount=computed(()=>items.value.filter(e=>e.available).length)
 function saveProfile(id:string,profile:EmployeeProfile&{teamId?:string}){return p.mutate('employees/save',{...profile,id,teamId:profile.teamId||items.value.find(e=>e.id===id)?.teamId||p.teams[0]?.id})}
 function create(name:string){return saveProfile('',{name,available:true})}
 function update(id:string,changes:Partial<EmployeeProfile>){const e=items.value.find(x=>x.id===id);return e?saveProfile(id,{...e,...changes}):Promise.resolve({ok:false as const,error:'Сотрудник не найден.'})}
 async function remove(id:string){return (await p.mutate('employees/archive',{id})).ok}
 return {items,activeCount,create,saveProfile,update,remove}
})
