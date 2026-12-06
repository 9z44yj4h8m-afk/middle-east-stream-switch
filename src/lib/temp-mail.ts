import { z } from "zod";

export const TEMP_MAIL_STORAGE_KEY = "almoghani_temp_mail_session_v1";
export const TEMP_MAIL_DEFAULT_TTL_MS = 45 * 60 * 1000;
export const TEMP_MAIL_EXTEND_MS = 15 * 60 * 1000;
export const TEMP_MAIL_MAX_TTL_MS = 180 * 60 * 1000;
export const TEMP_MAIL_POLL_INTERVAL_MS = 8000;

export const TEMP_MAIL_USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,22}[a-z0-9]$/i;
export const TEMP_MAIL_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
export const TEMP_MAIL_DOMAIN_RE = /^[a-z0-9.-]{3,120}\.[a-z]{2,24}$/i;
export const TEMP_MAIL_PLUS_DOMAINS = ["mailto.plus", "fexpost.com", "fexbox.org"] as const;
export const TEMP_MAIL_DEFAULT_DOMAINS = [
  ...TEMP_MAIL_PLUS_DOMAINS,
  "maildrop.cc",
  "guerrillamailblock.com",
] as const;

const TokenSchema = z
  .string()
  .min(10)
  .max(2048)
  .refine((v) => !/[\r\n]/.test(v), "رمز الجلسة غير صالح");

export const TempMailRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("domains") }),
  z.object({
    action: z.literal("create"),
    username: z.string().trim().max(32).optional(),
    domain: z.string().trim().regex(TEMP_MAIL_DOMAIN_RE).optional(),
  }),
  z.object({
    action: z.literal("messages"),
    token: TokenSchema,
  }),
  z.object({
    action: z.literal("message"),
    token: TokenSchema,
    messageId: z.string().regex(TEMP_MAIL_ID_RE),
  }),
  z.object({
    action: z.literal("delete_message"),
    token: TokenSchema,
    messageId: z.string().regex(TEMP_MAIL_ID_RE),
  }),
  z.object({
    action: z.literal("delete_account"),
    token: TokenSchema,
    accountId: z.string().regex(TEMP_MAIL_ID_RE),
  }),
]);

export type TempMailRequest = z.infer<typeof TempMailRequestSchema>;

export interface TempMailAddress {
  address: string;
  name: string;
}

export interface TempMailSession {
  accountId: string;
  address: string;
  token: string;
  createdAt: number;
  expiresAt: number;
}

export interface TempMailMessageSummary {
  id: string;
  from: TempMailAddress;
  subject: string;
  intro: string;
  seen: boolean;
  hasAttachments: boolean;
  createdAt: string;
}

export interface TempMailMessageDetail extends TempMailMessageSummary {
  to: TempMailAddress[];
  text: string;
  html: string[];
}

export function normalizeTempMailUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 24);
}

export function isValidTempMailUsername(username: string): boolean {
  return TEMP_MAIL_USERNAME_RE.test(username) && !username.includes("..");
}

export function generateRandomUsername(): string {
  const prefixes = ["mail", "box", "user", "fast", "safe", "temp", "noor", "star"];
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const prefix = prefixes[(bytes[0] ?? 0) % prefixes.length] ?? "mail";
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 1; i < bytes.length; i += 1) {
    suffix += chars[(bytes[i] ?? 0) % chars.length] ?? "0";
  }
  return `${prefix}${suffix}`;
}

export function generateRandomPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#";
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += chars[(bytes[i] ?? 0) % chars.length] ?? "A";
  }
  return out;
}

export function extractVerificationCodes(subject: string, body: string): string[] {
  const combined = `${subject}\n${body}`.slice(0, 8000);
  const found = new Set<string>();

  const contextualRe =
    /(?:code|otp|pin|verification|verify|passcode|token|رمز|كود|التحقق|التفعيل|تأكيد)[^0-9]{0,28}\b(\d{4,8})\b/gi;
  let match: RegExpExecArray | null;
  while ((match = contextualRe.exec(combined)) !== null) {
    const code = match[1];
    if (code) found.add(code);
    if (found.size >= 3) return [...found];
  }

  const standaloneRe = /(?:^|[\s:：\-–—(（\[【])(\d{4,8})(?=$|[\s.,!?)）\]】])/g;
  while ((match = standaloneRe.exec(combined)) !== null) {
    const code = match[1];
    if (!code) continue;
    const num = Number(code);
    if (code.length === 4 && num >= 1990 && num <= 2035) continue;
    found.add(code);
    if (found.size >= 3) break;
  }

  return [...found];
}

export function buildSafeEmailSrcDoc(htmlParts: string[]): string {
  const raw = htmlParts.join("\n").slice(0, 250_000);
  const stripped = raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object\b[^>]*>[\s\S]*?<\/object>/gi, "")
    .replace(/<embed\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  return `<!doctype html>
<html dir="auto">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; font-src https: data:;" />
<style>
  html, body { margin: 0; padding: 14px; background: #ffffff; color: #161616; font-family: system-ui, -apple-system, sans-serif; line-height: 1.65; word-break: break-word; }
  img { max-width: 100%; height: auto; }
  a { color: #9a6b00; word-break: break-all; }
  pre, code { white-space: pre-wrap; max-width: 100%; }
  table { max-width: 100% !important; }
</style>
</head>
<body>${stripped}</body>
</html>`;
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export function formatArabicMessageTime(iso: string, now = Date.now()): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  if (diffSec < 45) return "الآن";
  if (diffSec < 3600) return `منذ ${Math.max(1, Math.floor(diffSec / 60))} د`;
  if (diffSec < 86400) return `منذ ${Math.floor(diffSec / 3600)} س`;
  return new Date(ts).toLocaleDateString("ar-SA", { month: "short", day: "numeric" });
}

export function parseFromHeader(raw: string): TempMailAddress {
  const trimmed = raw.trim();
  if (!trimmed) return { address: "", name: "" };
  const angleMatch = trimmed.match(/^(.*?)<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (angleMatch) {
    const name = (angleMatch[1] ?? "").trim().replace(/^["']+|["']+$/g, "");
    const address = (angleMatch[2] ?? "").trim();
    return { address, name };
  }
  return { address: trimmed, name: "" };
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function readStoredTempMailSession(now = Date.now()): TempMailSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TEMP_MAIL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TempMailSession>;
    if (
      typeof parsed.accountId !== "string" ||
      typeof parsed.address !== "string" ||
      typeof parsed.token !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      typeof parsed.createdAt !== "number"
    ) {
      return null;
    }
    if (parsed.expiresAt <= now) {
      window.localStorage.removeItem(TEMP_MAIL_STORAGE_KEY);
      return null;
    }
    return {
      accountId: parsed.accountId,
      address: parsed.address,
      token: parsed.token,
      createdAt: parsed.createdAt,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function saveStoredTempMailSession(session: TempMailSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(TEMP_MAIL_STORAGE_KEY);
    } else {
      window.localStorage.setItem(TEMP_MAIL_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage quota errors
  }
}