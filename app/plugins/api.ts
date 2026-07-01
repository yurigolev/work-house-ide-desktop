import { useAuthStore } from '~/stores/auth';

/**
 * Предоставляет $api — обёртку ofetch к backend:
 *  - подставляет Authorization: Bearer <accessToken>;
 *  - на 401 пытается обновить токен (refresh) и повторяет запрос один раз.
 */
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();

  const api = $fetch.create({
    baseURL: config.public.apiBase,
    retry: 1,
    retryStatusCodes: [401],

    onRequest({ options }) {
      const auth = useAuthStore();
      if (auth.accessToken) {
        options.headers = new Headers(options.headers);
        options.headers.set('Authorization', `Bearer ${auth.accessToken}`);
      }
    },

    async onResponseError({ response }) {
      // перед автоповтором (retryStatusCodes:[401]) обновляем токен
      if (response.status === 401) {
        const auth = useAuthStore();
        await auth.refresh();
      }
    },
  });

  return {
    provide: { api },
  };
});
