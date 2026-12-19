/** The shop delivers in Hyderabad only for now (DEC-013). */
export const DELIVERY_AREA_MESSAGE = "We deliver in Hyderabad only for now (PIN codes starting with 500).";

export function deliversTo(pincode: string): boolean {
  return /^500\d{3}$/.test(pincode.trim());
}
