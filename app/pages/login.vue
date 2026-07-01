<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';

definePageMeta({ layout: 'auth' });

const auth = useAuthStore();
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    await auth.login({ email: email.value, password: password.value });
    await navigateTo('/');
  } catch (e: any) {
    error.value = e?.data?.message ?? 'Не удалось войти';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="submit">
    <div>
      <h2 class="text-lg font-semibold text-highlighted">Вход</h2>
      <p class="mt-1 text-sm text-muted">Продолжите работу над проектами.</p>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :description="error"
    />

    <UFormField label="Email" required>
      <UInput
        v-model="email"
        type="email"
        autocomplete="email"
        autofocus
        required
        icon="i-lucide-mail"
        placeholder="you@example.com"
        class="w-full"
      />
    </UFormField>

    <div class="-mt-3 text-right">
      <ULink to="/forgot-password" class="text-sm font-medium text-primary">Забыли пароль?</ULink>
    </div>

    <UFormField label="Пароль" required>
      <UInput
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
        icon="i-lucide-lock-keyhole"
        placeholder="Введите пароль"
        class="w-full"
      />
    </UFormField>

    <UButton
      type="submit"
      block
      size="lg"
      :loading="loading"
      label="Войти"
    />

    <p class="text-center text-sm text-muted">
      Нет аккаунта?
      <ULink to="/register" class="font-medium text-primary">
        Зарегистрироваться
      </ULink>
    </p>
  </form>
</template>
