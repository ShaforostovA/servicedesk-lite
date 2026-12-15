<script setup lang="ts">
const props = defineProps<{ id: string; title: string; dueDate: string; overdue?: boolean }>()
const emit = defineEmits<{ changed: [status: 'new' | 'in-progress' | 'resolved']; remove: [id: string]; edit: [title: string, dueDate: string] }>()
const status = defineModel<'new' | 'in-progress' | 'resolved'>({ required: true })

const draft = ref(props.title)
const deadline = ref(props.dueDate)
watch(() => props.title, value => { draft.value = value })
watch(() => props.dueDate, value => { deadline.value = value })
function save() {
  if (draft.value.trim()) emit('edit', draft.value.trim(), deadline.value || '')
}

function advance() {
  const next = status.value === 'new' ? 'in-progress' : status.value === 'in-progress' ? 'resolved' : 'new'
  status.value = next
  emit('changed', next)
}

onMounted(() => console.log(`[TicketCard] Mounted: ${props.id}`))
onUnmounted(() => console.log(`[TicketCard] Unmounted: ${props.id}`))
</script>

<template>
  <UCard class="sd-card" :class="{ 'sd-overdue': overdue }" :ui="{ body: 'h-full' }">
    <div class="sd-card-body">
      <p>{{ id }}</p>
      <h2>{{ title }}</h2>
      <UBadge v-if="status === 'new'" color="info" variant="subtle">Новая</UBadge>
      <UBadge v-else-if="status === 'in-progress'" color="warning" variant="subtle">В работе</UBadge>
      <UBadge v-else color="success" variant="subtle">Решена</UBadge>
      <UBadge v-if="overdue" color="error" variant="subtle">Просрочена</UBadge>
      <p :class="{ 'sd-overdue-text': overdue }">Срок: {{ dueDate || 'Не задан' }}</p>
      <form class="sd-actions w-full" @submit.prevent="save">
        <UInput v-model="draft" aria-label="Название заявки" :maxlength="100" class="min-w-0 w-full" />
        <UInput v-model="deadline" type="date" aria-label="Срок исполнения" class="w-full" />
        <UButton type="submit" color="info" variant="outline" :disabled="!draft.trim() || (draft.trim() === title && (deadline || '') === dueDate)">Сохранить</UButton>
      </form>
      <slot />
      <div class="sd-actions">
        <UButton color="info" variant="outline" @click="advance">{{ status === 'new' ? 'Взять в работу' : status === 'in-progress' ? 'Решить' : 'Переоткрыть' }}</UButton>
        <UButton color="error" variant="ghost" @click="emit('remove', id)">Удалить</UButton>
      </div>
    </div>
  </UCard>
</template>
