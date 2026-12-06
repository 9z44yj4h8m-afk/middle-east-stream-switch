import {
  TEMP_MAIL_DEFAULT_DOMAINS,
  TEMP_MAIL_DEFAULT_TTL_MS,
  TEMP_MAIL_PLUS_DOMAINS,
  generateRandomPassword,
  generateRandomUsername,
  isValidTempMailUsername,
  parseFromHeader,
  stripHtmlToText,
  type TempMailAddress,
  type TempMailMessageDetail,
  type TempMailMessageSummary,
  type TempMailSession,
} from "@/lib/temp-mail";

const UPSTREAM_TIMEOUT_MS = 7_500;
const MAIL_TM_BASE = "https://api.mail.tm";
const TEMPMAIL_PLUS_BASE = "https://tempmail.plus/api/mails";
const MAILDROP_GRAPHQL = "https://api.maildrop.cc/graphql";
const GUERRILLA_BASE = "https://api.guerrillamail.com/ajax.php";
const UA_HEADER = "Mozilla/5.0 (compatible; AlmoghaniMail/1.0)";
const PLUS_DOMAIN_SET = new Set<string>(TEMP_MAIL_PLUS_DOMAINS);

export class TempMailProviderError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  const headers = new Headers(init.headers);
  if (!headers.has("User-Agent")) headers.set("User-Agent", UA_HEADER);
  try {
    return await fetch(url, { ...init, headers, signal: controller.signal });
  } catch {
    throw new TempMailProviderError("تعذّر الاتصال بخدمة البريد مؤقتًا، أعد المحاولة.", 502);
  } finally {
    clearTimeout(timer);
  }
}

function makeAccountId(prefix: string): string {
  const raw = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  return `${prefix}_${raw}`;
}

function normalizeIsoTime(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return new Date().toISOString();
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed.replace(" ", "T")}Z`;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : new Date().toISOString();
}

function buildSession(accountId: string, address: string, token: string): TempMailSession {
  const now = Date.now();
  return { accountId, address, token, createdAt: now, expiresAt: now + TEMP_MAIL_DEFAULT_TTL_MS };
}

function pickRandomPlusDomain(): string {
  const bytes = new Uint8Array(1);
  crypto.getRandomValues(bytes);
  return TEMP_MAIL_PLUS_DOMAINS[(bytes[0] ?? 0) % TEMP_MAIL_PLUS_DOMAINS.length] ?? "mailto.plus";
}

// ---------- 1. tempmail.plus ----------
async function createTempMailPlus(username: string, domain?: string): Promise<TempMailSession> {
  const chosenDomain = domain && PLUS_DOMAIN_SET.has(domain) ? domain : pickRandomPlusDomain();
  const address = `${username}@${chosenDomain}`;
  const res = await fetchWithTimeout(
    `${TEMPMAIL_PLUS_BASE}?email=${encodeURIComponent(address)}&limit=1&epin=`,
    { headers: { Accept: "application/json" } },
  );
  if (!res.ok) throw new TempMailProviderError("tempmail.plus unavailable", 502);
  const data = (await res.json()) as { result?: unknown };
  if (data.result !== true) throw new TempMailProviderError("tempmail.plus rejected", 502);
  return buildSession(makeAccountId("tmplus"), address, `tmplus:${address}`);
}

async function listTempMailPlus(address: string): Promise<TempMailMessageSummary[]> {
  const res = await fetchWithTimeout(
    `${TEMPMAIL_PLUS_BASE}?email=${encodeURIComponent(address)}&limit=20&epin=`,
    { headers: { Accept: "application/json" } },
  );
  if (!res.ok) throw new TempMailProviderError("تعذّر تحديث صندوق الوارد حاليًا.", 502);
  const data = (await res.json()) as { mail_list?: unknown };
  const list = Array.isArray(data.mail_list) ? data.mail_list : [];
  return list
    .map((item): TempMailMessageSummary => {
      const row = item as Record<string, unknown>;
      const id = row["mail_id"] !== undefined ? String(row["mail_id"]) : "";
      const subject = typeof row["subject"] === "string" && row["subject"].trim() ? row["subject"].trim() : "(بدون عنوان)";
      return {
        id,
        from: {
          address: typeof row["from_mail"] === "string" ? row["from_mail"] : "",
          name: typeof row["from_name"] === "string" ? row["from_name"] : "",
        },
        subject,
        intro: "",
        seen: row["is_new"] === false,
        hasAttachments: Number(row["attachment_count"] ?? 0) > 0,
        createdAt: normalizeIsoTime(row["time"]),
      };
    })
    .filter((m) => m.id.length > 0);
}

async function getTempMailPlusMessage(address: string, messageId: string): Promise<TempMailMessageDetail> {
  const res = await fetchWithTimeout(
    `${TEMPMAIL_PLUS_BASE}/${encodeURIComponent(messageId)}?email=${encodeURIComponent(address)}&epin=`,
    { headers: { Accept: "application/json" } },
  );
  if (res.status === 404) throw new TempMailProviderError("هذه الرسالة غير موجودة أو تم حذفها.", 404);
  if (!res.ok) throw new TempMailProviderError("تعذّر فتح محتوى الرسالة.", 502);
  const raw = (await res.json()) as Record<string, unknown>;
  if (raw["result"] === false) throw new TempMailProviderError("هذه الرسالة غير موجودة أو تم حذفها.", 404);
  const htmlStr = typeof raw["html"] === "string" && raw["html"].trim() ? raw["html"] : "";
  const textStr = typeof raw["text"] === "string" && raw["text"].trim() ? raw["text"] : htmlStr ? stripHtmlToText(htmlStr) : "";
  const subject = typeof raw["subject"] === "string" && raw["subject"].trim() ? raw["subject"].trim() : "(بدون عنوان)";
  const fromAddress = typeof raw["from_mail"] === "string" ? raw["from_mail"] : "";
  const fromName = typeof raw["from_name"] === "string" ? raw["from_name"] : "";
  return {
    id: String(raw["mail_id"] ?? messageId),
    from: fromAddress ? { address: fromAddress, name: fromName } : parseFromHeader(String(raw["from"] ?? "")),
    to: [{ address, name: "" }],
    subject,
    intro: textStr.slice(0, 140),
    seen: true,
    hasAttachments: Array.isArray(raw["attachments"]) && raw["attachments"].length > 0,
    createdAt: normalizeIsoTime(raw["date"]),
    text: textStr,
    html: htmlStr ? [htmlStr] : [],
  };
}

async function deleteTempMailPlusMessage(address: string, messageId: string): Promise<void> {
  await fetchWithTimeout(
    `${TEMPMAIL_PLUS_BASE}/${encodeURIComponent(messageId)}?email=${encodeURIComponent(address)}&epin=`,
    { method: "DELETE", headers: { Accept: "application/json" } },
  ).catch(() => {});
}

// ---------- 2. maildrop.cc ----------
async function maildropQuery<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetchWithTimeout(MAILDROP_GRAPHQL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new TempMailProviderError("maildrop unavailable", 502);
  const json = (await res.json()) as { data?: T; errors?: unknown[] };
  if (!json.data || (Array.isArray(json.errors) && json.errors.length > 0)) {
    throw new TempMailProviderError("maildrop query failed", 502);
  }
  return json.data;
}

async function createMaildrop(username: string): Promise<TempMailSession> {
  const data = await maildropQuery<{ status?: string }>("query { status }", {});
  if (!data.status) throw new TempMailProviderError("maildrop unavailable", 502);
  const address = `${username}@maildrop.cc`;
  return buildSession(makeAccountId("md"), address, `maildrop:${username}`);
}

async function listMaildrop(mailbox: string): Promise<TempMailMessageSummary[]> {
  const data = await maildropQuery<{
    inbox?: Array<{ id?: string; headerfrom?: string; subject?: string; date?: string }>;
  }>("query($mailbox: String!) { inbox(mailbox: $mailbox) { id headerfrom subject date } }", { mailbox });
  const list = Array.isArray(data.inbox) ? data.inbox : [];
  return list
    .map((row): TempMailMessageSummary => ({
      id: typeof row.id === "string" ? row.id : "",
      from: parseFromHeader(typeof row.headerfrom === "string" ? row.headerfrom : ""),
      subject: typeof row.subject === "string" && row.subject.trim() ? row.subject.trim() : "(بدون عنوان)",
      intro: "",
      seen: false,
      hasAttachments: false,
      createdAt: normalizeIsoTime(row.date),
    }))
    .filter((m) => m.id.length > 0);
}

async function getMaildropMessage(mailbox: string, messageId: string): Promise<TempMailMessageDetail> {
  const data = await maildropQuery<{
    message?: { id?: string; headerfrom?: string; subject?: string; date?: string; html?: string; data?: string } | null;
  }>(
    "query($mailbox: String!, $id: String!) { message(mailbox: $mailbox, id: $id) { id headerfrom subject date html data } }",
    { mailbox, id: messageId },
  );
  const raw = data.message;
  if (!raw || typeof raw.id !== "string") {
    throw new TempMailProviderError("هذه الرسالة غير موجودة أو تم حذفها.", 404);
  }
  const htmlStr = typeof raw.html === "string" && raw.html.trim() ? raw.html : "";
  let textStr = htmlStr ? stripHtmlToText(htmlStr) : "";
  if (!textStr && typeof raw.data === "string") {
    const splitIdx = raw.data.indexOf("\r\n\r\n");
    textStr = (splitIdx >= 0 ? raw.data.slice(splitIdx + 4) : raw.data).trim();
  }
  return {
    id: raw.id,
    from: parseFromHeader(typeof raw.headerfrom === "string" ? raw.headerfrom : ""),
    to: [{ address: `${mailbox}@maildrop.cc`, name: "" }],
    subject: typeof raw.subject === "string" && raw.subject.trim() ? raw.subject.trim() : "(بدون عنوان)",
    intro: textStr.slice(0, 140),
    seen: true,
    hasAttachments: false,
    createdAt: normalizeIsoTime(raw.date),
    text: textStr,
    html: htmlStr ? [htmlStr] : [],
  };
}

async function deleteMaildropMessage(mailbox: string, messageId: string): Promise<void> {
  await maildropQuery("mutation($mailbox: String!, $id: String!) { delete(mailbox: $mailbox, id: $id) }", {
    mailbox,
    id: messageId,
  }).catch(() => {});
}

// ---------- 3. guerrillamail.com ----------
async function guerrillaFetch(params: Record<string, string>): Promise<Record<string, unknown>> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetchWithTimeout(`${GUERRILLA_BASE}?${qs}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new TempMailProviderError("guerrillamail unavailable", 502);
  return (await res.json()) as Record<string, unknown>;
}

async function createGuerrilla(customUsername?: string): Promise<TempMailSession> {
  const init = await guerrillaFetch({ f: "get_email_address", lang: "en" });
  const sid = typeof init["sid_token"] === "string" ? init["sid_token"] : "";
  let address = typeof init["email_addr"] === "string" ? init["email_addr"] : "";
  if (!sid || !address) throw new TempMailProviderError("guerrillamail unavailable", 502);
  if (customUsername) {
    const updated = await guerrillaFetch({
      f: "set_email_user",
      email_user: customUsername,
      lang: "en",
      sid_token: sid,
    });
    if (typeof updated["email_addr"] === "string" && updated["email_addr"]) {
      address = updated["email_addr"];
    }
  }
  return buildSession(makeAccountId("gm"), address, `guerrilla:${sid}:${address}`);
}

async function listGuerrilla(sid: string): Promise<TempMailMessageSummary[]> {
  const data = await guerrillaFetch({ f: "get_email_list", offset: "0", sid_token: sid });
  const list = Array.isArray(data["list"]) ? data["list"] : [];
  return list
    .map((item): TempMailMessageSummary => {
      const row = item as Record<string, unknown>;
      const id = row["mail_id"] !== undefined ? String(row["mail_id"]) : "";
      const ts = Number(row["mail_timestamp"] ?? 0);
      const createdAt = ts > 0 ? new Date(ts * 1000).toISOString() : new Date().toISOString();
      return {
        id,
        from: { address: typeof row["mail_from"] === "string" ? row["mail_from"] : "", name: "" },
        subject: typeof row["mail_subject"] === "string" && row["mail_subject"].trim() ? row["mail_subject"].trim() : "(بدون عنوان)",
        intro: typeof row["mail_excerpt"] === "string" ? row["mail_excerpt"] : "",
        seen: Number(row["mail_read"] ?? 0) === 1,
        hasAttachments: Number(row["att"] ?? 0) > 0,
        createdAt,
      };
    })
    .filter((m) => m.id.length > 0 && !(m.id === "1" && m.from.address === "no-reply@guerrillamail.com"));
}

async function getGuerrillaMessage(sid: string, address: string, messageId: string): Promise<TempMailMessageDetail> {
  const raw = await guerrillaFetch({ f: "fetch_email", email_id: messageId, sid_token: sid });
  if (!raw["mail_id"]) throw new TempMailProviderError("هذه الرسالة غير موجودة أو تم حذفها.", 404);
  const body = typeof raw["mail_body"] === "string" ? raw["mail_body"] : "";
  const isHtml = /<[a-z][\s\S]*>/i.test(body);
  const textStr = isHtml ? stripHtmlToText(body) : body;
  const ts = Number(raw["mail_timestamp"] ?? 0);
  return {
    id: String(raw["mail_id"]),
    from: { address: typeof raw["mail_from"] === "string" ? raw["mail_from"] : "", name: "" },
    to: [{ address, name: "" }],
    subject: typeof raw["mail_subject"] === "string" && raw["mail_subject"].trim() ? raw["mail_subject"].trim() : "(بدون عنوان)",
    intro: typeof raw["mail_excerpt"] === "string" ? raw["mail_excerpt"] : textStr.slice(0, 140),
    seen: true,
    hasAttachments: Number(raw["att"] ?? 0) > 0,
    createdAt: ts > 0 ? new Date(ts * 1000).toISOString() : new Date().toISOString(),
    text: textStr,
    html: isHtml ? [body] : [],
  };
}

// ---------- 4. mail.tm (fallback + legacy sessions) ----------
async function mailTmFetch(
  path: string,
  options: { method?: "GET" | "POST" | "DELETE"; body?: unknown; token?: string } = {},
): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers["Authorization"] = `Bearer ${options.token}`;
  const init: RequestInit = { method: options.method ?? "GET", headers };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);
  return fetchWithTimeout(`${MAIL_TM_BASE}${path}`, init);
}

function extractHydra<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && "hydra:member" in payload) {
    const members = (payload as Record<string, unknown>)["hydra:member"];
    if (Array.isArray(members)) return members as T[];
  }
  return [];
}

async function createMailTm(username: string): Promise<TempMailSession> {
  const domRes = await mailTmFetch("/domains");
  if (!domRes.ok) throw new TempMailProviderError("mail.tm unavailable", 502);
  const domList = extractHydra<{ domain?: unknown; isActive?: unknown; isPrivate?: unknown }>(await domRes.json())
    .filter((d) => d.isActive !== false && d.isPrivate !== true && typeof d.domain === "string")
    .map((d) => String(d.domain).toLowerCase());
  const domain = domList[0];
  if (!domain) throw new TempMailProviderError("mail.tm no domain", 502);
  const password = generateRandomPassword();
  const address = `${username}@${domain}`;
  const accRes = await mailTmFetch("/accounts", { method: "POST", body: { address, password } });
  if (!accRes.ok) throw new TempMailProviderError("mail.tm create failed", accRes.status);
  const acc = (await accRes.json()) as { id?: unknown; address?: unknown };
  const canonical = typeof acc.address === "string" ? acc.address : address;
  const tokRes = await mailTmFetch("/token", { method: "POST", body: { address: canonical, password } });
  if (!tokRes.ok) throw new TempMailProviderError("mail.tm token failed", 502);
  const tok = (await tokRes.json()) as { token?: unknown };
  if (typeof acc.id !== "string" || typeof tok.token !== "string") {
    throw new TempMailProviderError("mail.tm malformed response", 502);
  }
  return buildSession(acc.id, canonical, tok.token);
}

// ---------- Unified dispatcher ----------
export type ParsedTempMailToken =
  | { provider: "tmplus"; address: string }
  | { provider: "maildrop"; mailbox: string }
  | { provider: "guerrilla"; sid: string; address: string }
  | { provider: "mailtm"; token: string };

export function parseProviderToken(token: string): ParsedTempMailToken {
  if (token.startsWith("tmplus:")) {
    const address = token.slice(7).toLowerCase();
    const parts = address.split("@");
    const user = parts[0] ?? "";
    const domain = parts[1] ?? "";
    if (parts.length !== 2 || !isValidTempMailUsername(user) || !PLUS_DOMAIN_SET.has(domain)) {
      throw new TempMailProviderError("رمز الجلسة غير صالح.", 401);
    }
    return { provider: "tmplus", address };
  }
  if (token.startsWith("maildrop:")) {
    const mailbox = token.slice(9).toLowerCase();
    if (!isValidTempMailUsername(mailbox)) {
      throw new TempMailProviderError("رمز الجلسة غير صالح.", 401);
    }
    return { provider: "maildrop", mailbox };
  }
  if (token.startsWith("guerrilla:")) {
    const rest = token.slice(10);
    const sep = rest.indexOf(":");
    const sid = sep > 0 ? rest.slice(0, sep) : "";
    const address = sep > 0 ? rest.slice(sep + 1) : "";
    if (!/^[a-zA-Z0-9_-]{8,80}$/.test(sid) || !address.includes("@")) {
      throw new TempMailProviderError("رمز الجلسة غير صالح.", 401);
    }
    return { provider: "guerrilla", sid, address };
  }
  return { provider: "mailtm", token };
}

export function getAvailableDomains(): string[] {
  return [...TEMP_MAIL_DEFAULT_DOMAINS];
}

export async function createResilientMailbox(opts: {
  username?: string;
  domain?: string;
}): Promise<{ session: TempMailSession; domains: string[] }> {
  const domains = getAvailableDomains();
  const customUsername = opts.username;
  const username = customUsername ?? generateRandomUsername();
  const requestedDomain = opts.domain?.toLowerCase();

  const attempts: Array<() => Promise<TempMailSession>> = [];
  if (requestedDomain === "maildrop.cc") {
    attempts.push(() => createMaildrop(username));
  } else if (requestedDomain === "guerrillamailblock.com") {
    attempts.push(() => createGuerrilla(customUsername));
  } else if (requestedDomain && PLUS_DOMAIN_SET.has(requestedDomain)) {
    attempts.push(() => createTempMailPlus(username, requestedDomain));
    if (!customUsername) {
      attempts.push(() => createMaildrop(username), () => createGuerrilla());
    }
  } else {
    attempts.push(
      // Independent providers must not queue behind a stalled service.
      // Only mail.tm creates a password-protected account, so keep it last.
      () => Promise.any([
        createTempMailPlus(username),
        createMaildrop(username),
        createGuerrilla(customUsername),
      ]),
      () => createMailTm(username),
    );
  }

  let lastErr: unknown;
  for (const run of attempts) {
    try {
      const session = await run();
      return { session, domains };
    } catch (err) {
      lastErr = err;
    }
  }
  if (lastErr instanceof TempMailProviderError && lastErr.status === 409) throw lastErr;
  throw new TempMailProviderError("تعذّر إنشاء البريد المؤقت الآن، حاول مرة أخرى بعد لحظات.", 503);
}

export async function listProviderMessages(token: string): Promise<TempMailMessageSummary[]> {
  const parsed = parseProviderToken(token);
  if (parsed.provider === "tmplus") return listTempMailPlus(parsed.address);
  if (parsed.provider === "maildrop") return listMaildrop(parsed.mailbox);
  if (parsed.provider === "guerrilla") return listGuerrilla(parsed.sid);

  const res = await mailTmFetch("/messages?page=1", { token: parsed.token });
  if (res.status === 401) throw new TempMailProviderError("انتهت صلاحية هذا البريد، أنشئ بريدًا جديدًا.", 401);
  if (res.status === 429) throw new TempMailProviderError("يرجى الانتظار قليلًا قبل التحديث مجددًا.", 429);
  if (!res.ok) throw new TempMailProviderError("تعذّر تحديث صندوق الوارد حاليًا.", 502);
  const rows = extractHydra<Record<string, unknown>>(await res.json());
  return rows
    .map((raw): TempMailMessageSummary => {
      const from = (raw["from"] ?? {}) as Record<string, unknown>;
      return {
        id: typeof raw["id"] === "string" ? raw["id"] : "",
        from: {
          address: typeof from["address"] === "string" ? from["address"] : "",
          name: typeof from["name"] === "string" ? from["name"] : "",
        },
        subject: typeof raw["subject"] === "string" && raw["subject"].trim() ? raw["subject"] : "(بدون عنوان)",
        intro: typeof raw["intro"] === "string" ? raw["intro"] : "",
        seen: Boolean(raw["seen"]),
        hasAttachments: Boolean(raw["hasAttachments"]),
        createdAt: normalizeIsoTime(raw["createdAt"]),
      };
    })
    .filter((m) => m.id.length > 0);
}

export async function getProviderMessage(token: string, messageId: string): Promise<TempMailMessageDetail> {
  const parsed = parseProviderToken(token);
  if (parsed.provider === "tmplus") return getTempMailPlusMessage(parsed.address, messageId);
  if (parsed.provider === "maildrop") return getMaildropMessage(parsed.mailbox, messageId);
  if (parsed.provider === "guerrilla") return getGuerrillaMessage(parsed.sid, parsed.address, messageId);

  const res = await mailTmFetch(`/messages/${encodeURIComponent(messageId)}`, { token: parsed.token });
  if (res.status === 401) throw new TempMailProviderError("انتهت صلاحية البريد الحالي.", 401);
  if (res.status === 404) throw new TempMailProviderError("هذه الرسالة غير موجودة أو تم حذفها.", 404);
  if (!res.ok) throw new TempMailProviderError("تعذّر فتح محتوى الرسالة.", 502);
  const raw = (await res.json()) as Record<string, unknown>;
  const from = (raw["from"] ?? {}) as Record<string, unknown>;
  const html = Array.isArray(raw["html"])
    ? raw["html"].filter((h): h is string => typeof h === "string")
    : typeof raw["html"] === "string"
      ? [raw["html"]]
      : [];
  const toRaw = Array.isArray(raw["to"]) ? raw["to"] : [];
  const to: TempMailAddress[] = toRaw.map((entry) => {
    const obj = (entry ?? {}) as Record<string, unknown>;
    return {
      address: typeof obj["address"] === "string" ? obj["address"] : "",
      name: typeof obj["name"] === "string" ? obj["name"] : "",
    };
  });
  return {
    id: typeof raw["id"] === "string" ? raw["id"] : messageId,
    from: {
      address: typeof from["address"] === "string" ? from["address"] : "",
      name: typeof from["name"] === "string" ? from["name"] : "",
    },
    to,
    subject: typeof raw["subject"] === "string" && raw["subject"].trim() ? raw["subject"] : "(بدون عنوان)",
    intro: typeof raw["intro"] === "string" ? raw["intro"] : "",
    seen: true,
    hasAttachments: Boolean(raw["hasAttachments"]),
    createdAt: normalizeIsoTime(raw["createdAt"]),
    text: typeof raw["text"] === "string" ? raw["text"] : "",
    html,
  };
}

export async function deleteProviderMessage(token: string, messageId: string): Promise<void> {
  const parsed = parseProviderToken(token);
  if (parsed.provider === "tmplus") return deleteTempMailPlusMessage(parsed.address, messageId);
  if (parsed.provider === "maildrop") return deleteMaildropMessage(parsed.mailbox, messageId);
  if (parsed.provider === "guerrilla") {
    await guerrillaFetch({ f: "del_email", "email_ids[]": messageId, sid_token: parsed.sid }).catch(() => {});
    return;
  }
  const res = await mailTmFetch(`/messages/${encodeURIComponent(messageId)}`, {
    method: "DELETE",
    token: parsed.token,
  });
  if (res.status === 401) throw new TempMailProviderError("انتهت صلاحية البريد الحالي.", 401);
  if (!res.ok && res.status !== 204 && res.status !== 404) {
    throw new TempMailProviderError("تعذّر حذف الرسالة.", 502);
  }
}

export async function deleteProviderAccount(token: string, accountId: string): Promise<void> {
  const parsed = parseProviderToken(token);
  if (parsed.provider === "guerrilla") {
    await guerrillaFetch({ f: "forget_me", email_addr: parsed.address, sid_token: parsed.sid }).catch(() => {});
    return;
  }
  if (parsed.provider === "mailtm") {
    await mailTmFetch(`/accounts/${encodeURIComponent(accountId)}`, {
      method: "DELETE",
      token: parsed.token,
    }).catch(() => {});
  }
}