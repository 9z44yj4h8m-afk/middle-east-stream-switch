import { createHash, timingSafeEqual } from "node:crypto";
import { useSession } from "@tanstack/react-start/server";

// The owner's shared code in front of /player and its relay. The session keeps a hash of the code,
// so changing the code locks every earlier visitor out again.
type PlayerGate = { codeHash?: string };

export const PLAYER_CODE_MIN = 12;
const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest();

// /player also opens inside the editor preview, an iframe that drops Lax cookies; Safari needs partitioned with None.
function session() {
  return useSession<PlayerGate>({
    password: process.env["SITE_GATE_SECRET"]!,
    name: "player-gate",
    maxAge: 60 * 60 * 24 * 30,
    cookie: { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" },
  });
}

/** Null keeps the player locked: the code is missing or too short to resist guessing. */
export function playerCodeHash(code = process.env["PLAYER_ACCESS_CODE"]): Buffer | null {
  const value = (code ?? "").trim();
  return value.length >= PLAYER_CODE_MIN ? sha256(value) : null;
}

export function matchesPlayerCode(input: string, expected: Buffer | null): boolean {
  return !!expected && timingSafeEqual(sha256(input.trim()), expected);
}

export async function playerUnlocked(): Promise<boolean> {
  const expected = playerCodeHash();
  if (!expected || !process.env["SITE_GATE_SECRET"]) return false;
  return (await session()).data.codeHash === expected.toString("hex");
}

export async function rememberPlayerUnlock(expected: Buffer): Promise<void> {
  await (await session()).update({ codeHash: expected.toString("hex") });
}
