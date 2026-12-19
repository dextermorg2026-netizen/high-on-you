import { CustomRequest } from "@art-store/shared";
import { sendEmail } from "../lib/email";
import { getProfileById } from "./userService";

/**
 * Emails only say that something changed and link to the site, so prices, photos and
 * messages stay behind sign-in. Problems are logged and never block the change itself.
 */
async function send(to: string | undefined, c: CustomRequest, subject: string, path: string): Promise<void> {
  if (!to) return;
  try {
    const link = `${process.env.CLIENT_ORIGIN || "http://localhost:5173"}${path}`;
    await sendEmail(
      to,
      `${subject} (${c.requestNumber})`,
      `<h2>${subject}</h2><p>Commission ${c.requestNumber}</p><p><a href="${link}">Open it on the website</a></p>`
    );
  } catch (err) {
    console.error(`[Email] Commission email for ${c.requestNumber} failed:`, err);
  }
}

export async function notifyCustomer(c: CustomRequest, subject: string): Promise<void> {
  const profile = await getProfileById(c.userId).catch(() => null);
  await send(profile?.email, c, subject, `/commissions/${c.id}`);
}

export async function notifyArtist(c: CustomRequest, subject: string): Promise<void> {
  await send(process.env.ADMIN_EMAIL, c, subject, "/admin");
}
