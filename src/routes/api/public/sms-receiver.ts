import { createFileRoute } from "@tanstack/react-router";
import {
  SmsApiRequestSchema,
  parseProviderMessagesHtml,
  parseProviderNumbersHtml,
  type SmsNumberItem,
} from "@/lib/sms-receiver";

const PROVIDER_BASE = "https://anonymsms.com";
const FETCH_TIMEOUT_MS = 10_000;
const MAX_PRIMARY_NUMBERS = 36;
const MAX_NUMBERS_RETURNED = 60;

async function fetchProviderHtml(path: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(`${PROVIDER_BASE}${path}`, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "Mozilla/5.0 (compatible; AlmoghaniSmsReader/1.0)",
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Upstream status ${response.status}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

function mergeActiveNumbers(primary: SmsNumberItem[], secondary: SmsNumberItem[]): SmsNumberItem[] {
  const merged: SmsNumberItem[] = [];
  const seen = new Set<string>();

  for (const item of primary.slice(0, MAX_PRIMARY_NUMBERS)) {
    if (seen.has(item.digits)) continue;
    seen.add(item.digits);
    merged.push(item);
  }

  for (const item of secondary) {
    if (seen.has(item.digits)) continue;
    seen.add(item.digits);
    merged.push(item);
    if (merged.length >= MAX_NUMBERS_RETURNED) break;
  }

  return merged;
}

function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/sms-receiver")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        let rawBody: unknown;
        try {
          rawBody = await request.json();
        } catch {
          return jsonError("صيغة الطلب غير صالحة.", 400);
        }

        const parsed = SmsApiRequestSchema.safeParse(rawBody);
        if (!parsed.success) {
          return jsonError("البيانات المرسلة غير صالحة.", 400);
        }

        const input = parsed.data;

        try {
          if (input.action === "numbers") {
            const [newRes, activeRes] = await Promise.allSettled([
              fetchProviderHtml("/new-numbers"),
              fetchProviderHtml("/last-24-hours"),
            ]);

            const newNumbers =
              newRes.status === "fulfilled" ? parseProviderNumbersHtml(newRes.value) : [];
            const activeNumbers =
              activeRes.status === "fulfilled" ? parseProviderNumbersHtml(activeRes.value) : [];

            const numbers = mergeActiveNumbers(activeNumbers, newNumbers);
            if (numbers.length === 0) {
              return jsonError("تعذّر جلب الأرقام النشطة حالياً، حاول بعد لحظات.", 503);
            }

            return Response.json(
              { numbers, fetchedAt: new Date().toISOString() },
              { headers: { "Cache-Control": "no-store" } },
            );
          }

          const html = await fetchProviderHtml(`/number/${encodeURIComponent(input.digits)}`);
          const messages = parseProviderMessagesHtml(html);

          return Response.json(
            {
              digits: input.digits,
              messages,
              fetchedAt: new Date().toISOString(),
            },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch {
          return jsonError("خدمة استقبال الرسائل مشغولة حالياً، أعد المحاولة بعد ثوانٍ.", 503);
        }
      },
    },
  },
});