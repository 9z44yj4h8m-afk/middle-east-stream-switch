import { createHash, timingSafeEqual } from "node:crypto";
import { useSession } from "@tanstack/react-start/server";

export function matchesSharePin(input: string, expected: string) {
  if (!expected) return false;
  return timingSafeEqual(createHash("sha256").update(input.trim()).digest(), createHash("sha256").update(expected).digest());
}

export function shareGateSession() {
  return useSession<{ unlocked?: boolean }>({
    password: process.env["SITE_GATE_SECRET"]!, name: "screen-share-gate", maxAge: 60 * 60 * 2,
    cookie: { httpOnly: true, secure: true, sameSite: "none", path: "/" },
  });
}

export async function requireShareAccess() {
  const session = await shareGateSession();
  if (!session.data.unlocked) throw new Error("أدخل الرقم السري لفتح مشاركة الشاشة.");
}