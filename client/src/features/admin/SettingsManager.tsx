import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SiteSettings } from "@art-store/shared";
import { api } from "../../lib/apiClient";
import { useSettings } from "../orders/api";

export const SettingsManager: React.FC = () => {
  const { data, isLoading, isError } = useSettings();
  if (isLoading) return <p className="text-sm text-muted">Loading settings...</p>;
  if (isError || !data) return <p className="text-sm text-danger">Could not load settings.</p>;
  return <SettingsForm settings={data} />;
};

const rupees = (paise: number) => String(paise / 100);
const paise = (text: string) => Math.round(Number(text)) * 100;

const SettingsForm: React.FC<{ settings: SiteSettings }> = ({ settings }) => {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    storeOpen: settings.storeOpen,
    flatFee: rupees(settings.shippingRules.flatFee),
    freeAbove: rupees(settings.shippingRules.freeAboveAmount),
    codEnabled: settings.codEnabled,
    codFee: rupees(settings.codFee),
    advance: String(settings.commissionAdvancePercentDefault),
    announcement: settings.announcementBar ?? "",
    whatsapp: settings.whatsappNumber ?? "",
    mediums: settings.mediumOptions.join("\n"),
  });
  const save = useMutation({
    mutationFn: (patch: Partial<SiteSettings>) => api.patch<SiteSettings>("/admin/settings", patch),
    onSuccess: (saved) => qc.setQueryData(["settings"], saved),
  });

  const set = (patch: Partial<typeof form>) => {
    save.reset(); // hides "Saved" once something changes again
    setForm({ ...form, ...patch });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    save.mutate({
      storeOpen: form.storeOpen,
      shippingRules: { flatFee: paise(form.flatFee), freeAboveAmount: paise(form.freeAbove) },
      codEnabled: form.codEnabled,
      codFee: paise(form.codFee),
      commissionAdvancePercentDefault: Number(form.advance),
      announcementBar: form.announcement.trim(),
      whatsappNumber: form.whatsapp.trim(),
      mediumOptions: form.mediums.split("\n").map((m) => m.trim()).filter(Boolean),
    });
  };

  return (
    <form onSubmit={submit} className="max-w-xl space-y-5 text-sm">
      <Toggle
        label="Store is open"
        hint="Turn off to pause new orders and commission requests while you are away."
        checked={form.storeOpen}
        onChange={(storeOpen) => set({ storeOpen })}
      />
      <div className="grid sm:grid-cols-2 gap-4">
        <NumberField label="Shipping fee (₹)" value={form.flatFee} onChange={(flatFee) => set({ flatFee })} />
        <NumberField label="Free shipping from (₹)" value={form.freeAbove} onChange={(freeAbove) => set({ freeAbove })} />
      </div>
      <Toggle
        label="Cash on delivery"
        hint="Let customers pay when their order arrives."
        checked={form.codEnabled}
        onChange={(codEnabled) => set({ codEnabled })}
      />
      <div className="grid sm:grid-cols-2 gap-4">
        {form.codEnabled && (
          <NumberField label="Cash on delivery fee (₹)" value={form.codFee} onChange={(codFee) => set({ codFee })} />
        )}
        <NumberField
          label="Usual commission advance (%)"
          value={form.advance}
          min={10}
          max={100}
          onChange={(advance) => set({ advance })}
        />
      </div>
      <TextField
        label="Announcement at the top of the home page"
        value={form.announcement}
        maxLength={200}
        onChange={(announcement) => set({ announcement })}
      />
      <TextField
        label="WhatsApp number (shown to commission customers)"
        value={form.whatsapp}
        inputMode="tel"
        onChange={(whatsapp) => set({ whatsapp })}
      />
      <label className="block text-text">
        Mediums offered for commissions, one per line
        <textarea
          required
          rows={5}
          value={form.mediums}
          onChange={(e) => set({ mediums: e.target.value })}
          className={inputClass}
        />
      </label>

      {save.isError && (
        <p role="alert" className="text-danger">
          {save.error.message}. Please check the numbers and try again.
        </p>
      )}
      {save.isSuccess && (
        <p role="status" className="text-success">
          Saved
        </p>
      )}
      <button
        type="submit"
        disabled={save.isPending}
        className="touch-target px-8 rounded-full bg-pink-deep text-white font-medium disabled:opacity-50"
      >
        {save.isPending ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
};

const inputClass = "mt-1 w-full px-3 py-2.5 rounded-lg border border-border text-base";

const Toggle: React.FC<{ label: string; hint: string; checked: boolean; onChange: (on: boolean) => void }> = ({
  label,
  hint,
  checked,
  onChange,
}) => (
  <label className="flex items-start gap-3 p-4 rounded-2xl border border-border bg-white">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 w-5 h-5 accent-pink-deep"
    />
    <span>
      <span className="font-medium text-text">{label}</span>
      <span className="block text-muted">{hint}</span>
    </span>
  </label>
);

const NumberField: React.FC<{
  label: string;
  value: string;
  min?: number;
  max?: number;
  onChange: (value: string) => void;
}> = ({ label, value, min = 0, max, onChange }) => (
  <label className="block text-text">
    {label}
    <input
      required
      type="number"
      min={min}
      max={max}
      step="1"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    />
  </label>
);

const TextField: React.FC<{
  label: string;
  value: string;
  maxLength?: number;
  inputMode?: "tel";
  onChange: (value: string) => void;
}> = ({ label, value, maxLength, inputMode, onChange }) => (
  <label className="block text-text">
    {label}
    <input
      value={value}
      maxLength={maxLength}
      inputMode={inputMode}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    />
  </label>
);
