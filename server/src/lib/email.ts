import dotenv from "dotenv";

dotenv.config();

const resendApiKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM || "Vybhavi Art <orders@example.com>";

export const emailConfigured = Boolean(resendApiKey);

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  if (!resendApiKey) {
    console.log(`[Email:stub] To: ${to} | Subject: ${subject}\n${html}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: emailFrom, to, subject, html }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`[Email] Resend API error (${res.status}): ${body}`);
  }
}
