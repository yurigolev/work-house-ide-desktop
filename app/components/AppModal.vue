<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    size?: 'md' | '2xl';
  }>(),
  { size: 'md' },
);

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <UModal
    :open="true"
    :title="props.title"
    :description="props.description"
    :ui="{ content: props.size === '2xl' ? 'sm:max-w-2xl' : 'sm:max-w-md' }"
    @update:open="(open) => !open && emit('close')"
  >
    <template #body>
      <slot />
    </template>
  </UModal>
</template>
