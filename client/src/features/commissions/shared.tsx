import React, { useState } from "react";
import type { CommissionStatus, CustomRequest, ProductImage } from "@art-store/shared";
import { ImageZoom } from "../../components/ImageZoom";
import { sizedImage } from "../../lib/images";
import { formatDate } from "../orders/orderStatus";
import { useSendMessage } from "./api";

export const COMMISSION_LABELS: Record<CommissionStatus, string> = {
  submitted: "Waiting for a quote",
  quoted: "Quote ready",
  accepted: "Advance payment due",
  rejected: "Quote declined",
  expired: "Quote expired",
  advance_paid: "Advance paid",
  in_progress: "Being painted",
  ready: "Ready, balance due",
  paid_full: "Fully paid",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const CommissionBadge: React.FC<{ status: CommissionStatus }> = ({ status }) => {
  const needsCustomer = status === "quoted" || status === "accepted" || status === "ready";
  const ended = status === "cancelled" || status === "rejected" || status === "expired";
  const colour = ended ? "bg-danger/10 text-danger" : needsCustomer ? "bg-pink/30 text-text" : "bg-success/10 text-success";
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${colour}`}>
      {COMMISSION_LABELS[status]}
    </span>
  );
};

/** Small photos that open in the full-screen viewer. */
export const PhotoRow: React.FC<{ photos: Array<{ url: string; alt: string }> }> = ({ photos }) => {
  const [open, setOpen] = useState<number | null>(null);
  const images: ProductImage[] = photos.map((p) => ({ ...p, publicId: p.url, width: 0, height: 0 }));
  return (
    <>
      <div className="flex gap-2 overflow-x-auto">
        {photos.map((p, i) => (
          <button
            key={p.url}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={`View ${p.alt}`}
            className="w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden border border-border"
          >
            <img src={sizedImage(p.url, 200)} alt={p.alt} loading="lazy" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
      {open !== null && (
        <ImageZoom images={images} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
};

export const RequestDetails: React.FC<{ commission: CustomRequest }> = ({ commission: c }) => (
  <div className="space-y-4 text-sm">
    <p className="text-text whitespace-pre-line break-words">{c.description}</p>
    {c.referenceImages.length > 0 && (
      <PhotoRow photos={c.referenceImages.map((r, i) => ({ url: r.url, alt: `reference photo ${i + 1}` }))} />
    )}
    <dl className="grid grid-cols-2 gap-3">
      <Detail label="Size" value={c.size} />
      <Detail label="Medium" value={c.medium} />
      <Detail label="Framed" value={c.framed ? "Yes" : "No"} />
      {c.deadline && <Detail label="Needed by" value={formatDate(c.deadline)} />}
    </dl>
    {c.progressImages.length > 0 && (
      <div className="space-y-2">
        <h3 className="font-display text-base text-text">Progress photos</h3>
        <PhotoRow photos={c.progressImages.map((p, i) => ({ url: p.url, alt: p.caption || `progress photo ${i + 1}` }))} />
      </div>
    )}
  </div>
);

const Detail: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="font-medium text-text break-words">{value}</dd>
  </div>
);

export const MessageThread: React.FC<{ commission: CustomRequest; viewer: "customer" | "admin" }> = ({
  commission,
  viewer,
}) => {
  const [text, setText] = useState("");
  const send = useSendMessage(commission.id, viewer);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed) send.mutate(trimmed, { onSuccess: () => setText("") });
  };

  return (
    <section className="space-y-3 text-sm">
      <h3 className="font-display text-base text-text">Messages</h3>
      {commission.messages.length === 0 && <p className="text-muted">No messages yet.</p>}
      <ul className="space-y-2">
        {commission.messages.map((m, i) => {
          const mine = m.from === viewer;
          const sender = mine ? "You" : m.from === "admin" ? "Vybhavi" : "Customer";
          return (
            <li key={i} className={`flex ${mine ? "justify-end" : ""}`}>
              <div className={`max-w-[85%] px-4 py-2 rounded-2xl ${mine ? "bg-pink/30" : "bg-surface border border-border"}`}>
                <p className="text-xs text-muted">
                  {sender} · {formatDate(m.at)}
                </p>
                <p className="text-text whitespace-pre-line break-words">{m.text}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <form onSubmit={submit} className="space-y-2">
        <textarea
          aria-label="Your message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1500}
          rows={2}
          placeholder="Write a message"
          className="w-full px-3 py-2.5 rounded-lg border border-border text-base"
        />
        {send.isError && <p className="text-danger">{send.error.message}</p>}
        <button
          type="submit"
          disabled={send.isPending || !text.trim()}
          className="touch-target px-5 rounded-full border border-border bg-white font-medium text-text disabled:opacity-50"
        >
          {send.isPending ? "Sending..." : "Send"}
        </button>
      </form>
    </section>
  );
};
