import { defineStore } from 'pinia';
import type { Attachment } from '~/types';

export const useFilesStore = defineStore('files', {
  state: () => ({ items: [] as Attachment[], loading: false }),
  actions: {
    async fetch(projectId: string, taskId?: string) {
      const { $api } = useNuxtApp();
      this.loading = true;
      try {
        this.items = await $api<Attachment[]>(`/projects/${projectId}/files${taskId ? `?taskId=${taskId}` : ''}`);
      } finally { this.loading = false; }
    },
    async upload(projectId: string, file: File, taskId?: string) {
      const { $api } = useNuxtApp();
      const body = new FormData();
      body.append('file', file);
      if (taskId) body.append('taskId', taskId);
      const attachment = await $api<Attachment>(`/projects/${projectId}/files`, { method: 'POST', body });
      this.items.unshift(attachment);
      return attachment;
    },
    async remove(id: string) {
      const { $api } = useNuxtApp();
      await $api(`/files/${id}`, { method: 'DELETE' });
      this.items = this.items.filter((file) => file.id !== id);
    },
  },
});
