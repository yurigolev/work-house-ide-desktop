import { useAuthStore } from '~/stores/auth';

const PUBLIC_ROUTES = ['/login', '/register'];

/**
 * Глобальный гард маршрутов.
 * Неавторизованных пускает только на /login и /register,
 * авторизованных уводит с этих страниц на главную.
 */
export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuthStore();
  const isPublic = PUBLIC_ROUTES.includes(to.path);

  if (!auth.isAuthenticated && !isPublic) {
    return navigateTo('/login');
  }
  if (auth.isAuthenticated && isPublic) {
    return navigateTo('/');
  }
});
