import { localDate, isOverdue } from '../utils/deadlines'

export function useTicketStatistics() {
  const store = useTicketStore()
  const ready = ref(false)
  const today = ref('')
  let timer: ReturnType<typeof setInterval> | undefined

  onMounted(() => {
    today.value = localDate()
    ready.value = true
    timer = setInterval(() => { today.value = localDate() }, 60_000)
  })
  onUnmounted(() => { if (timer !== undefined) clearInterval(timer) })

  const overdue = computed(() => store.items.filter(item => isOverdue(item, today.value)).length)
  const openTickets = computed(() => store.items.filter(item => item.status !== 'resolved'))
  const openCount = computed(() => openTickets.value.length)
  const urgentTickets = computed(() => [...openTickets.value]
    .sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31')).slice(0, 5))
  const items = computed(() => [
    { title: 'Всего заявок', tone: 'total', count: store.total },
    { title: 'Новые', tone: 'new', count: store.newCount },
    { title: 'В работе', tone: 'progress', count: store.inProgressCount },
    { title: 'Решённые', tone: 'resolved', count: store.resolvedCount },
    { title: 'Просроченные', tone: 'overdue', count: overdue.value },
  ])
  return { ready, today, overdue, openCount, urgentTickets, items }
}
