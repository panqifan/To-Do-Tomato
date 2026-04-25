import { WEEKDAYS } from "../../shared/types";
import type { RecurrencePreset, Weekday } from "../../shared/types";
import { useT } from "../../shared/i18n/i18nStore";

type Props = {
  value: RecurrencePreset;
  onChange: (next: RecurrencePreset) => void;
};

export function RecurrencePicker({ value, onChange }: Props) {
  const t = useT();
  const kind = value.kind;

  const presets: { k: RecurrencePreset["kind"]; label: string }[] = [
    { k: "none", label: t("recurrence.none") },
    { k: "daily", label: t("recurrence.daily") },
    { k: "weekly", label: t("recurrence.weekly") },
    { k: "monthly", label: t("recurrence.monthly") },
    { k: "interval", label: t("recurrence.interval") },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {presets.map(({ k, label }) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              if (k === "none") onChange({ kind: "none" });
              else if (k === "daily") onChange({ kind: "daily" });
              else if (k === "weekly")
                onChange({ kind: "weekly", byDay: ["MO", "WE", "FR"] });
              else if (k === "monthly") onChange({ kind: "monthly" });
              else onChange({ kind: "interval", days: 3 });
            }}
            className={`px-3 py-1.5 rounded-full text-sm border transition ${
              kind === k
                ? "bg-brand-500 text-white border-brand-500"
                : "bg-white text-slate-700 border-slate-200 hover:border-brand-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {value.kind === "weekly" && (
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => {
            const active = value.byDay.includes(d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  const next: Weekday[] = active
                    ? value.byDay.filter((x) => x !== d)
                    : [...value.byDay, d];
                  onChange({ kind: "weekly", byDay: next });
                }}
                className={`w-12 h-9 rounded-md text-sm border transition ${
                  active
                    ? "bg-brand-500 text-white border-brand-500"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {t(`weekday.${d}`)}
              </button>
            );
          })}
        </div>
      )}

      {value.kind === "interval" && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">{t("recurrence.every")}</span>
          <input
            type="number"
            min={1}
            max={365}
            value={value.days}
            onChange={(e) =>
              onChange({ kind: "interval", days: Math.max(1, Number(e.target.value)) })
            }
            className="w-20 px-2 py-1 border border-slate-200 rounded-md"
          />
          <span className="text-sm text-slate-600">{t("recurrence.days")}</span>
        </div>
      )}
    </div>
  );
}
