import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { SignInDialog } from "../../components/SignIn";
import { PageBand } from "../../components/PageBand";
import { UploadButton } from "../../components/UploadButton";
import { useAuthStore } from "../../lib/auth";
import { sizedImage } from "../../lib/images";
import { useSettings } from "../orders/api";
import { formatDate } from "../orders/orderStatus";
import { NewCommission, useCreateCommission } from "./api";

const STEPS = ["Your idea", "Details", "Photos", "Review"];
const MAX_PHOTOS = 5;
const MIN_DESCRIPTION = 10;
const CUSTOM = "custom";

const inputClass = "mt-1 w-full px-3 py-2.5 rounded-lg border border-border bg-white text-base";

function localToday(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export const CommissionPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: settings } = useSettings();
  const create = useCreateCommission();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<NewCommission["referenceImages"]>([]);
  const [description, setDescription] = useState("");
  const [sizeChoice, setSizeChoice] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [medium, setMedium] = useState("");
  const [framed, setFramed] = useState(false);
  const [deadline, setDeadline] = useState("");
  // Signing in is only needed to upload photos and to send.
  const [askingFor, setAskingFor] = useState<"photos" | "sending" | null>(null);

  // Tell keyboard and screen reader users that the step has changed.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) firstRender.current = false;
    else headingRef.current?.focus();
  }, [step]);

  const size =
    sizeChoice !== CUSTOM ? sizeChoice : Number(width) > 0 && Number(height) > 0 ? `${width} x ${height} cm` : "";
  const problem =
    step === 0 && description.trim().length < MIN_DESCRIPTION
      ? "Please describe your idea in a sentence or two."
      : step === 1 && !size
        ? "Please choose a size."
        : step === 1 && !medium
          ? "Please choose a medium."
          : null;
  const [showProblem, setShowProblem] = useState(false);

  const goTo = (next: number) => {
    setShowProblem(false);
    setStep(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (problem) {
      setShowProblem(true);
      return;
    }
    if (step < STEPS.length - 1) {
      goTo(step + 1);
      return;
    }
    if (user) send();
    else setAskingFor("sending");
  };

  const send = () =>
    create.mutate(
      {
        description: description.trim(),
        referenceImages: photos,
        size,
        medium,
        framed,
        deadline: deadline || undefined,
      },
      { onSuccess: (c) => navigate(`/commissions/${c.id}`, { replace: true }) }
    );

  return (
    <>
      <PageBand
        title="Request a Custom Commission"
        text="Tell Vybhavi what you have in mind. She will reply with a price. We deliver in and around Hyderabad only for now."
        tone="sun"
      />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      {askingFor && (
        <SignInDialog
          title={askingFor === "sending" ? "Almost done" : "Add your photos"}
          text={
            askingFor === "sending"
              ? "Sign in so Vybhavi can send you her price. Your request is sent straight after."
              : "Sign in to add photos. Everything you have typed stays here."
          }
          onClose={() => setAskingFor(null)}
          onSignedIn={() => {
            setAskingFor(null);
            if (askingFor === "sending") send();
          }}
        />
      )}
      {settings && !settings.storeOpen ? (
        <p className="p-8 rounded-2xl border border-border bg-surface text-center text-sm text-text">
          Vybhavi is taking a short break from new requests. Please check back soon.
        </p>
      ) : (
        <form onSubmit={submit} className="p-5 rounded-2xl border border-border bg-white space-y-5 text-sm">
          <div className="space-y-2">
            <p className="text-xs text-muted">
              Step {step + 1} of {STEPS.length}
            </p>
            <div className="h-1.5 rounded-full bg-surface overflow-hidden" aria-hidden="true">
              <div className="h-full bg-pink-deep" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </div>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-display text-text outline-none">
              {STEPS[step]}
            </h2>
          </div>

          {step === 0 && (
            <label className="block text-text">
              What would you like painted?
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={6}
                maxLength={2000}
                placeholder="For example: a watercolour of our family home, with warm evening light"
                className={inputClass}
              />
            </label>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <label className="block text-text">
                Size
                <select value={sizeChoice} onChange={(e) => setSizeChoice(e.target.value)} className={inputClass}>
                  <option value="">Choose a size</option>
                  {settings?.sizePresets.map((p) => (
                    <option key={p.label} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                  <option value={CUSTOM}>Another size</option>
                </select>
              </label>
              {sizeChoice === CUSTOM && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-text">
                    Width (cm)
                    <input
                      type="number"
                      min="1"
                      max="500"
                      step="any"
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block text-text">
                    Height (cm)
                    <input
                      type="number"
                      min="1"
                      max="500"
                      step="any"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      className={inputClass}
                    />
                  </label>
                </div>
              )}
              <label className="block text-text">
                Medium
                <select value={medium} onChange={(e) => setMedium(e.target.value)} className={inputClass}>
                  <option value="">Choose a medium</option>
                  {settings?.mediumOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="touch-target flex items-center gap-3 text-text">
                <input
                  type="checkbox"
                  checked={framed}
                  onChange={(e) => setFramed(e.target.checked)}
                  className="w-5 h-5 accent-pink-deep"
                />
                I would like it framed
              </label>
              <label className="block text-text">
                Needed by (optional)
                <input
                  type="date"
                  min={localToday()}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-muted">Add up to {MAX_PHOTOS} reference photos. You can skip this step.</p>
              <PhotoList photos={photos} onRemove={(id) => setPhotos(photos.filter((p) => p.publicId !== id))} />
              {user ? (
                <UploadButton
                  folder="commissions"
                  remaining={MAX_PHOTOS - photos.length}
                  onUploaded={({ url, publicId }) => setPhotos((all) => [...all, { url, publicId }])}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setAskingFor("photos")}
                  className="touch-target w-full px-4 py-3 rounded-full border-2 border-border font-bold text-text hover:bg-surface"
                >
                  Sign in to add photos
                </button>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <PhotoList photos={photos} />
              <p className="text-text whitespace-pre-line break-words">{description.trim()}</p>
              <ul className="text-muted space-y-1">
                <li>Size: {size}</li>
                <li>Medium: {medium}</li>
                <li>Framed: {framed ? "Yes" : "No"}</li>
                {deadline && <li>Needed by: {formatDate(deadline)}</li>}
              </ul>
              <p className="text-muted">Sending this is free. You only pay if you accept the price.</p>
            </div>
          )}

          {showProblem && problem && (
            <p role="alert" className="text-danger">
              {problem}
            </p>
          )}
          {create.isError && (
            <p role="alert" className="text-danger">
              {create.error.message}
            </p>
          )}

          <div className="flex gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => goTo(step - 1)}
                disabled={create.isPending}
                className="touch-target px-6 rounded-full border border-border font-medium text-text"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              disabled={create.isPending}
              className="touch-target flex-1 py-3 rounded-full bg-pink-deep text-white font-medium disabled:opacity-50"
            >
              {create.isPending ? "Sending..." : step === STEPS.length - 1 ? "Send request" : "Continue"}
            </button>
          </div>
        </form>
      )}
      </div>
    </>
  );
};

const PhotoList: React.FC<{ photos: NewCommission["referenceImages"]; onRemove?: (publicId: string) => void }> = ({
  photos,
  onRemove,
}) =>
  photos.length === 0 ? null : (
    <ul className="flex flex-wrap gap-3">
      {photos.map((p, i) => (
        <li key={p.publicId} className="relative w-24 h-24">
          <img
            src={sizedImage(p.url, 200)}
            alt={`Reference ${i + 1}`}
            className="w-full h-full rounded-xl object-cover border border-border"
          />
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(p.publicId)}
              aria-label={`Remove reference ${i + 1}`}
              className="touch-target absolute -top-3 -right-3 inline-flex items-center justify-center"
            >
              <span className="w-7 h-7 inline-flex items-center justify-center rounded-full bg-white border border-border">
                <X className="w-4 h-4" />
              </span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
