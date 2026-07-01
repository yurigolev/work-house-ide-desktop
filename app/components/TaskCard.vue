<script setup lang="ts">
import type { Task } from '~/types';

const props = defineProps<{ task: Task; projectKey: string }>();
defineEmits<{ open: [task: Task] }>();

const priorityColor = {
  LOW: 'neutral',
  MEDIUM: 'info',
  HIGH: 'warning',
  URGENT: 'error',
} as const;

const priorityLabels: Record<string, string> = {
  LOW: 'Низкий',
  MEDIUM: 'Средний',
  HIGH: 'Высокий',
  URGENT: 'Срочно',
};

const due = computed(() =>
  props.task.dueDate
    ? new Date(props.task.dueDate).toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: 'short',
      })
    : null,
);

const checklistDone = computed(() =>
  (props.task.checklist ?? []).filter((item) => item.done).length,
);
const visibleChecklist = computed(() => (props.task.checklist ?? []).slice(0, 3));
</script>

<template>
  <button
    type="button"
    class="block w-full rounded-lg text-left outline-none transition focus-visible:ring-2 focus-visible:ring-primary"
    :aria-label="`Открыть задачу ${task.title}`"
    @click="$emit('open', task)"
  >
    <UCard
      :ui="{ body: 'p-3 sm:p-3' }"
      class="shadow-xs transition hover:border-primary/50 hover:shadow-sm"
    >
      <p class="mb-1.5 text-sm font-medium leading-snug text-highlighted">
        {{ task.title }}
      </p>
      <div v-if="task.epic" class="mb-2 flex items-center gap-1.5">
        <span class="size-1.5 shrink-0 rounded-full" :class="epicDotClass(task.epic.color)" />
        <span class="truncate text-[11px] text-muted">{{ task.epic.title }}</span>
      </div>
      <div v-if="task.tags?.length" class="mb-2 flex flex-wrap gap-1">
        <UBadge v-for="tag in task.tags" :key="tag.id" color="neutral" variant="subtle" size="sm">{{ tag.name }}</UBadge>
      </div>
      <div
        v-if="task.checklist?.length"
        class="mb-2 space-y-1 rounded-md bg-elevated px-2 py-1.5"
      >
        <div class="mb-1 flex items-center justify-between text-[10px] text-muted">
          <span>Чеклист</span>
          <span>{{ checklistDone }}/{{ task.checklist.length }}</span>
        </div>
        <div
          v-for="item in visibleChecklist"
          :key="item.id"
          class="flex items-start gap-1.5 text-[11px] leading-tight"
        >
          <UIcon
            :name="item.done ? 'i-lucide-square-check-big' : 'i-lucide-square'"
            class="mt-px size-3 shrink-0"
            :class="item.done ? 'text-success' : 'text-dimmed'"
          />
          <span class="line-clamp-1" :class="item.done ? 'text-dimmed line-through' : 'text-toned'">
            {{ item.text }}
          </span>
        </div>
        <p v-if="task.checklist.length > 3" class="text-[10px] text-dimmed">
          + ещё {{ task.checklist.length - 3 }}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-mono text-[11px] text-dimmed">
          {{ projectKey }}-{{ task.number }}
        </span>
        <UBadge
          :color="priorityColor[task.priority]"
          variant="subtle"
          size="sm"
        >
          {{ priorityLabels[task.priority] }}
        </UBadge>
        <span v-if="due" class="flex items-center gap-1 text-[11px] text-muted">
          <UIcon name="i-lucide-calendar" class="size-3.5" />
          {{ due }}
        </span>
        <UAvatar
          v-if="task.assignee"
          :alt="task.assignee.name"
          size="3xs"
          class="ml-auto"
        />
      </div>
    </UCard>
  </button>
</template>
