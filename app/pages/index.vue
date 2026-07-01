<script setup lang="ts">
import { useWorkspacesStore } from '~/stores/workspaces';
import { useProjectsStore } from '~/stores/projects';

const wsStore = useWorkspacesStore();
const projectsStore = useProjectsStore();

onMounted(async () => {
  if (!wsStore.loaded) await wsStore.fetchAll();
  if (
    wsStore.currentId &&
    projectsStore.currentWorkspaceId !== wsStore.currentId
  ) {
    await projectsStore.fetchForWorkspace(wsStore.currentId);
  }
});
</script>

<template>
  <div class="thin-scroll h-full overflow-y-auto">
    <header
      class="flex h-16 items-center border-b border-default bg-default px-5 pl-16 md:px-6"
    >
      <div>
        <h1 class="font-semibold text-highlighted">
          {{ wsStore.current?.name ?? 'agentic' }}
        </h1>
        <p class="text-xs text-muted">Обзор пространства</p>
      </div>
    </header>

    <div class="p-5 md:p-6">
      <UEmpty
        v-if="wsStore.loaded && !wsStore.items.length"
        icon="i-lucide-panels-top-left"
        title="Добро пожаловать в agentic"
        description="Создайте первое рабочее пространство через меню слева."
        class="mx-auto mt-20 max-w-lg"
      />

      <section v-else aria-labelledby="projects-heading">
        <div class="mb-4 flex items-end justify-between">
          <div>
            <h2 id="projects-heading" class="font-semibold text-highlighted">
              Проекты
            </h2>
            <p class="mt-0.5 text-sm text-muted">
              Все активные инициативы пространства.
            </p>
          </div>
          <UBadge color="neutral" variant="subtle">
            {{ projectsStore.items.length }}
          </UBadge>
        </div>

        <UEmpty
          v-if="!projectsStore.items.length && !projectsStore.loading"
          icon="i-lucide-folder-plus"
          title="В пространстве пока нет проектов"
          description="Создайте первый проект кнопкой рядом с заголовком «Проекты» в меню."
          class="rounded-xl border border-dashed border-default bg-default py-16"
        />

        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <NuxtLink
            v-for="project in projectsStore.items"
            :key="project.id"
            :to="`/projects/${project.id}`"
            class="group rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <UCard
              class="h-full transition group-hover:-translate-y-0.5 group-hover:shadow-md"
            >
              <div class="mb-4 flex items-start gap-3">
                <div class="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <UIcon name="i-lucide-folder-kanban" class="size-5" />
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <h3 class="truncate font-medium text-highlighted">
                      {{ project.name }}
                    </h3>
                    <UBadge color="neutral" variant="subtle" size="sm">
                      {{ project.key }}
                    </UBadge>
                  </div>
                  <p class="mt-1 line-clamp-2 min-h-10 text-sm text-muted">
                    {{ project.description || 'Без описания' }}
                  </p>
                </div>
              </div>
              <div class="flex items-center justify-between text-xs text-muted">
                <span>{{ project._count?.tasks ?? 0 }} задач</span>
                <UIcon
                  name="i-lucide-arrow-up-right"
                  class="size-4 transition group-hover:text-primary"
                />
              </div>
            </UCard>
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>
