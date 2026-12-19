import fs from "fs";
import path from "path";

/**
 * File-backed dev data store. Used only when Firebase Admin credentials are not
 * configured (see firebaseAdmin.ts), so the full app is testable locally without
 * a live Firestore project. Mirrors the minimal subset of Firestore semantics the
 * app needs (get/list/create/update/delete/transaction) behind the DataStore
 * interface in db.ts, so swapping in real Firestore later requires no call-site
 * changes.
 */

type Collection = Record<string, unknown>;
type StoreShape = Record<string, Collection>;

// DEV_DATA_DIR lets tests use a throwaway folder instead of the developer's local data.
const DATA_DIR = process.env.DEV_DATA_DIR || path.resolve(__dirname, "../../.devdata");
const DATA_FILE = path.join(DATA_DIR, "store.json");

function loadFromDisk(): StoreShape {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw) as StoreShape;
    }
  } catch (err) {
    console.warn("[DevStore] Failed to read existing dev data file, starting fresh:", err);
  }
  return {};
}

const state: StoreShape = loadFromDisk();

let writeScheduled = false;
function persist(): void {
  if (writeScheduled) return;
  writeScheduled = true;
  queueMicrotask(() => {
    writeScheduled = false;
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf-8");
    } catch (err) {
      console.warn("[DevStore] Failed to persist dev data file:", err);
    }
  });
}

function collection(name: string): Collection {
  if (!state[name]) state[name] = {};
  return state[name];
}

export const devStore = {
  getDoc(col: string, id: string): unknown | null {
    const c = collection(col);
    return Object.prototype.hasOwnProperty.call(c, id) ? c[id] : null;
  },
  listDocs(col: string): Array<{ id: string; data: unknown }> {
    const c = collection(col);
    return Object.entries(c).map(([id, data]) => ({ id, data }));
  },
  setDoc(col: string, id: string, data: unknown): void {
    const c = collection(col);
    c[id] = data;
    persist();
  },
  deleteDoc(col: string, id: string): void {
    const c = collection(col);
    delete c[id];
    persist();
  },
};
