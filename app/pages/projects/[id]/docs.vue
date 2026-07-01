<script setup lang="ts">
import { useDocumentsStore } from '~/stores/documents';
import { useProjectsStore } from '~/stores/projects';
import { renderMarkdown } from '~/composables/useMarkdown';
import type { Project } from '~/types';
import { useTagsStore } from '~/stores/tags';

const route = useRoute();
const docs = useDocumentsStore();
const projectsStore = useProjectsStore();
const tags = useTagsStore();

const projectId = computed(() => route.params.id as string);
const project = ref<Project | null>(null);
const mode = ref<'edit' | 'preview'>('preview');
const title = ref('');
const content = ref('');
const saving = ref(false);
const savedAt = ref<string | null>(null);
const showCreatePage = ref(false);
const createParentId = ref<string | undefined>();
const newPageTitle = ref('');
const newPageKind = ref<'DOC' | 'ADR'>('DOC');
const category = ref('');
const selectedTagIds = ref<string[]>([]);

async function load() {
  project.value = await projectsStore.fetchOne(projectId.value);
  await docs.fetchTree(projectId.value);
  await tags.fetch(projectId.value);
  // deep-link из поиска: ?doc=<id> открывает конкретную страницу
  const docId = route.query.doc;
  if (typeof docId === 'string' && docs.nodes.some((n) => n.id === docId)) {
    await openDoc(docId);
  } else if (docs.nodes.length && !docs.current) {
    await openDoc(docs.nodes[0]!.id);
  }
}

onMounted(load);
watch(projectId, load);

async function openDoc(id: string) {
  const doc = await docs.open(id);
  title.value = doc.title;
  content.value = doc.content;
  category.value = doc.category ?? '';
  selectedTagIds.value = doc.tags.map((tag) => tag.id);
  mode.value = doc.content ? 'preview' : 'edit';
}

function openCreatePage(parentId?: string) {
  createParentId.value = parentId;
  newPageTitle.value = '';
  showCreatePage.value = true;
  newPageKind.value = 'DOC';
}

async function createPage() {
  if (!newPageTitle.value.trim()) return;
  const doc = await docs.create(newPageTitle.value.trim(), createParentId.value, newPageKind.value);
  showCreatePage.value = false;
  await openDoc(doc.id);
  if (newPageKind.value === 'ADR') {
    content.value = '## Проблема\n\nОпишите контекст и ограничение.\n\n## Решение\n\nЗафиксируйте принятое решение.\n\n## Обоснование\n\nПочему выбран этот вариант и какие альтернативы рассмотрены.\n';
    await save();
  }
  mode.value = 'edit';
}

async function save() {
  if (!docs.current) return;
  saving.value = true;
  try {
    await docs.save(docs.current.id, {
      title: title.value.trim() || 'Без названия',
      content: content.value,
      category: category.value.trim(),
      tagIds: selectedTagIds.value,
    });
    savedAt.value = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } finally {
    saving.value = false;
  }
}

async function removePage() {
  if (
    docs.current &&
    confirm(`Удалить страницу «${docs.current.title}» и все вложенные страницы?`)
  ) {
    await docs.remove(docs.current.id);
    title.value = '';
    content.value = '';
  }
}

const rendered = computed(() => {
  const linked = content.value.replace(/\[\[([^\]]+)\]\]/g, (_match, title: string) => {
    const node = docs.nodes.find((item) => item.title.toLowerCase() === title.trim().toLowerCase());
    return node ? `[${title}](/projects/${projectId.value}/docs?doc=${node.id})` : `**${title}**`;
  });
  return renderMarkdown(linked);
});

watch(() => route.query.doc, async (id) => {
  if (typeof id === 'string' && id !== docs.current?.id) await openDoc(id);
});

const tagOptions = computed(() => tags.items.map((tag) => ({ label: tag.name, value: tag.id })));
</script>

<template>
  <div class="flex h-full flex-col">
    <header
      class="flex min-h-16 shrink-0 flex-wrap items-center gap-3 border-b border-default bg-default px-5 py-2 pl-16 md:px-6"
    >
      <UBadge color="neutral" variant="subtle">{{ project?.key }}</UBadge>
      <h1 class="font-semibold text-highlighted">{{ project?.name }}</h1>
      <ProjectTabs :project-id="projectId" class="order-3 w-full sm:order-none sm:ml-3 sm:w-auto" />
    </header>

    <div class="flex min-h-0 flex-1 overflow-hidden">
      <aside class="flex w-64 shrink-0 flex-col border-r border-default bg-default">
        <div class="flex items-center justify-between border-b border-default px-3 py-2.5">
          <span class="text-xs font-semibold uppercase tracking-wider text-dimmed">
            Страницы
          </span>
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            icon="i-lucide-file-plus-2"
            label="Страница"
            @click="openCreatePage()"
          />
        </div>
        <div class="thin-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
          <UEmpty
            v-if="!docs.nodes.length"
            icon="i-lucide-files"
            title="Нет страниц"
            description="Создайте первую"
            size="sm"
            :ui="{ root: 'py-10', title: 'text-sm', description: 'text-xs' }"
          />
          <DocTreeItem
            v-for="node in docs.tree"
            :key="node.id"
            :node="node"
            :active-id="docs.current?.id ?? null"
            @select="openDoc"
            @add-child="openCreatePage"
          />
        </div>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col overflow-hidden bg-muted">
        <UEmpty
          v-if="!docs.current"
          icon="i-lucide-panel-right-open"
          title="Выберите страницу"
          description="Или создайте новую в панели слева."
          class="m-auto"
        />

        <template v-else>
          <div
            class="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-default bg-default px-4 py-2"
          >
            <UInput
              v-model="title"
              variant="none"
              placeholder="Заголовок страницы"
              class="min-w-48 flex-1"
              :ui="{ base: 'text-base font-semibold' }"
              @blur="save"
            />
            <UInput v-model="category" placeholder="Категория" class="w-36" @blur="save" />
            <USelectMenu v-model="selectedTagIds" :items="tagOptions" multiple value-key="value" placeholder="Теги" class="w-44" @update:model-value="save" />
            <span v-if="savedAt" class="hidden text-xs text-dimmed lg:inline">
              Сохранено в {{ savedAt }}
            </span>
            <UFieldGroup>
              <UButton
                color="neutral"
                :variant="mode === 'edit' ? 'soft' : 'outline'"
                icon="i-lucide-square-pen"
                label="Редактор"
                size="sm"
                @click="() => { mode = 'edit' }"
              />
              <UButton
                color="neutral"
                :variant="mode === 'preview' ? 'soft' : 'outline'"
                icon="i-lucide-eye"
                label="Просмотр"
                size="sm"
                @click="() => { mode = 'preview' }"
              />
            </UFieldGroup>
            <UButton
              icon="i-lucide-save"
              label="Сохранить"
              size="sm"
              :loading="saving"
              @click="save"
            />
            <UTooltip text="Удалить страницу">
              <UButton
                color="error"
                variant="ghost"
                size="sm"
                icon="i-lucide-trash-2"
                aria-label="Удалить страницу"
                @click="removePage"
              />
            </UTooltip>
          </div>

          <div class="thin-scroll min-h-0 flex-1 overflow-y-auto">
            <UTextarea
              v-if="mode === 'edit'"
              v-model="content"
              variant="none"
              autoresize
              :rows="24"
              class="min-h-full w-full bg-default"
              :ui="{ base: 'min-h-full resize-none rounded-none p-6 font-mono text-sm leading-relaxed' }"
              placeholder="# Заголовок\n\nПишите в Markdown…"
              @blur="save"
            />
            <article
              v-else
              class="md-body mx-auto min-h-full max-w-3xl bg-default p-6 md:p-8"
              v-html="rendered"
            />
          </div>
        </template>
      </div>
    </div>

    <AppModal
      v-if="showCreatePage"
      :title="createParentId ? 'Вложенная страница' : 'Новая страница'"
      description="Название можно изменить позже."
      @close="showCreatePage = false"
    >
      <form class="space-y-4" @submit.prevent="createPage">
        <UFormField label="Название" required>
          <UInput
            v-model="newPageTitle"
            autofocus
            required
            placeholder="Например, Архитектура"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Тип">
          <USelect v-model="newPageKind" :items="[{ label: 'Документация', value: 'DOC' }, { label: 'ADR', value: 'ADR' }]" class="w-full" />
        </UFormField>
        <UAlert v-if="newPageKind === 'ADR'" color="info" variant="soft" icon="i-lucide-git-pull-request-arrow" description="Используйте разделы: Проблема, Решение, Обоснование." />
        <div class="flex justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            label="Отмена"
            @click="() => { showCreatePage = false }"
          />
          <UButton type="submit" icon="i-lucide-file-plus-2" label="Создать" />
        </div>
      </form>
    </AppModal>
  </div>
</template>
