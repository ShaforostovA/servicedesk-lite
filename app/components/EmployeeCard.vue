<script setup lang="ts">
const props = defineProps<{ name: string; openCount?: number; totalCount?: number }>()
const emit = defineEmits<{ changed: [value: boolean]; rename: [name: string]; remove: [] }>()
const available = defineModel<boolean>({ required: true })

const draft = ref(props.name)
watch(() => props.name, value => { draft.value = value })
function saveName() {
  if (draft.value.trim()) emit('rename', draft.value.trim())
}

function toggle() {
  const next = !available.value
  available.value = next
  emit('changed', next)
}

onMounted(() => console.log(`[EmployeeCard] Mounted: ${props.name}`))
onUnmounted(() => console.log(`[EmployeeCard] Unmounted: ${props.name}`))
</script>

<template>
  <UCard class="sd-card" :ui="{ body: 'h-full' }">
    <div class="sd-card-body">
      <h2>{{ name }}</h2>
      <p>Специалист технической поддержки</p>
      <UBadge :color="available ? 'success' : 'neutral'" variant="subtle">{{ available ? 'Доступен' : 'Недоступен' }}</UBadge>
      <UButton color="info" variant="outline" @click="toggle">Изменить доступность</UButton>
      <p>Открытых заявок: {{ openCount ?? 0 }} · Всего: {{ totalCount ?? 0 }}</p>
      <form class="sd-actions w-full" @submit.prevent="saveName">
        <UInput v-model="draft" aria-label="Новое название" :maxlength="100" class="min-w-0 w-full" />
        <UButton type="submit" variant="outline" color="info" :disabled="!draft.trim() || draft.trim() === name">Сохранить</UButton>
        <UButton type="button" color="error" variant="ghost" @click="emit('remove')">Удалить</UButton>
      </form>
    </div>
  </UCard>
</template>
