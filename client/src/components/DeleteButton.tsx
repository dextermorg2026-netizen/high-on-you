import React, { useState } from "react";
import { Trash2 } from "lucide-react";

/** Asks once more before deleting, because it cannot be undone. */
export const DeleteButton: React.FC<{ name: string; busy: boolean; onDelete: () => void }> = ({
  name,
  busy,
  onDelete,
}) => {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={`Delete ${name}`}
        className="touch-target inline-flex items-center justify-center text-muted hover:text-danger rounded-lg hover:bg-surface"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    );
  }
  return (
    <div role="group" aria-label={`Delete ${name}?`} className="flex gap-1">
      <button
        type="button"
        autoFocus
        disabled={busy}
        onClick={onDelete}
        className="touch-target px-3 rounded-full bg-danger text-white text-xs font-medium disabled:opacity-50"
      >
        Delete
      </button>
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="touch-target px-3 rounded-full border border-border text-text text-xs font-medium"
      >
        Keep
      </button>
    </div>
  );
};
