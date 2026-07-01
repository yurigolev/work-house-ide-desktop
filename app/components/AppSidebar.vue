<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import { useWorkspacesStore } from '~/stores/workspaces';
import { useProjectsStore } from '~/stores/projects';

const auth = useAuthStore();
const wsStore = useWorkspacesStore();
const projectsStore = useProjectsStore();
const route = useRoute();

const switcherOpen = ref(false);
const showCreateWs = ref(false);
const showCreateProject = ref(false);
const creatingWorkspace = ref(false);
const creatingProject = ref(false);

const newWsName = ref('');
const newProject = reactive({ name: '', key: '', description: '' });
const formError = ref('');
const avatarSrc = computed(() => auth.user?.avatarUrl
  ? `${(useRuntimeConfig().public.apiBase as string).replace(/\/api$/, '')}${auth.user.avatarUrl}`
  : undefined);

onMounted(async () => {
  if (!wsStore.loaded) await wsStore.fetchAll();
});

watch(
  () => wsStore.currentId,
  async (id) => {
    if (id) await projectsStore.fetchForWorkspace(id);
  },
  { immediate: true },
);

function selectWorkspace(id: string) {
  wsStore.setCurrent(id);
  switcherOpen.value = false;
}

function openCreateWorkspace() {
  switcherOpen.value = false;
  showCreateWs.value = true;
}

function openCreateProject() {
  if (!wsStore.currentId) return;
  formError.value = '';
  showCreateProject.value = true;
}

async function createWorkspace() {
  if (!newWsName.value.trim()) return;
  creatingWorkspace.value = true;
  try {
    await wsStore.create(newWsName.value.trim());
    newWsName.value = '';
    showCreateWs.value = false;
  } finally {
    creatingWorkspace.value = false;
  }
}

async function createProject() {
  if (!wsStore.currentId) return;
  formError.value = '';
  creatingProject.value = true;
  try {
    const project = await projectsStore.create(wsStore.currentId, {
      name: newProject.name.trim(),
      key: newProject.key.trim().toUpperCase(),
      description: newProject.description.trim() || undefined,
    });
    showCreateProject.value = false;
    newProject.name = '';
    newProject.key = '';
    newProject.description = '';
    await navigateTo(`/projects/${project.id}`);
  } catch (e: any) {
    const msg = e?.data?.message;
    formError.value = Array.isArray(msg) ? msg.join(', ') : (msg ?? 'Ошибка');
  } finally {
    creatingProject.value = false;
  }
}

async function logout() {
  await auth.logout();
  await navigateTo('/login');
}
</script>

<template>
  <aside
    class="flex h-screen w-72 shrink-0 flex-col border-r border-default bg-default"
  >
    <div class="flex h-16 items-center gap-3 border-b border-default px-4">
      <div class="grid size-9 place-items-center rounded-xl bg-primary text-inverted">
        <UIcon name="i-lucide-orbit" class="size-5" />
      </div>
      <div class="min-w-0">
        <p class="font-semibold tracking-tight text-highlighted">agentic</p>
        <p class="text-xs text-muted">Developer workspace</p>
      </div>
    </div>

    <div class="px-3 pt-3">
      <UButton
        color="neutral"
        variant="outline"
        block
        icon="i-lucide-search"
        label="Поиск"
        class="justify-start"
        @click="useCommandPalette().open()"
      >
        <template #trailing>
          <span class="ml-auto flex items-center gap-0.5">
            <UKbd value="meta" />
            <UKbd value="K" />
          </span>
        </template>
      </UButton>
    </div>

    <div class="px-3 py-3">
      <UPopover v-model:open="switcherOpen">
        <UButton
          color="neutral"
          variant="soft"
          block
          trailing-icon="i-lucide-chevrons-up-down"
          :label="wsStore.current?.name ?? 'Выберите пространство'"
          class="justify-between"
          :aria-expanded="switcherOpen"
        />

        <template #content>
          <div class="w-64 space-y-1 p-1.5">
            <UButton
              v-for="workspace in wsStore.items"
              :key="workspace.id"
              color="neutral"
              variant="ghost"
              block
              :label="workspace.name"
              :trailing-icon="
                workspace.id === wsStore.currentId ? 'i-lucide-check' : undefined
              "
              class="justify-between"
              @click="selectWorkspace(workspace.id)"
            />
            <USeparator />
            <UButton
              color="primary"
              variant="ghost"
              block
              icon="i-lucide-plus"
              label="Новое пространство"
              class="justify-start"
              @click="openCreateWorkspace"
            />
          </div>
        </template>
      </UPopover>
    </div>

    <div class="flex min-h-0 flex-1 flex-col px-3">
      <div class="mb-2 flex items-center justify-between px-2">
        <span class="text-xs font-semibold uppercase tracking-wider text-dimmed">
          Проекты
        </span>
        <UTooltip text="Новый проект">
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            icon="i-lucide-plus"
            aria-label="Новый проект"
            :disabled="!wsStore.currentId"
            @click="openCreateProject"
          />
        </UTooltip>
      </div>

      <div class="thin-scroll min-h-0 flex-1 space-y-1 overflow-y-auto">
        <div v-if="projectsStore.loading" class="space-y-2 px-2 py-1">
          <USkeleton class="h-8 w-full" />
          <USkeleton class="h-8 w-4/5" />
        </div>

        <UEmpty
          v-else-if="!projectsStore.items.length"
          icon="i-lucide-folder-kanban"
          title="Пока нет проектов"
          description="Создайте первый проект"
          size="sm"
          :ui="{ root: 'py-8', title: 'text-sm', description: 'text-xs' }"
        />

        <UButton
          v-for="project in projectsStore.items"
          v-else
          :key="project.id"
          :to="`/projects/${project.id}`"
          color="neutral"
          :variant="route.params.id === project.id ? 'soft' : 'ghost'"
          block
          class="justify-start"
        >
          <template #leading>
            <UBadge color="neutral" variant="subtle" size="sm">
              {{ project.key }}
            </UBadge>
          </template>
          <span class="truncate">{{ project.name }}</span>
        </UButton>
      </div>
    </div>

    <div class="space-y-2 border-t border-default p-3">
      <UButton
        to="/settings"
        color="neutral"
        :variant="route.path === '/settings' ? 'soft' : 'ghost'"
        block
        icon="i-lucide-settings"
        label="Настройки"
        class="justify-start"
      />
      <div class="flex items-center gap-2 rounded-xl bg-elevated p-2">
        <UAvatar :src="avatarSrc" :alt="auth.user?.name ?? 'Пользователь'" size="sm" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium text-highlighted">
            {{ auth.user?.name }}
          </p>
          <p class="truncate text-xs text-muted">{{ auth.user?.email }}</p>
        </div>
        <UColorModeButton
          color="neutral"
          variant="ghost"
          size="sm"
          aria-label="Переключить тему"
        />
      </div>
      <UButton
        color="neutral"
        variant="ghost"
        block
        icon="i-lucide-log-out"
        label="Выйти"
        class="justify-start"
        @click="logout"
      />
    </div>

    <AppModal
      v-if="showCreateWs"
      title="Новое пространство"
      description="Пространство объединяет связанные проекты."
      @close="showCreateWs = false"
    >
      <form class="space-y-4" @submit.prevent="createWorkspace">
        <UFormField label="Название" required>
          <UInput
            v-model="newWsName"
            autofocus
            required
            placeholder="Название пространства"
            class="w-full"
          />
        </UFormField>
        <div class="flex justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            label="Отмена"
            @click="() => { showCreateWs = false }"
          />
          <UButton
            type="submit"
            label="Создать"
            :loading="creatingWorkspace"
          />
        </div>
      </form>
    </AppModal>

    <AppModal
      v-if="showCreateProject"
      title="Новый проект"
      description="Код будет использоваться в номерах задач."
      @close="showCreateProject = false"
    >
      <form class="space-y-4" @submit.prevent="createProject">
        <UAlert
          v-if="formError"
          color="error"
          variant="soft"
          icon="i-lucide-circle-alert"
          :description="formError"
        />
        <UFormField label="Название" required>
          <UInput
            v-model="newProject.name"
            autofocus
            required
            placeholder="Price Tracker"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Код проекта" hint="2–10 заглавных символов" required>
          <UInput
            v-model="newProject.key"
            required
            minlength="2"
            maxlength="10"
            pattern="[A-Za-z0-9]+"
            placeholder="PRC"
            class="w-full uppercase"
          />
        </UFormField>
        <UFormField label="Описание">
          <UTextarea
            v-model="newProject.description"
            :rows="3"
            placeholder="Коротко о цели проекта"
            class="w-full"
          />
        </UFormField>
        <div class="flex justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            label="Отмена"
            @click="() => { showCreateProject = false }"
          />
          <UButton
            type="submit"
            label="Создать проект"
            :loading="creatingProject"
          />
        </div>
      </form>
    </AppModal>
  </aside>
</template>
