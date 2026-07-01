<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';

definePageMeta({ layout: 'auth' });

const auth = useAuthStore();
const name = ref('');
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  error.value = '';
  loading.value = true;
  try {
    await auth.register({
      name: name.value,
      email: email.value,
      password: password.value,
    });
    await navigateTo('/');
  } catch (e: any) {
    const msg = e?.data?.message;
    error.value = Array.isArray(msg)
      ? msg.join(', ')
      : (msg ?? 'Ошибка регистрации');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <form class="space-y-5" @submit.prevent="submit">
    <div>
      <h2 class="text-lg font-semibold text-highlighted">Регистрация</h2>
      <p class="mt-1 text-sm text-muted">Создайте локальное рабочее место.</p>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :description="error"
    />

    <UFormField label="Имя" required>
      <UInput
        v-model="name"
        type="text"
        autocomplete="name"
        autofocus
        required
        icon="i-lucide-user"
        placeholder="Иван Иванов"
        class="w-full"
      />
    </UFormField>

    <UFormField label="Email" required>
      <UInput
        v-model="email"
        type="email"
        autocomplete="email"
        required
        icon="i-lucide-mail"
        placeholder="you@example.com"
        class="w-full"
      />
    </UFormField>

    <UFormField label="Пароль" hint="Минимум 6 символов" required>
      <UInput
        v-model="password"
        type="password"
        autocomplete="new-password"
        required
        minlength="6"
        icon="i-lucide-lock-keyhole"
        placeholder="Придумайте пароль"
        class="w-full"
      />
    </UFormField>

    <UButton
      type="submit"
      block
      size="lg"
      :loading="loading"
      label="Создать аккаунт"
    />

    <p class="text-center text-sm text-muted">
      Уже есть аккаунт?
      <ULink to="/login" class="font-medium text-primary">Войти</ULink>
    </p>
  </form>
</template>
