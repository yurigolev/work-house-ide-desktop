import { defineStore } from 'pinia';
import type { Project } from '~/types';

interface State {
  items: Project[]; // проекты текущего пространства
  currentWorkspaceId: string | null;
  loading: boolean;
}

export const useProjectsStore = defineStore('projects', {
  state: (): State => ({ items: [], currentWorkspaceId: null, loading: false }),

  actions: {
    async fetchForWorkspace(workspaceId: string) {
      const { $api } = useNuxtApp();
      this.loading = true;
      try {
        this.items = await $api<Project[]>(
          `/workspaces/${workspaceId}/projects`,
        );
        this.currentWorkspaceId = workspaceId;
      } finally {
        this.loading = false;
      }
    },

    async create(
      workspaceId: string,
      dto: { name: string; key: string; description?: string },
    ) {
      const { $api } = useNuxtApp();
      const project = await $api<Project>(
        `/workspaces/${workspaceId}/projects`,
        { method: 'POST', body: dto },
      );
      this.items.push(project);
      return project;
    },

    async fetchOne(projectId: string) {
      const { $api } = useNuxtApp();
      return $api<Project>(`/projects/${projectId}`);
    },

    async update(projectId: string, patch: { name?: string; description?: string }) {
      const { $api } = useNuxtApp();
      const project = await $api<Project>(`/projects/${projectId}`, { method: 'PATCH', body: patch });
      const index = this.items.findIndex((item) => item.id === projectId);
      if (index !== -1) this.items[index] = { ...this.items[index]!, ...project };
      return project;
    },

    async remove(projectId: string) {
      const { $api } = useNuxtApp();
      await $api(`/projects/${projectId}`, { method: 'DELETE' });
      this.items = this.items.filter((item) => item.id !== projectId);
    },
  },
});
