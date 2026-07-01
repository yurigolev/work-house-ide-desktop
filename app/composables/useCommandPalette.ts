// Общее состояние командной палитры (singleton), чтобы кнопка в сайдбаре
// и сама палитра могли жить как независимые sibling-компоненты.
const isOpen = ref(false);

export function useCommandPalette() {
  return {
    isOpen,
    open: () => {
      isOpen.value = true;
    },
  };
}
