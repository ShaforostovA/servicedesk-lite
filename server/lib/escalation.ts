import { tx } from './db'
import { principal } from './security'
import { can } from '../domain/accessPolicy'
export async function scanSla(){return tx(async db=>{
 const tickets=(await db.query(`SELECT id,team_id,employee_id,requester_account_id,first_response_at,response_due_at,resolution_due_at FROM sd.tickets WHERE archived_at IS NULL AND data->>'status' NOT IN ('resolved','closed') AND ((first_response_at IS NULL AND response_due_at<now()) OR resolution_due_at<now())`)).rows
 if(!tickets.length)return 0
 const accounts=(await db.query('SELECT id FROM sd.accounts WHERE active')).rows
 // A transaction owns one pg client; do not overlap queries on that client.
 const actors: NonNullable<Awaited<ReturnType<typeof principal>>>[]=[]
 for(const account of accounts){const actor=await principal(db,account.id);if(actor)actors.push(actor)}
 let count=0
 for(const t of tickets){const resource={teamId:t.team_id,assigneeEmployeeId:t.employee_id,requesterAccountId:t.requester_account_id};const recipients=actors.filter(a=>a&&!a.mustChange&&can(a,'ticket.read',resource)&&(a.employeeId===t.employee_id||can(a,'ticket.assign',resource)))
  const kinds=[];if(!t.first_response_at&&new Date(t.response_due_at)<new Date())kinds.push(['sla-response','Нарушен SLA первого ответа']);if(new Date(t.resolution_due_at)<new Date())kinds.push(['sla-resolution','Нарушен SLA решения']);for(const a of recipients)for(const [kind,message] of kinds){const r=await db.query('INSERT INTO sd.notifications(account_id,ticket_id,kind,message) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[a!.accountId,t.id,kind,message]);count+=r.rowCount||0}
 }
 return count
},true)}
