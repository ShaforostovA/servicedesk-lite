import { defineEventHandler, getRouterParam, getRequestURL, getMethod, readBody, setHeader, createError, getHeader } from 'h3'
import { tx, bad, record, text, uuid } from '../../lib/db'
import { session, principal, issueSession, revokeSession, sameOrigin, passwordMatches, passwordHash, dummyHash, hash, audit, actionList, guard } from '../../lib/security'
import { snapshot,createTicket,mutateTicket,bulkAssign,employeeWrite,employeeArchive,categoryWrite,categoryDisable,adminData,adminWrite,slaData,slaSave,knowledgeData,knowledgeWrite,knowledgeArchive,demoSeed,exportOperational,importOperational,listAttachments,uploadAttachment,downloadAttachment } from '../../lib/workspace'
import { can } from '../../domain/accessPolicy'
export default defineEventHandler(async event=>{
 setHeader(event,'Cache-Control','no-store');setHeader(event,'X-Content-Type-Options','nosniff')
 const path=(getRouterParam(event,'path')||getRequestURL(event).pathname.replace(/^\/api\/sd\//,'')).split('/').filter(Boolean),method=getMethod(event),write=method==='POST';if(method!=='GET'&&!write)bad('Метод не поддерживается.',405)
 if(write){sameOrigin(event);const len=Number(getHeader(event,'content-length')||0);if(len>2_000_000)bad('Слишком большой запрос.',413);if(!String(getHeader(event,'content-type')||'').startsWith('application/json'))bad('Ожидается JSON.',415)}
 const b=write?record(await readBody(event)):{}
 try{
 if(write&&path.join('/')==='auth/login'){
  const username=text(b.username,100).toLowerCase(),password=typeof b.password==='string'&&b.password.length<=128?b.password:''
  const result=await tx(async db=>{
   // Bound username attempts across sessions. A global cap also limits random usernames.
   const keys=['global',hash(username).toString('hex')];let limited=false
   for(const [i,key] of keys.entries()){const r=(await db.query(`INSERT INTO sd.login_limits(key,attempts,window_start) VALUES($1,1,now()) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN sd.login_limits.window_start<now()-interval '10 minutes' THEN 1 ELSE sd.login_limits.attempts+1 END,window_start=CASE WHEN sd.login_limits.window_start<now()-interval '10 minutes' THEN now() ELSE sd.login_limits.window_start END RETURNING attempts`,[key])).rows[0];if(r!.attempts>(i===0?100:10))limited=true;if(i===0&&limited)break}
   if(limited)return {status:429}
   const row=(await db.query('SELECT id,password_hash,active FROM sd.accounts WHERE lower(username)=$1',[username])).rows[0]
   const match=await passwordMatches(password,row?.password_hash||dummyHash)
   if(!row||!row.active||!match){await audit(db,null,'auth.login','account',null,{},'denied');return {status:401}}
   await revokeSession(db,event);await issueSession(db,event,row.id);await audit(db,row.id,'auth.login','account',row.id);return {status:200}
  },true)
  if(result.status!==200)bad(result.status===429?'Слишком много попыток. Повторите позже.':'Неверный логин или пароль.',result.status)
  return {ok:true}
 }
 if(write&&path.join('/')==='auth/logout'){return tx(async db=>{const a=await session(db,event);await revokeSession(db,event);if(a)await audit(db,a.accountId,'auth.logout','account',a.accountId);return {ok:true}},true)}
 return await tx(async db=>{
  const a=await session(db,event);if(!a)bad('Войдите в систему.',401)
  if(!a)throw createError({statusCode:401})
  const key=path.join('/')
  if(!write&&key==='auth/me')return {id:a.accountId,username:a.username,name:a.name,role:a.roles.join(', ')||'Без роли',systemAdmin:a.systemAdmin,mustChange:a.mustChange,actions:actionList(a),teamIds:a.teamIds,employeeId:a.employeeId}
  if(write&&key==='auth/password'){
   const current=typeof b.current==='string'?b.current:'',next=typeof b.password==='string'?b.password:'',row=(await db.query('SELECT password_hash FROM sd.accounts WHERE id=$1',[a.accountId])).rows[0];if(!await passwordMatches(current,row!.password_hash))bad('Неверный текущий пароль.',403);const ph=await passwordHash(next);await db.query('UPDATE sd.accounts SET password_hash=$2,must_change_password=false,updated_at=now() WHERE id=$1',[a.accountId,ph]);await db.query('UPDATE sd.sessions SET revoked_at=now() WHERE account_id=$1 AND revoked_at IS NULL',[a.accountId]);await issueSession(db,event,a.accountId);await audit(db,a.accountId,'auth.password','account',a.accountId);return {ok:true}
  }
  if(a.mustChange)bad('Сначала смените временный пароль.',403)
  if(!write&&key==='workspace')return snapshot(db,a)
  if(write&&key==='tickets/create')return createTicket(db,a,b)
  if(write&&key==='tickets/bulk')return bulkAssign(db,a,b)
  if(path[0]==='tickets'&&path[2]==='attachments'){const id=text(path[1],64);if(!write&&path.length===3)return listAttachments(db,a,id);if(write&&path.length===3)return uploadAttachment(db,a,id,b);if(!write&&path.length===4){const f=await downloadAttachment(db,a,id,path[3]!);setHeader(event,'Content-Type','application/octet-stream');setHeader(event,'Content-Disposition',`attachment; filename*=UTF-8''${encodeURIComponent(f.filename).replace(/'/g,'%27')}`);return f.content}}
  if(write&&path[0]==='tickets'&&path.length===3)return mutateTicket(db,a,text(path[1],64),path[2]!,b)
  if(write&&key==='employees/save')return employeeWrite(db,a,b)
  if(write&&key==='employees/archive')return employeeArchive(db,a,text(b.id,36))
  if(write&&key==='categories/save')return categoryWrite(db,a,b)
  if(write&&key==='categories/disable')return categoryDisable(db,a,text(b.id,36))
  if(!write&&key==='admin'){if(!a.systemAdmin&&!actionList(a).some(x=>['account.read','account.create','role.assign','role.read'].includes(x)))bad('Недостаточно полномочий.',403);return adminData(db,a)}
  if(write&&path[0]==='admin'&&path.length===2)return adminWrite(db,a,path[1]!,b)
  if(!write&&key==='sla')return slaData(db,a)
  if(write&&key==='sla')return slaSave(db,a,b)
  if(!write&&key==='knowledge')return knowledgeData(db,a)
  if(write&&key==='knowledge')return knowledgeWrite(db,a,b)
  if(write&&key==='knowledge/archive')return knowledgeArchive(db,a,b)
  if(!write&&key==='notifications'){const rows=(await db.query('SELECT id,ticket_id,message,created_at,read_at FROM sd.notifications WHERE account_id=$1 ORDER BY id DESC LIMIT 100',[a.accountId])).rows;const visible=[];for(const r of rows){if(!r.ticket_id){visible.push(r);continue}const t=(await db.query('SELECT team_id,employee_id,requester_account_id FROM sd.tickets WHERE id=$1 AND archived_at IS NULL',[r.ticket_id])).rows[0];if(t&&can(a,'ticket.read',{teamId:t.team_id,assigneeEmployeeId:t.employee_id,requesterAccountId:t.requester_account_id}))visible.push(r)}return visible}
  if(write&&key==='notifications/read'){await db.query('UPDATE sd.notifications SET read_at=now() WHERE account_id=$1 AND read_at IS NULL',[a.accountId]);return {ok:true}}
  if(!write&&key==='audit'){guard(a,'audit.read');return (await db.query('SELECT ev.id,ev.action,ev.entity_type,ev.entity_id,ev.outcome,ev.created_at,ev.detail,a.username FROM sd.audit_events ev LEFT JOIN sd.accounts a ON a.id=ev.actor_id ORDER BY ev.id DESC LIMIT 500')).rows}
  if(write&&key==='demo')return demoSeed(db,a)
  if(!write&&key==='backup')return exportOperational(db,a)
  if(write&&key==='backup/import')return importOperational(db,a,b)
  return bad('Маршрут не найден.',404)
 },write)
 }catch(e:unknown){const err=e as {statusCode?:number;code?:string};if(err.statusCode){if(write&&err.statusCode===403&&!path.join('/').startsWith('auth/'))await tx(async db=>{const a=await session(db,event);if(a)await audit(db,a.accountId,'access.denied','api',path.join('/').slice(0,200),{},'denied')},true).catch(()=>{});throw e;}if(err.code==='23505')bad('Такая запись уже существует.',409);if(err.code==='23503'||err.code==='23514'||err.code==='22P02')bad('Нарушение ограничений данных.');console.error('[ServiceDesk] request failed',err.code||'unknown');throw createError({statusCode:503,statusMessage:'Service unavailable',data:{message:'Сервис временно недоступен. Проверьте подключение к БД и миграции.'}})}
})
