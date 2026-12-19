/** The shop delivers in and around Hyderabad only for now (DEC-013). */
export const DELIVERY_AREA_MESSAGE = "We deliver in and around Hyderabad only for now (PIN codes starting with 500, 501 or 502).";

export function deliversTo(pincode: string): boolean {
  return /^50[0-2]\d{3}$/.test(pincode.trim());
}
