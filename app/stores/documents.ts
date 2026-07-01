import { defineStore } from 'pinia';
import type { DocNode, DocPage, DocTreeNode } from '~/types';

interface State {
  projectId: string | null;
  nodes: DocNode[]; // плоский список страниц
  current: DocPage | null; // открытая страница
  loading: boolean;
}

/** Строит дерево из плоского списка узлов. */
function buildTree(nodes: DocNode[]): DocTreeNode[] {
  const map = new Map<string, DocTreeNode>();
  nodes.forEach((n) => map.set(n.id, { ...n, children: [] }));
  const roots: DocTreeNode[] = [];
  map.forEach((node) => {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export const useDocumentsStore = defineStore('documents', {
  state: (): State => ({
    projectId: null,
    nodes: [],
    current: null,
    loading: false,
  }),

  getters: {
    tree: (s): DocTreeNode[] => buildTree(s.nodes),
  },

  actions: {
    async fetchTree(projectId: string) {
      const { $api } = useNuxtApp();
      this.loading = true;
      try {
        this.nodes = await $api<DocNode[]>(`/projects/${projectId}/documents`);
        this.projectId = projectId;
      } finally {
        this.loading = false;
      }
    },

    async open(docId: string) {
      const { $api } = useNuxtApp();
      this.current = await $api<DocPage>(`/documents/${docId}`);
      return this.current;
    },

    async create(title: string, parentId?: string, kind: 'DOC' | 'ADR' = 'DOC') {
      const { $api } = useNuxtApp();
      const doc = await $api<DocPage>(
        `/projects/${this.projectId}/documents`,
        { method: 'POST', body: { title, parentId, kind } },
      );
      this.nodes.push({
        id: doc.id,
        title: doc.title,
        kind: doc.kind,
        parentId: doc.parentId,
        order: doc.order,
        updatedAt: doc.updatedAt,
        category: doc.category,
        tags: doc.tags,
      });
      return doc;
    },

    async save(docId: string, patch: { title?: string; content?: string; category?: string; tagIds?: string[] }) {
      const { $api } = useNuxtApp();
      const updated = await $api<DocPage>(`/documents/${docId}`, {
        method: 'PATCH',
        body: patch,
      });
      if (this.current?.id === docId) this.current = updated;
      // обновить заголовок в дереве
      const node = this.nodes.find((n) => n.id === docId);
      if (node) {
        node.title = updated.title;
        node.updatedAt = updated.updatedAt;
        node.category = updated.category;
        node.tags = updated.tags;
      }
      return updated;
    },

    async remove(docId: string) {
      const { $api } = useNuxtApp();
      await $api(`/documents/${docId}`, { method: 'DELETE' });
      // убрать страницу и её потомков из дерева
      const toRemove = new Set<string>([docId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const n of this.nodes) {
          if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
            toRemove.add(n.id);
            changed = true;
          }
        }
      }
      this.nodes = this.nodes.filter((n) => !toRemove.has(n.id));
      if (this.current && toRemove.has(this.current.id)) this.current = null;
    },
  },
});
