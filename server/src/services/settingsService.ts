import { getDb } from "../lib/db";
import { SiteSettings } from "@art-store/shared";

const COLLECTION = "settings";
const DOC_ID = "site";

const DEFAULT_SETTINGS: SiteSettings = {
  shippingRules: {
    flatFee: 9900, // ₹99
    freeAboveAmount: 199900, // ₹1,999
  },
  codEnabled: false,
  codFee: 0,
  commissionAdvancePercentDefault: 50,
  announcementBar: "✨ Free standard shipping across India on orders above ₹1,999",
  whatsappNumber: undefined,
  instagramLinks: ["https://instagram.com/artsyvybhs", "https://instagram.com/viby.art"],
  sizePresets: [
    { label: "A4 (21 x 29.7 cm)", width: 21, height: 29.7, unit: "cm" },
    { label: "A3 (29.7 x 42 cm)", width: 29.7, height: 42, unit: "cm" },
    { label: "Square (12 x 12 in)", width: 12, height: 12, unit: "in" },
  ],
  mediumOptions: ["Acrylic on canvas", "Watercolor on paper", "Oil on canvas", "Pencil sketch", "Digital print"],
  storeOpen: true,
};

export async function getSettings(): Promise<SiteSettings> {
  const db = getDb();
  const doc = await db.get<SiteSettings>(COLLECTION, DOC_ID);
  if (doc) return doc.data;
  await db.create<SiteSettings>(COLLECTION, DEFAULT_SETTINGS, DOC_ID);
  return DEFAULT_SETTINGS;
}

type SettingsPatch = Partial<Omit<SiteSettings, "shippingRules">> & {
  shippingRules?: Partial<SiteSettings["shippingRules"]>;
};

export async function updateSettings(patch: SettingsPatch): Promise<SiteSettings> {
  const db = getDb();
  const current = await getSettings(); // ensures the doc exists before patching
  const merged: Partial<SiteSettings> = {
    ...patch,
    shippingRules: patch.shippingRules
      ? { ...current.shippingRules, ...patch.shippingRules }
      : undefined,
  };
  if (!merged.shippingRules) delete merged.shippingRules;
  const updated = await db.update<SiteSettings>(COLLECTION, DOC_ID, merged);
  return updated.data;
}
