<script setup lang="ts">
import { useTaskDetailStore } from '~/stores/taskDetail';
import { useBoardStore } from '~/stores/board';
import { useEpicsStore } from '~/stores/epics';
import { useAuthStore } from '~/stores/auth';
import { useTagsStore } from '~/stores/tags';
import { useFilesStore } from '~/stores/files';
import type { TaskPriority, Activity, WorkspaceMember } from '~/types';
import type { TaskUpdateInput } from '~/stores/board';
import { renderMarkdown } from '~/composables/useMarkdown';

const props = defineProps<{ taskId: string; projectKey: string }>();
const emit = defineEmits<{ close: [] }>();

const detail = useTaskDetailStore();
const board = useBoardStore();
const epics = useEpicsStore();
const auth = useAuthStore();
const tags = useTagsStore();
const files = useFilesStore();
const members = ref<WorkspaceMember[]>([]);

const priorities: { value: TaskPriority; label: string }[] = [
  { value: 'LOW', label: 'Низкий' },
  { value: 'MEDIUM', label: 'Средний' },
  { value: 'HIGH', label: 'Высокий' },
  { value: 'URGENT', label: 'Срочно' },
];

const NO_EPIC = '__none__';

const title = ref('');
const description = ref('');
const newComment = ref('');
const newChecklist = ref('');
const descriptionMode = ref<'edit' | 'preview'>('edit');

watch(
  () => detail.task,
  async (task) => {
    title.value = task?.title ?? '';
    description.value = task?.description ?? '';
    if (task && epics.projectId !== task.projectId) {
      await epics.fetchForProject(task.projectId);
    }
    if (task && tags.projectId !== task.projectId) await tags.fetch(task.projectId);
    if (task) {
      members.value = await useNuxtApp().$api<WorkspaceMember[]>(`/projects/${task.projectId}/members`);
      await files.fetch(task.projectId, task.id);
    }
  },
);

// Экземпляр drawer переиспользуется при изменении taskId через deep-link.
watch(
  () => props.taskId,
  (id) => {
    if (id) detail.load(id);
  },
  { immediate: true },
);
onUnmounted(() => detail.reset());

const priorityLabel = (priority: string) =>
  priorities.find((item) => item.value === priority)?.label ?? priority;

const epicOptions = computed(() => [
  { value: NO_EPIC, label: 'Без эпика' },
  ...epics.items.map((e) => ({ value: e.id, label: e.title })),
]);
const assigneeOptions = computed(() => [
  { value: '__none__', label: 'Не назначен' },
  ...members.value.map((member) => ({ value: member.user.id, label: member.user.name })),
]);
const tagOptions = computed(() => tags.items.map((tag) => ({ value: tag.id, label: tag.name })));

async function saveField(patch: TaskUpdateInput) {
  if (!detail.task) return;
  const updated = await board.updateTask(detail.task.id, patch);
  detail.task = { ...detail.task, ...updated };
  await detail.reloadActivity();
}

function onTitleBlur() {
  if (title.value.trim() && title.value !== detail.task?.title) {
    saveField({ title: title.value.trim() });
  }
}

function onDescriptionBlur() {
  if (description.value !== (detail.task?.description ?? '')) {
    saveField({ description: description.value });
  }
}

function setPriority(value: TaskPriority) {
  if (value !== detail.task?.priority) saveField({ priority: value });
}

function setEpic(value: string) {
  const epicId = value === NO_EPIC ? null : value;
  if (epicId !== (detail.task?.epic?.id ?? null)) {
    saveField({ epicId });
  }
}

function setAssignee(value: string) {
  saveField({ assigneeId: value === '__none__' ? null : value });
}

function setTags(values: string[]) {
  saveField({ tagIds: values });
}

async function uploadAttachment(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file && detail.task) await files.upload(detail.task.projectId, file, detail.task.id);
}

function humanSize(size: number) {
  return size < 1024 * 1024 ? `${Math.ceil(size / 1024)} КБ` : `${(size / 1024 / 1024).toFixed(1)} МБ`;
}

function onDue(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  saveField({ dueDate: value ? new Date(value).toISOString() : null });
}

async function submitComment() {
  if (!newComment.value.trim()) return;
  await detail.addComment(newComment.value.trim());
  newComment.value = '';
}

async function submitChecklist() {
  if (!newChecklist.value.trim()) return;
  await detail.addChecklistItem(newChecklist.value.trim());
  newChecklist.value = '';
}

async function removeTask() {
  if (detail.task && confirm('Удалить задачу?')) {
    await board.deleteTask(detail.task.id);
    emit('close');
  }
}

const dueValue = computed(() =>
  detail.task?.dueDate ? detail.task.dueDate.slice(0, 10) : '',
);

const progress = computed(() =>
  detail.checklistTotal
    ? Math.round((detail.checklistDone / detail.checklistTotal) * 100)
    : 0,
);

function activityText(activity: Activity): string {
  const meta = (activity.meta ?? {}) as Record<string, any>;
  switch (activity.type) {
    case 'CREATED':
      return 'создал(а) задачу';
    case 'MOVED':
      return `перенёс(ла): ${meta.from ?? '?'} → ${meta.to ?? '?'}`;
    case 'RENAMED':
      return 'переименовал(а) задачу';
    case 'PRIORITY_CHANGED':
      return `приоритет → ${priorityLabel(meta.to)}`;
    case 'DUE_CHANGED':
      return meta.to ? 'изменил(а) дедлайн' : 'снял(а) дедлайн';
    case 'ASSIGNEE_CHANGED':
      return 'изменил(а) исполнителя';
    case 'DESCRIPTION_CHANGED':
      return 'обновил(а) описание';
    case 'COMMENTED':
      return 'оставил(а) комментарий';
    case 'CHECKLIST_ADDED':
      return `добавил(а) пункт: ${meta.text ?? ''}`;
    case 'CHECKLIST_COMPLETED':
      return `выполнил(а) пункт: ${meta.text ?? ''}`;
    case 'EPIC_CHANGED':
      return meta.to ? 'привязал(а) к эпику' : 'убрал(а) из эпика';
    default:
      return activity.type;
  }
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'только что';
  if (min < 60) return `${min} мин назад`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} ч назад`;
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'short',
  });
}
</script>

<template>
  <USlideover
    :open="true"
    side="right"
    :ui="{ content: 'w-full sm:max-w-2xl' }"
    @update:open="(open) => { if (!open) emit('close') }"
  >
    <template #content>
      <header class="flex h-16 shrink-0 items-center gap-3 border-b border-default px-5">
        <div class="min-w-0 flex-1">
          <p class="font-mono text-xs text-muted">{{ projectKey }}-{{ detail.task?.number ?? '…' }}</p>
          <h2 class="truncate font-semibold text-highlighted">Детали задачи</h2>
        </div>
        <UButton color="neutral" variant="ghost" icon="i-lucide-x" aria-label="Закрыть детали задачи" @click="emit('close')" />
      </header>
      <div v-if="detail.loading" class="flex flex-1 items-center justify-center gap-2 py-16 text-muted">
      <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin" />
      <span class="text-sm">Загрузка задачи…</span>
      </div>

      <div v-else class="thin-scroll flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
      <div class="flex items-start gap-2">
        <UInput
          v-model="title"
          variant="none"
          class="min-w-0 flex-1"
          :ui="{ base: 'text-lg font-semibold' }"
          aria-label="Название задачи"
          @blur="onTitleBlur"
          @keydown.enter="onTitleBlur"
        />
        <UTooltip text="Удалить задачу">
          <UButton
            color="error"
            variant="ghost"
            icon="i-lucide-trash-2"
            aria-label="Удалить задачу"
            @click="removeTask"
          />
        </UTooltip>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <UFormField label="Приоритет">
          <USelect
            :model-value="detail.task?.priority"
            :items="priorities"
            class="w-full"
            @update:model-value="setPriority($event as TaskPriority)"
          />
        </UFormField>
        <UFormField label="Дедлайн">
          <UInput
            type="date"
            :model-value="dueValue"
            class="w-full"
            @change="onDue"
          />
        </UFormField>
        <UFormField label="Эпик">
          <USelect
            :model-value="detail.task?.epic?.id ?? NO_EPIC"
            :items="epicOptions"
            class="w-full"
            @update:model-value="setEpic($event as string)"
          />
        </UFormField>
        <UFormField label="Исполнитель">
          <USelect :model-value="detail.task?.assignee?.id ?? '__none__'" :items="assigneeOptions" class="w-full" @update:model-value="setAssignee($event as string)" />
        </UFormField>
      </div>

      <UFormField label="Теги">
        <USelectMenu
          :model-value="detail.task?.tags.map((tag) => tag.id) ?? []"
          :items="tagOptions"
          multiple
          value-key="value"
          class="w-full"
          placeholder="Выберите теги"
          @update:model-value="setTags($event as string[])"
        />
      </UFormField>

      <UFormField label="Описание">
        <template #hint><button type="button" class="text-primary" @click="descriptionMode = descriptionMode === 'edit' ? 'preview' : 'edit'">{{ descriptionMode === 'edit' ? 'Просмотр' : 'Редактор' }}</button></template>
        <UTextarea
          v-if="descriptionMode === 'edit'"
          v-model="description"
          :rows="4"
          placeholder="Добавьте описание"
          class="w-full"
          @blur="onDescriptionBlur"
        />
        <article v-else class="md-body min-h-24 rounded-lg border border-default bg-default p-4" v-html="renderMarkdown(description)" />
      </UFormField>

      <USeparator />

      <section aria-labelledby="attachments-heading">
        <div class="mb-3 flex items-center justify-between">
          <h3 id="attachments-heading" class="text-sm font-semibold text-highlighted">Вложения</h3>
          <label class="cursor-pointer"><UButton as="span" color="neutral" variant="soft" size="sm" icon="i-lucide-paperclip" label="Прикрепить" /><input type="file" class="sr-only" @change="uploadAttachment" /></label>
        </div>
        <ul class="space-y-1">
          <li v-for="file in files.items" :key="file.id" class="flex items-center gap-2 rounded-lg bg-elevated px-3 py-2">
            <UIcon name="i-lucide-file" class="size-4 text-muted" /><span class="min-w-0 flex-1 truncate text-sm text-highlighted">{{ file.name }}</span><span class="text-xs text-muted">{{ humanSize(file.size) }}</span><UButton color="error" variant="ghost" size="xs" icon="i-lucide-x" aria-label="Удалить вложение" @click="files.remove(file.id)" />
          </li>
          <p v-if="!files.items.length" class="text-sm text-muted">Вложений пока нет.</p>
        </ul>
      </section>

      <USeparator />

      <section aria-labelledby="checklist-heading">
        <div class="mb-3 flex items-center justify-between">
          <h3 id="checklist-heading" class="text-sm font-semibold text-highlighted">
            Чеклист
          </h3>
          <UBadge color="neutral" variant="subtle">
            {{ detail.checklistDone }}/{{ detail.checklistTotal }}
          </UBadge>
        </div>
        <UProgress
          v-if="detail.checklistTotal"
          :model-value="progress"
          size="sm"
          class="mb-3"
        />
        <ul class="mb-3 space-y-1">
          <li
            v-for="item in detail.checklist"
            :key="item.id"
            class="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-elevated"
          >
            <UCheckbox
              :model-value="item.done"
              :aria-label="item.text"
              @update:model-value="detail.toggleChecklistItem(item.id, Boolean($event))"
            />
            <span
              class="min-w-0 flex-1 text-sm"
              :class="item.done ? 'text-dimmed line-through' : 'text-highlighted'"
            >
              {{ item.text }}
            </span>
            <UButton
              color="error"
              variant="ghost"
              size="xs"
              icon="i-lucide-x"
              :aria-label="`Удалить пункт ${item.text}`"
              class="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
              @click="detail.deleteChecklistItem(item.id)"
            />
          </li>
        </ul>
        <form class="flex gap-2" @submit.prevent="submitChecklist">
          <UInput
            v-model="newChecklist"
            icon="i-lucide-list-plus"
            placeholder="Новый пункт"
            class="flex-1"
          />
          <UButton
            type="submit"
            color="neutral"
            variant="soft"
            icon="i-lucide-plus"
            label="Добавить"
          />
        </form>
      </section>

      <section aria-labelledby="comments-heading">
        <h3 id="comments-heading" class="mb-3 text-sm font-semibold text-highlighted">
          Комментарии
        </h3>
        <div class="mb-3 space-y-3">
          <div v-for="comment in detail.comments" :key="comment.id" class="group flex gap-2">
            <UAvatar :alt="comment.author.name" size="sm" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="text-sm font-medium text-highlighted">
                  {{ comment.author.name }}
                </span>
                <span class="text-xs text-dimmed">{{ timeAgo(comment.createdAt) }}</span>
                <UButton
                  v-if="comment.author.id === auth.user?.id"
                  color="error"
                  variant="ghost"
                  size="xs"
                  icon="i-lucide-trash-2"
                  aria-label="Удалить комментарий"
                  class="ml-auto opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                  @click="detail.deleteComment(comment.id)"
                />
              </div>
              <p class="whitespace-pre-wrap text-sm text-toned">{{ comment.body }}</p>
            </div>
          </div>
          <p v-if="!detail.comments.length" class="text-sm text-muted">
            Пока нет комментариев.
          </p>
        </div>
        <form class="flex gap-2" @submit.prevent="submitComment">
          <UInput
            v-model="newComment"
            icon="i-lucide-message-square"
            placeholder="Написать комментарий"
            class="flex-1"
          />
          <UButton type="submit" icon="i-lucide-send" label="Отправить" />
        </form>
      </section>

      <USeparator />

      <section aria-labelledby="history-heading">
        <h3 id="history-heading" class="mb-3 text-sm font-semibold text-highlighted">
          История
        </h3>
        <ul class="space-y-2">
          <li
            v-for="activity in detail.activity"
            :key="activity.id"
            class="flex items-center gap-2 text-xs text-muted"
          >
            <span class="size-1.5 shrink-0 rounded-full bg-accented" />
            <span class="font-medium text-toned">{{ activity.actor.name }}</span>
            <span>{{ activityText(activity) }}</span>
            <span class="ml-auto text-dimmed">{{ timeAgo(activity.createdAt) }}</span>
          </li>
        </ul>
      </section>
      </div>
    </template>
  </USlideover>
</template>
