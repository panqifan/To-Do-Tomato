export type Task = {
  id: string;
  title: string;
  notes: string | null;
  estimatedPomodoros: number;
  scheduledAt: string | null;
  dueBy: string | null;
  rrule: string | null;
  createdAt: string;
  archived: boolean;
  /** ISO datetimes of individual occurrences the user has deleted ("solo questa") */
  exdates: string[];
};

export type TaskCompletion = {
  id: number;
  taskId: string;
  occurrenceAt: string;
  completedAt: string;
  actualMin: number | null;
};

export type Occurrence = {
  task: Task;
  occurrenceAt: Date;
  completion: TaskCompletion | null;
};

export type RecurrencePreset =
  | { kind: "none" }
  | { kind: "daily" }
  | { kind: "weekly"; byDay: Weekday[] }
  | { kind: "monthly" }
  | { kind: "interval"; days: number };

export type Weekday = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";

export const WEEKDAYS: Weekday[] = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

export type Settings = {
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  strictMode: boolean; // if true, pausing a work pomodoro resets it to full time
  /** Daily capacity expressed in pomodoros. Used to show planned/available
   * workload on the Today view. 0 disables the budget indicator. */
  dailyPomodoroBudget: number;
  /** Hour (0–23) at which the afternoon section starts. Tasks earlier than this
   * are grouped under "morning". */
  afternoonStart: number;
  /** Hour (0–23) at which the evening section starts. Tasks earlier than this
   * (and not earlier than afternoonStart) are grouped under "afternoon". */
  eveningStart: number;
};

export const DEFAULT_SETTINGS: Settings = {
  pomodoroMinutes: 25,
  shortBreakMinutes: 5,
  strictMode: false,
  dailyPomodoroBudget: 10,
  afternoonStart: 12,
  eveningStart: 18,
};

export type DaySection = "morning" | "afternoon" | "evening";

/** Decide which section a given hour falls into based on settings. */
export function sectionForHour(
  hour: number,
  afternoonStart: number,
  eveningStart: number
): DaySection {
  if (hour < afternoonStart) return "morning";
  if (hour < eveningStart) return "afternoon";
  return "evening";
}
