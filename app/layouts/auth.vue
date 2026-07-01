<template>
  <div class="relative flex min-h-screen items-center justify-center bg-muted p-6">
    <UColorModeButton
      class="absolute right-5 top-5"
      color="neutral"
      variant="ghost"
      aria-label="Переключить тему"
    />

    <div class="w-full max-w-sm">
      <div class="mb-8 text-center select-none">
        <div
          class="mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-primary text-inverted shadow-sm"
        >
          <UIcon name="i-lucide-orbit" class="size-6" />
        </div>
        <h1 class="text-2xl font-semibold tracking-tight text-highlighted">
          agentic
        </h1>
        <p class="mt-1 text-sm text-muted">Рабочее место разработчика</p>
      </div>

      <UCard :ui="{ root: 'shadow-sm', body: 'p-6 sm:p-6' }">
        <slot />
      </UCard>
    </div>
  </div>
</template>
