import { createFileRoute } from "@tanstack/react-router";
import {
  TEMP_MAIL_DEFAULT_TTL_MS,
  TempMailRequestSchema,
  generateRandomPassword,
  generateRandomUsername,
  isValidTempMailUsername,
  normalizeTempMailUsername,
  type TempMailAddress,
  type TempMailMessageDetail,
  type TempMailMessageSummary,
} from "@/lib/temp-mail";

const MAIL_TM_BASE = "https://api.mail.tm";
const UPSTREAM_TIMEOUT_MS = 10_000;

interface RawDomain {
  domain?: unknown;
  isActive?: unknown;
  isPrivate?: unknown;
}

interface RawAddress {
  address?: unknown;
  name?: unknown;
}

interface RawMessage {
  id?: unknown;
  from?: RawAddress;
  to?: RawAddress[];
  subject?: unknown;
  intro?: unknown;
  text?: unknown;
  html?: unknown;
  seen?: unknown;
  hasAttachments?: unknown;
  createdAt?: unknown;
}

function extractCollection<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && "hydra:member" in payload) {
    const members = (payload as Record<string, unknown>)["hydra:member"];
    if (Array.isArray(members)) return members as T[];
  }
  return [];
}

function mapAddress(raw: RawAddress | undefined): TempMailAddress {
  return {
    address: typeof raw?.address === "string" ? raw.address : "",
    name: typeof raw?.name === "string" ? raw.name : "",
  };
}

function mapSummary(raw: RawMessage): TempMailMessageSummary {
  return {
    id: typeof raw.id === "string" ? raw.id : "",
    from: mapAddress(raw.from),
    subject: typeof raw.subject === "string" && raw.subject.trim() ? raw.subject : "(بدون عنوان)",
    intro: typeof raw.intro === "string" ? raw.intro : "",
    seen: Boolean(raw.seen),
    hasAttachments: Boolean(raw.hasAttachments),
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
  };
}

async function mailTmFetch(
  path: string,
  options: { method?: "GET" | "POST" | "DELETE"; body?: unknown; token?: string } = {},
): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers["Authorization"] = `Bearer ${options.token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const init: RequestInit = {
      method: options.method ?? "GET",
      headers,
      signal: controller.signal,
    };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    return await fetch(`${MAIL_TM_BASE}${path}`, init);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchActiveDomains(): Promise<string[]> {
  const res = await mailTmFetch("/domains");
  if (!res.ok) throw new Error("تعذّر جلب نطاقات البريد المتاحة حاليًا.");
  const data: unknown = await res.json();
  return extractCollection<RawDomain>(data)
    .filter((item) => item.isActive !== false && item.isPrivate !== true && typeof item.domain === "string")
    .map((item) => String(item.domain).toLowerCase());
}

function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/temp-mail")({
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

        const parsed = TempMailRequestSchema.safeParse(rawBody);
        if (!parsed.success) {
          return jsonError("تحقق من البيانات المدخلة وحاول مجددًا.", 400);
        }

        const input = parsed.data;
        try {
          if (input.action === "domains") {
            const domains = await fetchActiveDomains();
            if (domains.length === 0) return jsonError("لا تتوفر نطاقات بريد نشطة حاليًا.", 503);
            return Response.json({ domains }, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "create") {
            const domains = await fetchActiveDomains();
            if (domains.length === 0) return jsonError("لا تتوفر نطاقات بريد نشطة حاليًا.", 503);
            const requestedDomain = input.domain?.toLowerCase();
            const selectedDomain =
              requestedDomain && domains.includes(requestedDomain) ? requestedDomain : domains[0]!;

            let username = "";
            if (input.username && input.username.trim().length > 0) {
              username = normalizeTempMailUsername(input.username);
              if (!isValidTempMailUsername(username)) {
                return jsonError("الاسم يجب أن يكون بين 3 و24 حرفًا بالإنجليزية أو أرقامًا فقط.", 400);
              }
            } else {
              username = generateRandomUsername();
            }

            const password = generateRandomPassword();
            let address = `${username}@${selectedDomain}`;
            let createRes = await mailTmFetch("/accounts", {
              method: "POST",
              body: { address, password },
            });

            // If random name collided, retry once with a fresh random name
            if (createRes.status === 422 && !input.username) {
              address = `${generateRandomUsername()}@${selectedDomain}`;
              createRes = await mailTmFetch("/accounts", {
                method: "POST",
                body: { address, password },
              });
            }

            if (createRes.status === 422) {
              return jsonError("هذا الاسم مستخدم مسبقًا، جرّب اسمًا آخر أو أنشئ بريدًا عشوائيًا.", 409);
            }
            if (createRes.status === 429) {
              return jsonError("تم تجاوز الحد المؤقت للطلبات، انتظر ثوانٍ ثم أعد المحاولة.", 429);
            }
            if (!createRes.ok) {
              return jsonError("تعذّر إنشاء البريد المؤقت الآن، حاول مرة أخرى.", 502);
            }

            const account = (await createRes.json()) as { id?: unknown; address?: unknown };
            const canonicalAddress = typeof account.address === "string" ? account.address : address;
            const tokenRes = await mailTmFetch("/token", {
              method: "POST",
              body: { address: canonicalAddress, password },
            });
            if (!tokenRes.ok) {
              return jsonError("تم إنشاء الحساب لكن تعذّر فتح صندوق الوارد، أعد المحاولة.", 502);
            }
            const tokenData = (await tokenRes.json()) as { token?: unknown };
            if (typeof account.id !== "string" || typeof tokenData.token !== "string") {
              return jsonError("استجابة غير متوقعة من خدمة البريد.", 502);
            }

            const now = Date.now();
            return Response.json(
              {
                session: {
                  accountId: account.id,
                  address: canonicalAddress,
                  token: tokenData.token,
                  createdAt: now,
                  expiresAt: now + TEMP_MAIL_DEFAULT_TTL_MS,
                },
                domains,
              },
              { headers: { "Cache-Control": "no-store" } },
            );
          }

          if (input.action === "messages") {
            const res = await mailTmFetch("/messages?page=1", { token: input.token });
            if (res.status === 401) return jsonError("انتهت صلاحية هذا البريد، أنشئ بريدًا جديدًا.", 401);
            if (res.status === 429) return jsonError("يرجى الانتظار قليلًا قبل التحديث مجددًا.", 429);
            if (!res.ok) return jsonError("تعذّر تحديث صندوق الوارد حاليًا.", 502);
            const data: unknown = await res.json();
            const messages = extractCollection<RawMessage>(data)
              .map(mapSummary)
              .filter((m) => m.id.length > 0);
            return Response.json({ messages }, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "message") {
            const res = await mailTmFetch(`/messages/${encodeURIComponent(input.messageId)}`, {
              token: input.token,
            });
            if (res.status === 401) return jsonError("انتهت صلاحية البريد الحالي.", 401);
            if (res.status === 404) return jsonError("هذه الرسالة غير موجودة أو تم حذفها.", 404);
            if (!res.ok) return jsonError("تعذّر فتح محتوى الرسالة.", 502);
            const raw = (await res.json()) as RawMessage;
            const summary = mapSummary(raw);
            const html = Array.isArray(raw.html)
              ? raw.html.filter((h): h is string => typeof h === "string")
              : typeof raw.html === "string"
                ? [raw.html]
                : [];
            const detail: TempMailMessageDetail = {
              ...summary,
              to: Array.isArray(raw.to) ? raw.to.map(mapAddress) : [],
              text: typeof raw.text === "string" ? raw.text : "",
              html,
            };
            return Response.json({ message: detail }, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "delete_message") {
            const res = await mailTmFetch(`/messages/${encodeURIComponent(input.messageId)}`, {
              method: "DELETE",
              token: input.token,
            });
            if (res.status === 401) return jsonError("انتهت صلاحية البريد الحالي.", 401);
            if (!res.ok && res.status !== 204 && res.status !== 404) {
              return jsonError("تعذّر حذف الرسالة.", 502);
            }
            return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "delete_account") {
            await mailTmFetch(`/accounts/${encodeURIComponent(input.accountId)}`, {
              method: "DELETE",
              token: input.token,
            });
            return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
          }

          return jsonError("إجراء غير مدعوم.", 400);
        } catch {
          return jsonError("خدمة البريد المؤقت مشغولة حاليًا، أعد المحاولة بعد لحظات.", 503);
        }
      },
    },
  },
});