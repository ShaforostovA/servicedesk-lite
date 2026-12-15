import { defineStore } from 'pinia'
import type { Ticket } from '../utils/serviceDesk'
import type { EmployeeProfile } from '../utils/teamRules'
export interface TeamRecord {id:string;name:string;active:boolean}
export interface WorkspaceTicket extends Ticket {teamId:string;revision:number;responseDueAt:string;resolutionDueAt:string;firstResponseAt?:string;archivedAt?:string}
export interface WorkspaceEmployee extends EmployeeProfile {id:string;teamId:string;active:boolean}
export interface WorkspaceCategory {id:string;name:string;enabled:boolean;description?:string;targetDays?:number}
interface Snapshot {tickets:WorkspaceTicket[];employees:WorkspaceEmployee[];categories:WorkspaceCategory[];teams:TeamRecord[];dashboardIds:string[];analyticsIds:string[];actions:string[]}
export function apiError(e:unknown):string {const x=e as {data?:{data?:{message?:string};message?:string};message?:string};return x?.data?.data?.message||x?.data?.message||'Ошибка запроса. Проверьте подключение и полномочия.'}
export const usePlatformStore=defineStore('platform',()=>{
 const tickets=ref<WorkspaceTicket[]>([]),employees=ref<WorkspaceEmployee[]>([]),categories=ref<WorkspaceCategory[]>([]),teams=ref<TeamRecord[]>([]),dashboardIds=ref<string[]>([]),analyticsIds=ref<string[]>([]),actions=ref<string[]>([]),ready=ref(false),error=ref('');let epoch=0
 function clear(){epoch++;tickets.value=[];employees.value=[];categories.value=[];teams.value=[];dashboardIds.value=[];analyticsIds.value=[];actions.value=[];ready.value=false;error.value=''}
 async function refresh(){const request=++epoch;try{const data=await $fetch<Snapshot>('/api/sd/workspace');if(request!==epoch)return;tickets.value=data.tickets;employees.value=data.employees;categories.value=data.categories;teams.value=data.teams;dashboardIds.value=data.dashboardIds;analyticsIds.value=data.analyticsIds;actions.value=data.actions;ready.value=true;error.value=''}catch(e){if(request===epoch){clear();error.value=apiError(e)}throw e}}
 async function mutate(path:string,body:Record<string,unknown>):Promise<{ok:true;id?:string;count?:number}|{ok:false;error:string}>{try{const r=await $fetch<{ok:true;id?:string;count?:number}>(`/api/sd/${path}`,{method:'POST',headers:{'x-sd-client':'1'},body});try{await refresh()}catch{/* Mutation succeeded; UI shows refresh error. */}return r}catch(e){try{await refresh()}catch{}return {ok:false,error:apiError(e)}}}
 return {tickets,employees,categories,teams,dashboardIds,analyticsIds,actions,ready,error,clear,refresh,mutate}
})
