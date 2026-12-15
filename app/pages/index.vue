<script setup lang="ts">
definePageMeta({ middleware: ['auth'] })
import { isOverdue } from '../utils/deadlines'
const store = useTicketStore()
const employeeStore = useEmployeeStore()
const categoryStore = useCategoryStore()
const { ready, today, items, urgentTickets } = useTicketStatistics()
watch(() => store.total, (value, oldValue) => console.log('[Overview] Всего заявок:', oldValue, '→', value))

</script>

<template>
  <section>
    <div class="sd-page-heading">
      <span class="sd-eyebrow">Обзор</span>
      <h1>Панель управления</h1>
      <p>Актуальные показатели по заявкам в хранилище Pinia.</p>
    </div>
    <div v-if="ready" class="sd-grid">
      <UCard v-for="item in items" :key="item.title" class="sd-card">
        <div class="sd-card-body">
          <h2>{{ item.title }}</h2>
          <strong :class="`sd-metric-${item.tone}`">{{ item.count }}</strong>
          <p>{{ item.tone === 'overdue' ? 'Открытые с истёкшим сроком' : 'Данные хранилища' }}</p>
        </div>
      </UCard>
    </div>
    <p v-else class="sd-note">Загрузка данных…</p>
    <p class="sd-note">Просроченные заявки входят в число открытых заявок. Срок считается истёкшим со следующего календарного дня.</p>
    <template v-if="ready">
      <div class="sd-overview-grid sd-demo">
        <UCard class="sd-card">
          <div class="sd-section-heading"><h2>Открытые заявки</h2><UButton to="/tickets" color="info" variant="outline" size="sm">Все заявки</UButton></div>
          <div v-if="urgentTickets.length" class="sd-overview-list">
            <div v-for="ticket in urgentTickets" :key="ticket.id" class="sd-overview-row">
              <div><p>{{ ticket.id }}</p><span>{{ ticket.title }}</span><p v-if="ticket.dueDate">Срок: {{ ticket.dueDate }}</p></div>
              <UBadge v-if="isOverdue(ticket, today)" color="error" variant="subtle">Просрочена</UBadge>
              <UBadge v-else :color="ticket.status === 'new' ? 'info' : 'warning'" variant="subtle">{{ ticket.status === 'new' ? 'Новая' : 'В работе' }}</UBadge>
            </div>
          </div>
          <p v-else class="sd-note">Открытых заявок нет.</p>
        </UCard>
        <UCard class="sd-card">
          <h2>Команда и категории</h2>
          <div class="sd-overview-list">
            <div class="sd-overview-row"><div><p>Доступные сотрудники</p><span>{{ employeeStore.activeCount }} из {{ employeeStore.items.length }}</span></div><UButton to="/employees" color="info" variant="ghost" size="sm">Открыть</UButton></div>
            <div class="sd-overview-row"><div><p>Активные категории</p><span>{{ categoryStore.activeCount }} из {{ categoryStore.items.length }}</span></div><UButton to="/categories" color="info" variant="ghost" size="sm">Открыть</UButton></div>
          </div>
        </UCard>
      </div>
    </template>
  </section>
</template>
