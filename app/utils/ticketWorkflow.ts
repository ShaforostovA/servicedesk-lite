export const priorities = { low: 'Низкий', normal: 'Обычный', high: 'Высокий', critical: 'Критический' } as const
export type Priority = keyof typeof priorities
export const statusLabels = { new: 'Новая', assigned: 'Назначена', 'in-progress': 'В работе', waiting: 'Ожидание', resolved: 'Решена', closed: 'Закрыта' } as const
export function isFinished(status:string){return status==='resolved'||status==='closed'}
export type TicketEvent = { at: string; message: string }
export function addEvent(ticket: { history?: TicketEvent[] }, message: string, at = new Date().toISOString()) {
  ticket.history = [...(ticket.history ?? []), { at, message }].slice(-100)
}
export function csvCell(value: unknown): string {
  let text = String(value ?? '')
  // Avoid formula execution when opening exported text in spreadsheet software.
  if (/^[\s]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replace(/"/g, '""') + '"'
}
export function toCsv(rows: unknown[][]): string {
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(';')).join('\r\n')
}
