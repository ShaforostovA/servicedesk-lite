/** Pure server policy. All actor/resource attributes MUST come from trusted DB state. */
export const catalog = {
  'knowledge.read': ['all'],
  'knowledge.manage': ['all'],
  'dashboard.read': ['team', 'all'],
  'ticket.read': ['own', 'team', 'all'],
  'ticket.create': ['team', 'all'],
  'ticket.edit': ['own', 'team', 'all'],
  'ticket.assign': ['team', 'all'],
  'ticket.transition': ['own', 'team', 'all'],
  'ticket.comment': ['own', 'team', 'all'],
  'ticket.archive': ['team', 'all'],
  'employee.read': ['own', 'team', 'all'],
  'employee.create': ['team', 'all'],
  'employee.edit': ['team', 'all'],
  'employee.deactivate': ['team', 'all'],
  'category.read': ['all'],
  'category.manage': ['all'],
  'analytics.read': ['team', 'all'],
  'analytics.export': ['team', 'all'],
  'account.read': ['team', 'all'],
  'account.create': ['team', 'all'],
  'account.disable': ['all'],
  'role.read': ['all'],
  'role.assign': ['team', 'all'],
  'role.manage': ['all'],
  'permission.override': ['all'],
  'audit.read': ['all'],
  'settings.manage': ['all'],
  'backup.export': ['all'],
  'backup.restore': ['all'],
} as const
export type Action = keyof typeof catalog
export type Scope = 'own' | 'team' | 'all'
export type Effect = 'allow' | 'deny'
export interface Grant { action: Action; scope: Scope; effect: Effect }
export interface Principal {
  accountId: string
  employeeId?: string
  teamIds: readonly string[]
  active: boolean
  /** Set only after resolving protected role membership in the DB. Never from client. */
  systemAdmin: boolean
  grants: readonly Grant[]
  /** Explicit account-level allowlist set by system administrator. */
  delegableRoleIds: readonly string[]
}
export interface Resource {
  teamId?: string
  assigneeEmployeeId?: string
  requesterAccountId?: string
  employeeId?: string
  accountId?: string
}
export interface Role { id: string; protected: boolean; grants: readonly Grant[] }
export interface TargetAccount { id: string; active: boolean; systemAdmin: boolean; teamIds: readonly string[] }
const adminOnly = new Set<Action>(['account.disable','role.manage','permission.override','audit.read','settings.manage','backup.export','backup.restore'])
const nonDelegable = new Set<Action>([...adminOnly,'account.create','role.assign','employee.deactivate'])
export function validGrant(g: Grant): boolean {
  return Object.hasOwn(catalog, g.action) && (catalog[g.action] as readonly string[]).includes(g.scope) && (g.effect === 'allow' || g.effect === 'deny')
}
function owns(actor: Principal, action: Action, resource: Resource): boolean {
  // Own access is bounded by the principal's authorized teams.
  if (!resource.teamId || !actor.teamIds.includes(resource.teamId)) return false
  if (action === 'employee.read') return !!actor.employeeId && actor.employeeId === resource.employeeId
  if (action === 'ticket.read' || action === 'ticket.comment') {
    if (actor.accountId && actor.accountId === resource.requesterAccountId) return true
  }
  if (action.startsWith('ticket.')) return !!actor.employeeId && actor.employeeId === resource.assigneeEmployeeId
  return false
}
function matches(actor: Principal, action: Action, scope: Scope, resource: Resource): boolean {
  if (scope === 'all') return true
  if (scope === 'team') return !!resource.teamId && actor.teamIds.includes(resource.teamId)
  return owns(actor, action, resource)
}
export function can(actor: Principal, action: string, resource: Resource = {}): boolean {
  if (!actor.active || !actor.accountId || !Object.hasOwn(catalog, action)) return false
  const key = action as Action
  if (actor.systemAdmin) return true
  if (adminOnly.has(key)) return false
  const grants = actor.grants.filter(g => validGrant(g) && g.action === key && matches(actor,key,g.scope,resource))
  return !grants.some(g=>g.effect==='deny') && grants.some(g=>g.effect==='allow')
}
/** Team-scoped account management requires ALL target memberships in actor scope. */
export function canManageAccount(actor: Principal, target: TargetAccount, action: 'account.read'|'account.create'|'account.disable'|'role.assign'): boolean {
  if (!actor.active || !target.id || target.systemAdmin) return false
  if (action !== 'account.read' && actor.accountId === target.id) return false
  if (actor.systemAdmin) return can(actor,action)
  if (!target.teamIds.length) return can(actor,action)
  return target.teamIds.every(teamId=>can(actor,action,{teamId}))
}
/** Conservative delegation: approved role IDs, same bounded teams, no security permissions,
 * no global allows, and no role grant broader than an actor's own effective grant.
 * Role edits and delegation allowlist edits are system-admin-only; do both atomically in DB. */
export function canAssignRole(actor: Principal, target: TargetAccount, role: Role): boolean {
  if (!target.active || !canManageAccount(actor,target,'role.assign') || role.protected || !role.id || !role.grants.every(validGrant)) return false
  if (actor.systemAdmin) return true
  if (!target.teamIds.length || !target.teamIds.every(t=>actor.teamIds.includes(t))) return false
  if (!actor.delegableRoleIds.includes(role.id)) return false
  const allows=role.grants.filter(g=>g.effect==='allow')
  return allows.every(g=>{
    if (nonDelegable.has(g.action) || g.scope === 'all') return false
    // Any matching/potential deny makes delegation unsafe, including own-scoped denies.
    if (actor.grants.some(a=>validGrant(a)&&a.action===g.action&&a.effect==='deny')) return false
    // A grant of own rights does not authorize delegation to other people by itself.
    return target.teamIds.every(teamId=>can(actor,g.action,{teamId}))
  })
}
/** Used under a transaction/lock; must consider all active administrator memberships. */
export function canRemoveAdminMembership(activeAdminIds: readonly string[], targetId: string): boolean {
  return activeAdminIds.some(id=>id!==targetId)
}
