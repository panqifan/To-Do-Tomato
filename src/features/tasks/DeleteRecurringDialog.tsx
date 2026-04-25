import { useState } from "react";
import { format } from "date-fns";
import { Modal } from "../../shared/ui/Modal";
import { useT, useDateLocale } from "../../shared/i18n/i18nStore";

export type DeleteRecurringChoice = "only-this" | "this-and-future" | "all";

type Props = {
  open: boolean;
  taskTitle: string;
  occurrenceAt: Date | null;
  onConfirm: (choice: DeleteRecurringChoice) => void;
  onCancel: () => void;
};

type Option = {
  value: DeleteRecurringChoice;
  label: string;
  description: string;
  accent: string;
};

export function DeleteRecurringDialog({
  open,
  taskTitle,
  occurrenceAt,
  onConfirm,
  onCancel,
}: Props) {
  const t = useT();
  const dateLocale = useDateLocale();
  const [choice, setChoice] = useState<DeleteRecurringChoice>("only-this");

  const dateLabel = occurrenceAt
    ? format(occurrenceAt, "EEEE d MMMM yyyy · HH:mm", { locale: dateLocale })
    : "";

  const options: Option[] = [
    {
      value: "only-this",
      label: t("delete_rec.only_this"),
      description: dateLabel
        ? t("delete_rec.only_this_desc", { date: dateLabel })
        : t("delete_rec.only_this_desc_generic"),
      accent: "border-slate-200 peer-checked:border-brand-500 peer-checked:bg-brand-50/50",
    },
    {
      value: "this-and-future",
      label: t("delete_rec.this_and_future"),
      description: t("delete_rec.this_and_future_desc"),
      accent: "border-slate-200 peer-checked:border-orange-500 peer-checked:bg-orange-50/50",
    },
    {
      value: "all",
      label: t("delete_rec.all"),
      description: t("delete_rec.all_desc"),
      accent: "border-slate-200 peer-checked:border-red-500 peer-checked:bg-red-50/50",
    },
  ];

  return (
    <Modal open={open} title={t("delete_rec.title")} onClose={onCancel}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          {t("delete_rec.intro", { title: taskTitle })}
        </p>

        <div className="space-y-2">
          {options.map((opt) => (
            <label
              key={opt.value}
              className="block cursor-pointer"
            >
              <input
                type="radio"
                name="delete-choice"
                value={opt.value}
                checked={choice === opt.value}
                onChange={() => setChoice(opt.value)}
                className="peer sr-only"
              />
              <div
                className={`border-2 rounded-md px-3 py-2 transition ${opt.accent}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                      choice === opt.value
                        ? "border-brand-500"
                        : "border-slate-300"
                    }`}
                  >
                    {choice === opt.value && (
                      <span className="w-2 h-2 rounded-full bg-brand-500" />
                    )}
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-slate-800">
                      {opt.label}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {opt.description}
                    </div>
                  </div>
                </div>
              </div>
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-md"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(choice)}
            className={`px-4 py-2 text-white rounded-md ${
              choice === "all"
                ? "bg-red-500 hover:bg-red-600"
                : choice === "this-and-future"
                ? "bg-orange-500 hover:bg-orange-600"
                : "bg-brand-500 hover:bg-brand-600"
            }`}
          >
            {t("common.delete")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
