import { format, startOfDay, endOfDay, isSameDay } from "date-fns";
import { it } from "date-fns/locale";

export function toIso(d: Date): string {
  return d.toISOString();
}

export function dayKey(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function formatTime(d: Date): string {
  return format(d, "HH:mm");
}

export function formatLongDate(d: Date): string {
  return format(d, "EEEE d MMMM", { locale: it });
}

export function isToday(d: Date): boolean {
  return isSameDay(d, new Date());
}

export { startOfDay, endOfDay };
