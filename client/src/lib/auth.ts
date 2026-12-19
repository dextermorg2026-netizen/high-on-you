import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Dev-mode auth stub. Firebase Auth (Google + Phone OTP) credentials have not
 * been provided yet, so real sign-in cannot run. This mirrors the server's
 * mock-admin-token / mock-customer-token dev fallback (server/src/middleware/auth.ts)
 * behind the same AuthUser shape real Firebase Auth will populate, so swapping
 * in the real SDK later needs no call-site changes anywhere else in the app.
 */

export type AuthRole = "customer" | "admin";

export interface AuthUser {
  uid: string;
  name: string;
  email: string;
  role: AuthRole;
  token: string;
}

export const firebaseConfigured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY);

interface AuthState {
  user: AuthUser | null;
  signInDevAdmin: () => void;
  signInDevCustomer: () => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      signInDevAdmin: () =>
        set({
          user: {
            uid: "mock-admin-uid",
            name: "Vybhavi Admin",
            email: "admin@vybhavi.art",
            role: "admin",
            token: "mock-admin-token",
          },
        }),
      signInDevCustomer: () =>
        set({
          user: {
            uid: "mock-customer-uid",
            name: "Art Buyer",
            email: "customer@example.com",
            role: "customer",
            token: "mock-customer-token",
          },
        }),
      signOut: () => set({ user: null }),
    }),
    { name: "vybhavi_art_auth" }
  )
);

export function getAuthToken(): string | null {
  return useAuthStore.getState().user?.token || null;
}
