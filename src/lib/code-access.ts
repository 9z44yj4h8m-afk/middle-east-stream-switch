// Rules for who may open the /code editor. Kept pure so they are testable.
export const TRIAL_MS = 2 * 60 * 60 * 1000;

export type CodeRequestStatus = "none" | "pending" | "approved" | "rejected";
export type CodeAccess = { allowed: boolean; reason: "owner" | "approved" | "trial" | "subscribe"; request: CodeRequestStatus };

export function codeAccessState(input: { owner: boolean; trialAt: number | null; now: number; request: CodeRequestStatus }): CodeAccess {
  const { owner, trialAt, now, request } = input;
  if (owner) return { allowed: true, reason: "owner", request };
  if (request === "approved") return { allowed: true, reason: "approved", request };
  if (trialAt === null || now - trialAt < TRIAL_MS) return { allowed: true, reason: "trial", request };
  return { allowed: false, reason: "subscribe", request };
}

export function cleanRequestEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(email) ? email : null;
}

const LINK_HOSTS = new Set(["almoghani.net", "www.almoghani.net", "middle-east-stream-switch.lovable.app", "id-preview--f9f1e58e-c3ae-4d95-b441-1670e006b072.lovable.app"]);

/** Emailed links only ever point at this site's own addresses, whatever host header a request carries. */
export function reviewLinkOrigin(host: string | null | undefined): string {
  const clean = (host ?? "").trim().toLowerCase();
  return LINK_HOSTS.has(clean) ? `https://${clean}` : "https://almoghani.net";
}
