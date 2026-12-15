import { defineStore } from 'pinia'

export interface Employee {
  id: string
  name: string
  available: boolean
}

export const useEmployeeStore = defineStore('employees', () => {
  const items = ref<Employee[]>(["Алексей Иванов", "Мария Петрова", "Дмитрий Смирнов", "Анна Волкова", "Илья Соколов"].map((name, index) => ({ id: 'employee-' + (index + 1), name, available: true })))
  const activeCount = computed(() => items.value.filter(item => item.available).length)
  function create(name: string) {
    const value = name.trim()
    if (!value) return
    const id = crypto.randomUUID()
    items.value.push({ id, name: value, available: true })
    return id
  }
  function update(id: string, changes: Partial<Omit<Employee, 'id'>>) {
    const item = items.value.find(x => x.id === id)
    if (!item || (changes.name !== undefined && !changes.name.trim())) return
    Object.assign(item, changes, changes.name === undefined ? {} : { name: changes.name.trim() })
  }
  function remove(id: string) {
    const index = items.value.findIndex(x => x.id === id)
    if (index >= 0) items.value.splice(index, 1)
  }
  return { items, activeCount, create, update, remove }
}, { persist: { storage: piniaPluginPersistedstate.localStorage() } })
