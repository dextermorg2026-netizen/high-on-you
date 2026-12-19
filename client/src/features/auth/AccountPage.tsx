import React from "react";
import { useAuthStore, firebaseConfigured } from "../../lib/auth";
import { Link } from "react-router-dom";
import { AddressBook } from "../checkout/AddressBook";
import { User, Shield, LogOut, AlertTriangle } from "lucide-react";

export const AccountPage: React.FC = () => {
  const { user, signInDevAdmin, signInDevCustomer, signOut } = useAuthStore();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <h1 className="text-4xl sm:text-5xl font-display text-text">Account</h1>
      <p className="text-sm text-muted">Manage your saved addresses, contact information, and security preferences.</p>

      {!firebaseConfigured && (
        <div className="flex items-start gap-3 p-4 rounded-2xl border border-border bg-surface text-xs text-muted">
          <AlertTriangle className="w-4 h-4 text-pink-deep flex-shrink-0 mt-0.5" />
          <span>
            Firebase Authentication (Google Sign-In + Phone OTP) isn&#39;t connected yet &mdash; project
            credentials haven&#39;t been provided. Use the dev sign-in below to exercise authenticated
            flows (checkout, commissions, admin) until real credentials are added.
          </span>
        </div>
      )}

      {user ? (
        <>
          <div className="p-5 rounded-2xl border border-border bg-white space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-pink/30 flex items-center justify-center text-pink-deep">
                {user.role === "admin" ? <Shield className="w-5 h-5" /> : <User className="w-5 h-5" />}
              </div>
              <div>
                <p className="font-display font-medium text-text">{user.name}</p>
                <p className="text-xs text-muted">{user.email}</p>
                <p className="text-[10px] uppercase tracking-wide text-pink-deep font-semibold mt-0.5">{user.role}</p>
              </div>
            </div>
            {user.role === "admin" && (
              <Link
                to="/admin"
                className="touch-target w-full inline-flex items-center justify-center rounded-full bg-pink-deep text-white font-medium"
              >
                Open dashboard
              </Link>
            )}
            <button
              onClick={signOut}
              className="touch-target inline-flex items-center gap-2 text-sm font-medium text-danger hover:underline"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
          <section className="space-y-3">
            <h2 className="text-lg font-display text-text">Saved addresses</h2>
            <AddressBook />
          </section>
        </>
      ) : (
        <div className="p-5 rounded-2xl border border-border bg-white space-y-3">
          <p className="text-sm font-medium text-text">Dev Mode Sign-In</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={signInDevCustomer}
              className="touch-target flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-white border border-border text-text font-medium hover:bg-surface"
            >
              <User className="w-4 h-4" /> Sign in as Customer
            </button>
            <button
              onClick={signInDevAdmin}
              className="touch-target flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-pink-deep text-white font-medium hover:bg-pink-deep/90"
            >
              <Shield className="w-4 h-4" /> Sign in as Admin
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
