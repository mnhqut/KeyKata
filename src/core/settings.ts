import { z } from 'zod';

export const SPEEDS = [0.5, 1, 2] as const;
/** 0 = endless. */
export const SESSION_LENGTHS = [10, 20, 50, 0] as const;
export const THEMES = ['dark', 'light'] as const;
export type Theme = (typeof THEMES)[number];
/** Sessions between export reminders. */
export const EXPORT_REMINDER_EVERY = 10;

const SettingsSchema = z.object({
  speed: z.union(SPEEDS.map((s) => z.literal(s))).catch(1),
  sessionLength: z.union(SESSION_LENGTHS.map((n) => z.literal(n))).catch(20),
  module: z.string().catch('editor-text'),
  sessionsSinceExport: z.number().int().min(0).catch(0),
  theme: z.union([z.literal('dark'), z.literal('light')]).catch('dark'),
});

export function applyTheme(theme: Theme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
  }
}

export type Settings = z.infer<typeof SettingsSchema>;

const KEY = 'keykata.settings';

export function parseSettings(raw: string | null): Settings {
  let data: unknown = {};
  try {
    data = JSON.parse(raw ?? '{}');
  } catch {
    // Corrupt value: fall back to defaults below.
  }
  return SettingsSchema.parse(data ?? {});
}

export function loadSettings(): Settings {
  return parseSettings(localStorage.getItem(KEY));
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('keykata:settings', { detail: settings }));
  }
}

export function cycle<T>(values: readonly T[], current: T): T {
  return values[(values.indexOf(current) + 1) % values.length];
}
