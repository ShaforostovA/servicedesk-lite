<script setup lang="ts">
import { statusLabels, priorities } from '../utils/ticketWorkflow'
import type { Ticket } from '../utils/serviceDesk'
const props=defineProps<{ticket:Ticket;priority?:boolean;overdue?:boolean}>()
</script>
<template><span v-if="priority" class="sd-badge" :class="`sd-badge-${ticket.priority??'normal'}`">{{priorities[ticket.priority??'normal']}}</span><span v-else-if="overdue" class="sd-badge sd-badge-critical">Просрочена</span><span v-else class="sd-badge" :class="`sd-badge-${ticket.status}`">{{statusLabels[ticket.status]}}</span></template>
