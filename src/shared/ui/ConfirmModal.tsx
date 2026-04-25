import { Modal } from "./Modal";
import { useT } from "../i18n/i18nStore";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  danger = false,
  onConfirm,
  onCancel,
}: Props) {
  const t = useT();
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-slate-700 mb-4">{message}</p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-md"
        >
          {t("common.cancel")}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`px-4 py-2 text-white rounded-md ${
            danger
              ? "bg-red-500 hover:bg-red-600"
              : "bg-brand-500 hover:bg-brand-600"
          }`}
        >
          {confirmLabel ?? t("common.confirm")}
        </button>
      </div>
    </Modal>
  );
}
