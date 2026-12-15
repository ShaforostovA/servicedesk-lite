<script setup lang="ts">
definePageMeta({ middleware: ['auth'] })
const store = useCategoryStore()
const name = ref('')
const toast = useToast()
const confirmOpen = ref(false)
const pending = ref<{ id: string; name: string } | null>(null)
const lastChange = ref('Пока нет изменений')
const ready = ref(false)
onMounted(() => { ready.value = true })
watch(() => store.activeCount, (value, oldValue) => console.log('[CategoryCard] Активные:', oldValue, '→', value))
function addItem() {
  if (store.create(name.value)) {
    lastChange.value = `Создано: ${name.value.trim()}`
    toast.add({ title: 'Категория добавлена', description: name.value.trim(), color: 'success' })
    name.value = ''
  }
}
function onChange(name: string, value: boolean) {
  lastChange.value = `${name}: ${value ? 'Активна' : 'Отключена'}`
  toast.add({ title: 'Состояние категории изменено', description: lastChange.value, color: 'success' })
}
function rename(id: string, name: string) {
  if (!name.trim() || !store.items.some(item => item.id === id)) return
  store.update(id, { name })
  lastChange.value = `Новое название: ${name}`
  toast.add({ title: 'Изменения сохранены', description: name, color: 'success' })
}
function requestRemove(id: string) {
  const item = store.items.find(entry => entry.id === id)
  if (!item) return
  pending.value = { id: item.id, name: item.name }
  confirmOpen.value = true
}
function confirmRemove() {
  const item = pending.value
  pending.value = null
  if (!item || !store.items.some(entry => entry.id === item.id)) return
  store.remove(item.id)
  lastChange.value = `Удалено: ${item.name}`
  toast.add({ title: 'Запись удалена', description: item.name, color: 'success' })
}
</script>

<template>
  <section>
    <div class="sd-page-heading">
      <span class="sd-eyebrow">Категории</span>
      <h1>Каталог обращений</h1>
      <p>Создавайте, редактируйте и удаляйте записи. Изменения сохраняются в браузере.</p>
    </div>
    <template v-if="ready">
      <UCard class="sd-card">
        <form class="sd-actions" @submit.prevent="addItem">
          <UInput v-model="name" placeholder="Название категории" aria-label="Название категории" :maxlength="100" class="min-w-0 flex-1" />
          <UButton type="submit" color="info" :disabled="!name.trim()">Добавить</UButton>
        </form>
      </UCard>
      <p class="sd-note">Активных: {{ store.activeCount }} из {{ store.items.length }} · {{ lastChange }}</p>
      <div v-if="store.items.length" class="sd-grid">
        <CategoryCard v-for="item in store.items" :key="item.id" :model-value="item.enabled" :name="item.name"
          @update:model-value="store.update(item.id, { enabled: $event })" @changed="onChange(item.name, $event)"
          @rename="rename(item.id, $event)" @remove="requestRemove(item.id)" />
      </div>
      <UCard v-else class="sd-card"><p>Записей пока нет.</p></UCard>
    </template>
    <p v-else class="sd-note">Загрузка данных…</p>
    <ConfirmAction v-model:open="confirmOpen" title="Удалить категорию?" :description="`Запись «${pending?.name || ''}» будет удалена без возможности восстановления.`" confirm-label="Удалить" @confirm="confirmRemove" />
  </section>
</template>
