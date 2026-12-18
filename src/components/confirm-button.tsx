"use client";
import { Trash2 } from "lucide-react";

// A delete button that asks "Are you sure?" before submitting its server action.
export function DeleteButton({
  action,
  message,
  label = "Delete",
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  label?: string;
}) {
  return (
    <button
      formAction={action}
      formNoValidate
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className="flex items-center gap-1 rounded-lg border border-brand/30 bg-white px-3 py-2 text-sm font-bold text-brand"
    >
      <Trash2 size={14} /> {label}
    </button>
  );
}
