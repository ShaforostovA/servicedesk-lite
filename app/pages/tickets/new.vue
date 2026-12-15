<script setup lang="ts">
import type { TicketFields } from '../../utils/serviceDesk'
definePageMeta({middleware:['auth']})
const store=useTicketStore();const toast=useToast();const error=ref('');const ready=ref(false);onMounted(()=>{ready.value=true})
async function save(fields:TicketFields){const r=await store.create(fields);if(!r.ok){error.value=r.error;return}if(!r.id)return;toast.add({title:'Заявка зарегистрирована',description:r.id,color:'success'});return navigateTo(`/tickets/${r.id}`)}
</script>
<template><section><div class="sd-heading-row"><div class="sd-page-heading"><NuxtLink class="sd-link" to="/tickets">← Реестр заявок</NuxtLink><h1>Новая заявка</h1><p>Зарегистрируйте обращение пользователя.</p></div></div><UCard v-if="ready" class="sd-card" style="max-width:850px"><TicketForm :error="error" submit-label="Зарегистрировать заявку" @save="save"><UButton to="/tickets" variant="ghost" color="neutral">Отмена</UButton></TicketForm></UCard></section></template>
