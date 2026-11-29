export const ROYAL_DESIGN_HOSTS = new Set([
  "middle-east-stream-switch.lovable.app",
  "almoghani.net",
  "www.almoghani.net",
]);

export function normalizeHost(host: string | null | undefined): string {
  if (!host) return "";
  return (
    host
      .split(",")[0]
      ?.trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/:\d+$/, "") ?? ""
  );
}

export function isRoyalDesignHost(host: string | null | undefined): boolean {
  return ROYAL_DESIGN_HOSTS.has(normalizeHost(host));
}

export function getRequestHostname(headers: Headers, requestUrl?: string): string {
  const forwarded = headers.get("x-forwarded-host");
  if (forwarded) return normalizeHost(forwarded);
  const host = headers.get("host");
  if (host) return normalizeHost(host);
  if (requestUrl) {
    try {
      return normalizeHost(new URL(requestUrl).hostname);
    } catch {
      return "";
    }
  }
  return "";
}