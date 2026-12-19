import { Order } from "@art-store/shared";
import { sendEmail } from "../lib/email";
import { getProfileById } from "./userService";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function rupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export function orderConfirmationHtml(order: Order): string {
  const rows = order.items
    .map((i) => `<li>${escapeHtml(i.titleSnapshot)} × ${i.qty}: ${rupees(i.priceSnapshot * i.qty)}</li>`)
    .join("");
  const a = order.shippingAddress;
  const address = [a.name, a.line1, a.line2, `${a.city}, ${a.state} ${a.pincode}`]
    .filter((line): line is string => Boolean(line))
    .map(escapeHtml)
    .join("<br>");
  const payment = order.payment.method === "cod" ? "Cash on delivery" : "Paid online";
  return `<h2>Thank you for your order!</h2>
<p>Your order <strong>${order.orderNumber}</strong> is confirmed.</p>
<ul>${rows}</ul>
<p>Shipping: ${order.shippingFee === 0 ? "Free" : rupees(order.shippingFee)}<br>
${order.codFee ? `Cash on delivery fee: ${rupees(order.codFee)}<br>` : ""}
<strong>Total: ${rupees(order.total)}</strong> (${payment})</p>
<p>Delivering to:<br>${address}</p>`;
}

/** An email problem must never undo or block a confirmed order, so errors are only logged. */
export async function sendOrderConfirmation(order: Order): Promise<void> {
  try {
    const profile = await getProfileById(order.userId);
    if (!profile?.email) return; // phone sign-in customers may have no email
    await sendEmail(profile.email, `Order ${order.orderNumber} confirmed`, orderConfirmationHtml(order));
  } catch (err) {
    console.error(`[Email] Confirmation for ${order.orderNumber} failed:`, err);
  }
}
