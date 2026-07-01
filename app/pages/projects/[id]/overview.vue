<script setup lang="ts">
import { useProjectsStore } from '~/stores/projects';
import type { Project, ProjectDashboard } from '~/types';
const route = useRoute();
const projectId = computed(() => route.params.id as string);
const project = ref<Project | null>(null);
const dashboard = ref<ProjectDashboard | null>(null);
onMounted(async () => {
  project.value = await useProjectsStore().fetchOne(projectId.value);
  dashboard.value = await useNuxtApp().$api<ProjectDashboard>(`/projects/${projectId.value}/dashboard`);
});
</script>

<template>
  <div class="thin-scroll h-full overflow-y-auto">
    <header class="flex min-h-16 flex-wrap items-center gap-3 border-b border-default bg-default px-5 py-2 pl-16 md:px-6">
      <UBadge color="neutral" variant="subtle">{{ project?.key }}</UBadge><h1 class="font-semibold text-highlighted">{{ project?.name }}</h1><ProjectTabs :project-id="projectId" class="order-3 w-full sm:order-none sm:ml-3 sm:w-auto" />
    </header>
    <div class="mx-auto max-w-6xl space-y-5 p-5 md:p-6">
      <div class="grid gap-4 sm:grid-cols-3">
        <UCard><p class="text-sm text-muted">Всего задач</p><p class="mt-2 text-3xl font-semibold text-highlighted">{{ dashboard?.total ?? 0 }}</p></UCard>
        <UCard><p class="text-sm text-muted">Дедлайн на неделе</p><p class="mt-2 text-3xl font-semibold text-warning">{{ dashboard?.dueSoon ?? 0 }}</p></UCard>
        <UCard><p class="text-sm text-muted">Просрочено</p><p class="mt-2 text-3xl font-semibold text-error">{{ dashboard?.overdue ?? 0 }}</p></UCard>
      </div>
      <div class="grid gap-5 lg:grid-cols-2">
        <UCard><template #header><h2 class="font-semibold text-highlighted">По статусам</h2></template><div class="space-y-3"><div v-for="column in dashboard?.byColumn" :key="column.id" class="flex items-center gap-3"><span class="min-w-28 text-sm text-muted">{{ column.name }}</span><UProgress :model-value="dashboard?.total ? column._count.tasks / dashboard.total * 100 : 0" class="flex-1" /><UBadge color="neutral" variant="subtle">{{ column._count.tasks }}</UBadge></div></div></UCard>
        <UCard><template #header><h2 class="font-semibold text-highlighted">Последние изменения</h2></template><ul class="space-y-3"><li v-for="event in dashboard?.recent" :key="event.id" class="flex gap-3 text-sm"><UAvatar :alt="event.actor.name" size="xs" /><div class="min-w-0"><p class="truncate text-highlighted"><span class="font-medium">{{ event.actor.name }}</span> · {{ event.type }}</p><NuxtLink :to="`/projects/${projectId}?task=${event.task.id}`" class="text-xs text-primary">{{ project?.key }}-{{ event.task.number }} {{ event.task.title }}</NuxtLink></div></li><p v-if="!dashboard?.recent.length" class="text-sm text-muted">Изменений пока нет.</p></ul></UCard>
      </div>
    </div>
  </div>
</template>
