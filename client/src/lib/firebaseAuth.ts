import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, onIdTokenChanged, signInWithPopup, signOut } from "firebase/auth";
import type { AuthUser } from "./auth";

// These identify the project to Google. They are public, not secrets.
const auth = getAuth(
  initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  })
);

/** Calls back now and whenever someone signs in, signs out, or their token is renewed. */
export function watchUser(onChange: (user: AuthUser | null) => void): void {
  onIdTokenChanged(auth, async (account) => {
    if (!account) {
      onChange(null);
      return;
    }
    try {
      const { claims } = await account.getIdTokenResult();
      if (auth.currentUser !== account) return; // signed out or switched while waiting
      onChange({
        uid: account.uid,
        name: account.displayName ?? "",
        email: account.email ?? "",
        role: claims.admin === true ? "admin" : "customer",
      });
    } catch {
      // Offline: keep showing whoever was signed in. The server checks every request anyway.
    }
  });
}

/** A current token; Firebase renews it when it is about to expire. */
export async function currentToken(): Promise<string | null> {
  await auth.authStateReady();
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}

/** Returns false if the customer closed the Google window. */
export async function googleSignIn(): Promise<boolean> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    await signInWithPopup(auth, provider);
    return true;
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return false;
    if (code === "auth/popup-blocked") {
      throw new Error("Your browser blocked the Google window. Allow pop-ups for this site and try again.");
    }
    console.error("Sign-in failed:", code);
    throw new Error("Sign-in did not work. Please try again.");
  }
}

export const firebaseSignOut = (): Promise<void> => signOut(auth);
