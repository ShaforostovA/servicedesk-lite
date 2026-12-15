<script setup lang="ts">
import {apiError} from '../stores/platform'
definePageMeta({middleware:['auth']})
type Notice={id:string;ticket_id:string|null;message:string;created_at:string;read_at:string|null}
const p=usePlatformStore(),rows=ref<Notice[]>([]),error=ref('');async function load(){try{rows.value=await $fetch<Notice[]>('/api/sd/notifications')}catch(e){error.value=apiError(e)}}onMounted(load)
async function mark(){const r=await p.mutate('notifications/read',{});if(!r.ok)error.value=r.error;else await load()}
</script>
<template><section class="sd-stack"><div class="sd-heading-row"><div class="sd-page-heading"><span class="sd-eyebrow">Рабочая область</span><h1>Уведомления</h1><p>Назначения и новые комментарии по доступным вам заявкам.</p></div><div class="sd-actions"><UButton color="neutral" variant="outline" @click="load">Обновить</UButton><UButton color="info" @click="mark">Прочитать все</UButton></div></div><p v-if="error" class="sd-error">{{error}}</p><UCard class="sd-card"><div v-for="r in rows" :key="r.id" class="sd-overview-row"><div><NuxtLink v-if="r.ticket_id" class="sd-link" :to="`/tickets/${r.ticket_id}`">{{r.ticket_id}} · {{r.message}}</NuxtLink><span v-else>{{r.message}}</span><p>{{new Date(r.created_at).toLocaleString('ru-RU')}}</p></div><UBadge v-if="!r.read_at" color="info">Новое</UBadge></div><p v-if="!rows.length" class="sd-empty">Нет уведомлений.</p></UCard></section></template>
