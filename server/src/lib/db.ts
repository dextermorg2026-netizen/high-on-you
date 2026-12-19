import crypto from "crypto";
import { db as firestore } from "./firebaseAdmin";
import { devStore } from "./devStore";

export interface Doc<T> {
  id: string;
  data: T;
}

export interface WhereClause {
  field: string;
  op: "==" | "<" | "<=" | ">" | ">=";
  value: unknown;
}

export interface QueryOptions {
  where?: WhereClause[];
  orderByField?: string;
  orderDirection?: "asc" | "desc";
  limit?: number;
  cursor?: string; // id of the last doc from the previous page
}

export interface Transaction {
  get<T>(collection: string, id: string): Promise<Doc<T> | null>;
  set<T>(collection: string, id: string, data: T): void;
}

export interface DataStore {
  readonly isLive: boolean;
  get<T>(collection: string, id: string): Promise<Doc<T> | null>;
  list<T>(collection: string, options?: QueryOptions): Promise<Doc<T>[]>;
  create<T>(collection: string, data: T, id?: string): Promise<Doc<T>>;
  update<T>(collection: string, id: string, patch: Partial<T>): Promise<Doc<T>>;
  delete(collection: string, id: string): Promise<void>;
  runTransaction<R>(fn: (tx: Transaction) => Promise<R>): Promise<R>;
}

/** Reads a field, following dotted paths such as "payment.status" as Firestore does. */
function readField(data: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((v, key) => (v as Record<string, unknown> | undefined)?.[key], data);
}

function applyQuery<T>(docs: Doc<T>[], options?: QueryOptions): Doc<T>[] {
  let result = docs;
  if (options?.where) {
    for (const clause of options.where) {
      result = result.filter((d) => {
        const actual = readField(d.data, clause.field);
        switch (clause.op) {
          case "==":
            return actual === clause.value;
          case "<":
            return (actual as number) < (clause.value as number);
          case "<=":
            return (actual as number) <= (clause.value as number);
          case ">":
            return (actual as number) > (clause.value as number);
          case ">=":
            return (actual as number) >= (clause.value as number);
          default:
            return true;
        }
      });
    }
  }
  if (options?.orderByField) {
    const field = options.orderByField;
    const dir = options.orderDirection === "desc" ? -1 : 1;
    result = [...result].sort((a, b) => {
      const av = (a.data as Record<string, unknown>)[field];
      const bv = (b.data as Record<string, unknown>)[field];
      if (av === bv) return 0;
      return (av as number) > (bv as number) ? dir : -dir;
    });
  }
  if (options?.cursor) {
    const idx = result.findIndex((d) => d.id === options.cursor);
    if (idx >= 0) result = result.slice(idx + 1);
  }
  if (options?.limit) {
    result = result.slice(0, options.limit);
  }
  return result;
}

/** Dev fallback store: JSON-file backed, used when Firebase Admin credentials are absent. */
class DevDataStore implements DataStore {
  readonly isLive = false;
  private queue: Promise<void> = Promise.resolve();

  async get<T>(collection: string, id: string): Promise<Doc<T> | null> {
    const data = devStore.getDoc(collection, id);
    return data === null ? null : { id, data: data as T };
  }

  async list<T>(collection: string, options?: QueryOptions): Promise<Doc<T>[]> {
    const docs = devStore.listDocs(collection) as Doc<T>[];
    return applyQuery(docs, options);
  }

  async create<T>(collection: string, data: T, id?: string): Promise<Doc<T>> {
    const docId = id || crypto.randomUUID();
    devStore.setDoc(collection, docId, data);
    return { id: docId, data };
  }

  async update<T>(collection: string, id: string, patch: Partial<T>): Promise<Doc<T>> {
    const existing = devStore.getDoc(collection, id) as T | null;
    if (!existing) {
      throw Object.assign(new Error("Document not found"), { statusCode: 404, code: "NOT_FOUND" });
    }
    const merged = { ...existing, ...patch };
    devStore.setDoc(collection, id, merged);
    return { id, data: merged };
  }

  async delete(collection: string, id: string): Promise<void> {
    devStore.deleteDoc(collection, id);
  }

  async runTransaction<R>(fn: (tx: Transaction) => Promise<R>): Promise<R> {
    // One transaction at a time, with writes applied only if fn succeeds. This
    // matches Firestore's isolation and rollback for a single process.
    const run = this.queue.then(async () => {
      const writes: Array<() => void> = [];
      const result = await fn({
        get: (collection, id) => this.get(collection, id),
        set: (collection, id, data) => {
          writes.push(() => devStore.setDoc(collection, id, data));
        },
      });
      writes.forEach((write) => write());
      return result;
    });
    this.queue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }
}

/** Live store: real Firestore via Admin SDK. */
class LiveFirestoreDataStore implements DataStore {
  readonly isLive = true;

  private col(name: string) {
    if (!firestore) throw new Error("Firestore not initialized");
    return firestore.collection(name);
  }

  async get<T>(collection: string, id: string): Promise<Doc<T> | null> {
    const snap = await this.col(collection).doc(id).get();
    if (!snap.exists) return null;
    return { id: snap.id, data: snap.data() as T };
  }

  async list<T>(collection: string, options?: QueryOptions): Promise<Doc<T>[]> {
    let q: FirebaseFirestore.Query = this.col(collection);
    if (options?.where) {
      for (const clause of options.where) {
        q = q.where(clause.field, clause.op, clause.value);
      }
    }
    if (options?.orderByField) {
      q = q.orderBy(options.orderByField, options.orderDirection || "asc");
    }
    if (options?.cursor) {
      const cursorSnap = await this.col(collection).doc(options.cursor).get();
      if (cursorSnap.exists) q = q.startAfter(cursorSnap);
    }
    if (options?.limit) {
      q = q.limit(options.limit);
    }
    const snap = await q.get();
    return snap.docs.map((d) => ({ id: d.id, data: d.data() as T }));
  }

  async create<T>(collection: string, data: T, id?: string): Promise<Doc<T>> {
    const docId = id || crypto.randomUUID();
    await this.col(collection).doc(docId).set(data as FirebaseFirestore.DocumentData);
    return { id: docId, data };
  }

  async update<T>(collection: string, id: string, patch: Partial<T>): Promise<Doc<T>> {
    await this.col(collection).doc(id).update(patch as { [key: string]: unknown });
    const updated = await this.get<T>(collection, id);
    if (!updated) {
      throw Object.assign(new Error("Document not found"), { statusCode: 404, code: "NOT_FOUND" });
    }
    return updated;
  }

  async delete(collection: string, id: string): Promise<void> {
    await this.col(collection).doc(id).delete();
  }

  async runTransaction<R>(fn: (tx: Transaction) => Promise<R>): Promise<R> {
    if (!firestore) throw new Error("Firestore not initialized");
    return firestore.runTransaction(async (t) => {
      const tx: Transaction = {
        get: async <T,>(collection: string, id: string): Promise<Doc<T> | null> => {
          const snap = await t.get(this.col(collection).doc(id));
          if (!snap.exists) return null;
          return { id: snap.id, data: snap.data() as T };
        },
        set: <T,>(collection: string, id: string, data: T): void => {
          t.set(this.col(collection).doc(id), data as FirebaseFirestore.DocumentData);
        },
      };
      return fn(tx);
    });
  }
}

let instance: DataStore | null = null;

export function getDb(): DataStore {
  if (!instance) {
    instance = firestore ? new LiveFirestoreDataStore() : new DevDataStore();
  }
  return instance;
}
