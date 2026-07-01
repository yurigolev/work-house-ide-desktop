<script setup lang="ts">
definePageMeta({ layout: 'auth' });
const email = ref('');
const loading = ref(false);
const sent = ref(false);
const resetToken = ref('');

async function submit() {
  loading.value = true;
  try {
    const result = await $fetch<{ success: boolean; resetToken?: string }>(`${useRuntimeConfig().public.apiBase}/auth/password/request`, {
      method: 'POST', body: { email: email.value },
    });
    resetToken.value = result.resetToken ?? '';
    sent.value = true;
  } finally { loading.value = false; }
}
</script>

<template>
  <div class="space-y-5">
    <div><h2 class="text-lg font-semibold text-highlighted">Восстановление пароля</h2><p class="mt-1 text-sm text-muted">Введите email аккаунта.</p></div>
    <UAlert v-if="sent" color="success" variant="soft" icon="i-lucide-mail-check" description="Если аккаунт существует, инструкция сформирована." />
    <form v-if="!sent" class="space-y-4" @submit.prevent="submit">
      <UFormField label="Email" required><UInput v-model="email" type="email" required icon="i-lucide-mail" class="w-full" /></UFormField>
      <UButton type="submit" block :loading="loading" label="Продолжить" />
    </form>
    <UButton v-if="resetToken" :to="`/reset-password?token=${resetToken}`" block icon="i-lucide-key-round" label="Задать новый пароль" />
    <p class="text-center text-sm"><ULink to="/login" class="text-primary">Вернуться ко входу</ULink></p>
  </div>
</template>
