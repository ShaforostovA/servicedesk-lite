// Run ONLY against a disposable, freshly bootstrapped database. Creates records and changes the administrator password.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
if(process.env.SD_TEST_CONFIRM!=='YES'||!process.env.SD_TEST_ADMIN_PASSWORD)throw new Error('Disposable database only. Set SD_TEST_CONFIRM=YES and SD_TEST_ADMIN_PASSWORD.')
const base=process.env.SD_TEST_URL||'http://127.0.0.1:3000';const suffix=randomBytes(5).toString('hex');const secret=()=>randomBytes(24).toString('base64url')
function client(){let cookie='';return async (path,{body,status=200,csrf=true,raw=false}={})=>{const r=await fetch(`${base}/api/sd/${path}`,{method:body===undefined?'GET':'POST',headers:{...(cookie?{cookie}:{}),...(body===undefined?{}:{'content-type':'application/json',...(csrf?{'x-sd-client':'1'}:{})})},...(body===undefined?{}:{body:JSON.stringify(body)})});for(const header of r.headers.getSetCookie()){const m=/^sd_session_v2=([^;]*)/.exec(header);if(m)cookie=m[1]?`sd_session_v2=${m[1]}`:''}assert.equal(r.status,status,`${path}: expected ${status}, received ${r.status}`);return raw?Buffer.from(await r.arrayBuffer()):r.json()}}
const admin=client(),anon=client(),agent=client();const post=(c,path,body,status=200)=>c(path,{body,status})
await anon('workspace',{status:401});await anon('auth/login',{body:{username:'admin',password:'invalid'},csrf:false,status:403});console.log('PASS unauthenticated access / CSRF')
await post(admin,'auth/login',{username:'admin',password:process.env.SD_TEST_ADMIN_PASSWORD});let me=await admin('auth/me');assert.equal(me.systemAdmin,true);if(me.mustChange){await admin('workspace',{status:403});await post(admin,'auth/password',{current:process.env.SD_TEST_ADMIN_PASSWORD,password:secret()})}
const team=(await post(admin,'admin/team',{name:`HTTP test ${suffix}`})).id;const other=(await post(admin,'admin/team',{name:`Other test ${suffix}`})).id
const e=(await post(admin,'employees/save',{name:`Test Agent ${suffix}`,teamId:team,position:'Specialist',line:'L2',email:'',phone:'',capacity:8,available:true})).id
const c=(await post(admin,'categories/save',{name:`HTTP category ${suffix}`,enabled:true,description:'Test',targetDays:3})).id
const role=(await post(admin,'admin/role',{name:`HTTP role ${suffix}`,description:'Own access',grants:['ticket.read','ticket.transition','ticket.comment'].map(action=>({action,scope:'own',effect:'allow'}))})).id
const password=secret(),username=`test-${suffix}`;const account=(await post(admin,'admin/account',{username,password,employeeId:e,teamIds:[team]})).id
await post(admin,'admin/assign',{accountId:account,roleId:role});await post(agent,'auth/login',{username,password});await agent('workspace',{status:403});await post(agent,'auth/password',{current:password,password:secret()});console.log('PASS account, role and mandatory password change')
const fields={title:'HTTP integration test',requester:'Test',description:'Integration test ticket',priority:'normal',dueDate:'',categoryId:c}
const ticket=(await post(admin,'tickets/create',{...fields,teamId:team,employeeId:e})).id
const foreign=(await post(admin,'tickets/create',{...fields,teamId:other,employeeId:''})).id
let s=await agent('workspace');assert(s.tickets.some(t=>t.id===ticket));assert(!s.tickets.some(t=>t.id===foreign));await post(agent,`tickets/${foreign}/comment`,{text:'Denied',revision:1},403);await post(agent,'admin/assign',{accountId:account,roleId:role},403);console.log('PASS object scope and self escalation protection')
const revision=async()=>((await agent('workspace')).tickets.find(t=>t.id===ticket)).revision
await post(agent,`tickets/${ticket}/transition`,{status:'resolved',resolution:'Invalid transition',revision:await revision()},400)
await post(agent,`tickets/${ticket}/transition`,{status:'in-progress',revision:await revision()});await post(agent,`tickets/${ticket}/comment`,{text:'Stale update',revision:1},409)
await post(agent,`tickets/${ticket}/transition`,{status:'waiting',resolution:'Waiting for test',revision:await revision()});await post(agent,`tickets/${ticket}/transition`,{status:'resolved',resolution:'Fixed',revision:await revision()});await post(agent,`tickets/${ticket}/transition`,{status:'closed',revision:await revision()});console.log('PASS workflow and optimistic locking')
const articleDenied=(await post(admin,'knowledge',{title:`Denied archive ${suffix}`,body:'Test',category_id:c,published:true})).id;await post(agent,'knowledge/archive',{id:articleDenied},403);
const attachment=Buffer.from('test attachment');const f=(await post(agent,`tickets/${ticket}/attachments`,{filename:'test.txt',mime:'text/plain',content:attachment.toString('base64')})).id
assert.deepEqual(await agent(`tickets/${ticket}/attachments/${f}`,{raw:true}),attachment);await post(admin,'admin/disable',{accountId:account,active:false});await agent('workspace',{status:401});assert((await admin('audit')).some(r=>r.action==='ticket.transition'));console.log('PASS attachments, audit and session revocation')
const article=(await post(admin,'knowledge',{title:`Archive test ${suffix}`,body:'Test body',category_id:c,published:true})).id
assert((await admin('knowledge')).some(x=>x.id===article))
await post(anon,'knowledge/archive',{id:article},401)
await post(admin,'knowledge/archive',{id:article})
assert(!(await admin('knowledge')).some(x=>x.id===article))
await post(admin,'knowledge/archive',{id:article},404)
await post(admin,'knowledge',{id:article,title:'No restore',body:'Test',category_id:c,published:true},404)
assert((await admin('audit')).some(x=>x.action==='knowledge.archive'&&x.entity_id===article))
console.log('PASS knowledge archive, hidden record and audit')
console.log('HTTP integration scenario passed.')
