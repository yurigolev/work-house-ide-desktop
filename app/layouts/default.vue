<script setup lang="ts">
const mobileSidebarOpen = ref(false);
</script>

<template>
  <div class="flex h-screen overflow-hidden bg-default">
    <AppSidebar class="hidden md:flex" />

    <USlideover
      v-model:open="mobileSidebarOpen"
      side="left"
      :ui="{ content: 'max-w-72' }"
    >
      <UButton
        class="fixed left-3 top-3 z-40 md:hidden"
        color="neutral"
        variant="soft"
        icon="i-lucide-menu"
        aria-label="Открыть меню"
      />

      <template #content>
        <AppSidebar class="w-full" />
      </template>
    </USlideover>

    <main class="min-w-0 flex-1 overflow-hidden bg-muted">
      <slot />
    </main>

    <CommandPalette />
  </div>
</template>
