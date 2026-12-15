import { readFileSync } from 'node:fs'
import { randomBytes, scryptSync } from 'node:crypto'
import assert from 'node:assert/strict'
import { addWorkMinutes, validCalendar, defaultCalendar } from '../server/domain/sla.ts'

// Local-only, additive synthetic dataset. No API or schema changes.
const batch = 'defense-v1'
const mark = '[ДЕМО] '
const teamNames = ['Демонстрационная команда', '[ДЕМО] Поддержка рабочих мест', '[ДЕМО] Производственные системы']
const people = [
 [['Алексей Иванов','Специалист поддержки','L2',8],['Мария Петрова','Специалист поддержки','L2',9],['Дмитрий Смирнов','Специалист поддержки','L2',10],['Анна Волкова','Специалист поддержки','L1',11]],
 [['Елена Морозова','Руководитель поддержки','L2',10],['Олег Кузнецов','Диспетчер','L1',10],['София Орлова','Инженер поддержки','L2',8],['Павел Власов','Аналитик качества','L2',7]],
 [['Ирина Белова','Ведущий инженер','L3',7],['Артём Фёдоров','Специалист MES','L2',8],['Виктория Лебедева','Аналитик данных','L2',9],['Роман Никитин','Инженер интеграций','L3',6]]
]
const categories = [
 ['Доступы','Учётные записи, роли, права доступа.',2],['Инциденты','Сбои сервисов и нарушения доступности.',1],['Оборудование','Рабочие станции и периферия.',3],['Программное обеспечение','Установка и настройка ПО.',3],['Сеть и VPN','Сетевые подключения и удалённый доступ.',2],['MES и производство','Сбор производственных данных, сменные отчёты.',1],['Отчётность и данные','BI, выгрузки и сверка показателей.',3],['Консультации','Инструкции и помощь пользователям.',4]
]
const scenarios = [
 [0,'Не удаётся войти в корпоративный портал','После смены пароля портал отклоняет вход; другие приложения доступны.','Проверена учётная запись, выполнена разблокировка по регламенту. Пользователь подтвердил вход.'],
 [0,'Запрос роли для просмотра сменных отчётов','Новому сотруднику нужен доступ только на чтение к отчётам своего участка.','Получено согласование владельца ресурса, назначена минимально необходимая роль.'],
 [1,'Недоступен внутренний сервис заявок','При открытии сервиса появляется ошибка 503 на нескольких рабочих местах.','По журналам установлена причина сбоя; после восстановления сервиса контрольный запрос успешен.'],
 [1,'Не поступают уведомления об инцидентах','Сотрудники не получили уведомления о новых обращениях.','Проверена очередь уведомлений, устранён сбой обработчика; тестовое уведомление получено.'],
 [2,'Сетевой принтер не печатает','Документы остаются в очереди печати на рабочем месте.','Очищена зависшая очередь, проверена связь с принтером; тестовая страница распечатана.'],
 [2,'Не определяется сканер штрихкодов','Устройство не отвечает после подключения к рабочей станции.','Проверены кабель и настройки устройства; контрольное сканирование выполнено.'],
 [3,'Ошибка запуска офисного приложения','Приложение завершает работу при открытии стандартного документа.','Проверены журнал ошибок и профиль приложения, восстановлена штатная конфигурация.'],
 [3,'Настройка корпоративной почты','После замены компьютера требуется восстановить профиль почты.','Настроен профиль по корпоративной инструкции; отправка и получение тестового письма успешны.'],
 [4,'VPN отключается во время работы','Удалённое подключение прерывается при обращении к внутреннему ресурсу.','Проверены журналы клиента и параметры подключения; повторный тест стабилен.'],
 [4,'Не открывается сетевой ресурс','Общий каталог недоступен при работающем интернет-подключении.','Проверены DNS, маршрут и разрешения; доступ восстановлен.'],
 [5,'MES не обновляет данные смены','На панели отсутствуют последние значения производственных показателей.','Сверены источники и очередь обмена, восстановлена загрузка; значения проверены аналитиком.'],
 [5,'Ошибка формирования сменного задания','При сохранении сменного задания отображается сообщение о проверке данных.','Уточнены обязательные параметры, выполнена корректировка по регламенту; задание сохранено.'],
 [6,'Расхождение показателей в отчётах','Значения отчёта BI отличаются от подтверждённой сводки подразделения.','Сверены период, фильтры и источник; исправлено условие выборки, показатели совпадают.'],
 [6,'Не обновляется набор данных BI','Последнее успешное обновление было вчера, новые строки отсутствуют.','Проверены журнал и подключение источника, повторное обновление завершилось успешно.'],
 [7,'Консультация по регистрации инцидента','Пользователю нужна инструкция по заполнению обязательных полей заявки.','Предоставлена инструкция, пользователь самостоятельно зарегистрировал контрольное обращение.'],
 [7,'Уточнение порядка эскалации','Требуется определить ответственную линию поддержки для сложного обращения.','Разъяснены критерии передачи и требования к диагностической информации.']
]
const articles = [
 [0,'Восстановление доступа к учётной записи','1. Уточните логин, систему и текст ошибки.\n2. Проверьте личность заявителя по внутреннему регламенту; не запрашивайте пароль.\n3. Проверьте статус учётной записи и наличие согласования.\n4. Выполните разрешённую процедуру разблокировки или восстановления.\n5. Попросите пользователя подтвердить вход и зафиксируйте решение.'],
 [4,'Диагностика подключения к VPN','1. Уточните время сбоя и текст ошибки клиента.\n2. Проверьте доступность сети и актуальность настроек подключения.\n3. Соберите обезличенный журнал клиента.\n4. При массовом сбое передайте обращение сетевой команде.\n5. После исправления проверьте доступ к разрешённым внутренним ресурсам.'],
 [3,'Настройка корпоративной почты','1. Проверьте наличие действующей учётной записи.\n2. Используйте утверждённые параметры корпоративного почтового клиента.\n3. Проверьте отправку и получение тестового письма.\n4. Зафиксируйте результат. Не сохраняйте пароли в заявке.'],
 [2,'Устранение ошибок сетевого принтера','1. Уточните модель и место установки.\n2. Проверьте состояние устройства и очередь печати.\n3. Проверьте сетевую доступность и утверждённый драйвер.\n4. Напечатайте тестовую страницу.\n5. При аппаратном сбое направьте заявку ответственному специалисту.'],
 [1,'Порядок обработки критических инцидентов','1. Подтвердите масштаб и влияние на бизнес-процесс.\n2. Установите приоритет по действующему регламенту и назначьте ответственную команду.\n3. Зафиксируйте первый ответ и регулярно обновляйте статус.\n4. После восстановления проверьте результат с владельцем сервиса.\n5. Опишите причину и решение в карточке.'],
 [7,'Правила эскалации на вторую линию','1. Укажите симптомы, время и затронутую систему.\n2. Перечислите уже выполненные проверки.\n3. Приложите обезличенные журналы и скриншоты.\n4. Назначьте ответственную команду по регламенту.\n5. Контролируйте SLA до подтверждения передачи.'],
 [5,'Проверка задержки загрузки данных MES','1. Определите участок, показатель и смену.\n2. Сравните время последней загрузки источника и витрины.\n3. Проверьте журнал обмена и наличие инцидентов.\n4. Передайте сведения владельцу интеграции при расхождении.\n5. Подтвердите восстановление загрузки без ручной подмены показателей.'],
 [6,'Сверка производственных показателей','1. Зафиксируйте отчёт, дату и фильтры.\n2. Сопоставьте единицы измерения и часовой пояс.\n3. Проверьте первичный источник и слой агрегации в режиме чтения.\n4. Согласуйте расхождения с владельцем данных.\n5. Внесите результат сверки в заявку.'],
 [0,'Согласование новых прав доступа','1. Определите ресурс и необходимую операцию.\n2. Получите согласование владельца ресурса.\n3. Назначьте минимальные права на необходимый срок.\n4. Проверьте доступ и зафиксируйте согласование.'],
 [7,'Закрытие и переоткрытие обращения','1. Зафиксируйте выполненное решение.\n2. Убедитесь, что заявитель получил результат.\n3. Переведите заявку в закрытое состояние по регламенту.\n4. При повторении проблемы переоткройте обращение и сохраните историю.']
]
const roles = {
 'Руководитель поддержки': ['ticket.read:team','ticket.create:team','ticket.edit:team','ticket.assign:team','ticket.transition:team','ticket.comment:team','employee.read:team','employee.create:team','employee.edit:team','category.read:all','dashboard.read:team','analytics.read:team','analytics.export:team','account.read:team','account.create:team','role.assign:team','knowledge.read:all'],
 'Диспетчер': ['ticket.read:team','ticket.create:team','ticket.edit:team','ticket.assign:team','ticket.comment:team','employee.read:team','category.read:all','dashboard.read:team','knowledge.read:all'],
 'Специалист': ['ticket.read:own','ticket.transition:own','ticket.comment:own','ticket.edit:own','employee.read:own','category.read:all','knowledge.read:all'],
 'Наблюдатель': ['ticket.read:team','dashboard.read:team','category.read:all','knowledge.read:all']
}
const users = [['demo.manager','Руководитель поддержки'],['demo.dispatcher','Диспетчер'],['demo.engineer','Специалист'],['demo.observer','Наблюдатель']]
const statusCounts = {new:4,assigned:10,'in-progress':12,waiting:8,resolved:2,closed:32}
const statuses = Object.entries(statusCounts).flatMap(([s,n])=>Array(n).fill(s))
const levels = ['low','normal','high','critical']
const defaultPolicies = {low:{response_minutes:480,resolution_minutes:2400},normal:{response_minutes:240,resolution_minutes:1440},high:{response_minutes:60,resolution_minutes:480},critical:{response_minutes:15,resolution_minutes:240}}
const plus=(date,ms)=>new Date(date.getTime()+ms), hour=3600000, day=24*hour
const finished=s=>s==='resolved'||s==='closed'
const iso=d=>d.toISOString()
function buildTickets(now, calendar, policies){
 return statuses.map((_,i)=>{
  const status=statuses[(i*19)%68], scenario=scenarios[(i*7+Math.floor(i/16))%scenarios.length], priority=levels[(i+Math.floor(i/4))%4], teamIndex=i%3, employeeIndex=teamIndex===1?(Math.floor(i/3)%3===0?0:2):Math.floor(i/3)%4
  const complete=finished(status)
  const age=complete?8+(i*11)%82:(i%4===0?0:1+(i*7)%29)
  let created=plus(now,-(age*day+(age===0?2:6)*hour))
  if(complete){ // Allow long custom SLA policies without creating future history.
   created=plus(now,-(age*day+6*hour))
  }
  const p=policies[priority]; if(!p||!Number.isInteger(p.response_minutes)||!Number.isInteger(p.resolution_minutes)||p.resolution_minutes<p.response_minutes)throw Error('Некорректная политика SLA: '+priority)
  const responseDue=addWorkMinutes(created,p.response_minutes,calendar), resolutionDue=addWorkMinutes(created,p.resolution_minutes,calendar)
  const cap=plus(now,-60000)
  const bounded=(date,min)=>new Date(Math.max(min.getTime(),Math.min(date.getTime(),cap.getTime())))
  const history=[{at:iso(created),message:'Заявка зарегистрирована · синтетический сценарий защиты'}]
  const event=(at,message)=>history.push({at:iso(at),message})
  let first=null,resolvedAt,closedAt,waitingReason,resolution
  if(status!=='new'){
   const assigned=bounded(plus(created,5*60000),created);event(assigned,'Статус: Новая → Назначена. Определён исполнитель.')
   if(status!=='assigned'){
    const desired=i%5===0?plus(responseDue,2*hour):plus(created,Math.max(10*60000,(responseDue-created)/3));first=bounded(desired,assigned)
    event(first,'Статус: Назначена → В работе. Первый ответ: обращение принято в обработку.')
    if(status==='waiting') {waitingReason=['Ожидается подтверждение заявителя.','Ожидается диагностическая информация.','Ожидается ответ ответственной службы.'][i%3];event(bounded(plus(first,30*60000),first),'Статус: В работе → Ожидание. '+waitingReason)}
    if(complete){const desiredResolution=i%4===0?plus(resolutionDue,6*hour):plus(created,(resolutionDue-created)*0.7);const r=bounded(desiredResolution,first);resolvedAt=iso(r);resolution=scenario[3];event(r,'Статус: В работе → Решена. '+resolution);if(status==='closed'){const c=bounded(plus(r,2*hour),r);closedAt=iso(c);event(c,'Статус: Решена → Закрыта. Результат подтверждён (демо).')}}
   }
  }
  const data={title:`${mark}${scenario[1]} · З-${String(i+1).padStart(3,'0')}`,requester:['Цех обработки металла','Отдел производственного планирования','Служба логистики','Административный отдел','Участок автоматизации'][i%5],description:scenario[2]+' Синтетическая запись для демонстрации.',priority,status,dueDate:iso(resolutionDue).slice(0,10),createdAt:iso(created),updatedAt:history.at(-1).at,resolvedAt,closedAt,waitingReason,resolution,history,demoBatch:batch}
  return {data,teamIndex,employeeIndex:status==='new'?null:employeeIndex,categoryIndex:scenario[0],responseDue,resolutionDue,first}
 })
}
function verify(tickets,now){
 assert.equal(tickets.length,68);assert.equal(new Set(tickets.map(t=>t.data.title)).size,68)
 for(const [status,n] of Object.entries(statusCounts))assert.equal(tickets.filter(t=>t.data.status===status).length,n)
 for(const t of tickets){const d=t.data;assert(t.responseDue<=t.resolutionDue);assert(d.createdAt<=d.updatedAt&&Date.parse(d.updatedAt)<=now.getTime());assert(d.history.every((e,i)=>i===0||e.at>=d.history[i-1].at));assert.equal(t.employeeIndex===null,d.status==='new');if(finished(d.status)){assert(d.resolution&&d.resolvedAt);assert(Date.parse(d.resolvedAt)>=t.first.getTime())}if(d.status==='closed')assert(d.closedAt>=d.resolvedAt);if(d.status==='waiting')assert(d.waitingReason);if(t.first)assert(t.first>=new Date(d.createdAt))}
 assert.equal(new Set(tickets.map(t=>t.data.priority)).size,4);assert.equal(new Set(tickets.map(t=>t.teamIndex)).size,3);assert.equal(new Set(tickets.map(t=>t.categoryIndex)).size,8);assert(tickets.some(t=>t.teamIndex===1&&t.employeeIndex===2&&!finished(t.data.status)));assert(tickets.some(t=>t.teamIndex===1&&t.employeeIndex===0&&!finished(t.data.status)))
}
async function apply(){
 const {default:pg}=await import('pg')
 const env=Object.fromEntries(readFileSync(new URL('../database/.env.local',import.meta.url),'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]))
 const port=Number(env.SD_DB_PORT||55432);if(!Number.isInteger(port)||port<1||port>65535||!env.SD_DB_APP_PASSWORD)throw Error('Проверьте database/.env.local')
 const db=new pg.Client({host:'127.0.0.1',port,database:'servicedesk',user:'sd_app',password:env.SD_DB_APP_PASSWORD,connectionTimeoutMillis:5000})
 let committed=false;const credentials=[]
 await db.connect()
 try{
  await db.query('BEGIN');await db.query('SELECT pg_advisory_xact_lock(827441,3)')
  const q=(sql,args=[])=>db.query(sql,args), one=async(sql,args=[]) => (await q(sql,args)).rows[0]
  if(await one("SELECT 1 FROM sd.audit_events WHERE action='demo.seed.defense' AND entity_id=$1",[batch])){await q('ROLLBACK');console.log('Набор уже добавлен. Данные и пароли не изменены.');return}
  if(await one("SELECT 1 FROM sd.tickets WHERE data->>'demoBatch'=$1",[batch]))throw Error('Обнаружена часть набора. Прервано без изменений.')
  const admin=await one('SELECT a.id FROM sd.accounts a JOIN sd.account_roles ar ON ar.account_id=a.id JOIN sd.roles r ON r.id=ar.role_id WHERE a.active AND r.active AND r.is_system_admin ORDER BY a.created_at LIMIT 1');if(!admin)throw Error('Сначала создайте администратора.')
  const roleIds={};for(const [name,allowed] of Object.entries(roles)){const r=await one('SELECT id FROM sd.roles WHERE name=$1 AND active AND NOT is_system_admin',[name]);if(!r)throw Error('Нет стандартной роли: '+name);const grants=(await q('SELECT action,scope,effect FROM sd.role_permissions WHERE role_id=$1',[r.id])).rows;const actual=grants.map(g=>g.action+':'+g.scope).sort();if(grants.some(g=>g.effect!=='allow')||JSON.stringify(actual)!==JSON.stringify([...allowed].sort()))throw Error('Стандартная роль изменена: '+name+'. Автоматическая выдача отменена.');roleIds[name]=r.id}
  for(const [username] of users)if(await one('SELECT 1 FROM sd.accounts WHERE lower(btrim(username))=lower($1)',[username]))throw Error('Логин уже занят: '+username+'. Ничего не изменено.')
  const calendar=(await one("SELECT value FROM sd.workspace_settings WHERE key='calendar'"))?.value??defaultCalendar;if(!validCalendar(calendar))throw Error('Некорректный рабочий календарь.')
  const policies=Object.fromEntries((await q('SELECT * FROM sd.sla_policies')).rows.map(p=>[p.priority,p]));const now=new Date();const tickets=buildTickets(now,calendar,policies);verify(tickets,now)
  const teamIds=[],employeeIds=[],categoryIds=[];const added={teams:0,employees:0,categories:0,accounts:0,articles:0,tickets:0}
  for(const [i,name] of teamNames.entries()){
   let team=await one('SELECT id,active FROM sd.teams WHERE lower(btrim(name))=lower($1)',[name]);if(!team){team=await one('INSERT INTO sd.teams(name) VALUES($1) RETURNING id,active',[name]);added.teams++}if(!team.active)throw Error('Демо-команда отключена: '+name);teamIds.push(team.id);const ids=[]
   for(const [j,[fullName,position,line,capacity]] of people[i].entries()){
    const name=mark+fullName;const matches=(await q('SELECT id,active,available FROM sd.employees WHERE name=$1 AND team_id=$2',[name,team.id])).rows;if(matches.length>1)throw Error('Неоднозначный профиль: '+name);let e=matches[0];if(!e){e=await one('INSERT INTO sd.employees(name,position,support_line,capacity,team_id,email) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,active,available',[name,position,line,capacity,team.id,`sd-demo-${i+1}-${j+1}@example.invalid`]);added.employees++}if(!e.active||!e.available)throw Error('Демо-профиль недоступен: '+name);ids.push(e.id)
   }employeeIds.push(ids)
  }
  for(const [name,desc,days] of categories){const full=mark+name;let c=await one('SELECT id,enabled FROM sd.categories WHERE lower(btrim(name))=lower($1)',[full]);if(!c){c=await one('INSERT INTO sd.categories(name,description,target_days) VALUES($1,$2,$3) RETURNING id,enabled',[full,desc,days]);added.categories++}if(!c.enabled)throw Error('Демо-категория отключена: '+full);categoryIds.push(c.id)}
  const accountIds=[];for(const [i,[username,role]] of users.entries()){
   const employee=employeeIds[1][i];if(await one('SELECT 1 FROM sd.accounts WHERE employee_id=$1',[employee]))throw Error('Профиль уже связан с аккаунтом: '+people[1][i][0]);const password=randomBytes(24).toString('base64url'),salt=randomBytes(16),ph=`scrypt$${salt.toString('hex')}$${scryptSync(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex')}`
   const a=await one('INSERT INTO sd.accounts(username,password_hash,employee_id,must_change_password) VALUES($1,$2,$3,true) RETURNING id',[username,ph,employee]);await q('INSERT INTO sd.account_teams VALUES($1,$2)',[a.id,teamIds[1]]);await q('INSERT INTO sd.account_roles VALUES($1,$2)',[a.id,roleIds[role]]);accountIds.push(a.id);credentials.push({username,password,role});added.accounts++
  }
  // Explicitly delegate only the standard specialist role to the demo manager.
  await q('INSERT INTO sd.account_delegable_roles VALUES($1,$2)',[accountIds[0],roleIds['Специалист']])
  for(const [i,t] of tickets.entries()){
   // Demo engineer has actual assigned tickets; other teams remain invisible to demo users.
   const e=t.employeeIndex===null?null:employeeIds[t.teamIndex][t.employeeIndex];const requester=t.teamIndex===1?accountIds[1]:admin.id
   const row=await one('INSERT INTO sd.tickets(team_id,requester_account_id,employee_id,category_id,data,response_due_at,resolution_due_at,first_response_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',[teamIds[t.teamIndex],requester,e,categoryIds[t.categoryIndex],JSON.stringify(t.data),t.responseDue,t.resolutionDue,t.first]);added.tickets++
   if(t.teamIndex===1&&t.employeeIndex===2&&!finished(t.data.status))await q('INSERT INTO sd.notifications(account_id,ticket_id,message) VALUES($1,$2,$3)',[accountIds[2],row.id,'Демо: вам назначено обращение'])
   // One small text attachment on an engineer's visible ticket, for demo of downloads.
   if(t.teamIndex===1&&t.employeeIndex===2&&!finished(t.data.status)&&!added.attachment){await q('INSERT INTO sd.ticket_attachments(ticket_id,uploader_id,filename,mime_type,content) VALUES($1,$2,$3,$4,$5)',[row.id,admin.id,'demo-diagnostics.txt','text/plain',Buffer.from('Синтетический журнал диагностики.\nПроверка доступности: OK\nДанные вымышлены, секретов нет.\n')]);added.attachment=1}
  }
  for(const [cat,title,body] of articles){const full=mark+title;if(await one('SELECT 1 FROM sd.knowledge_articles WHERE title=$1',[full]))continue;await q('INSERT INTO sd.knowledge_articles(title,body,category_id,author_id,published) VALUES($1,$2,$3,$4,true)',[full,body,categoryIds[cat],admin.id]);added.articles++}
  const counts=(await q("SELECT data->>'status' AS status,count(*)::int AS n FROM sd.tickets WHERE data->>'demoBatch'=$1 GROUP BY 1",[batch])).rows;for(const [s,n] of Object.entries(statusCounts))assert.equal(counts.find(r=>r.status===s)?.n,n)
  await q("INSERT INTO sd.audit_events(actor_id,action,entity_type,entity_id,detail,outcome) VALUES($1,'demo.seed.defense','workspace',$2,$3,'success')",[admin.id,batch,JSON.stringify({...added,synthetic:true})]);await q('COMMIT');committed=true
  console.log('Демонстрационный набор добавлен:',JSON.stringify(added));console.table(counts);console.log('Временные пароли (не отправляйте в чат и не сохраняйте в Git):');for(const c of credentials)console.log(`${c.username} | ${c.role} | ${c.password}`);console.log('При первом входе смените пароль. Администратор и существующие данные не изменены.')
 }catch(e){if(!committed)await db.query('ROLLBACK').catch(()=>{});throw e}finally{await db.end()}
}
const arg=process.argv[2];if(process.argv.length!==3||!['--check','--apply'].includes(arg)){console.log('Usage: node scripts/seed-defense.mjs --check | --apply');process.exitCode=1}else if(arg==='--check'){
 for(const now of [new Date(),new Date('2026-12-15T12:00:00Z'),new Date('2026-12-13T03:00:00Z')])verify(buildTickets(now,defaultCalendar,defaultPolicies),now)
 console.log('OK: 68 tickets, all six statuses, chronological history, SLA, unique titles, 3 teams, 8 categories. No database changes.');console.table(statusCounts)
}else try{await apply()}catch(e){console.error('Заполнение не завершено:',e.code?`${e.code} (проверьте подключение и схему БД)`:e.message);process.exitCode=1}
