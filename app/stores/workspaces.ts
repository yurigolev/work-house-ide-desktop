import { defineStore } from 'pinia';
import type { Workspace } from '~/types';

const CURRENT_KEY = 'agentic_ws';

interface State {
  items: Workspace[];
  currentId: string | null;
  loaded: boolean;
}

export const useWorkspacesStore = defineStore('workspaces', {
  state: (): State => ({ items: [], currentId: null, loaded: false }),

  getters: {
    current: (s): Workspace | null =>
      s.items.find((w) => w.id === s.currentId) ?? null,
  },

  actions: {
    async fetchAll() {
      const { $api } = useNuxtApp();
      this.items = await $api<Workspace[]>('/workspaces');
      this.loaded = true;

      // восстановить/выбрать текущее пространство
      const saved = import.meta.client ? localStorage.getItem(CURRENT_KEY) : null;
      if (saved && this.items.some((w) => w.id === saved)) {
        this.currentId = saved;
      } else if (!this.currentId && this.items.length) {
        this.setCurrent(this.items[0]!.id);
      }
    },

    setCurrent(id: string) {
      this.currentId = id;
      if (import.meta.client) localStorage.setItem(CURRENT_KEY, id);
    },

    async create(name: string) {
      const { $api } = useNuxtApp();
      const ws = await $api<Workspace>('/workspaces', {
        method: 'POST',
        body: { name },
      });
      this.items.push(ws);
      this.setCurrent(ws.id);
      return ws;
    },

    async update(id: string, name: string) {
      const { $api } = useNuxtApp();
      const updated = await $api<Workspace>(`/workspaces/${id}`, { method: 'PATCH', body: { name } });
      const index = this.items.findIndex((item) => item.id === id);
      if (index !== -1) this.items[index] = { ...this.items[index]!, ...updated };
      return updated;
    },

    async remove(id: string) {
      const { $api } = useNuxtApp();
      await $api(`/workspaces/${id}`, { method: 'DELETE' });
      this.items = this.items.filter((item) => item.id !== id);
      this.currentId = this.items[0]?.id ?? null;
      if (import.meta.client) {
        if (this.currentId) localStorage.setItem(CURRENT_KEY, this.currentId);
        else localStorage.removeItem(CURRENT_KEY);
      }
    },
  },
});
