import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./session-token";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
};

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

// Hash factice : la comparaison prend le même temps que l'email existe ou non
let dummyHash: string | null = null;

export async function verifyPassword(pw: string, hash: string | null | undefined) {
  if (!hash) {
    dummyHash ??= await bcrypt.hash("layeli-dummy-password", 12);
    await bcrypt.compare(pw, dummyHash);
    return false;
  }
  return bcrypt.compare(pw, hash);
}

export async function createSession(user: { id: string; role: string; tokenVersion: number }) {
  const token = await signSession({ sub: user.id, v: user.tokenVersion, role: user.role });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** Utilisateur connecté (vérifié en base : compte actif + session non révoquée). */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const payload = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  const user = await db.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.active || user.tokenVersion !== payload.v) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "admin" ? "admin" : "staff",
  };
});

/** À appeler en haut de chaque page / action admin. */
export async function requireUser(opts?: { admin?: boolean }): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (opts?.admin && user.role !== "admin") redirect("/admin?refuse=1");
  return user;
}
