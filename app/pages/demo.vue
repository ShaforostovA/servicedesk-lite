<script setup lang="ts">
definePageMeta({ middleware: ['auth'] })
const counterStore = useCounterStore()
const showIf = ref(true)
const showShow = ref(true)
const ifCount = ref(0)
const showCount = ref(0)
</script>

<template>
  <section>
    <div class="sd-page-heading">
      <span class="sd-eyebrow">Учебный раздел</span>
      <h1>Демонстрация Vue</h1>
      <p>Примеры Pinia, реактивности и жизненного цикла из предыдущих лабораторных.</p>
    </div>
    <UCard class="sd-card sd-demo">
      <div class="sd-card-body">
        <h2>Проверка Pinia · лабораторная № 1</h2>
        <p>Исходный счётчик из первой работы.</p>
        <UButton @click="counterStore.increment">{{ counterStore.count }}</UButton>
      </div>
    </UCard>
    <UCard class="sd-card sd-demo">
      <h2>Жизненный цикл · v-if и v-show</h2>
      <p class="sd-note">Откройте консоль браузера (F12). v-if уничтожает компонент и останавливает таймер, v-show только скрывает его. Счётчики хранятся на родительской странице.</p>
      <div class="sd-compare">
        <div>
          <div class="sd-actions"><UButton color="info" variant="outline" @click="showIf = !showIf">{{ showIf ? 'Скрыть v-if' : 'Показать v-if' }}</UButton></div>
          <MetricCard v-if="showIf" v-model="ifCount" title="v-if" probe />
        </div>
        <div>
          <div class="sd-actions"><UButton color="info" variant="outline" @click="showShow = !showShow">{{ showShow ? 'Скрыть v-show' : 'Показать v-show' }}</UButton></div>
          <MetricCard v-show="showShow" v-model="showCount" title="v-show" probe />
        </div>
      </div>
    </UCard>
  </section>
</template>
