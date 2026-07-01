<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import { useWorkspacesStore } from '~/stores/workspaces';
import type { WorkspaceInvitation, WorkspaceMember } from '~/types';

const auth = useAuthStore();
const workspaces = useWorkspacesStore();
const { $api } = useNuxtApp();
const name = ref('');
const members = ref<WorkspaceMember[]>([]);
const invitations = ref<WorkspaceInvitation[]>([]);
const inviteEmail = ref('');
const inviteRole = ref<'MEMBER' | 'ADMIN'>('MEMBER');
const inviteToken = ref('');
const saved = ref(false);
const workspaceName = ref('');

const avatarSrc = computed(() => {
  if (!auth.user?.avatarUrl) return undefined;
  const api = useRuntimeConfig().public.apiBase as string;
  return `${api.replace(/\/api$/, '')}${auth.user.avatarUrl}`;
});

async function loadWorkspace() {
  if (!workspaces.currentId) return;
  workspaceName.value = workspaces.current?.name ?? '';
  const ws = await $api<{ members: WorkspaceMember[] }>(`/workspaces/${workspaces.currentId}`);
  members.value = ws.members;
  invitations.value = await $api<WorkspaceInvitation[]>(`/workspaces/${workspaces.currentId}/invitations`).catch(() => []);
}

onMounted(async () => {
  name.value = auth.user?.name ?? '';
  if (!workspaces.loaded) await workspaces.fetchAll();
  await loadWorkspace();
  workspaceName.value = workspaces.current?.name ?? '';
});
watch(() => workspaces.currentId, loadWorkspace);

async function saveWorkspace() {
  if (workspaces.currentId && workspaceName.value.trim()) {
    await workspaces.update(workspaces.currentId, workspaceName.value.trim());
  }
}

async function removeWorkspace() {
  if (!workspaces.currentId || !confirm('Удалить пространство вместе со всеми проектами?')) return;
  await workspaces.remove(workspaces.currentId);
  await navigateTo('/');
}

async function saveProfile() {
  await auth.updateProfile(name.value.trim());
  saved.value = true;
  setTimeout(() => { saved.value = false; }, 1500);
}

async function onAvatar(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file) await auth.uploadAvatar(file);
}

async function saveNotifications() {
  if (!auth.user) return;
  await auth.updateNotifications({
    emailNotifications: auth.user.emailNotifications,
    dueNotifications: auth.user.dueNotifications,
  });
}

async function invite() {
  if (!workspaces.currentId || !inviteEmail.value.trim()) return;
  const invitation = await $api<WorkspaceInvitation>(`/workspaces/${workspaces.currentId}/invitations`, {
    method: 'POST', body: { email: inviteEmail.value.trim(), role: inviteRole.value },
  });
  invitations.value = [invitation, ...invitations.value.filter((item) => item.id !== invitation.id)];
  inviteEmail.value = '';
}

async function acceptInvitation() {
  if (!inviteToken.value.trim()) return;
  await $api('/workspaces/invitations/accept', { method: 'POST', body: { token: inviteToken.value.trim() } });
  inviteToken.value = '';
  await workspaces.fetchAll();
}

async function removeMember(member: WorkspaceMember) {
  if (!workspaces.currentId || !confirm(`Удалить ${member.user.name} из пространства?`)) return;
  await $api(`/workspaces/${workspaces.currentId}/members/${member.id}`, { method: 'DELETE' });
  members.value = members.value.filter((item) => item.id !== member.id);
}
</script>

<template>
  <div class="thin-scroll h-full overflow-y-auto">
    <header class="flex h-16 items-center border-b border-default bg-default px-5 pl-16 md:px-6">
      <div><h1 class="font-semibold text-highlighted">Настройки</h1><p class="text-xs text-muted">Аккаунт и рабочее пространство</p></div>
    </header>
    <div class="mx-auto grid max-w-5xl gap-5 p-5 lg:grid-cols-2 md:p-6">
      <UCard>
        <template #header><h2 class="font-semibold text-highlighted">Профиль</h2></template>
        <div class="space-y-4">
          <div class="flex items-center gap-4">
            <UAvatar :src="avatarSrc" :alt="auth.user?.name" size="xl" />
            <label class="cursor-pointer">
              <UButton as="span" color="neutral" variant="soft" icon="i-lucide-image-up" label="Загрузить аватар" />
              <input class="sr-only" type="file" accept="image/*" @change="onAvatar" />
            </label>
          </div>
          <UFormField label="Имя"><UInput v-model="name" class="w-full" /></UFormField>
          <UFormField label="Email"><UInput :model-value="auth.user?.email" disabled class="w-full" /></UFormField>
          <UButton icon="i-lucide-save" :label="saved ? 'Сохранено' : 'Сохранить'" @click="saveProfile" />
        </div>
      </UCard>

      <UCard>
        <template #header><h2 class="font-semibold text-highlighted">Уведомления</h2></template>
        <div v-if="auth.user" class="space-y-4">
          <USwitch v-model="auth.user.emailNotifications" label="Email-уведомления" />
          <USwitch v-model="auth.user.dueNotifications" label="Напоминания о дедлайнах" />
          <UButton color="neutral" variant="soft" icon="i-lucide-save" label="Сохранить" @click="saveNotifications" />
        </div>
      </UCard>

      <UCard class="lg:col-span-2">
        <template #header><div><h2 class="font-semibold text-highlighted">Участники</h2><p class="text-sm text-muted">{{ workspaces.current?.name }}</p></div></template>
        <div class="grid gap-5 lg:grid-cols-[1fr_20rem]">
          <ul class="divide-y divide-default">
            <li v-for="member in members" :key="member.id" class="flex items-center gap-3 py-3">
              <UAvatar :alt="member.user.name" size="sm" />
              <div class="min-w-0 flex-1"><p class="truncate text-sm font-medium text-highlighted">{{ member.user.name }}</p><p class="truncate text-xs text-muted">{{ member.user.email }}</p></div>
              <UBadge color="neutral" variant="subtle">{{ member.role }}</UBadge>
              <UButton v-if="member.role !== 'OWNER'" color="error" variant="ghost" icon="i-lucide-user-minus" aria-label="Удалить участника" @click="removeMember(member)" />
            </li>
          </ul>
          <div class="space-y-4 rounded-xl bg-elevated p-4">
            <h3 class="text-sm font-semibold text-highlighted">Пригласить</h3>
            <UInput v-model="inviteEmail" type="email" icon="i-lucide-mail" placeholder="user@example.com" class="w-full" />
            <USelect v-model="inviteRole" :items="[{ label: 'Участник', value: 'MEMBER' }, { label: 'Администратор', value: 'ADMIN' }]" class="w-full" />
            <UButton block icon="i-lucide-send" label="Создать приглашение" @click="invite" />
            <div v-for="item in invitations" :key="item.id" class="rounded-lg border border-default bg-default p-2 text-xs">
              <p class="font-medium text-highlighted">{{ item.email }}</p><p class="mt-1 break-all text-muted">Код: {{ item.token }}</p>
            </div>
            <USeparator label="или принять" />
            <UInput v-model="inviteToken" icon="i-lucide-ticket-check" placeholder="Код приглашения" class="w-full" />
            <UButton block color="neutral" variant="soft" label="Принять" @click="acceptInvitation" />
          </div>
        </div>
      </UCard>
      <UCard class="lg:col-span-2">
        <template #header><h2 class="font-semibold text-highlighted">Настройки пространства</h2></template>
        <div class="flex flex-wrap gap-2"><UInput v-model="workspaceName" placeholder="Название пространства" class="min-w-64 flex-1" /><UButton icon="i-lucide-save" label="Сохранить" @click="saveWorkspace" /><UButton color="error" variant="soft" icon="i-lucide-trash-2" label="Удалить" @click="removeWorkspace" /></div>
      </UCard>
    </div>
  </div>
</template>
