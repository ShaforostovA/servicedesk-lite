import { defineStore } from 'pinia'

export type TicketStatus = 'new' | 'in-progress' | 'resolved'
export interface Ticket {
  id: string
  title: string
  status: TicketStatus
  dueDate: string
}

export const useTicketStore = defineStore('tickets', () => {
  const items = ref<Ticket[]>([
    { id: 'SD-001', title: 'Ошибка доступа', status: 'new', dueDate: '2025-01-01' },
    { id: 'SD-002', title: 'Настройка VPN', status: 'in-progress', dueDate: '' },
    { id: 'SD-003', title: 'Сбой отчёта', status: 'resolved', dueDate: '' },
    { id: 'SD-004', title: 'Ошибка входа', status: 'new', dueDate: '' },
    { id: 'SD-005', title: 'Настройка ПО', status: 'new', dueDate: '' },
  ])
  const nextNumber = ref(6)
  const total = computed(() => items.value.length)
  const newCount = computed(() => items.value.filter(t => t.status === 'new').length)
  const inProgressCount = computed(() => items.value.filter(t => t.status === 'in-progress').length)
  const resolvedCount = computed(() => items.value.filter(t => t.status === 'resolved').length)

  function create(title: string, dueDate = '') {
    const value = title.trim()
    if (!value) return
    const id = `SD-${String(nextNumber.value++).padStart(3, '0')}`
    items.value.push({ id, title: value, status: 'new', dueDate })
    return id
  }
  function update(id: string, changes: Partial<Omit<Ticket, 'id'>>) {
    const item = items.value.find(t => t.id === id)
    if (!item || (changes.title !== undefined && !changes.title.trim())) return
    Object.assign(item, changes, changes.title === undefined ? {} : { title: changes.title.trim() })
  }
  function remove(id: string) {
    const index = items.value.findIndex(t => t.id === id)
    if (index >= 0) items.value.splice(index, 1)
  }
  return { items, nextNumber, total, newCount, inProgressCount, resolvedCount, create, update, remove }
}, { persist: { storage: piniaPluginPersistedstate.localStorage() } })
