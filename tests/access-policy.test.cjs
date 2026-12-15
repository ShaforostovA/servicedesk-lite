const test=require('node:test');const assert=require('node:assert/strict')
const {can,canAssignRole,canManageAccount,canRemoveAdminMembership,validGrant}=require(process.env.SD_ACCESS_COMPILED)
const allow=(action,scope)=>({action,scope,effect:'allow'})
const deny=(action,scope)=>({action,scope,effect:'deny'})
const actor=(grants=[],extra={})=>({accountId:'u1',employeeId:'e1',active:true,systemAdmin:false,teamIds:['t1'],grants,delegableRoleIds:['agent'],...extra})
const target=(extra={})=>({id:'u2',active:true,systemAdmin:false,teamIds:['t1'],...extra})
const role=(grants=[],extra={})=>({id:'agent',protected:false,grants,...extra})
const manager=()=>actor([allow('role.assign','team'),allow('ticket.read','team'),allow('ticket.transition','team')])
const cases=[
 ['default deny',()=>assert.equal(can(actor(),'ticket.read'),false)],
 ['unknown action rejected for admin',()=>assert.equal(can(actor([],{systemAdmin:true}),'ticket.unknown'),false)],
 ['disabled account rejected',()=>assert.equal(can(actor([allow('ticket.read','all')],{active:false}),'ticket.read'),false)],
 ['disabled admin rejected',()=>assert.equal(can(actor([],{systemAdmin:true,active:false}),'role.manage'),false)],
 ['admin may manage role',()=>assert.equal(can(actor([],{systemAdmin:true}),'role.manage'),true)],
 ['own assigned ticket read',()=>assert.equal(can(actor([allow('ticket.read','own')]),'ticket.read',{teamId:'t1',assigneeEmployeeId:'e1'}),true)],
 ['own requester read',()=>assert.equal(can(actor([allow('ticket.read','own')]),'ticket.read',{teamId:'t1',requesterAccountId:'u1'}),true)],
 ['own requester cannot transition',()=>assert.equal(can(actor([allow('ticket.transition','own')]),'ticket.transition',{teamId:'t1',requesterAccountId:'u1'}),false)],
 ['own requester can comment',()=>assert.equal(can(actor([allow('ticket.comment','own')]),'ticket.comment',{teamId:'t1',requesterAccountId:'u1'}),true)],
 ['own employee read',()=>assert.equal(can(actor([allow('employee.read','own')]),'employee.read',{teamId:'t1',employeeId:'e1'}),true)],
 ['team scope allowed',()=>assert.equal(can(actor([allow('ticket.read','team')]),'ticket.read',{teamId:'t1'}),true)],
 ['own grant cannot escape team',()=>assert.equal(can(actor([allow('ticket.read','own')]),'ticket.read',{teamId:'t2',assigneeEmployeeId:'e1'}),false)],
 ['cross-team forbidden',()=>assert.equal(can(actor([allow('ticket.read','team')]),'ticket.read',{teamId:'t2'}),false)],
 ['missing resource cannot match team',()=>assert.equal(can(actor([allow('ticket.read','team')]),'ticket.read'),false)],
 ['deny beats broad allow',()=>assert.equal(can(actor([allow('ticket.read','all'),deny('ticket.read','team')]),'ticket.read',{teamId:'t1'}),false)],
 ['deny only matching scope',()=>assert.equal(can(actor([allow('ticket.read','all'),deny('ticket.read','team')]),'ticket.read',{teamId:'t2'}),true)],
 ['invalid grant scope rejected',()=>assert.equal(validGrant(allow('category.manage','team')),false)],
 ['invalid grant cannot authorize',()=>assert.equal(can(actor([allow('category.manage','team')]),'category.manage',{teamId:'t1'}),false)],
 ['security admin action cannot be granted to custom role',()=>assert.equal(can(actor([allow('role.manage','all')]),'role.manage'),false)],
 ['approved bounded role may be assigned',()=>assert.equal(canAssignRole(manager(),target(),role([allow('ticket.read','own'),allow('ticket.transition','own')])),true)],
 ['cannot self-assign',()=>assert.equal(canAssignRole(manager(),target({id:'u1'}),role([allow('ticket.read','own')])),false)],
 ['cannot assign role to admin',()=>assert.equal(canAssignRole(manager(),target({systemAdmin:true}),role()),false)],
 ['cannot assign protected role',()=>assert.equal(canAssignRole(manager(),target(),role([],{protected:true})),false)],
 ['admin generic assignment cannot assign protected role',()=>assert.equal(canAssignRole(actor([],{systemAdmin:true}),target(),role([],{protected:true})),false)],
 ['cannot assign unapproved role',()=>assert.equal(canAssignRole(manager(),target(),role([],{id:'other'})),false)],
 ['cannot assign global access',()=>assert.equal(canAssignRole(manager(),target(),role([allow('ticket.read','all')])),false)],
 ['cannot assign security delegation recursively',()=>assert.equal(canAssignRole(manager(),target(),role([allow('role.assign','team')])),false)],
 ['cannot delegate action absent from actor',()=>assert.equal(canAssignRole(manager(),target(),role([allow('ticket.edit','team')])),false)],
 ['cannot delegate only own grant',()=>assert.equal(canAssignRole(actor([allow('role.assign','team'),allow('ticket.read','own')]),target(),role([allow('ticket.read','own')])),false)],
 ['cannot delegate with conflicting deny',()=>assert.equal(canAssignRole(actor([allow('role.assign','team'),allow('ticket.read','team'),deny('ticket.read','own')]),target(),role([allow('ticket.read','own')])),false)],
 ['all target teams must be in scope',()=>assert.equal(canAssignRole(manager(),target({teamIds:['t1','t2']}),role([allow('ticket.read','own')])),false)],
 ['no team cannot be delegated',()=>assert.equal(canAssignRole(manager(),target({teamIds:[]}),role()),false)],
 ['disabled target cannot receive role',()=>assert.equal(canAssignRole(manager(),target({active:false}),role()),false)],
 ['account creation team only',()=>assert.equal(canManageAccount(actor([allow('account.create','team')]),target({teamIds:['t1','t2']}),'account.create'),false)],
 ['last active admin protected',()=>assert.equal(canRemoveAdminMembership(['u1'],'u1'),false)],
 ['second active admin allows removal',()=>assert.equal(canRemoveAdminMembership(['u1','u2'],'u1'),true)],
]
for(const [name,fn] of cases)test(name,fn)
