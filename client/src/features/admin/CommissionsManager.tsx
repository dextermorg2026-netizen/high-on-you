import React, { useState } from "react";
import { commissionBalance, nextCommissionStatuses } from "@art-store/shared";
import type { CommissionStatus, CustomRequest } from "@art-store/shared";
import { UploadButton } from "../../components/UploadButton";
import { formatPaise } from "../../lib/format";
import { useAdminAction, useAdminCommissions } from "../commissions/api";
import { COMMISSION_LABELS, CommissionBadge, MessageThread, RequestDetails } from "../commissions/shared";
import { useSettings } from "../orders/api";
import { formatDate } from "../orders/orderStatus";
import { ShipForm } from "./ShipForm";

const FILTERS = [
  "submitted",
  "quoted",
  "advance_paid",
  "in_progress",
  "ready",
  "paid_full",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const ACTIONS: Partial<Record<CommissionStatus, string>> = {
  in_progress: "Start painting",
  ready: "Mark as ready",
  delivered: "Mark as delivered",
};

const QUOTABLE: CommissionStatus[] = ["submitted", "quoted", "expired", "rejected"];
const buttonClass = "touch-target px-5 rounded-full text-sm font-medium disabled:opacity-50";
const inputClass = "mt-1 w-full px-3 py-2.5 rounded-lg border border-border text-base";

export const CommissionsManager: React.FC = () => {
  const [filter, setFilter] = useState<CommissionStatus | "all">("submitted");
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useAdminCommissions(filter);
  const items = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg text-text">Commissions</h2>
        <select
          aria-label="Show commissions"
          value={filter}
          onChange={(e) => setFilter(e.target.value as CommissionStatus | "all")}
          className="touch-target text-sm border border-border rounded-full px-3 bg-white text-text"
        >
          {FILTERS.map((s) => (
            <option key={s} value={s}>
              {COMMISSION_LABELS[s]}
            </option>
          ))}
          <option value="all">All requests</option>
        </select>
      </div>

      {isLoading && <p className="text-sm text-muted">Loading requests...</p>}
      {isError && <p className="text-sm text-danger">Could not load requests.</p>}
      {data && items.length === 0 && (
        <p className="p-8 rounded-2xl border border-dashed border-border text-center text-sm text-muted">
          No requests here.
        </p>
      )}
      {items.map((c) => (
        <CommissionCard key={c.id} commission={c} />
      ))}
      {hasNextPage && (
        <button
          type="button"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className={`${buttonClass} border border-border bg-white text-text`}
        >
          {isFetchingNextPage ? "Loading..." : "Load more"}
        </button>
      )}
    </div>
  );
};

const CommissionCard: React.FC<{ commission: CustomRequest }> = ({ commission: c }) => {
  const action = useAdminAction(c.id);
  const [step, setStep] = useState<"quote" | "ship" | "cancel" | null>(null);
  const next = nextCommissionStatuses(c.status);
  const canQuote = QUOTABLE.includes(c.status);
  const started = ["advance_paid", "in_progress", "ready", "paid_full"].includes(c.status);
  const a = c.shippingAddress;
  const close = () => setStep(null);

  return (
    <details className="rounded-2xl border border-border bg-white">
      <summary className="p-4 cursor-pointer space-y-1">
        <span className="font-medium text-text">{c.requestNumber}</span>
        {c.quote && <span className="float-right font-semibold text-text">{formatPaise(c.quote.price)}</span>}
        <span className="block text-sm text-muted truncate">
          {formatDate(c.createdAt)} · {c.description}
        </span>
        <CommissionBadge status={c.status} />
      </summary>

      <div className="px-4 pb-4 space-y-5 text-sm">
        <RequestDetails commission={c} />

        {c.quote && (
          <p className="text-muted">
            Quoted {formatPaise(c.quote.price)}, {formatPaise(commissionBalance(c.quote).advance)} in advance. Paid so
            far: {formatPaise(c.amountPaid)}.
          </p>
        )}
        {a && (
          <address className="not-italic text-text">
            <span className="font-medium">{a.name}</span>
            <span className="block">
              {[a.line1, a.line2, a.city, `${a.state} ${a.pincode}`].filter(Boolean).join(", ")}
            </span>
            <a href={`tel:${a.phone}`} className="text-pink-deep underline">
              {a.phone}
            </a>
          </address>
        )}

        {started && (
          <UploadButton
            folder="commissions"
            remaining={1}
            label="Share a progress photo"
            onUploaded={(image) => action.mutate({ type: "photo", url: image.url, publicId: image.publicId })}
          />
        )}

        {action.isError && (
          <p role="alert" className="text-danger">
            {action.error.message}
          </p>
        )}

        {step === null && (
          <div className="flex flex-wrap gap-2">
            {canQuote && (
              <button type="button" onClick={() => setStep("quote")} className={`${buttonClass} bg-pink-deep text-white`}>
                {c.quote ? "Change quote" : "Set quote"}
              </button>
            )}
            {next.map((status) => {
              const label = ACTIONS[status];
              return (
                label && (
                  <button
                    key={status}
                    type="button"
                    disabled={action.isPending}
                    onClick={() => action.mutate({ type: "status", status })}
                    className={`${buttonClass} bg-pink-deep text-white`}
                  >
                    {label}
                  </button>
                )
              );
            })}
            {next.includes("shipped") && (
              <button type="button" onClick={() => setStep("ship")} className={`${buttonClass} bg-pink-deep text-white`}>
                Ship
              </button>
            )}
            {next.includes("cancelled") && (
              <button
                type="button"
                onClick={() => setStep("cancel")}
                className={`${buttonClass} border border-border text-danger`}
              >
                Cancel
              </button>
            )}
          </div>
        )}

        {step === "quote" && (
          <QuoteForm
            commission={c}
            busy={action.isPending}
            onClose={close}
            onSubmit={(quote) => action.mutate({ type: "quote", ...quote }, { onSuccess: close })}
          />
        )}
        {step === "ship" && (
          <ShipForm
            busy={action.isPending}
            onClose={close}
            onSubmit={(tracking) => action.mutate({ type: "ship", ...tracking }, { onSuccess: close })}
          />
        )}
        {step === "cancel" && (
          <div className="space-y-3">
            <p className="text-text">
              Cancel this commission?
              {c.amountPaid > 0 &&
                ` The customer has paid ${formatPaise(c.amountPaid)}. It will be listed under Orders, Refund needed.`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={action.isPending}
                onClick={() => action.mutate({ type: "status", status: "cancelled" }, { onSuccess: close })}
                className={`${buttonClass} bg-danger text-white`}
              >
                Yes, cancel it
              </button>
              <button type="button" onClick={close} className={`${buttonClass} border border-border text-text`}>
                Keep it
              </button>
            </div>
          </div>
        )}

        <MessageThread commission={c} viewer="admin" />
      </div>
    </details>
  );
};

interface QuoteInput {
  price: number;
  advancePercent: number;
  estimatedDays: number;
  note?: string;
  validUntilDays: number;
}

const QuoteForm: React.FC<{
  commission: CustomRequest;
  busy: boolean;
  onSubmit: (quote: QuoteInput) => void;
  onClose: () => void;
}> = ({ commission, busy, onSubmit, onClose }) => {
  const { data: settings } = useSettings();
  const old = commission.quote;
  const [price, setPrice] = useState(old ? String(old.price / 100) : "");
  const [advance, setAdvance] = useState(old ? String(old.advancePercent) : "");
  const [days, setDays] = useState(old ? String(old.estimatedDays) : "14");
  const [validDays, setValidDays] = useState("7");
  const [note, setNote] = useState(old?.note ?? "");
  const defaultAdvance = settings?.commissionAdvancePercentDefault ?? 50;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      price: Number(price) * 100, // whole rupees to paise
      advancePercent: advance === "" ? defaultAdvance : Number(advance),
      estimatedDays: Number(days),
      validUntilDays: Number(validDays),
      note: note.trim() || undefined,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-text">
        Price in rupees, including delivery
        <input
          required
          type="number"
          min="1"
          step="1"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className={inputClass}
        />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className="block text-text">
          Advance %
          <input
            type="number"
            min="10"
            max="100"
            step="1"
            placeholder={String(defaultAdvance)}
            value={advance}
            onChange={(e) => setAdvance(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-text">
          Days to paint
          <input
            required
            type="number"
            min="1"
            step="1"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-text">
          Valid (days)
          <input
            required
            type="number"
            min="1"
            max="30"
            step="1"
            value={validDays}
            onChange={(e) => setValidDays(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      <label className="block text-text">
        Note to the customer (optional)
        <textarea
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={inputClass}
        />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={`${buttonClass} bg-pink-deep text-white`}>
          {busy ? "Sending..." : "Send quote"}
        </button>
        <button type="button" onClick={onClose} className={`${buttonClass} border border-border text-text`}>
          Back
        </button>
      </div>
    </form>
  );
};
