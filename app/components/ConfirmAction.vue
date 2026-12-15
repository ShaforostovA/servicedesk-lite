<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ title: string; description: string; confirmLabel?: string }>()
const emit = defineEmits<{ confirm: [] }>()
function confirm() {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <UModal v-model:open="open" :title="props.title" :description="props.description">
    <template #footer>
      <div class="flex w-full flex-wrap justify-end gap-2">
        <UButton color="neutral" variant="outline" @click="open = false">Отмена</UButton>
        <UButton color="error" @click="confirm">{{ confirmLabel || 'Подтвердить' }}</UButton>
      </div>
    </template>
  </UModal>
</template>
