import { defineStore } from 'pinia';
import type { Epic } from '~/types';

interface State {
  projectId: string | null;
  items: Epic[];
  loading: boolean;
}

export const useEpicsStore = defineStore('epics', {
  state: (): State => ({ projectId: null, items: [], loading: false }),

  actions: {
    async fetchForProject(projectId: string) {
      const { $api } = useNuxtApp();
      this.loading = true;
      try {
        this.items = await $api<Epic[]>(`/projects/${projectId}/epics`);
        this.projectId = projectId;
      } finally {
        this.loading = false;
      }
    },

    async create(projectId: string, dto: { title: string; color?: string; description?: string }) {
      const { $api } = useNuxtApp();
      const epic = await $api<Epic>(`/projects/${projectId}/epics`, {
        method: 'POST',
        body: dto,
      });
      this.items.push(epic);
      return epic;
    },

    async remove(epicId: string) {
      const { $api } = useNuxtApp();
      await $api(`/epics/${epicId}`, { method: 'DELETE' });
      this.items = this.items.filter((e) => e.id !== epicId);
    },
  },
});
