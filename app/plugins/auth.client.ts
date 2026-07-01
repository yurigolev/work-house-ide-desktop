import { useAuthStore } from '~/stores/auth';

/** При старте приложения восстанавливает сессию из localStorage. */
export default defineNuxtPlugin(async () => {
  const auth = useAuthStore();
  await auth.init();
});
