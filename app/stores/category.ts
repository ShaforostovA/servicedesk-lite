import { defineStore } from 'pinia'
import { isReferenced, fail } from '../utils/serviceDesk'
import { validateCategory } from '../utils/teamRules'
export interface Category {id:string;name:string;enabled:boolean;description?:string;targetDays?:number}
export const useCategoryStore=defineStore('categories',()=>{
  const items=ref<Category[]>(['Доступы','Инциденты','Оборудование','Программное обеспечение','Консультации'].map((name,index)=>({id:`category-${index+1}`,name,enabled:true})))
  const activeCount=computed(()=>items.value.filter(c=>c.enabled).length)
  function saveCategory(id:string,fields:Omit<Category,'id'>):({ok:true;id:string}|{ok:false;error:string}){
    const r=validateCategory(fields.name,fields.description??'',fields.targetDays??3,items.value,id);if(!r.ok)return r
    const data={...fields,name:fields.name.trim(),description:fields.description?.trim()}
    if(id){const c=items.value.find(x=>x.id===id);if(!c)return {ok:false,error:'Категория не найдена.'};Object.assign(c,data);return {ok:true,id}}
    const newId=crypto.randomUUID();items.value.push({...data,id:newId});return {ok:true,id:newId}
  }
  function create(name:string){const r=saveCategory('',{name,enabled:true});return r.ok?r.id:undefined}
  function update(id:string,changes:Partial<Omit<Category,'id'>>){const c=items.value.find(x=>x.id===id);return c?saveCategory(id,{...c,...changes}):fail('Категория не найдена.')}
  function remove(id:string):boolean{if(isReferenced(useTicketStore().items,'categoryId',id))return false;const i=items.value.findIndex(c=>c.id===id);if(i<0)return false;items.value.splice(i,1);return true}
  return {items,activeCount,create,saveCategory,update,remove}
},{persist:{storage:piniaPluginPersistedstate.localStorage()}})
