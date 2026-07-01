<script setup lang="ts">
import { VueDraggable } from 'vue-draggable-plus';
import { useBoardStore } from '~/stores/board';
import { useProjectsStore } from '~/stores/projects';
import type { Project, Task, TaskPriority, ColumnWithTasks } from '~/types';
import { useTagsStore } from '~/stores/tags';

const route = useRoute();
const board = useBoardStore();
const projectsStore = useProjectsStore();
const tags = useTagsStore();

const projectId = computed(() => route.params.id as string);
const project = ref<Project | null>(null);
const modal = reactive<{
  open: boolean;
  columnId: string | null;
  columnName: string;
}>({ open: false, columnId: null, columnName: '' });
const detailTaskId = ref<string | null>(null);
const showAddColumn = ref(false);
const newColumnName = ref('');
const search = ref('');
const priorityFilter = ref<string>('ALL');
const tagFilter = ref<string>('ALL');

async function load() {
  project.value = await projectsStore.fetchOne(projectId.value);
  await board.fetchBoard(projectId.value);
  await tags.fetch(projectId.value);
  // deep-link из поиска/уведомлений: ?task=<id> открывает карточку сразу
  const taskId = route.query.task;
  if (typeof taskId === 'string') detailTaskId.value = taskId;
}

function matchesFilter(task: Task) {
  const query = search.value.trim().toLowerCase();
  return (!query || task.title.toLowerCase().includes(query) || task.description?.toLowerCase().includes(query))
    && (priorityFilter.value === 'ALL' || task.priority === priorityFilter.value)
    && (tagFilter.value === 'ALL' || task.tags.some((tag) => tag.id === tagFilter.value));
}

const priorityOptions = [
  { label: 'Все приоритеты', value: 'ALL' },
  { label: 'Низкий', value: 'LOW' }, { label: 'Средний', value: 'MEDIUM' },
  { label: 'Высокий', value: 'HIGH' }, { label: 'Срочно', value: 'URGENT' },
];
const tagOptions = computed(() => [{ label: 'Все теги', value: 'ALL' }, ...tags.items.map((tag) => ({ label: tag.name, value: tag.id }))]);

onMounted(load);
watch(projectId, load);

function openCreate(column: ColumnWithTasks) {
  modal.open = true;
  modal.columnId = column.id;
  modal.columnName = column.name;
}

function openEdit(task: Task) {
  detailTaskId.value = task.id;
}

function closeDetail() {
  detailTaskId.value = null;
  if (route.query.task) navigateTo({ query: {} });
}

async function onSave(payload: {
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
}) {
  if (modal.columnId) {
    await board.createTask({
      title: payload.title,
      columnId: modal.columnId,
      priority: payload.priority,
      ...(payload.description ? { description: payload.description } : {}),
      ...(payload.dueDate ? { dueDate: payload.dueDate } : {}),
    });
  }
  modal.open = false;
}

async function onDragEnd(evt: any) {
  const id = evt.item?.dataset?.id as string | undefined;
  const colId = evt.to?.dataset?.col as string | undefined;
  if (id && colId) await board.persistMove(id, colId, evt.newIndex);
}

async function addColumn() {
  if (!newColumnName.value.trim()) return;
  await board.createColumn(newColumnName.value.trim());
  newColumnName.value = '';
  showAddColumn.value = false;
}

async function removeColumn(column: ColumnWithTasks) {
  if (confirm(`Удалить колонку «${column.name}»? Все её задачи будут удалены.`)) {
    await board.deleteColumn(column.id);
  }
}
</script>

<template>
  <div class="flex h-full flex-col">
    <header
      class="flex min-h-16 shrink-0 flex-wrap items-center gap-3 border-b border-default bg-default px-5 py-2 pl-16 md:px-6"
    >
      <UBadge color="neutral" variant="subtle">{{ project?.key }}</UBadge>
      <h1 class="font-semibold text-highlighted">{{ project?.name }}</h1>
      <ProjectTabs :project-id="projectId" class="order-3 w-full sm:order-none sm:ml-3 sm:w-auto" />
      <EpicsManager :project-id="projectId" class="ml-auto" />
      <UButton
        icon="i-lucide-plus"
        label="Колонка"
        variant="soft"
        data-testid="add-column"
        @click="() => { showAddColumn = true }"
      />
    </header>

    <div class="flex shrink-0 flex-wrap items-center gap-2 border-b border-default bg-default px-4 py-2">
      <UInput v-model="search" icon="i-lucide-search" placeholder="Фильтр задач" class="w-56" />
      <USelect v-model="priorityFilter" :items="priorityOptions" class="w-44" />
      <USelect v-model="tagFilter" :items="tagOptions" class="w-40" />
      <UButton v-if="search || priorityFilter !== 'ALL' || tagFilter !== 'ALL'" color="neutral" variant="ghost" icon="i-lucide-filter-x" label="Сбросить" @click="() => { search = ''; priorityFilter = 'ALL'; tagFilter = 'ALL' }" />
    </div>

    <div v-if="board.loading" class="flex gap-4 p-4">
      <USkeleton v-for="index in 3" :key="index" class="h-72 w-72 shrink-0 rounded-xl" />
    </div>

    <div
      v-else
      class="thin-scroll flex flex-1 items-start gap-4 overflow-x-auto p-4"
    >
      <section
        v-for="column in board.columns"
        :key="column.id"
        class="flex max-h-full w-72 shrink-0 flex-col rounded-xl border border-default bg-elevated dark:border-accented dark:bg-accented/40"
        :aria-label="`Колонка ${column.name}`"
      >
        <div class="flex items-center justify-between gap-2 px-3 py-2.5">
          <div class="flex min-w-0 items-center gap-2">
            <h2 class="truncate text-sm font-semibold text-highlighted">
              {{ column.name }}
            </h2>
            <UBadge color="neutral" variant="subtle" size="sm">
              {{ column.tasks.length }}
            </UBadge>
          </div>
          <UTooltip text="Удалить колонку">
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              icon="i-lucide-trash-2"
              class="text-dimmed hover:text-error"
              :aria-label="`Удалить колонку ${column.name}`"
              @click="removeColumn(column)"
            />
          </UTooltip>
        </div>

        <VueDraggable
          v-model="column.tasks"
          group="tasks"
          :animation="150"
          :data-col="column.id"
          class="thin-scroll min-h-10 flex-1 space-y-2 overflow-y-auto px-2 pb-2"
          @end="onDragEnd"
        >
          <div
            v-for="element in column.tasks"
            :key="element.id"
            :data-id="element.id"
            v-show="matchesFilter(element)"
          >
            <TaskCard
              :task="element"
              :project-key="project?.key ?? ''"
              @open="openEdit"
            />
          </div>
        </VueDraggable>

        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-plus"
          label="Задача"
          class="m-2 mt-0 justify-start"
          :data-testid="`add-task-${column.id}`"
          @click="openCreate(column)"
        />
      </section>

      <UEmpty
        v-if="!board.columns.length"
        icon="i-lucide-columns-3"
        title="На доске нет колонок"
        description="Добавьте первую колонку, чтобы начать работу."
        class="mx-auto mt-16"
      />
    </div>

    <TaskModal
      v-if="modal.open"
      :column-name="modal.columnName"
      @save="onSave"
      @close="modal.open = false"
    />

    <TaskDetailModal
      v-if="detailTaskId"
      :task-id="detailTaskId"
      :project-key="project?.key ?? ''"
      @close="closeDetail"
    />

    <AppModal
      v-if="showAddColumn"
      title="Новая колонка"
      description="Используйте название этапа рабочего процесса."
      @close="showAddColumn = false"
    >
      <form class="space-y-4" @submit.prevent="addColumn">
        <UFormField label="Название" required>
          <UInput
            v-model="newColumnName"
            autofocus
            required
            placeholder="Например, Проверка"
            class="w-full"
          />
        </UFormField>
        <div class="flex justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            label="Отмена"
            @click="() => { showAddColumn = false }"
          />
          <UButton type="submit" icon="i-lucide-plus" label="Добавить" />
        </div>
      </form>
    </AppModal>
  </div>
</template>
