import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { commissionBalance } from "@art-store/shared";
import type { CustomRequest } from "@art-store/shared";
import { useAuthStore } from "../../lib/auth";
import { formatPaise } from "../../lib/format";
import { AddressBook } from "../checkout/AddressBook";
import { usePayOrder, useProfile, useSettings } from "../orders/api";
import { formatDate } from "../orders/orderStatus";
import { SignInPrompt } from "../../components/SignIn";
import { useCommission, useCommissionPayment, useRejectQuote } from "./api";
import { COMMISSION_LABELS, CommissionBadge, MessageThread, RequestDetails } from "./shared";

export const CommissionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const { data: c, isLoading, isError } = useCommission(id);
  const { data: settings } = useSettings();
  const whatsapp = settings?.whatsappNumber?.replace(/\D/g, "").slice(-10);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <Link to="/orders" className="inline-flex items-center gap-2 text-sm font-medium text-pink-deep">
        <ArrowLeft className="w-4 h-4" /> My orders
      </Link>
      {!user && <SignInPrompt />}
      {isLoading && <p className="text-sm text-muted">Loading your request...</p>}
      {isError && !c && <p className="text-sm text-danger">We could not find this request.</p>}

      {c && (
        <>
          <header className="space-y-2">
            <h1 className="text-3xl sm:text-5xl font-display text-text">Custom artwork</h1>
            <p className="text-sm text-muted">
              {c.requestNumber} · {formatDate(c.createdAt)}
            </p>
            <CommissionBadge status={c.status} />
          </header>

          {c.status === "submitted" && (
            <p className="p-4 rounded-2xl border border-border bg-surface text-sm text-text">
              Vybhavi has your request and will send a price here soon.
            </p>
          )}
          {c.quote && <QuotePanel commission={c} />}
          {c.tracking && (
            <p className="p-4 rounded-2xl border border-border bg-white text-sm text-text">
              {c.tracking.courier}: {c.tracking.trackingId}{" "}
              {c.tracking.url?.startsWith("https://") && (
                <a href={c.tracking.url} target="_blank" rel="noreferrer" className="font-medium text-pink-deep underline">
                  Track package
                </a>
              )}
            </p>
          )}

          <section className="p-5 rounded-2xl border border-border bg-white">
            <RequestDetails commission={c} />
          </section>
          <MessageThread commission={c} viewer="customer" />
          {whatsapp && (
            <a
              href={`https://wa.me/91${whatsapp}?text=${encodeURIComponent(`Hi! This is about commission ${c.requestNumber}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-sm font-medium text-pink-deep underline"
            >
              Chat on WhatsApp instead
            </a>
          )}

          <section className="space-y-1 text-sm">
            <h2 className="font-display text-lg text-text">Progress</h2>
            <ol className="space-y-1">
              {c.statusHistory.map((h, i) => (
                <li key={i} className="flex justify-between gap-4">
                  <span className="text-text">{COMMISSION_LABELS[h.status as CustomRequest["status"]] ?? h.status}</span>
                  <span className="text-muted">{formatDate(h.at)}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
};

const QuotePanel: React.FC<{ commission: CustomRequest }> = ({ commission: c }) => {
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const [chosenAddress, setChosenAddress] = useState<string>();
  const start = useCommissionPayment(c.id);
  const reject = useRejectQuote(c.id);
  const pay = usePayOrder();
  if (!c.quote) return null;

  const { advance, balance } = commissionBalance(c.quote);
  const advanceDue = c.status === "quoted" || c.status === "accepted";
  const balanceDue = c.status === "ready";
  const addresses = profile?.addresses ?? [];
  const addressId = addresses.find((a) => a.id === chosenAddress)?.id ?? addresses.find((a) => a.isDefault)?.id;
  const busy = start.isPending || pay.isPending || reject.isPending;
  const error = start.error ?? reject.error;

  const payNow = async () => {
    let order;
    try {
      order = await start.mutateAsync(advanceDue ? addressId : undefined);
    } catch {
      return; // shown below
    }
    // The order page confirms the payment, or offers another attempt if it was not finished.
    const paymentReturned = (await pay.mutateAsync(order).catch(() => null)) !== null;
    navigate(`/orders/${order.id}`, { state: { paymentReturned } });
  };

  return (
    <section className="p-5 rounded-2xl border border-border bg-surface space-y-4 text-sm">
      <div className="flex justify-between items-baseline">
        <h2 className="font-display text-lg text-text">Your quote</h2>
        <span className="text-xl font-semibold text-text">{formatPaise(c.quote.price)}</span>
      </div>
      <p className="text-muted">Includes delivery. About {c.quote.estimatedDays} days to paint.</p>
      {c.quote.note && <p className="text-text whitespace-pre-line break-words">{c.quote.note}</p>}
      {balance > 0 && (
        <p className="text-text">
          {formatPaise(advance)} to start, then {formatPaise(balance)} when it is ready.
        </p>
      )}
      {c.amountPaid > 0 && <p className="text-text">Paid so far: {formatPaise(c.amountPaid)}</p>}
      {c.status === "quoted" && <p className="text-muted">Valid until {formatDate(c.quote.validUntil)}.</p>}
      {c.status === "expired" && (
        <p className="text-text">This quote has expired. Send a message below to ask for a new one.</p>
      )}

      {advanceDue && (
        <div className="space-y-2">
          <h3 className="font-medium text-text">Deliver to</h3>
          <AddressBook selectedId={addressId} onSelect={setChosenAddress} />
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger">
          {error.message}
        </p>
      )}
      {(advanceDue || balanceDue) && (
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={payNow}
            disabled={busy || (advanceDue && !addressId)}
            className="touch-target flex-1 py-3 rounded-full bg-pink-deep text-white font-medium disabled:opacity-50"
          >
            {busy
              ? "Please wait..."
              : `${c.status === "quoted" ? "Accept and pay" : "Pay"} ${formatPaise(advanceDue ? advance : balance)}`}
          </button>
          {c.status === "quoted" && (
            <button
              type="button"
              onClick={() => reject.mutate()}
              disabled={busy}
              className="touch-target px-6 rounded-full border border-border bg-white font-medium text-text disabled:opacity-50"
            >
              Decline
            </button>
          )}
        </div>
      )}
    </section>
  );
};
