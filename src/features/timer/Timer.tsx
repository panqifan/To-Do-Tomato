import { useTimerStore } from "./timerStore";
import { useTaskStore } from "../tasks/taskStore";
import { useSettingsStore } from "../settings/settingsStore";
import { useT } from "../../shared/i18n/i18nStore";

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const SIZE = 180;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;

export function Timer() {
  const t = useT();
  const timer = useTimerStore();
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const strictMode = useSettingsStore((s) => s.strictMode);

  if (!timer.taskId) return null;

  const progress =
    timer.totalSec > 0
      ? (timer.totalSec - timer.remainingSec) / timer.totalSec
      : 0;
  const dashOffset = CIRC * (1 - progress);

  const isWork = timer.phase === "work";
  const phaseLabel = isWork ? t("timer.phase.work") : t("timer.phase.break");

  const statusText = timer.finished
    ? t("timer.status.all_done")
    : timer.phaseEnded
    ? isWork
      ? t("timer.status.work_ended")
      : t("timer.status.break_ended")
    : timer.running
    ? t("timer.status.in_progress")
    : t("timer.status.paused");

  const finishAndComplete = async () => {
    if (timer.taskId && timer.occurrenceIso) {
      await toggleComplete(timer.taskId, timer.occurrenceIso, timer.elapsedMin());
    }
    timer.stop();
  };

  const nextPhase = () => {
    timer.skipPhase();
  };

  const ringColor = timer.phaseEnded
    ? "#ef4444"
    : isWork
    ? "#f97316"
    : "#22c55e";

  return (
    <div className="fixed bottom-4 right-4 w-96 bg-gradient-to-br from-white to-slate-50 border border-slate-200 rounded-2xl shadow-2xl p-5 z-40 backdrop-blur">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs uppercase tracking-wider font-semibold flex items-center gap-2">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              isWork ? "bg-brand-500" : "bg-green-500"
            } ${timer.running ? "animate-pulse" : ""}`}
          />
          <span className={isWork ? "text-brand-600" : "text-green-600"}>
            {phaseLabel}
          </span>
          <span className="text-slate-400 ml-1">
            {Math.min(
              timer.completedPomodoros + (isWork ? 1 : 0),
              timer.totalPomodoros
            )}
            /{timer.totalPomodoros}
          </span>
          {strictMode && isWork && (
            <span
              className="ml-1 px-1.5 py-0.5 rounded bg-red-50 text-red-600 text-[10px] font-bold tracking-wide"
              title={t("timer.strict_tooltip")}
            >
              {t("timer.strict_badge")}
            </span>
          )}
        </div>
        <button
          onClick={timer.stop}
          className="text-slate-400 hover:text-slate-700 text-lg leading-none"
          aria-label={t("timer.btn.close")}
        >
          ×
        </button>
      </div>

      <div className="text-sm font-semibold text-slate-800 mb-3 truncate">
        {timer.taskTitle}
      </div>

      <div className="relative flex items-center justify-center mb-3">
        <svg width={SIZE} height={SIZE} className="-rotate-90">
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={STROKE}
          />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={ringColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={dashOffset}
            style={{ transition: "stroke-dashoffset 0.9s linear" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div
            className={`text-4xl font-mono font-bold ${
              timer.phaseEnded
                ? "text-red-500 animate-pulse"
                : isWork
                ? "text-brand-600"
                : "text-green-600"
            }`}
          >
            {fmt(timer.remainingSec)}
          </div>
          <div className="text-[11px] text-slate-500 uppercase tracking-wider mt-1">
            {statusText}
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        {timer.finished ? (
          <button
            onClick={finishAndComplete}
            className="flex-1 px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-md text-sm font-medium"
          >
            {t("timer.btn.complete")}
          </button>
        ) : timer.phaseEnded ? (
          <button
            onClick={nextPhase}
            className="flex-1 px-3 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-md text-sm font-medium"
          >
            {isWork ? t("timer.btn.start_break") : t("timer.btn.new_pomodoro")}
          </button>
        ) : timer.running ? (
          <button
            onClick={timer.pause}
            className="flex-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium"
            title={
              strictMode && isWork
                ? t("timer.btn.pause_strict_tooltip")
                : undefined
            }
          >
            {strictMode && isWork
              ? t("timer.btn.pause_reset")
              : t("timer.btn.pause")}
          </button>
        ) : (
          <button
            onClick={timer.resume}
            className="flex-1 px-3 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-md text-sm font-medium"
          >
            {t("timer.btn.resume")}
          </button>
        )}
        {!timer.finished && (
          <button
            onClick={finishAndComplete}
            className="px-3 py-2 bg-green-100 hover:bg-green-200 text-green-700 rounded-md text-sm font-medium"
            title={t("timer.btn.done_tooltip")}
          >
            {t("timer.btn.done")}
          </button>
        )}
      </div>
    </div>
  );
}
