import { defineStore } from 'pinia'
export interface Category {id:string;name:string;enabled:boolean;description?:string;targetDays?:number}
export const useCategoryStore=defineStore('categories',()=>{
 const p=usePlatformStore(),items=computed(()=>p.categories),activeCount=computed(()=>items.value.filter(c=>c.enabled).length)
 function saveCategory(id:string,fields:Omit<Category,'id'>){return p.mutate('categories/save',{...fields,id})}
 function create(name:string){return saveCategory('',{name,enabled:true})}
 function update(id:string,changes:Partial<Omit<Category,'id'>>){const c=items.value.find(x=>x.id===id);return c?saveCategory(id,{...c,...changes}):Promise.resolve({ok:false as const,error:'Категория не найдена.'})}
 async function remove(id:string){return (await p.mutate('categories/disable',{id})).ok}
 return {items,activeCount,create,saveCategory,update,remove}
})
