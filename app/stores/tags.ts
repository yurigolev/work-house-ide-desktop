import { defineStore } from 'pinia';
import type { Tag } from '~/types';

export const useTagsStore = defineStore('tags', {
  state: () => ({ projectId: null as string | null, items: [] as Tag[] }),
  actions: {
    async fetch(projectId: string) {
      const { $api } = useNuxtApp();
      this.items = await $api<Tag[]>(`/projects/${projectId}/tags`);
      this.projectId = projectId;
    },
    async create(projectId: string, name: string) {
      const { $api } = useNuxtApp();
      const tag = await $api<Tag>(`/projects/${projectId}/tags`, { method: 'POST', body: { name } });
      this.items.push(tag);
      return tag;
    },
    async remove(id: string) {
      const { $api } = useNuxtApp();
      await $api(`/tags/${id}`, { method: 'DELETE' });
      this.items = this.items.filter((tag) => tag.id !== id);
    },
  },
});
