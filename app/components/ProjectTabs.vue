<script setup lang="ts">
const props = defineProps<{ projectId: string }>();
const route = useRoute();

const tabs = computed(() => [
  {
    label: 'Обзор',
    icon: 'i-lucide-layout-dashboard',
    to: `/projects/${props.projectId}/overview`,
  },
  {
    label: 'Доска',
    icon: 'i-lucide-columns-3',
    to: `/projects/${props.projectId}`,
  },
  {
    label: 'Документы',
    icon: 'i-lucide-files',
    to: `/projects/${props.projectId}/docs`,
  },
  {
    label: 'Файлы',
    icon: 'i-lucide-paperclip',
    to: `/projects/${props.projectId}/files`,
  },
  {
    label: 'Настройки',
    icon: 'i-lucide-settings-2',
    to: `/projects/${props.projectId}/settings`,
  },
]);
</script>

<template>
  <nav class="flex items-center gap-1" aria-label="Разделы проекта">
    <UButton
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      :icon="tab.icon"
      :label="tab.label"
      color="neutral"
      :variant="route.path === tab.to ? 'soft' : 'ghost'"
      size="sm"
    />
  </nav>
</template>
