<script setup lang="ts">
definePageMeta({ middleware: ['auth'] })
import type { TicketStatus } from '../stores/ticket'
import { isOverdue } from '../utils/deadlines'
const store = useTicketStore()
const title = ref('')
const dueDate = ref('')
const search = ref('')
const lastChange = ref('Пока нет изменений')
const toast = useToast()
const { ready, today, openCount } = useTicketStatistics()
const confirmOpen = ref(false)
const pending = ref<{ kind: 'remove'; id: string; title: string } | { kind: 'resolveAll' } | null>(null)
const confirmTitle = computed(() => pending.value?.kind === 'remove' ? 'Удалить заявку?' : 'Закрыть все заявки?')
const confirmDescription = computed(() => pending.value?.kind === 'remove'
  ? `Заявка ${pending.value.id} «${pending.value.title}» будет удалена без возможности восстановления.`
  : `Все открытые заявки (${openCount.value}), включая скрытые поиском, будут переведены в статус «Решена».`)
function requestRemove(id: string) {
  const item = store.items.find(ticket => ticket.id === id)
  if (!item) return
  pending.value = { kind: 'remove', id, title: item.title }
  confirmOpen.value = true
}
function requestResolveAll() {
  if (!openCount.value) return
  pending.value = { kind: 'resolveAll' }
  confirmOpen.value = true
}
function confirmAction() {
  const action = pending.value
  pending.value = null
  if (action?.kind === 'remove') removeTicket(action.id)
  else if (action?.kind === 'resolveAll') resolveAll()
}
const filtered = computed(() => store.items.filter(item => `${item.id} ${item.title}`.toLowerCase().includes(search.value.trim().toLowerCase())))
watch(() => store.total, (value, oldValue) => console.log('[Tickets] Количество:', oldValue, '→', value))
function addTicket() {
  const id = store.create(title.value, dueDate.value || '')
  if (!id) return
  title.value = ''
  dueDate.value = ''
  lastChange.value = `Создана ${id}`
  toast.add({ title: 'Заявка создана', description: id, color: 'success' })
}
function removeTicket(id: string) {
  if (!store.items.some(ticket => ticket.id === id)) return
  store.remove(id)
  lastChange.value = `Удалена ${id}`
  toast.add({ title: 'Заявка удалена', description: id, color: 'success' })
}
function editTicket(id: string, title: string, dueDate: string) {
  if (!title.trim() || !store.items.some(ticket => ticket.id === id)) return
  store.update(id, { title, dueDate })
  lastChange.value = `Обновлена ${id}`
  toast.add({ title: 'Изменения сохранены', description: id, color: 'success' })
}
function onStatusChange(id: string, status: TicketStatus) {
  const labels = { new: 'Новая', 'in-progress': 'В работе', resolved: 'Решена' }
  lastChange.value = `${id}: ${labels[status]}`
  toast.add({ title: 'Статус изменён', description: lastChange.value, color: 'success' })
}
function resolveAll() {
  if (!openCount.value) return
  const count = openCount.value
  // Групповое обновление состояния одним вызовом $patch.
  store.$patch(state => {
    for (const ticket of state.items) {
      if (ticket.status !== 'resolved') ticket.status = 'resolved'
    }
  })
  lastChange.value = 'Все заявки переведены в статус «Решена»'
  toast.add({ title: 'Заявки закрыты', description: `Обновлено: ${count}`, color: 'success' })
}
</script>

<template>
  <section>
    <div class="sd-page-heading">
      <span class="sd-eyebrow">Заявки</span>
      <h1>Обращения пользователей</h1>
      <p>Управление заявками с сохранением данных между перезагрузками.</p>
    </div>
    <template v-if="ready">
      <UCard class="sd-card">
        <form class="sd-actions" @submit.prevent="addTicket">
          <UInput v-model="title" placeholder="Название новой заявки" aria-label="Название новой заявки" :maxlength="100" class="min-w-0 flex-1" />
          <UInput v-model="dueDate" type="date" aria-label="Срок исполнения новой заявки" />
          <UButton type="submit" color="info" :disabled="!title.trim()">Создать заявку</UButton>
        </form>
        <div class="sd-actions mt-4">
          <UInput v-model="search" placeholder="Поиск по названию или номеру" aria-label="Поиск заявок" class="min-w-0 flex-1" />
          <UButton color="neutral" variant="outline" :disabled="!openCount" @click="requestResolveAll">Закрыть все заявки</UButton>
        </div>
      </UCard>
      <p class="sd-note">Показано: {{ filtered.length }} из {{ store.total }} · {{ lastChange }}</p>
      <div v-if="filtered.length" class="sd-grid">
        <TicketCard v-for="item in filtered" :key="item.id" :model-value="item.status" :id="item.id" :title="item.title" :due-date="item.dueDate" :overdue="isOverdue(item, today)"
          @update:model-value="store.update(item.id, { status: $event })" @changed="onStatusChange(item.id, $event)"
          @edit="(title, dueDate) => editTicket(item.id, title, dueDate)" @remove="requestRemove" />
      </div>
      <UCard v-else class="sd-card"><p>Заявки не найдены.</p></UCard>
    </template>
    <p v-else class="sd-note">Загрузка данных…</p>
    <ConfirmAction v-model:open="confirmOpen" :title="confirmTitle" :description="confirmDescription" :confirm-label="pending?.kind === 'remove' ? 'Удалить' : 'Закрыть все'" @confirm="confirmAction" />
  </section>
</template>
