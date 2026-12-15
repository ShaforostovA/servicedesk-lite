import { defineStore } from 'pinia'

export interface Category {
  id: string
  name: string
  enabled: boolean
}

export const useCategoryStore = defineStore('categories', () => {
  const items = ref<Category[]>(["Доступы", "Инциденты", "Оборудование", "Программное обеспечение", "Консультации"].map((name, index) => ({ id: 'category-' + (index + 1), name, enabled: true })))
  const activeCount = computed(() => items.value.filter(item => item.enabled).length)
  function create(name: string) {
    const value = name.trim()
    if (!value) return
    const id = crypto.randomUUID()
    items.value.push({ id, name: value, enabled: true })
    return id
  }
  function update(id: string, changes: Partial<Omit<Category, 'id'>>) {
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
