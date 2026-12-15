<script setup lang="ts">
const props = defineProps<{ name: string; openCount?: number; totalCount?: number }>()
const emit = defineEmits<{ changed: [value: boolean]; rename: [name: string]; remove: [] }>()
const enabled = defineModel<boolean>({ required: true })

const draft = ref(props.name)
watch(() => props.name, value => { draft.value = value })
function saveName() {
  if (draft.value.trim()) emit('rename', draft.value.trim())
}

function toggle() {
  const next = !enabled.value
  enabled.value = next
  emit('changed', next)
}

onMounted(() => console.log(`[CategoryCard] Mounted: ${props.name}`))
onUnmounted(() => console.log(`[CategoryCard] Unmounted: ${props.name}`))
</script>

<template>
  <UCard class="sd-card" :ui="{ body: 'h-full' }">
    <div class="sd-card-body">
      <h2>{{ name }}</h2>
      <p>Категория обращений пользователей</p>
      <UBadge :color="enabled ? 'success' : 'neutral'" variant="subtle">{{ enabled ? 'Активна' : 'Отключена' }}</UBadge>
      <UButton color="info" variant="outline" @click="toggle">{{ enabled ? 'Отключить' : 'Включить' }}</UButton>
      <p>Открытых заявок: {{ openCount ?? 0 }} · Всего: {{ totalCount ?? 0 }}</p>
      <form class="sd-actions w-full" @submit.prevent="saveName">
        <UInput v-model="draft" aria-label="Новое название" :maxlength="100" class="min-w-0 w-full" />
        <UButton type="submit" variant="outline" color="info" :disabled="!draft.trim() || draft.trim() === name">Сохранить</UButton>
        <UButton type="button" color="error" variant="ghost" @click="emit('remove')">Удалить</UButton>
      </form>
    </div>
  </UCard>
</template>
