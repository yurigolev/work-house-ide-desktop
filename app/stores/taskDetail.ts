import { defineStore } from 'pinia';
import type { Activity, ChecklistItem, Comment, Task } from '~/types';
import { useBoardStore } from '~/stores/board';

interface State {
  taskId: string | null;
  task: Task | null;
  comments: Comment[];
  checklist: ChecklistItem[];
  activity: Activity[];
  loading: boolean;
}

/** Детали открытой задачи: комментарии, чеклист и история. */
export const useTaskDetailStore = defineStore('taskDetail', {
  state: (): State => ({
    taskId: null,
    task: null,
    comments: [],
    checklist: [],
    activity: [],
    loading: false,
  }),

  getters: {
    checklistDone: (s) => s.checklist.filter((i) => i.done).length,
    checklistTotal: (s) => s.checklist.length,
  },

  actions: {
    async load(taskId: string) {
      const { $api } = useNuxtApp();
      this.loading = true;
      this.taskId = taskId;
      try {
        const d = await $api<{
          task: Task;
          comments: Comment[];
          checklist: ChecklistItem[];
          activity: Activity[];
        }>(`/tasks/${taskId}/detail`);
        this.task = d.task;
        this.comments = d.comments;
        this.checklist = d.checklist;
        this.activity = d.activity;
      } finally {
        this.loading = false;
      }
    },

    /** Перечитать историю после изменения полей задачи извне (из board-стора). */
    async reloadActivity() {
      if (!this.taskId) return;
      const { $api } = useNuxtApp();
      this.activity = await $api<Activity[]>(`/tasks/${this.taskId}/activity`);
    },

    // ── Комментарии ───────────────────────────────────────────

    async addComment(body: string) {
      const { $api } = useNuxtApp();
      const c = await $api<Comment>(`/tasks/${this.taskId}/comments`, {
        method: 'POST',
        body: { body },
      });
      this.comments.push(c);
      await this.reloadActivity();
    },

    async deleteComment(id: string) {
      const { $api } = useNuxtApp();
      await $api(`/comments/${id}`, { method: 'DELETE' });
      this.comments = this.comments.filter((c) => c.id !== id);
    },

    // ── Чеклист ───────────────────────────────────────────────

    async addChecklistItem(text: string) {
      const { $api } = useNuxtApp();
      const item = await $api<ChecklistItem>(
        `/tasks/${this.taskId}/checklist`,
        { method: 'POST', body: { text } },
      );
      this.checklist.push(item);
      this.syncBoardChecklist();
      await this.reloadActivity();
    },

    async toggleChecklistItem(id: string, done: boolean) {
      const { $api } = useNuxtApp();
      const updated = await $api<ChecklistItem>(`/checklist/${id}`, {
        method: 'PATCH',
        body: { done },
      });
      const i = this.checklist.findIndex((x) => x.id === id);
      if (i !== -1) this.checklist[i] = updated;
      this.syncBoardChecklist();
      if (done) await this.reloadActivity();
    },

    async deleteChecklistItem(id: string) {
      const { $api } = useNuxtApp();
      await $api(`/checklist/${id}`, { method: 'DELETE' });
      this.checklist = this.checklist.filter((x) => x.id !== id);
      this.syncBoardChecklist();
    },

    syncBoardChecklist() {
      if (!this.taskId) return;
      const board = useBoardStore();
      for (const column of board.columns) {
        const task = column.tasks.find((item) => item.id === this.taskId);
        if (task) {
          task.checklist = [...this.checklist];
          return;
        }
      }
    },

    reset() {
      this.taskId = null;
      this.task = null;
      this.comments = [];
      this.checklist = [];
      this.activity = [];
    },
  },
});
