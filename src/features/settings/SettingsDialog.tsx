import { useEffect, useState } from "react";
import { Modal } from "../../shared/ui/Modal";
import { useSettingsStore } from "./settingsStore";
import {
  useT,
  useI18nStore,
} from "../../shared/i18n/i18nStore";
import { SUPPORTED_LOCALES, type Locale } from "../../shared/i18n/translations";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function SettingsDialog({ open, onClose }: Props) {
  const t = useT();
  const locale = useI18nStore((s) => s.locale);
  const setLocale = useI18nStore((s) => s.setLocale);

  const settings = useSettingsStore();
  const [pomodoro, setPomodoro] = useState(settings.pomodoroMinutes);
  const [brk, setBrk] = useState(settings.shortBreakMinutes);
  const [strict, setStrict] = useState(settings.strictMode);
  const [budget, setBudget] = useState(settings.dailyPomodoroBudget);
  const [afternoonStart, setAfternoonStart] = useState(settings.afternoonStart);
  const [eveningStart, setEveningStart] = useState(settings.eveningStart);

  // Keep local form state in sync when dialog opens
  useEffect(() => {
    if (open) {
      setPomodoro(settings.pomodoroMinutes);
      setBrk(settings.shortBreakMinutes);
      setStrict(settings.strictMode);
      setBudget(settings.dailyPomodoroBudget);
      setAfternoonStart(settings.afternoonStart);
      setEveningStart(settings.eveningStart);
    }
  }, [
    open,
    settings.pomodoroMinutes,
    settings.shortBreakMinutes,
    settings.strictMode,
    settings.dailyPomodoroBudget,
    settings.afternoonStart,
    settings.eveningStart,
  ]);

  const save = () => {
    const aStart = Math.max(0, Math.min(22, afternoonStart));
    const eStart = Math.max(aStart + 1, Math.min(23, eveningStart));
    settings.update({
      pomodoroMinutes: Math.max(1, Math.min(90, pomodoro)),
      shortBreakMinutes: Math.max(0, Math.min(60, brk)),
      strictMode: strict,
      dailyPomodoroBudget: Math.max(0, Math.min(48, budget)),
      afternoonStart: aStart,
      eveningStart: eStart,
    });
    onClose();
  };

  return (
    <Modal open={open} title={t("settings.title")} onClose={onClose}>
      <div className="space-y-4">
        {/* Language picker */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {t("settings.language")}
          </label>
          <div className="flex gap-2 flex-wrap">
            {SUPPORTED_LOCALES.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLocale(opt.code as Locale)}
                className={`px-3 py-1.5 rounded-lg text-sm border-2 transition flex items-center gap-2 ${
                  locale === opt.code
                    ? "border-brand-500 bg-brand-50 text-brand-700 font-medium"
                    : "border-slate-200 bg-white hover:border-slate-300 text-slate-700"
                }`}
              >
                <span aria-hidden>{opt.flag}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t("settings.language_hint")}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {t("settings.pomodoro_minutes")}
          </label>
          <input
            type="number"
            min={1}
            max={90}
            value={pomodoro}
            onChange={(e) => setPomodoro(Number(e.target.value))}
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
          />
          <p className="text-xs text-slate-500 mt-1">
            {t("settings.pomodoro_minutes_hint")}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {t("settings.break_minutes")}
          </label>
          <input
            type="number"
            min={0}
            max={60}
            value={brk}
            onChange={(e) => setBrk(Number(e.target.value))}
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
          />
          <p className="text-xs text-slate-500 mt-1">
            {t("settings.break_minutes_hint")}
          </p>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            {t("settings.day_sections.title")}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                {t("settings.day_sections.afternoon_start")}
              </label>
              <input
                type="number"
                min={1}
                max={22}
                value={afternoonStart}
                onChange={(e) => setAfternoonStart(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                {t("settings.day_sections.evening_start")}
              </label>
              <input
                type="number"
                min={2}
                max={23}
                value={eveningStart}
                onChange={(e) => setEveningStart(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t("settings.day_sections.hint", {
              afternoon: String(afternoonStart).padStart(2, "0"),
              evening: String(eveningStart).padStart(2, "0"),
            })}
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {t("settings.daily_budget")}
          </label>
          <input
            type="number"
            min={0}
            max={48}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-brand-500 focus:outline-none"
          />
          <p className="text-xs text-slate-500 mt-1">
            {t("settings.daily_budget_hint", {
              hours: Math.round((budget * pomodoro) / 60 * 10) / 10,
            })}
          </p>
        </div>

        <div
          className={`border rounded-md p-3 transition ${
            strict
              ? "bg-red-50 border-red-200"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={strict}
              onChange={(e) => setStrict(e.target.checked)}
              className="mt-1 w-4 h-4 accent-red-500"
            />
            <div className="flex-1">
              <div className="text-sm font-medium text-slate-800 flex items-center gap-2">
                {t("settings.strict.label")}
                {strict && (
                  <span className="px-1.5 py-0.5 rounded bg-red-500 text-white text-[10px] font-bold tracking-wide">
                    {t("settings.strict.active")}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {t("settings.strict.description")}
              </p>
            </div>
          </label>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs text-slate-600">
          <strong>{t("settings.example_label")}</strong>:{" "}
          {t("settings.example", {
            pomodoro,
            brk,
            total: pomodoro * 3 + brk * 2,
          })}
        </div>

        <div className="flex justify-between pt-2">
          <button
            onClick={() => {
              settings.reset();
              setPomodoro(25);
              setBrk(5);
              setStrict(false);
              setBudget(10);
              setAfternoonStart(12);
              setEveningStart(18);
            }}
            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-md text-sm"
          >
            {t("settings.reset")}
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-md"
            >
              {t("common.cancel")}
            </button>
            <button
              onClick={save}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-md"
            >
              {t("common.save")}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
