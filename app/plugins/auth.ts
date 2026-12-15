import { apiError } from '../stores/platform'
interface User {id:string;username:string;name:string;role:string;systemAdmin:boolean;mustChange:boolean;actions:string[];teamIds:string[];employeeId?:string}
export default defineNuxtPlugin(()=>{
 const user=useState<User|null>('sd-user',()=>null),error=useState<string>('sd-auth-error',()=>''),p=usePlatformStore()
 async function refresh(){try{user.value=await $fetch<User>('/api/sd/auth/me');error.value='';return true}catch(e){user.value=null;p.clear();const x=e as {statusCode?:number;status?:number};if((x.statusCode||x.status)!==401)error.value=apiError(e);return false}}
 async function login(username:string,password:string){try{await $fetch('/api/sd/auth/login',{method:'POST',headers:{'x-sd-client':'1'},body:{username,password}});return await refresh()}catch(e){error.value=apiError(e);return false}}
 async function logout(){await $fetch('/api/sd/auth/logout',{method:'POST',headers:{'x-sd-client':'1'},body:{}});user.value=null;p.clear()}
 async function changePassword(current:string,password:string){try{await $fetch('/api/sd/auth/password',{method:'POST',headers:{'x-sd-client':'1'},body:{current,password}});return await refresh()}catch(e){error.value=apiError(e);return false}}
 function has(action:string){return !!user.value?.actions.includes(action)}
 function landing(){return has('dashboard.read')?'/':has('ticket.read')?'/tickets':has('employee.read')?'/employees':has('category.read')?'/categories':has('analytics.read')?'/analytics':has('knowledge.read')?'/knowledge':has('account.read')||has('role.read')||has('account.create')?'/administration':'/profile'}
 return {provide:{auth:{user,error,refresh,login,logout,changePassword,has,landing,isAuthenticated:()=>!!user.value}}}
})
