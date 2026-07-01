<script setup lang="ts">
import { useProjectsStore } from '~/stores/projects';
import { useTagsStore } from '~/stores/tags';
import type { Project } from '~/types';
const route = useRoute(); const projectId = computed(() => route.params.id as string);
const projects = useProjectsStore(); const tags = useTagsStore();
const project = ref<Project | null>(null); const name = ref(''); const description = ref(''); const newTag = ref('');
onMounted(async () => { project.value = await projects.fetchOne(projectId.value); name.value = project.value.name; description.value = project.value.description ?? ''; await tags.fetch(projectId.value); });
async function save() { project.value = await projects.update(projectId.value, { name: name.value.trim(), description: description.value }); }
async function addTag() { if (!newTag.value.trim()) return; await tags.create(projectId.value, newTag.value.trim()); newTag.value = ''; }
async function removeProject() { if (!confirm('Удалить проект вместе со всеми данными?')) return; await projects.remove(projectId.value); await navigateTo('/'); }
</script>

<template>
  <div class="thin-scroll h-full overflow-y-auto"><header class="flex min-h-16 flex-wrap items-center gap-3 border-b border-default bg-default px-5 py-2 pl-16 md:px-6"><UBadge color="neutral" variant="subtle">{{ project?.key }}</UBadge><h1 class="font-semibold text-highlighted">{{ project?.name }}</h1><ProjectTabs :project-id="projectId" class="order-3 w-full sm:order-none sm:ml-3 sm:w-auto" /></header><div class="mx-auto grid max-w-4xl gap-5 p-5 md:p-6"><UCard><template #header><h2 class="font-semibold text-highlighted">Основные данные</h2></template><div class="space-y-4"><UFormField label="Название"><UInput v-model="name" class="w-full" /></UFormField><UFormField label="Описание"><UTextarea v-model="description" :rows="4" class="w-full" /></UFormField><UButton icon="i-lucide-save" label="Сохранить" @click="save" /></div></UCard><UCard><template #header><h2 class="font-semibold text-highlighted">Теги</h2></template><div class="mb-4 flex gap-2"><UInput v-model="newTag" icon="i-lucide-tag" placeholder="Новый тег" class="flex-1" @keydown.enter="addTag" /><UButton icon="i-lucide-plus" label="Добавить" @click="addTag" /></div><div class="flex flex-wrap gap-2"><UBadge v-for="tag in tags.items" :key="tag.id" color="neutral" variant="subtle"><span>{{ tag.name }}</span><button type="button" class="ml-1" :aria-label="`Удалить тег ${tag.name}`" @click="tags.remove(tag.id)"><UIcon name="i-lucide-x" class="size-3" /></button></UBadge><p v-if="!tags.items.length" class="text-sm text-muted">Тегов пока нет.</p></div></UCard><UCard><template #header><h2 class="font-semibold text-error">Опасная зона</h2></template><UButton color="error" variant="soft" icon="i-lucide-trash-2" label="Удалить проект" @click="removeProject" /></UCard></div></div>
</template>
