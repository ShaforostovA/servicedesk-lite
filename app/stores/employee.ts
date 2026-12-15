import { defineStore } from 'pinia'
import { isReferenced, fail } from '../utils/serviceDesk'
import { validateEmployee } from '../utils/teamRules'
import type { EmployeeProfile } from '../utils/teamRules'
export interface Employee extends EmployeeProfile { id:string }
export const useEmployeeStore = defineStore('employees', () => {
  const items = ref<Employee[]>(['Алексей Иванов','Мария Петрова','Дмитрий Смирнов','Анна Волкова','Илья Соколов'].map((name,index)=>({id:`employee-${index+1}`,name,available:true})))
  const activeCount=computed(()=>items.value.filter(e=>e.available).length)
  function create(name:string) { const result=saveProfile('',{name,available:true});return result.ok?result.id:undefined }
  function saveProfile(id:string, profile:EmployeeProfile):({ok:true;id:string}|{ok:false;error:string}) {
    const result=validateEmployee(profile,items.value,id);if(!result.ok)return result
    const data={...profile,name:profile.name.trim(),position:profile.position?.trim(),email:profile.email?.trim(),phone:profile.phone?.trim()}
    if(id){const e=items.value.find(x=>x.id===id);if(!e)return {ok:false,error:'Сотрудник не найден.'};Object.assign(e,data);return {ok:true,id}}
    const newId=crypto.randomUUID();items.value.push({...data,id:newId});return {ok:true,id:newId}
  }
  function update(id:string,changes:Partial<EmployeeProfile>){const e=items.value.find(x=>x.id===id);return e?saveProfile(id,{...e,...changes}):fail('Сотрудник не найден.')}
  function remove(id:string):boolean{if(isReferenced(useTicketStore().items,'employeeId',id))return false;const i=items.value.findIndex(e=>e.id===id);if(i<0)return false;items.value.splice(i,1);return true}
  return {items,activeCount,create,saveProfile,update,remove}
},{persist:{storage:piniaPluginPersistedstate.localStorage()}})
