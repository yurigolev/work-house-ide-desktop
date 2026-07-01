<script setup lang="ts">
import type { DocTreeNode } from '~/types';

const props = defineProps<{
  node: DocTreeNode;
  activeId: string | null;
  depth?: number;
}>();

const emit = defineEmits<{
  select: [id: string];
  addChild: [parentId: string];
}>();

const depth = computed(() => props.depth ?? 0);
</script>

<template>
  <div>
    <div
      class="group flex items-center gap-1 rounded-lg pr-1 transition hover:bg-elevated"
      :class="activeId === node.id ? 'bg-primary/10' : ''"
      :style="{ paddingLeft: depth * 12 + 'px' }"
    >
      <UButton
        color="neutral"
        variant="ghost"
        block
        :icon="node.kind === 'ADR' ? 'i-lucide-git-pull-request-arrow' : 'i-lucide-file-text'"
        class="min-w-0 flex-1 justify-start"
        :class="activeId === node.id ? 'text-primary' : ''"
        @click="emit('select', node.id)"
      >
        <span class="truncate">{{ node.title }}</span>
      </UButton>
      <UTooltip text="Вложенная страница">
        <UButton
          color="neutral"
          variant="ghost"
          size="xs"
          icon="i-lucide-plus"
          :aria-label="`Добавить страницу в ${node.title}`"
          class="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
          @click="emit('addChild', node.id)"
        />
      </UTooltip>
    </div>

    <DocTreeItem
      v-for="child in node.children"
      :key="child.id"
      :node="child"
      :active-id="activeId"
      :depth="depth + 1"
      @select="emit('select', $event)"
      @add-child="emit('addChild', $event)"
    />
  </div>
</template>
