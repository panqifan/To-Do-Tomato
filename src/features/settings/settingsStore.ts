import { create } from "zustand";
import { DEFAULT_SETTINGS, type Settings } from "../../shared/types";

const STORAGE_KEY = "todo.settings.v1";

function clampHour(n: unknown, fallback: number): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return fallback;
  const i = Math.round(n);
  if (i < 0 || i > 23) return fallback;
  return i;
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    const afternoonStart = clampHour(
      parsed.afternoonStart,
      DEFAULT_SETTINGS.afternoonStart
    );
    const eveningStartRaw = clampHour(
      parsed.eveningStart,
      DEFAULT_SETTINGS.eveningStart
    );
    // Ensure evening starts strictly after afternoon
    const eveningStart =
      eveningStartRaw <= afternoonStart ? afternoonStart + 1 : eveningStartRaw;
    return {
      pomodoroMinutes:
        typeof parsed.pomodoroMinutes === "number" && parsed.pomodoroMinutes > 0
          ? parsed.pomodoroMinutes
          : DEFAULT_SETTINGS.pomodoroMinutes,
      shortBreakMinutes:
        typeof parsed.shortBreakMinutes === "number" && parsed.shortBreakMinutes >= 0
          ? parsed.shortBreakMinutes
          : DEFAULT_SETTINGS.shortBreakMinutes,
      strictMode:
        typeof parsed.strictMode === "boolean"
          ? parsed.strictMode
          : DEFAULT_SETTINGS.strictMode,
      dailyPomodoroBudget:
        typeof parsed.dailyPomodoroBudget === "number" &&
        parsed.dailyPomodoroBudget >= 0
          ? parsed.dailyPomodoroBudget
          : DEFAULT_SETTINGS.dailyPomodoroBudget,
      afternoonStart,
      eveningStart,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type SettingsStore = Settings & {
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...load(),
  update(patch) {
    const next = { ...get(), ...patch };
    // Keep section boundaries valid: evening must be strictly after afternoon
    if (next.eveningStart <= next.afternoonStart) {
      next.eveningStart = Math.min(23, next.afternoonStart + 1);
    }
    set({
      pomodoroMinutes: next.pomodoroMinutes,
      shortBreakMinutes: next.shortBreakMinutes,
      strictMode: next.strictMode,
      dailyPomodoroBudget: next.dailyPomodoroBudget,
      afternoonStart: next.afternoonStart,
      eveningStart: next.eveningStart,
    });
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        pomodoroMinutes: next.pomodoroMinutes,
        shortBreakMinutes: next.shortBreakMinutes,
        strictMode: next.strictMode,
        dailyPomodoroBudget: next.dailyPomodoroBudget,
        afternoonStart: next.afternoonStart,
        eveningStart: next.eveningStart,
      })
    );
  },
  reset() {
    set(DEFAULT_SETTINGS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
  },
}));
