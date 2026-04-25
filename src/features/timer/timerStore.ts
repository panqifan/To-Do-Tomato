import { create } from "zustand";
import { playBeep } from "../../shared/lib/notifications";
import { useSettingsStore } from "../settings/settingsStore";

export type Phase = "work" | "break";

type TimerState = {
  taskId: string | null;
  occurrenceIso: string | null;
  taskTitle: string;

  totalPomodoros: number;
  completedPomodoros: number;
  phase: Phase;

  totalSec: number;
  remainingSec: number;
  running: boolean;
  finished: boolean; // true when all pomodoros done
  phaseEnded: boolean; // true when current phase just ended and awaits user action

  intervalId: number | null;

  start: (
    taskId: string,
    occurrenceIso: string,
    title: string,
    pomodoros: number
  ) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  skipPhase: () => void;

  elapsedMin: () => number;
};

const WORK_LABEL = "work" as const;
const BREAK_LABEL = "break" as const;

export const useTimerStore = create<TimerState>((set, get) => {
  const beginPhase = (phase: Phase) => {
    const s = useSettingsStore.getState();
    const minutes =
      phase === WORK_LABEL ? s.pomodoroMinutes : s.shortBreakMinutes;
    const sec = Math.max(1, Math.round(minutes * 60));
    set({
      phase,
      totalSec: sec,
      remainingSec: sec,
      running: true,
      phaseEnded: false,
      finished: false,
    });
  };

  const tick = () => {
    const s = get();
    if (!s.running || s.remainingSec <= 0) return;
    const next = s.remainingSec - 1;
    if (next <= 0) {
      // Phase ended
      playBeep();
      const completed =
        s.phase === WORK_LABEL ? s.completedPomodoros + 1 : s.completedPomodoros;
      const allDone = completed >= s.totalPomodoros && s.phase === WORK_LABEL;
      if (allDone) {
        // last pomodoro finished; stop
        if (s.intervalId) window.clearInterval(s.intervalId);
        set({
          remainingSec: 0,
          running: false,
          finished: true,
          phaseEnded: true,
          completedPomodoros: completed,
          intervalId: null,
        });
      } else {
        // go to next phase, but pause and wait for user ack so they notice the transition
        if (s.intervalId) window.clearInterval(s.intervalId);
        set({
          remainingSec: 0,
          running: false,
          phaseEnded: true,
          completedPomodoros: completed,
          intervalId: null,
        });
      }
    } else {
      set({ remainingSec: next });
    }
  };

  const startInterval = () => {
    const prev = get().intervalId;
    if (prev) window.clearInterval(prev);
    const id = window.setInterval(tick, 1000);
    set({ intervalId: id });
  };

  return {
    taskId: null,
    occurrenceIso: null,
    taskTitle: "",
    totalPomodoros: 0,
    completedPomodoros: 0,
    phase: "work",
    totalSec: 0,
    remainingSec: 0,
    running: false,
    finished: false,
    phaseEnded: false,
    intervalId: null,

    start(taskId, occurrenceIso, title, pomodoros) {
      const prev = get().intervalId;
      if (prev) window.clearInterval(prev);
      const settings = useSettingsStore.getState();
      const workSec = Math.max(1, Math.round(settings.pomodoroMinutes * 60));
      set({
        taskId,
        occurrenceIso,
        taskTitle: title,
        totalPomodoros: Math.max(1, pomodoros),
        completedPomodoros: 0,
        phase: WORK_LABEL,
        totalSec: workSec,
        remainingSec: workSec,
        running: true,
        finished: false,
        phaseEnded: false,
      });
      startInterval();
    },

    pause() {
      const s = get();
      const id = s.intervalId;
      if (id) window.clearInterval(id);
      const settings = useSettingsStore.getState();
      // Strict mode: pausing during a work phase (not at its end) resets the
      // current pomodoro to full time. The user must restart from zero.
      if (
        settings.strictMode &&
        s.phase === WORK_LABEL &&
        !s.phaseEnded &&
        !s.finished &&
        s.remainingSec > 0 &&
        s.remainingSec < s.totalSec
      ) {
        set({
          running: false,
          intervalId: null,
          remainingSec: s.totalSec,
        });
        return;
      }
      set({ running: false, intervalId: null });
    },

    resume() {
      const s = get();
      if (s.running || s.remainingSec <= 0 || s.finished) return;
      startInterval();
      set({ running: true });
    },

    stop() {
      const id = get().intervalId;
      if (id) window.clearInterval(id);
      set({
        taskId: null,
        occurrenceIso: null,
        taskTitle: "",
        totalPomodoros: 0,
        completedPomodoros: 0,
        phase: WORK_LABEL,
        totalSec: 0,
        remainingSec: 0,
        running: false,
        finished: false,
        phaseEnded: false,
        intervalId: null,
      });
    },

    skipPhase() {
      const s = get();
      if (s.finished) return;
      // If currently in a finished phase waiting for user, move to next phase
      // Or if user wants to skip mid-phase, treat as completing this phase.
      if (s.phase === WORK_LABEL) {
        beginPhase(BREAK_LABEL);
      } else {
        beginPhase(WORK_LABEL);
      }
      startInterval();
    },

    elapsedMin() {
      const s = get();
      const settings = useSettingsStore.getState();
      // Approximate minutes worked: completed work pomodoros × pomodoroMinutes +
      // (if currently in a work phase) partial elapsed
      let min = s.completedPomodoros * settings.pomodoroMinutes;
      if (s.phase === WORK_LABEL && s.totalSec > 0) {
        const elapsedSec = s.totalSec - s.remainingSec;
        min += Math.round(elapsedSec / 60);
      }
      return Math.max(1, min);
    },
  };
});
