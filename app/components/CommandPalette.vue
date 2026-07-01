<script setup lang="ts">
import { refDebounced } from '@vueuse/core';
import { useWorkspacesStore } from '~/stores/workspaces';
import type {
  DocumentSearchResult,
  SearchResponse,
  TaskSearchResult,
} from '~/types';

// общая форма группы/пункта UCommandPalette — навигационные пункты (to)
// и результаты поиска (onSelect) не пересекаются по форме, поэтому оба
// набора полей опциональны
interface PaletteItem {
  id?: string;
  label: string;
  icon?: string;
  suffix?: string;
  to?: string;
  onSelect?: () => void;
}

interface PaletteGroup {
  id: string;
  label: string;
  ignoreFilter?: boolean;
  items: PaletteItem[];
}

const { isOpen } = useCommandPalette();
const searchTerm = ref('');
const debouncedTerm = refDebounced(searchTerm, 250);
const loading = ref(false);
const results = ref<SearchResponse>({ tasks: [], documents: [], comments: [] });

const workspaces = useWorkspacesStore();
const route = useRoute();

defineShortcuts({
  meta_k: () => {
    isOpen.value = true;
  },
});

async function runSearch(term: string) {
  const workspaceId = workspaces.currentId;
  if (!workspaceId || term.trim().length < 2) {
    results.value = { tasks: [], documents: [], comments: [] };
    return;
  }
  const { $api } = useNuxtApp();
  loading.value = true;
  try {
    results.value = await $api<SearchResponse>(
      `/workspaces/${workspaceId}/search`,
      { query: { q: term.trim() } },
    );
  } finally {
    loading.value = false;
  }
}

watch(debouncedTerm, (term) => runSearch(term));

// сброс при закрытии, чтобы следующее открытие стартовало с чистого поля
watch(isOpen, (open) => {
  if (!open) {
    searchTerm.value = '';
    results.value = { tasks: [], documents: [], comments: [] };
  }
});

function goToTask(task: TaskSearchResult) {
  isOpen.value = false;
  navigateTo(`/projects/${task.project.id}?task=${task.id}`);
}

function goToDocument(doc: DocumentSearchResult) {
  isOpen.value = false;
  navigateTo(`/projects/${doc.project.id}/docs?doc=${doc.id}`);
}

const priorityIcon: Record<string, string> = {
  LOW: 'i-lucide-arrow-down',
  MEDIUM: 'i-lucide-minus',
  HIGH: 'i-lucide-arrow-up',
  URGENT: 'i-lucide-alert-triangle',
};

// статическая навигация, показывается пока запрос пустой
const navigationGroup = computed(() => {
  const projectId = route.params.id as string | undefined;
  const items = [{ label: 'Dashboard', icon: 'i-lucide-house', to: '/' }];
  if (projectId) {
    items.push(
      { label: 'Доска проекта', icon: 'i-lucide-columns-3', to: `/projects/${projectId}` },
      { label: 'Документы проекта', icon: 'i-lucide-files', to: `/projects/${projectId}/docs` },
    );
  }
  return { id: 'navigation', label: 'Навигация', items } satisfies PaletteGroup;
});

const groups = computed<PaletteGroup[]>(() => {
  if (debouncedTerm.value.trim().length < 2) {
    return [navigationGroup.value];
  }
  return [
    {
      id: 'tasks',
      label: 'Задачи',
      ignoreFilter: true,
      items: results.value.tasks.map((t) => ({
        id: t.id,
        label: `${t.project.key}-${t.number} ${t.title}`,
        icon: priorityIcon[t.priority] ?? 'i-lucide-square',
        suffix: t.project.name,
        onSelect: () => goToTask(t),
      })),
    },
    {
      id: 'documents',
      label: 'Документы',
      ignoreFilter: true,
      items: results.value.documents.map((d) => ({
        id: d.id,
        label: d.title,
        icon: d.kind === 'ADR' ? 'i-lucide-git-pull-request-arrow' : 'i-lucide-file-text',
        suffix: `${d.project.key} · ${d.project.name}`,
        onSelect: () => goToDocument(d),
      })),
    },
    {
      id: 'comments',
      label: 'Комментарии',
      ignoreFilter: true,
      items: results.value.comments.map((comment) => ({
        id: comment.id,
        label: comment.body,
        icon: 'i-lucide-message-square',
        suffix: `${comment.task.project.key}-${comment.task.number}`,
        onSelect: () => goToTask({
          id: comment.task.id,
          number: comment.task.number,
          title: comment.task.title,
          priority: 'MEDIUM',
          project: comment.task.project,
        }),
      })),
    },
  ];
});
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :ui="{ content: 'sm:max-w-xl', body: 'p-0 sm:p-0' }"
  >
    <template #content>
      <UCommandPalette
        v-model:search-term="searchTerm"
        :groups="groups"
        :loading="loading"
        placeholder="Искать задачи и документы…"
        class="h-[28rem]"
      >
        <template #empty>
          <p class="py-6 text-center text-sm text-muted">
            {{
              debouncedTerm.trim().length < 2
                ? 'Введите минимум 2 символа для поиска'
                : 'Ничего не найдено'
            }}
          </p>
        </template>
      </UCommandPalette>
    </template>
  </UModal>
</template>
