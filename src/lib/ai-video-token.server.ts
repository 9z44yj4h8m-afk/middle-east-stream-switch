import { z } from "zod";

const TokenSchema = z.object({
  userId: z.string().uuid(),
  jobId: z.string().min(1).max(300),
  expires: z.number(),
});
async function key(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
export async function signVideoToken(
  userId: string,
  jobId: string,
  secret: string,
): Promise<string> {
  const payload = btoa(
    JSON.stringify({ userId, jobId, expires: Date.now() + 24 * 60 * 60 * 1000 }),
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", await key(secret), new TextEncoder().encode(payload)),
  );
  return `${payload}.${btoa(String.fromCharCode(...signature))}`;
}
export async function verifyVideoToken(
  token: string,
  userId: string,
  secret: string,
): Promise<string> {
  try {
    const [payload, signature] = token.split(".");
    if (!payload || !signature) throw new Error();
    const bytes = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0));
    if (
      !(await crypto.subtle.verify(
        "HMAC",
        await key(secret),
        bytes,
        new TextEncoder().encode(payload),
      ))
    )
      throw new Error();
    const parsed = TokenSchema.parse(JSON.parse(atob(payload)));
    if (parsed.userId !== userId || parsed.expires < Date.now()) throw new Error();
    return parsed.jobId;
  } catch {
    throw new Error("انتهت صلاحية الفيديو أو ليس تابعًا لحسابك.");
  }
}
