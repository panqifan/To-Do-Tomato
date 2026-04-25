import { RRule, Frequency } from "rrule";
import type { Task, RecurrencePreset, Weekday } from "../types";

const WEEKDAY_TO_RRULE: Record<Weekday, number> = {
  MO: RRule.MO.weekday,
  TU: RRule.TU.weekday,
  WE: RRule.WE.weekday,
  TH: RRule.TH.weekday,
  FR: RRule.FR.weekday,
  SA: RRule.SA.weekday,
  SU: RRule.SU.weekday,
};

export function presetToRRule(
  preset: RecurrencePreset,
  startDate: Date
): string | null {
  if (preset.kind === "none") return null;

  const base = { dtstart: startDate } as const;

  switch (preset.kind) {
    case "daily":
      return new RRule({ ...base, freq: Frequency.DAILY }).toString();
    case "weekly":
      return new RRule({
        ...base,
        freq: Frequency.WEEKLY,
        byweekday: preset.byDay.map((d) => WEEKDAY_TO_RRULE[d]),
      }).toString();
    case "monthly":
      return new RRule({
        ...base,
        freq: Frequency.MONTHLY,
        bymonthday: [startDate.getDate()],
      }).toString();
    case "interval":
      return new RRule({
        ...base,
        freq: Frequency.DAILY,
        interval: preset.days,
      }).toString();
  }
}

export function rruleToPreset(rruleStr: string | null): RecurrencePreset {
  if (!rruleStr) return { kind: "none" };
  try {
    const rule = RRule.fromString(rruleStr);
    const opts = rule.options;

    if (opts.freq === Frequency.DAILY) {
      if (opts.interval && opts.interval > 1) {
        return { kind: "interval", days: opts.interval };
      }
      return { kind: "daily" };
    }
    if (opts.freq === Frequency.WEEKLY && opts.byweekday?.length) {
      const reverse: Record<number, Weekday> = {
        [RRule.MO.weekday]: "MO",
        [RRule.TU.weekday]: "TU",
        [RRule.WE.weekday]: "WE",
        [RRule.TH.weekday]: "TH",
        [RRule.FR.weekday]: "FR",
        [RRule.SA.weekday]: "SA",
        [RRule.SU.weekday]: "SU",
      };
      return {
        kind: "weekly",
        byDay: opts.byweekday.map((n) => reverse[n]).filter(Boolean) as Weekday[],
      };
    }
    if (opts.freq === Frequency.MONTHLY) {
      return { kind: "monthly" };
    }
  } catch {
    // fall through
  }
  return { kind: "none" };
}

export function expandTask(task: Task, from: Date, to: Date): Date[] {
  // Unscheduled tasks (Inbox) never produce occurrences on the calendar.
  if (!task.scheduledAt) return [];

  const start = new Date(task.scheduledAt);

  if (!task.rrule) {
    return start >= from && start <= to ? [start] : [];
  }

  try {
    const rule = RRule.fromString(task.rrule);
    const dates = rule.between(from, to, true);
    if (!task.exdates || task.exdates.length === 0) return dates;
    const exSet = new Set(
      task.exdates.map((iso) => new Date(iso).getTime())
    );
    return dates.filter((d) => !exSet.has(d.getTime()));
  } catch {
    return [];
  }
}

/**
 * Produce a new RRULE string that stops before `beforeDate` (exclusive).
 * If the existing rule already had a UNTIL, the earlier of the two is kept.
 * Returns null if the truncation eliminates the entire series (caller should
 * then delete the task instead).
 */
export function truncateRRuleBefore(
  rruleStr: string,
  dtstart: Date,
  beforeDate: Date
): string | null {
  if (beforeDate.getTime() <= dtstart.getTime()) {
    // Removing the very first occurrence onward = no series left
    return null;
  }
  try {
    const rule = RRule.fromString(rruleStr);
    const orig = rule.origOptions;
    // UNTIL is inclusive in RFC 5545; use (beforeDate - 1s) so beforeDate itself is excluded.
    const until = new Date(beforeDate.getTime() - 1000);
    const existingUntil = orig.until ? new Date(orig.until as Date) : null;
    const effectiveUntil =
      existingUntil && existingUntil.getTime() < until.getTime()
        ? existingUntil
        : until;
    const next = new RRule({ ...orig, until: effectiveUntil });
    return next.toString();
  } catch {
    return rruleStr;
  }
}

/** Localized description of a recurrence preset. Pass a translator function. */
export function describePreset(
  preset: RecurrencePreset,
  t: (key: string, params?: Record<string, string | number>) => string
): string {
  switch (preset.kind) {
    case "none":
      return t("recurrence.none");
    case "daily":
      return t("recurrence.daily");
    case "weekly":
      return t("recurrence.weekly_n_days", { count: preset.byDay.length });
    case "monthly":
      return t("recurrence.monthly");
    case "interval":
      return t("recurrence.interval_n", { days: preset.days });
  }
}
