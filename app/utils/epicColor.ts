// Палитра эпиков. UBadge/UButton не принимают произвольные Tailwind-цвета
// в проп color (только зарегистрированные alias'ы из app.config), поэтому
// для точки-индикатора эпика используем классы напрямую — они должны быть
// литеральными строками в исходниках, чтобы Tailwind их сгенерировал.
export const EPIC_COLORS = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
  'orange',
  'teal',
] as const;

const DOT_CLASS: Record<string, string> = {
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  violet: 'bg-violet-500',
  orange: 'bg-orange-500',
  teal: 'bg-teal-500',
};

export function epicDotClass(color: string): string {
  return DOT_CLASS[color] ?? 'bg-neutral-400';
}
