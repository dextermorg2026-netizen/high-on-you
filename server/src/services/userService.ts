import crypto from "crypto";
import { Address, UserProfile } from "@art-store/shared";
import { getDb } from "../lib/db";
import { httpError } from "../lib/httpError";
import { AuthenticatedUser } from "../middleware/auth";

const COLLECTION = "users";
const MAX_ADDRESSES = 10;

export type AddressInput = Omit<Address, "id">;

function newProfile(user: AuthenticatedUser): UserProfile {
  return {
    uid: user.uid,
    name: user.name ?? "",
    email: user.email ?? "",
    phone: user.phone,
    addresses: [],
    role: user.admin ? "admin" : "customer", // display only; access checks use the token claim
    createdAt: new Date().toISOString(),
  };
}

async function editProfile(
  user: AuthenticatedUser,
  change: (profile: UserProfile) => UserProfile
): Promise<UserProfile> {
  return getDb().runTransaction(async (tx) => {
    const doc = await tx.get<UserProfile>(COLLECTION, user.uid);
    const next = change(doc?.data ?? newProfile(user));
    tx.set(COLLECTION, user.uid, next);
    return next;
  });
}

export async function getProfile(user: AuthenticatedUser): Promise<UserProfile> {
  const doc = await getDb().get<UserProfile>(COLLECTION, user.uid);
  return doc?.data ?? editProfile(user, (p) => p);
}

export async function getProfileById(uid: string): Promise<UserProfile | null> {
  return (await getDb().get<UserProfile>(COLLECTION, uid))?.data ?? null;
}

export function updateProfile(
  user: AuthenticatedUser,
  patch: { name?: string; phone?: string }
): Promise<UserProfile> {
  return editProfile(user, (p) => ({ ...p, name: patch.name ?? p.name, phone: patch.phone ?? p.phone }));
}

/** Keeps exactly one default address whenever there are any. */
function withOneDefault(addresses: Address[], preferredId?: string): Address[] {
  const defaultId = preferredId ?? addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id;
  return addresses.map((a) => ({ ...a, isDefault: a.id === defaultId }));
}

export function addAddress(user: AuthenticatedUser, input: AddressInput): Promise<UserProfile> {
  return editProfile(user, (p) => {
    if (p.addresses.length >= MAX_ADDRESSES) {
      throw httpError(400, "TOO_MANY_ADDRESSES", `You can save up to ${MAX_ADDRESSES} addresses.`);
    }
    const address: Address = { ...input, id: crypto.randomUUID() };
    return { ...p, addresses: withOneDefault([...p.addresses, address], input.isDefault ? address.id : undefined) };
  });
}

function requireAddress(profile: UserProfile, id: string): void {
  if (!profile.addresses.some((a) => a.id === id)) {
    throw httpError(404, "ADDRESS_NOT_FOUND", "Address not found.");
  }
}

export function updateAddress(
  user: AuthenticatedUser,
  id: string,
  patch: Partial<AddressInput>
): Promise<UserProfile> {
  return editProfile(user, (p) => {
    requireAddress(p, id);
    const addresses = p.addresses.map((a) => (a.id === id ? { ...a, ...patch, id } : a));
    return { ...p, addresses: withOneDefault(addresses, patch.isDefault ? id : undefined) };
  });
}

export function removeAddress(user: AuthenticatedUser, id: string): Promise<UserProfile> {
  return editProfile(user, (p) => {
    requireAddress(p, id);
    return { ...p, addresses: withOneDefault(p.addresses.filter((a) => a.id !== id)) };
  });
}
