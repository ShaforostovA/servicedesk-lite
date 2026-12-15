<script setup lang="ts">
definePageMeta({ layout: false })
const { $auth } = useNuxtApp()
const user = $auth.user
const username = ref('')
const password = ref('')
const error = ref('')
onMounted(()=>{$auth.refresh()})
const busy=ref(false)
async function submit() {
  if(busy.value)return
  busy.value=true
  error.value = ''
  if (!await $auth.login(username.value, password.value)) {
    busy.value=false
    error.value = $auth.error.value || 'Неверный логин или пароль.'
    return
  }
  password.value = ''
  busy.value=false
  return navigateTo($auth.user.value?.mustChange?'/profile':$auth.landing(), { replace: true })
}
</script>

<template>
  <main class="login-page">
    <div class="login-wrap">
      <div class="login-brand"><span class="login-logo">SD</span><div><strong>ServiceDesk Lite</strong><p>Рабочее пространство</p></div></div>
      <UCard class="login-card">
        <div class="login-heading"><span>СЛУЖБА ТЕХНИЧЕСКОЙ ПОДДЕРЖКИ</span><h1>Вход в систему</h1><p>Система управления заявками</p></div>
        <div v-if="user" class="login-form">
          <p>Вы уже вошли как {{ user.role }}.</p>
          <UButton  :to="user.mustChange?'/profile':$auth.landing()" color="info" block>Перейти к рабочему столу</UButton>
        </div>
        <form v-else class="login-form" @submit.prevent="submit">
          <UFormField label="Логин" required>
            <UInput v-model="username" placeholder="Логин" autocomplete="username" required class="w-full" />
          </UFormField>
          <UFormField label="Пароль" required>
            <UInput v-model="password" type="password" placeholder="Введите пароль" autocomplete="current-password" required class="w-full" />
          </UFormField>
          <p v-if="error" class="login-error" role="alert">{{ error }}</p>
          <UButton type="submit" color="info" block :loading="busy" :disabled="busy || !username.trim() || !password">Войти</UButton>
        </form>
        <div class="login-hint"><strong>Доступ предоставляется администратором</strong><p>Используйте выданную вам учётную запись.</p><p v-if="$auth.error.value" class="login-error">{{ $auth.error.value }}</p></div>
      </UCard>
      <p class="login-footer">ServiceDesk Lite · 1.0 RC</p>
    </div>
  </main>
</template>

<style scoped>
.login-page { min-height:100vh; display:grid; place-items:center; padding:24px; background:#0d1422; color:#e5edf8; color-scheme:dark; font-family:system-ui,sans-serif; }
.login-wrap { width:min(100%,440px); }
.login-brand { display:flex; align-items:center; gap:12px; margin-bottom:28px; }
.login-logo { width:44px; height:44px; display:grid; place-items:center; border-radius:12px; background:#2563eb; color:#fff; font-weight:700; }
.login-brand p,.login-heading p,.login-hint p,.login-footer { color:#9cacc1; font-size:13px; }
.login-card { background:#151f30; color:#e5edf8; border:1px solid #2a384e; border-radius:12px; }
.login-heading span { font-size:10px; letter-spacing:.12em; color:#7cb5ff; }
.login-heading h1 { font-size:26px; font-weight:700; margin:8px 0; }
.login-form { display:grid; gap:16px; margin:24px 0; }
.login-error { color:#fca5a5; font-size:13px; }
.login-hint { border-top:1px solid #2a384e; padding-top:16px; display:grid; gap:6px; font-size:13px; }
.login-hint code { color:#7cb5ff; }
.login-footer { text-align:center; margin-top:20px; }
.light .login-page { background:#f3f6fb; color:#17263d; color-scheme:light; }
.light .login-card { background:#fff; color:#17263d; border-color:#dce4ef; }
.light .login-brand p,.light .login-heading p,.light .login-hint p,.light .login-footer { color:#53657d; }
.light .login-heading span,.light .login-hint code { color:#1d5eb5; }
.light .login-hint { border-color:#dce4ef; }
.light .login-error { color:#b91c1c; }
</style>
