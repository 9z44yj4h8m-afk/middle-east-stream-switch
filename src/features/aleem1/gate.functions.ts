import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader, useSession } from "@tanstack/react-start/server";
import { parseAleem1Lead, parseAleem1Pin } from "./storage";

type Lead = { id: string; name: string; phone: string; interest: string; city: string; msg: string; createdAt: string };
const NO_LEADS: Lead[] = [];
type PanelSession = { unlocked?: boolean };

function secret(): string {
  const value = process.env["ALEEM_SESSION_SECRET"];
  if (!value) throw new Error("ALEEM_SESSION_SECRET is not set");
  return value;
}

function sessionConfig() {
  return {
    password: secret(),
    name: "aleem1-panel",
    maxAge: 60 * 60 * 24 * 7,
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
  };
}

async function isUnlocked(): Promise<boolean> {
  const session = await useSession<PanelSession>(sessionConfig());
  return session.data.unlocked === true;
}

/** Public: the saved site every visitor sees. Contact requests are returned only to an unlocked panel. */
export const getAleem1State = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("cache-control", "private, no-store");
  const { listAleem1Leads, readAleem1State } = await import("./panel.server");
  const unlocked = await isUnlocked();
  return { unlocked, state: await readAleem1State(), leads: unlocked ? await listAleem1Leads() : NO_LEADS };
});

export const unlockAleem1Panel = createServerFn({ method: "POST" })
  .inputValidator((data: { pin: string }) => ({ pin: String(data?.pin ?? "").slice(0, 64) }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    const { listAleem1Leads, matchesAleem1Pin } = await import("./panel.server");
    if (!(await matchesAleem1Pin(data.pin, secret(), process.env["ALEEM_PANEL_PIN"]))) {
      return { ok: false as const, leads: NO_LEADS };
    }
    const session = await useSession<PanelSession>(sessionConfig());
    await session.update({ unlocked: true });
    return { ok: true as const, leads: await listAleem1Leads() };
  });

export const lockAleem1Panel = createServerFn({ method: "POST" }).handler(async () => {
  setResponseHeader("cache-control", "private, no-store");
  const session = await useSession<PanelSession>(sessionConfig());
  await session.clear();
  return { ok: true as const };
});

export const saveAleem1State = createServerFn({ method: "POST" })
  .inputValidator((data: { value: string }) => ({ value: typeof data?.value === "string" ? data.value : "" }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    if (!(await isUnlocked())) return { ok: false as const, error: "unauthorized" as const };
    const { writeAleem1State } = await import("./panel.server");
    return writeAleem1State(data.value);
  });

export const setAleem1PanelPin = createServerFn({ method: "POST" })
  .inputValidator((data: { pin: string }) => ({ pin: parseAleem1Pin(data?.pin) }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    if (!(await isUnlocked())) return { ok: false as const, error: "unauthorized" as const };
    if (!data.pin) return { ok: false as const, error: "invalid" as const };
    const { setAleem1Pin } = await import("./panel.server");
    return (await setAleem1Pin(data.pin, secret())) ? { ok: true as const } : { ok: false as const, error: "save_failed" as const };
  });

/** Public: a visitor's contact request. Stored privately and never returned to visitors. */
export const submitAleem1Lead = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => ({ lead: parseAleem1Lead(data) }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    if (!data.lead) return { ok: false as const, error: "invalid" as const };
    const { addAleem1Lead } = await import("./panel.server");
    return (await addAleem1Lead(data.lead)) ? { ok: true as const } : { ok: false as const, error: "save_failed" as const };
  });

export const deleteAleem1PanelLead = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string }) => ({ id: String(data?.id ?? "") }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    if (!(await isUnlocked())) return { ok: false as const, error: "unauthorized" as const };
    if (!/^[0-9a-f-]{36}$/i.test(data.id)) return { ok: false as const, error: "invalid" as const };
    const { deleteAleem1Lead } = await import("./panel.server");
    return (await deleteAleem1Lead(data.id)) ? { ok: true as const } : { ok: false as const, error: "save_failed" as const };
  });
