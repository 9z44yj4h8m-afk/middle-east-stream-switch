import { createFileRoute } from "@tanstack/react-router";
import {
  TempMailRequestSchema,
  isValidTempMailUsername,
  normalizeTempMailUsername,
} from "@/lib/temp-mail";
import {
  TempMailProviderError,
  createResilientMailbox,
  deleteProviderAccount,
  deleteProviderMessage,
  getAvailableDomains,
  getProviderMessage,
  listProviderMessages,
} from "@/lib/temp-mail-providers.server";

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
            return Response.json(
              { domains: getAvailableDomains() },
              { headers: { "Cache-Control": "no-store" } },
            );
          }

          if (input.action === "create") {
            const opts: { username?: string; domain?: string } = {};
            if (input.username && input.username.trim().length > 0) {
              const normalized = normalizeTempMailUsername(input.username);
              if (!isValidTempMailUsername(normalized)) {
                return jsonError("الاسم يجب أن يكون بين 3 و24 حرفًا بالإنجليزية أو أرقامًا فقط.", 400);
              }
              opts.username = normalized;
            }
            if (input.domain) opts.domain = input.domain;
            const result = await createResilientMailbox(opts);
            return Response.json(result, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "messages") {
            const messages = await listProviderMessages(input.token);
            return Response.json({ messages }, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "message") {
            const detail = await getProviderMessage(input.token, input.messageId);
            return Response.json({ message: detail }, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "delete_message") {
            await deleteProviderMessage(input.token, input.messageId);
            return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
          }

          if (input.action === "delete_account") {
            await deleteProviderAccount(input.token, input.accountId);
            return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
          }

          return jsonError("إجراء غير مدعوم.", 400);
        } catch (err) {
          if (err instanceof TempMailProviderError) {
            return jsonError(err.message, err.status);
          }
          return jsonError("خدمة البريد المؤقت مشغولة حاليًا، أعد المحاولة بعد لحظات.", 503);
        }
      },
    },
  },
});