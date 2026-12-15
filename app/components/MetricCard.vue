<script setup lang="ts">
const props = defineProps<{ title: string; probe?: boolean }>()
const emit = defineEmits<{ changed: [value: number] }>()
const count = defineModel<number>({ required: true })
const seconds = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

function increment() {
  count.value++
  emit('changed', count.value)
}

onMounted(() => {
  console.log(`[MetricCard] Mounted: ${props.title}`)
  if (props.probe) timer = setInterval(() => { seconds.value++ }, 1000)
})
onUnmounted(() => {
  if (timer !== undefined) clearInterval(timer)
  console.log(`[MetricCard] Unmounted: ${props.title}`)
})
</script>

<template>
  <UCard class="sd-card" :ui="{ body: 'h-full' }">
    <div class="sd-card-body">
      <h2>{{ title }}</h2>
      <strong>{{ count }}</strong>
      <p v-if="probe">Секунд с монтирования: {{ seconds }}</p>
      <p v-else>Демонстрационный счётчик</p>
      <UButton color="info" variant="outline" @click="increment">Увеличить +1</UButton>
    </div>
  </UCard>
</template>
