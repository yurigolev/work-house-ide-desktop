import { defineStore } from 'pinia';
import type { AuthResponse, Tokens, User } from '~/types';

const AT_KEY = 'agentic_at';
const RT_KEY = 'agentic_rt';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  ready: boolean; // инициализация завершена (токены загружены, me проверен)
}

/**
 * Стор аутентификации. Хранит токены (в localStorage) и текущего пользователя.
 * Запросы к auth-эндпоинтам идут «сырым» $fetch, т.к. часть из них без токена.
 */
export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    accessToken: null,
    refreshToken: null,
    ready: false,
  }),

  getters: {
    isAuthenticated: (s): boolean => !!s.user && !!s.accessToken,
  },

  actions: {
    base(): string {
      return useRuntimeConfig().public.apiBase;
    },

    setTokens(tokens: Tokens) {
      this.accessToken = tokens.accessToken;
      this.refreshToken = tokens.refreshToken;
      if (import.meta.client) {
        localStorage.setItem(AT_KEY, tokens.accessToken);
        localStorage.setItem(RT_KEY, tokens.refreshToken);
      }
    },

    clear() {
      this.user = null;
      this.accessToken = null;
      this.refreshToken = null;
      if (import.meta.client) {
        localStorage.removeItem(AT_KEY);
        localStorage.removeItem(RT_KEY);
      }
    },

    async register(payload: { email: string; name: string; password: string }) {
      const res = await $fetch<AuthResponse>(`${this.base()}/auth/register`, {
        method: 'POST',
        body: payload,
      });
      this.setTokens(res);
      this.user = res.user;
      return res;
    },

    async login(payload: { email: string; password: string }) {
      const res = await $fetch<AuthResponse>(`${this.base()}/auth/login`, {
        method: 'POST',
        body: payload,
      });
      this.setTokens(res);
      this.user = res.user;
      return res;
    },

    /** Меняет refresh на новую пару. Возвращает новый accessToken или null. */
    async refresh(): Promise<string | null> {
      if (!this.refreshToken) return null;
      try {
        const tokens = await $fetch<Tokens>(`${this.base()}/auth/refresh`, {
          method: 'POST',
          body: { refreshToken: this.refreshToken },
        });
        this.setTokens(tokens);
        return tokens.accessToken;
      } catch {
        this.clear();
        return null;
      }
    },

    async fetchMe(): Promise<boolean> {
      if (!this.accessToken) return false;
      try {
        this.user = await $fetch<User>(`${this.base()}/auth/me`, {
          headers: { Authorization: `Bearer ${this.accessToken}` },
        });
        return true;
      } catch {
        return false;
      }
    },

    async logout() {
      if (this.refreshToken) {
        await $fetch(`${this.base()}/auth/logout`, {
          method: 'POST',
          body: { refreshToken: this.refreshToken },
        }).catch(() => undefined);
      }
      this.clear();
    },

    async updateProfile(name: string) {
      const { $api } = useNuxtApp();
      this.user = await $api<User>('/auth/profile', { method: 'PATCH', body: { name } });
      return this.user;
    },

    async updateNotifications(patch: { emailNotifications: boolean; dueNotifications: boolean }) {
      const { $api } = useNuxtApp();
      this.user = await $api<User>('/auth/notifications', { method: 'PATCH', body: patch });
      return this.user;
    },

    async uploadAvatar(file: File) {
      const { $api } = useNuxtApp();
      const body = new FormData();
      body.append('file', file);
      this.user = await $api<User>('/auth/avatar', { method: 'POST', body });
      return this.user;
    },

    /** Восстанавливает сессию при старте приложения. */
    async init() {
      if (import.meta.client) {
        this.accessToken = localStorage.getItem(AT_KEY);
        this.refreshToken = localStorage.getItem(RT_KEY);
      }
      if (this.accessToken) {
        const ok = await this.fetchMe();
        if (!ok) {
          // access протух — пробуем refresh
          const newAt = await this.refresh();
          if (newAt) await this.fetchMe();
        }
      }
      this.ready = true;
    },
  },
});
