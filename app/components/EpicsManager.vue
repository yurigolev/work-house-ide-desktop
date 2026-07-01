<script setup lang="ts">
import { useEpicsStore } from '~/stores/epics';
import { EPIC_COLORS, epicDotClass } from '~/utils/epicColor';

const props = defineProps<{ projectId: string }>();

const epics = useEpicsStore();
const open = ref(false);
const showCreate = ref(false);
const newTitle = ref('');
const newColor = ref<string>(EPIC_COLORS[0]);
const creating = ref(false);

watch(open, async (isOpen) => {
  if (isOpen && epics.projectId !== props.projectId) {
    await epics.fetchForProject(props.projectId);
  }
});

async function createEpic() {
  if (!newTitle.value.trim()) return;
  creating.value = true;
  try {
    await epics.create(props.projectId, {
      title: newTitle.value.trim(),
      color: newColor.value,
    });
    newTitle.value = '';
    newColor.value = EPIC_COLORS[0];
    showCreate.value = false;
  } finally {
    creating.value = false;
  }
}

async function removeEpic(id: string) {
  if (confirm('Удалить эпик? У задач останется без привязки.')) {
    await epics.remove(id);
  }
}
</script>

<template>
  <UPopover v-model:open="open">
    <UButton color="neutral" variant="ghost" icon="i-lucide-shapes" label="Эпики" />

    <template #content>
      <div class="w-72 p-2">
        <div class="mb-1 flex items-center justify-between px-1">
          <span class="text-xs font-semibold uppercase tracking-wider text-dimmed">
            Эпики проекта
          </span>
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            icon="i-lucide-plus"
            aria-label="Новый эпик"
            @click="() => { showCreate = !showCreate }"
          />
        </div>

        <div v-if="showCreate" class="mb-2 space-y-2 rounded-lg bg-elevated p-2">
          <UInput v-model="newTitle" autofocus placeholder="Название эпика" size="sm" class="w-full" @keydown.enter="createEpic" />
          <div class="flex flex-wrap gap-1.5 px-0.5">
            <button
              v-for="color in EPIC_COLORS"
              :key="color"
              type="button"
              class="size-5 rounded-full ring-offset-1 ring-offset-default transition"
              :class="[epicDotClass(color), newColor === color ? 'ring-2 ring-primary' : '']"
              :aria-label="`Цвет ${color}`"
              @click="() => { newColor = color }"
            />
          </div>
          <UButton
            block
            size="sm"
            label="Создать"
            :loading="creating"
            @click="createEpic"
          />
        </div>

        <p v-if="!epics.items.length" class="px-1 py-2 text-sm text-muted">
          Пока нет эпиков.
        </p>
        <ul class="space-y-0.5">
          <li
            v-for="epic in epics.items"
            :key="epic.id"
            class="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-elevated"
          >
            <span class="size-2 shrink-0 rounded-full" :class="epicDotClass(epic.color)" />
            <span class="min-w-0 flex-1 truncate text-sm text-highlighted">{{ epic.title }}</span>
            <span class="text-xs text-dimmed">{{ epic._count?.tasks ?? 0 }}</span>
            <UButton
              color="error"
              variant="ghost"
              size="xs"
              icon="i-lucide-trash-2"
              class="opacity-0 group-hover:opacity-100"
              :aria-label="`Удалить эпик ${epic.title}`"
              @click="removeEpic(epic.id)"
            />
          </li>
        </ul>
      </div>
    </template>
  </UPopover>
</template>
