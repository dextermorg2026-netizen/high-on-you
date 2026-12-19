import React, { useState } from "react";

const FIELDS = [
  { key: "courier", label: "Courier" },
  { key: "trackingId", label: "Tracking number" },
] as const;

/** Tracking details for orders and commissions. */
export const ShipForm: React.FC<{
  busy: boolean;
  onSubmit: (tracking: { courier: string; trackingId: string; url?: string }) => void;
  onClose: () => void;
}> = ({ busy, onSubmit, onClose }) => {
  const [form, setForm] = useState({ courier: "", trackingId: "", url: "" });
  const inputClass = "mt-1 w-full px-3 py-2.5 rounded-lg border border-border text-base";
  const buttonClass = "touch-target px-5 rounded-full text-sm font-medium disabled:opacity-50";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...form, url: form.url || undefined });
      }}
      className="space-y-3"
    >
      {FIELDS.map(({ key, label }) => (
        <label key={key} className="block text-text">
          {label}
          <input
            required
            minLength={2}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className={inputClass}
          />
        </label>
      ))}
      <label className="block text-text">
        Tracking link (optional)
        <input
          type="url"
          pattern="https://.*"
          title="A link starting with https://"
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          className={inputClass}
        />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={`${buttonClass} bg-pink-deep text-white`}>
          {busy ? "Saving..." : "Mark as shipped"}
        </button>
        <button type="button" onClick={onClose} className={`${buttonClass} border border-border text-text`}>
          Back
        </button>
      </div>
    </form>
  );
};
