import React, { useEffect, useRef, useState } from "react";
import { Shield, User, X } from "lucide-react";
import { firebaseConfigured, loadFirebase, useAuthStore } from "../lib/auth";

const buttonClass =
  "touch-target w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-full border-2 border-border bg-white text-text font-bold hover:bg-surface disabled:opacity-50";

const GoogleButton: React.FC = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetched before the tap: browsers block windows that open after a long wait.
  useEffect(() => {
    loadFirebase().catch(() => undefined);
  }, []);

  const signIn = async () => {
    setBusy(true);
    setError(null);
    try {
      await (await loadFirebase()).googleSignIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in did not work. Please try again.");
    }
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <button type="button" onClick={signIn} disabled={busy} className={buttonClass}>
        <svg aria-hidden="true" viewBox="0 0 48 48" className="w-5 h-5">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.8-6.8C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
          <path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 10.5 19.4l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
        </svg>
        {busy ? "Signing in..." : "Continue with Google"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

const TestButtons: React.FC = () => {
  const { signInDevCustomer, signInDevAdmin } = useAuthStore();
  return (
    <div className="space-y-2">
      <button type="button" onClick={signInDevCustomer} className={buttonClass}>
        <User className="w-5 h-5" /> Sign in as Customer
      </button>
      <button type="button" onClick={signInDevAdmin} className={buttonClass}>
        <Shield className="w-5 h-5" /> Sign in as Admin
      </button>
      <p className="text-sm text-muted text-center">Test accounts, until Google sign-in is connected.</p>
    </div>
  );
};

export const SignInOptions: React.FC = () => (
  <div className="w-full max-w-sm mx-auto">{firebaseConfigured ? <GoogleButton /> : <TestButtons />}</div>
);

/** For pages that only make sense when signed in. The page appears in place afterwards. */
export const SignInPrompt: React.FC<{ text?: string }> = ({ text = "Sign in to see your orders." }) => (
  <div className="rounded-2xl bg-surface p-6 sm:p-10 text-center space-y-5">
    <p className="text-text">{text}</p>
    <SignInOptions />
  </div>
);

interface SignInDialogProps {
  title: string;
  text: string;
  onSignedIn: () => void;
  onClose: () => void;
}

/** Asks for sign-in over the current page, so nothing typed there is lost. */
export const SignInDialog: React.FC<SignInDialogProps> = ({ title, text, onSignedIn, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const signedInRef = useRef(onSignedIn);
  signedInRef.current = onSignedIn;
  useEffect(() => {
    if (user) signedInRef.current();
  }, [user]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sign-in-title"
      onClose={onClose}
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-6 sm:p-8 text-text backdrop:bg-text/70"
    >
      <button
        type="button"
        onClick={() => dialogRef.current?.close()}
        aria-label="Close"
        className="touch-target absolute top-2 right-2 inline-flex items-center justify-center rounded-full hover:bg-surface"
      >
        <X className="w-5 h-5" />
      </button>
      <div className="space-y-5 text-center">
        <div className="space-y-2 px-8">
          <h2 id="sign-in-title" className="text-2xl">
            {title}
          </h2>
          <p>{text}</p>
        </div>
        <SignInOptions />
      </div>
    </dialog>
  );
};
