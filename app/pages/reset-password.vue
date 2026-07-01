<script setup lang="ts">
definePageMeta({ layout: 'auth' });
const route = useRoute();
const token = ref(typeof route.query.token === 'string' ? route.query.token : '');
const password = ref('');
const loading = ref(false);
const done = ref(false);
const error = ref('');

async function submit() {
  loading.value = true; error.value = '';
  try {
    await $fetch(`${useRuntimeConfig().public.apiBase}/auth/password/reset`, { method: 'POST', body: { token: token.value, password: password.value } });
    done.value = true;
  } catch (e: any) { error.value = e?.data?.message ?? 'Не удалось изменить пароль'; }
  finally { loading.value = false; }
}
</script>

<template>
  <div class="space-y-5">
    <div><h2 class="text-lg font-semibold text-highlighted">Новый пароль</h2><p class="mt-1 text-sm text-muted">Ссылка действует один час.</p></div>
    <UAlert v-if="error" color="error" variant="soft" icon="i-lucide-circle-alert" :description="error" />
    <UAlert v-if="done" color="success" variant="soft" icon="i-lucide-circle-check" description="Пароль изменён. Все прежние сессии завершены." />
    <form v-if="!done" class="space-y-4" @submit.prevent="submit">
      <UFormField label="Код" required><UInput v-model="token" required class="w-full" /></UFormField>
      <UFormField label="Новый пароль" hint="Минимум 8 символов" required><UInput v-model="password" type="password" minlength="8" required icon="i-lucide-lock-keyhole" class="w-full" /></UFormField>
      <UButton type="submit" block :loading="loading" label="Сохранить пароль" />
    </form>
    <UButton v-else to="/login" block label="Войти" />
  </div>
</template>
