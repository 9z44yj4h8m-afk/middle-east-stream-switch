import { createHash } from "node:crypto";
import { useSession } from "@tanstack/react-start/server";

export type CodeAccessSession = { device?: string; trialAt?: number; owner?: boolean };

export function codeAccessSession() {
  return useSession<CodeAccessSession>({
    password: process.env["SITE_GATE_SECRET"]!, name: "code-access", maxAge: 60 * 60 * 24 * 365,
    cookie: { httpOnly: true, secure: true, sameSite: "lax", path: "/" },
  });
}

export const hashCodeToken = (kind: "device" | "decision", value: string) => createHash("sha256").update(`code-access:${kind}:${value}`).digest("hex");
