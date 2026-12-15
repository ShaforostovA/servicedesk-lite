<script setup lang="ts">
import type { Ticket } from '../utils/serviceDesk'
import { priorities } from '../utils/ticketWorkflow'
import type { Priority } from '../utils/ticketWorkflow'
const props = defineProps<{ ticket: Ticket }>()
const emit = defineEmits<{ save: [changes: { description: string; priority: Priority; employeeId: string; categoryId: string }] }>()
const employees = useEmployeeStore()
const categories = useCategoryStore()
const description = ref(props.ticket.description ?? '')
const priority = ref<Priority>(props.ticket.priority ?? 'normal')
const employeeId = ref(props.ticket.employeeId ?? '')
const categoryId = ref(props.ticket.categoryId ?? '')
watch(() => [props.ticket.description, props.ticket.priority, props.ticket.employeeId, props.ticket.categoryId] as const, ([d,p,e,c]) => {
  description.value = d ?? ''; priority.value = p ?? 'normal'; employeeId.value = e ?? ''; categoryId.value = c ?? ''
})
const employeeOptions = computed(() => employees.items.filter(e => e.available || e.id === props.ticket.employeeId))
const categoryOptions = computed(() => categories.items.filter(c => c.enabled || c.id === props.ticket.categoryId))
const dirty = computed(() => description.value.trim() !== (props.ticket.description ?? '') || priority.value !== (props.ticket.priority ?? 'normal') || employeeId.value !== (props.ticket.employeeId ?? '') || categoryId.value !== (props.ticket.categoryId ?? ''))
const employeeName = computed(() => employees.items.find(e => e.id === props.ticket.employeeId)?.name ?? (props.ticket.employeeId ? 'Запись удалена' : 'Не назначен'))
const categoryName = computed(() => categories.items.find(c => c.id === props.ticket.categoryId)?.name ?? (props.ticket.categoryId ? 'Запись удалена' : 'Не указана'))
function save() { emit('save', { description: description.value.trim(), priority: priority.value, employeeId: employeeId.value, categoryId: categoryId.value }) }
</script>
<template>
  <div class="w-full min-w-0 space-y-2">
    <UBadge :color="ticket.priority === 'critical' ? 'error' : ticket.priority === 'high' ? 'warning' : 'neutral'" variant="subtle">Приоритет: {{ priorities[ticket.priority ?? 'normal'] }}</UBadge>
    <p>Ответственный: {{ employeeName }}</p><p>Категория: {{ categoryName }}</p>
    <details class="sd-details">
      <summary>Реквизиты и история</summary>
      <form class="sd-details-form" @submit.prevent="save">
        <label>Описание<UTextarea v-model="description" :maxlength="1000" :rows="3" class="w-full" /></label>
        <label>Приоритет<select v-model="priority" class="sd-select"><option v-for="(name, key) in priorities" :key="key" :value="key">{{ name }}</option></select></label>
        <label>Ответственный<select v-model="employeeId" class="sd-select"><option value="">Не назначен</option><option v-if="employeeId && !employeeOptions.some(e => e.id === employeeId)" :value="employeeId">Запись удалена</option><option v-for="e in employeeOptions" :key="e.id" :value="e.id">{{ e.name }}{{ e.available ? '' : ' (занят)' }}</option></select></label>
        <label>Категория<select v-model="categoryId" class="sd-select"><option value="">Не указана</option><option v-if="categoryId && !categoryOptions.some(c => c.id === categoryId)" :value="categoryId">Запись удалена</option><option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ c.name }}{{ c.enabled ? '' : ' (отключена)' }}</option></select></label>
        <UButton type="submit" color="info" variant="outline" :disabled="!dirty">Сохранить реквизиты</UButton>
      </form>
      <h3 class="mt-4 text-sm font-semibold">История изменений</h3>
      <p v-if="!ticket.history?.length" class="mt-2">История пока отсутствует.</p>
      <ol v-else class="sd-history"><li v-for="(event, i) in [...ticket.history].reverse()" :key="i"><span>{{ event.message }}</span><small>{{ new Date(event.at).toLocaleString('ru-RU') }}</small></li></ol>
    </details>
  </div>
</template>
<style scoped>
.sd-details { border-top: 1px solid var(--sd-border); padding-top: 10px; }
summary { cursor:pointer; color:var(--sd-accent); font-size:13px; }
.sd-details-form { display:grid; gap:10px; margin-top:12px; }
.sd-details-form label { display:grid; gap:5px; font-size:12px; color:var(--sd-muted); }
.sd-history { max-height:180px; overflow:auto; margin-top:8px; display:grid; gap:8px; font-size:12px; }
.sd-history small { display:block; color:var(--sd-muted); }
</style>
