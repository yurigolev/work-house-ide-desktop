<script setup lang="ts">
import type { Task, TaskPriority } from '~/types';

const props = defineProps<{
  task?: Task | null;
  columnName?: string;
}>();

const emit = defineEmits<{
  save: [payload: {
    title: string;
    description: string | null;
    priority: TaskPriority;
    dueDate: string | null;
  }];
  remove: [id: string];
  close: [];
}>();

const isEdit = computed(() => Boolean(props.task));
const title = ref(props.task?.title ?? '');
const description = ref(props.task?.description ?? '');
const priority = ref<TaskPriority>(props.task?.priority ?? 'MEDIUM');
const dueDate = ref(
  props.task?.dueDate ? props.task.dueDate.slice(0, 10) : '',
);

const priorities: { value: TaskPriority; label: string }[] = [
  { value: 'LOW', label: 'Низкий' },
  { value: 'MEDIUM', label: 'Средний' },
  { value: 'HIGH', label: 'Высокий' },
  { value: 'URGENT', label: 'Срочно' },
];

function save() {
  if (!title.value.trim()) return;
  emit('save', {
    title: title.value.trim(),
    description: description.value.trim() || null,
    priority: priority.value,
    dueDate: dueDate.value ? new Date(dueDate.value).toISOString() : null,
  });
}
</script>

<template>
  <AppModal
    :title="isEdit ? 'Задача' : 'Новая задача'"
    :description="columnName ? `Колонка: ${columnName}` : undefined"
    @close="emit('close')"
  >
    <form class="space-y-4" @submit.prevent="save">
      <UFormField label="Название" required>
        <UInput
          v-model="title"
          autofocus
          required
          placeholder="Что нужно сделать?"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Описание">
        <UTextarea
          v-model="description"
          :rows="4"
          placeholder="Контекст и критерии готовности"
          class="w-full"
        />
      </UFormField>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <UFormField label="Приоритет">
          <USelect
            v-model="priority"
            :items="priorities"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Дедлайн">
          <UInput v-model="dueDate" type="date" class="w-full" />
        </UFormField>
      </div>

      <div class="flex items-center justify-between gap-2 pt-2">
        <UButton
          v-if="isEdit"
          type="button"
          color="error"
          variant="ghost"
          icon="i-lucide-trash-2"
          label="Удалить"
          @click="emit('remove', props.task!.id)"
        />
        <span v-else />
        <div class="flex gap-2">
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            label="Отмена"
            @click="emit('close')"
          />
          <UButton
            type="submit"
            icon="i-lucide-check"
            :label="isEdit ? 'Сохранить' : 'Создать'"
          />
        </div>
      </div>
    </form>
  </AppModal>
</template>
