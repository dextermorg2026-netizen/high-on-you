import { auth } from "../lib/firebaseAdmin";

// Lets an account manage the store: npm run make-admin -w server -- name@example.com
// The person must have signed in on the website once, and must sign in again afterwards.
async function main(): Promise<void> {
  const email = process.argv[2];
  if (!email) throw new Error("Add the account's email address after the command.");
  if (!auth) throw new Error("Firebase is not set up in server/.env yet.");
  const user = await auth.getUserByEmail(email);
  if (!user.emailVerified) throw new Error("That email address has not been verified.");
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true });
  console.log(`${email} can now manage the store. Sign out and in again to see the dashboard.`);
}

main().catch((err: Error) => {
  console.error(err.message);
  process.exitCode = 1;
});
