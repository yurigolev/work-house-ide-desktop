<script setup lang="ts">
import { useFilesStore } from '~/stores/files';
import { useProjectsStore } from '~/stores/projects';
import { useAuthStore } from '~/stores/auth';
import type { Attachment, Project } from '~/types';
const route = useRoute();
const projectId = computed(() => route.params.id as string);
const files = useFilesStore();
const auth = useAuthStore();
const project = ref<Project | null>(null);
const uploading = ref(false);
const previewUrl = ref<string | null>(null);
const previewFile = ref<Attachment | null>(null);
onMounted(async () => { project.value = await useProjectsStore().fetchOne(projectId.value); await files.fetch(projectId.value); });
function humanSize(size: number) { return size < 1024 * 1024 ? `${Math.ceil(size / 1024)} КБ` : `${(size / 1024 / 1024).toFixed(1)} МБ`; }
async function upload(event: Event) { const file = (event.target as HTMLInputElement).files?.[0]; if (!file) return; uploading.value = true; try { await files.upload(projectId.value, file); } finally { uploading.value = false; } }
async function blobFor(file: Attachment) {
  return $fetch<Blob>(`${useRuntimeConfig().public.apiBase}/files/${file.id}/content`, { responseType: 'blob', headers: { Authorization: `Bearer ${auth.accessToken}` } });
}
async function preview(file: Attachment) { if (previewUrl.value) URL.revokeObjectURL(previewUrl.value); previewUrl.value = URL.createObjectURL(await blobFor(file)); previewFile.value = file; }
async function download(file: Attachment) { const url = URL.createObjectURL(await blobFor(file)); const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); URL.revokeObjectURL(url); }
onUnmounted(() => { if (previewUrl.value) URL.revokeObjectURL(previewUrl.value); });
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="flex min-h-16 flex-wrap items-center gap-3 border-b border-default bg-default px-5 py-2 pl-16 md:px-6"><UBadge color="neutral" variant="subtle">{{ project?.key }}</UBadge><h1 class="font-semibold text-highlighted">{{ project?.name }}</h1><ProjectTabs :project-id="projectId" class="order-3 w-full sm:order-none sm:ml-3 sm:w-auto" /><label class="ml-auto cursor-pointer"><UButton as="span" icon="i-lucide-upload" :loading="uploading" label="Загрузить" /><input type="file" class="sr-only" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.md" @change="upload" /></label></header>
    <div class="thin-scroll flex-1 overflow-y-auto p-5 md:p-6"><UEmpty v-if="!files.items.length" icon="i-lucide-paperclip" title="Файлов пока нет" description="Загрузите PDF, изображение или документ." class="mt-20" /><div v-else class="mx-auto max-w-5xl overflow-hidden rounded-xl border border-default bg-default"><div v-for="file in files.items" :key="file.id" class="flex items-center gap-3 border-b border-default p-3 last:border-0"><div class="grid size-10 place-items-center rounded-lg bg-elevated"><UIcon :name="file.mimeType.startsWith('image/') ? 'i-lucide-image' : file.mimeType === 'application/pdf' ? 'i-lucide-file-text' : 'i-lucide-file'" class="size-5 text-muted" /></div><div class="min-w-0 flex-1"><p class="truncate text-sm font-medium text-highlighted">{{ file.name }}</p><p class="text-xs text-muted">{{ humanSize(file.size) }} · {{ file.uploadedBy.name }}</p></div><UButton v-if="file.mimeType.startsWith('image/') || file.mimeType === 'application/pdf'" color="neutral" variant="ghost" icon="i-lucide-eye" aria-label="Просмотреть" @click="preview(file)" /><UButton color="neutral" variant="ghost" icon="i-lucide-download" aria-label="Скачать" @click="download(file)" /><UButton color="error" variant="ghost" icon="i-lucide-trash-2" aria-label="Удалить" @click="files.remove(file.id)" /></div></div></div>
    <AppModal v-if="previewFile && previewUrl" size="2xl" :title="previewFile.name" @close="previewFile = null"><img v-if="previewFile.mimeType.startsWith('image/')" :src="previewUrl" :alt="previewFile.name" class="mx-auto max-h-[70vh]" /><iframe v-else :src="previewUrl" class="h-[70vh] w-full" title="Предпросмотр PDF" /></AppModal>
  </div>
</template>
