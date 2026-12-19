import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { AddressCreateSchema, DELIVERY_AREA_MESSAGE } from "@art-store/shared";
import { AddressFields, useAddAddress, useProfile, useRemoveAddress } from "../orders/api";

const FIELDS: Array<{
  name: Exclude<keyof AddressFields, "isDefault">;
  label: string;
  autoComplete: string;
  inputMode?: "tel" | "numeric";
  wide?: boolean;
}> = [
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "phone", label: "Mobile number", autoComplete: "tel", inputMode: "tel" },
  { name: "line1", label: "House number and street", autoComplete: "address-line1", wide: true },
  { name: "line2", label: "Area or landmark (optional)", autoComplete: "address-line2", wide: true },
  { name: "city", label: "City", autoComplete: "address-level2" },
  { name: "state", label: "State", autoComplete: "address-level1" },
  { name: "pincode", label: "PIN code", autoComplete: "postal-code", inputMode: "numeric" },
];

const AddressForm: React.FC<{ onSaved: (id: string) => void; onCancel?: () => void }> = ({ onSaved, onCancel }) => {
  const addAddress = useAddAddress();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressFields>({
    resolver: zodResolver(AddressCreateSchema),
    defaultValues: { name: "", phone: "", line1: "", line2: "", city: "Hyderabad", state: "Telangana", pincode: "", isDefault: false },
  });

  const submit = handleSubmit((values) =>
    addAddress.mutate(values, {
      onSuccess: (profile) => onSaved(profile.addresses[profile.addresses.length - 1].id),
    })
  );

  return (
    <form onSubmit={submit} noValidate className="p-4 rounded-2xl border border-border bg-white space-y-3">
      <p className="text-sm text-muted">{DELIVERY_AREA_MESSAGE}</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {FIELDS.map(({ name, label, autoComplete, inputMode, wide }) => (
          <label key={name} className={`block text-sm text-text ${wide ? "sm:col-span-2" : ""}`}>
            {label}
            <input
              {...register(name)}
              autoComplete={autoComplete}
              inputMode={inputMode}
              aria-invalid={Boolean(errors[name])}
              className="mt-1 w-full px-3 py-2.5 rounded-lg border border-border text-base"
            />
            {errors[name] && <span className="text-xs text-danger">{errors[name]?.message}</span>}
          </label>
        ))}
      </div>
      {addAddress.isError && <p className="text-sm text-danger">{addAddress.error.message}</p>}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={addAddress.isPending}
          className="touch-target flex-1 py-2.5 rounded-full bg-pink-deep text-white font-medium disabled:opacity-50"
        >
          {addAddress.isPending ? "Saving..." : "Save address"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="touch-target px-5 rounded-full border border-border text-text font-medium"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

interface AddressBookProps {
  /** When given, addresses can be selected. */
  onSelect?: (id: string) => void;
  selectedId?: string;
}

export const AddressBook: React.FC<AddressBookProps> = ({ selectedId, onSelect }) => {
  const { data: profile, isLoading, isError } = useProfile();
  const removeAddress = useRemoveAddress();
  const [adding, setAdding] = useState(false);

  if (isLoading) return <p className="text-sm text-muted">Loading addresses...</p>;
  if (isError || !profile) return <p className="text-sm text-danger">Could not load your addresses.</p>;

  const showForm = adding || profile.addresses.length === 0;

  return (
    <div className="space-y-3">
      {profile.addresses.map((a) => (
        <div
          key={a.id}
          className={`flex items-start gap-3 p-4 rounded-2xl border bg-white ${
            selectedId === a.id ? "border-pink-deep" : "border-border"
          }`}
        >
          <label className="flex-1 flex items-start gap-3 text-sm text-text">
            {onSelect && (
              <input
                type="radio"
                name="address"
                checked={selectedId === a.id}
                onChange={() => onSelect(a.id)}
                className="mt-1 accent-pink-deep"
              />
            )}
            <span>
              <span className="font-medium">{a.name}</span>
              <span className="block text-muted">
                {[a.line1, a.line2, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ")}
              </span>
              <span className="block text-muted">{a.phone}</span>
            </span>
          </label>
          <button
            type="button"
            onClick={() => removeAddress.mutate(a.id)}
            disabled={removeAddress.isPending}
            aria-label={`Delete address for ${a.name}, ${a.line1}`}
            className="touch-target p-2 text-muted hover:text-danger rounded-lg inline-flex items-center justify-center"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      {removeAddress.isError && <p className="text-sm text-danger">{removeAddress.error.message}</p>}

      {showForm ? (
        <AddressForm
          onSaved={(id) => {
            setAdding(false);
            onSelect?.(id);
          }}
          onCancel={profile.addresses.length > 0 ? () => setAdding(false) : undefined}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="touch-target inline-flex items-center gap-2 text-sm font-medium text-pink-deep"
        >
          <Plus className="w-4 h-4" /> Add another address
        </button>
      )}
    </div>
  );
};
