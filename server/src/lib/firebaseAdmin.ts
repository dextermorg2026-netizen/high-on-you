import * as admin from "firebase-admin";
import dotenv from "dotenv";

dotenv.config();

let initialized = false;

export function getFirebaseAdmin(): typeof admin {
  if (initialized || admin.apps.length > 0) {
    return admin;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (projectId && clientEmail && rawPrivateKey && !projectId.includes("your-firebase")) {
    try {
      // Hosting dashboards keep quotes that a .env file would strip.
      const privateKey = rawPrivateKey.trim().replace(/^"|"$/g, "").replace(/\\n/g, "\n");
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
      initialized = true;
      console.log("[FirebaseAdmin] Successfully initialized with service account.");
    } catch (err) {
      console.warn("[FirebaseAdmin] Failed to initialize with provided credentials:", err);
    }
  } else {
    // Development or test environment without credentials
    console.warn(
      "[FirebaseAdmin] Credentials not fully configured. Running in unauthenticated development mode."
    );
  }

  return admin;
}

export const adminApp = getFirebaseAdmin();
export const db = admin.apps.length > 0 ? admin.firestore() : (null as unknown as admin.firestore.Firestore);
// Optional fields are often undefined, which Firestore rejects by default.
if (db) db.settings({ ignoreUndefinedProperties: true });
export const auth = admin.apps.length > 0 ? admin.auth() : (null as unknown as admin.auth.Auth);
