import { defineStore } from 'pinia';
import type { ColumnWithTasks, Task, TaskPriority } from '~/types';

interface State {
  projectId: string | null;
  columns: ColumnWithTasks[];
  loading: boolean;
}

export interface NewTaskInput {
  title: string;
  columnId: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface TaskUpdateInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
  epicId?: string | null;
  tagIds?: string[];
}

export const useBoardStore = defineStore('board', {
  state: (): State => ({ projectId: null, columns: [], loading: false }),

  actions: {
    async fetchBoard(projectId: string) {
      const { $api } = useNuxtApp();
      this.loading = true;
      try {
        this.columns = await $api<ColumnWithTasks[]>(
          `/projects/${projectId}/board`,
        );
        this.projectId = projectId;
      } finally {
        this.loading = false;
      }
    },

    async createTask(input: NewTaskInput) {
      const { $api } = useNuxtApp();
      const task = await $api<Task>(`/projects/${this.projectId}/tasks`, {
        method: 'POST',
        body: input,
      });
      const col = this.columns.find((c) => c.id === input.columnId);
      col?.tasks.push(task);
      return task;
    },

    async updateTask(taskId: string, patch: TaskUpdateInput) {
      const { $api } = useNuxtApp();
      const updated = await $api<Task>(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: patch,
      });
      for (const col of this.columns) {
        const i = col.tasks.findIndex((t) => t.id === taskId);
        if (i !== -1) {
          col.tasks[i] = updated;
          break;
        }
      }
      return updated;
    },

    async deleteTask(taskId: string) {
      const { $api } = useNuxtApp();
      await $api(`/tasks/${taskId}`, { method: 'DELETE' });
      for (const col of this.columns) {
        const i = col.tasks.findIndex((t) => t.id === taskId);
        if (i !== -1) {
          col.tasks.splice(i, 1);
          break;
        }
      }
    },

    /** Сохраняет перемещение задачи (после drag&drop локально уже применено). */
    async persistMove(taskId: string, columnId: string, order: number) {
      const { $api } = useNuxtApp();
      await $api(`/tasks/${taskId}/move`, {
        method: 'PATCH',
        body: { columnId, order },
      });
    },

    async createColumn(name: string) {
      const { $api } = useNuxtApp();
      const col = await $api<ColumnWithTasks>(
        `/projects/${this.projectId}/columns`,
        { method: 'POST', body: { name } },
      );
      this.columns.push({ ...col, tasks: [] });
      return col;
    },

    async deleteColumn(columnId: string) {
      const { $api } = useNuxtApp();
      await $api(`/columns/${columnId}`, { method: 'DELETE' });
      const i = this.columns.findIndex((c) => c.id === columnId);
      if (i !== -1) this.columns.splice(i, 1);
    },
  },
});
