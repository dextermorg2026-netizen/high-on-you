import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AuthRole = "customer" | "admin";

export interface AuthUser {
  uid: string;
  name: string;
  email: string;
  /** Only decides what is shown. The server checks the real role on every request. */
  role: AuthRole;
  /** Test sign-in only. Real tokens stay inside Firebase. */
  token?: string;
}

/** Without Firebase settings, the site offers test accounts that only a development server accepts. */
export const firebaseConfigured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY);

interface AuthState {
  user: AuthUser | null;
  signInDevAdmin: () => void;
  signInDevCustomer: () => void;
  signOut: () => Promise<void>;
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
      signOut: async () => {
        if (firebaseConfigured) await (await loadFirebase()).firebaseSignOut();
        set({ user: null });
      },
    }),
    { name: "vybhavi_art_auth" }
  )
);

type FirebaseAuthModule = typeof import("./firebaseAuth");
let firebase: Promise<FirebaseAuthModule> | null = null;

/** Firebase is large, so it is fetched only for people who are signed in or about to be. */
export function loadFirebase(): Promise<FirebaseAuthModule> {
  firebase ??= import("./firebaseAuth").then(
    (module) => {
      module.watchUser((user) => useAuthStore.setState({ user }));
      return module;
    },
    (err) => {
      firebase = null; // try again next time, for example after losing signal
      throw err;
    }
  );
  return firebase;
}

if (firebaseConfigured && useAuthStore.getState().user) loadFirebase().catch(() => undefined);

export async function getAuthToken(): Promise<string | null> {
  const { user } = useAuthStore.getState();
  if (!user) return null;
  if (!firebaseConfigured) return user.token ?? null;
  return (await loadFirebase()).currentToken();
}
