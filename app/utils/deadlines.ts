export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function isOverdue(ticket: { status: string; dueDate: string }, today: string): boolean {
  return Boolean(today && ticket.status !== 'resolved' && ticket.status !== 'closed' && ticket.dueDate && ticket.dueDate < today)
}
