import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader, useSession } from "@tanstack/react-start/server";
import { parseAleemBooking } from "./storage";

type AleemBookingRow = { id: string; name: string; phone: string; plotTitle: string; price: string; date: string };
const NO_BOOKINGS: AleemBookingRow[] = [];

type AleemPanelSession = { unlocked?: boolean };

function sessionConfig() {
  const password = process.env["ALEEM_SESSION_SECRET"];
  if (!password) throw new Error("ALEEM_SESSION_SECRET is not set");
  return {
    password,
    name: "aleem-panel",
    maxAge: 60 * 60 * 24 * 7,
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
  };
}

export const getAleemPanelState = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("cache-control", "private, no-store");
  const session = await useSession<AleemPanelSession>(sessionConfig());
  const { getAleemDashboardHtml, listAleemBookings, readAleemSiteState } = await import("./panel.server");
  const savedState = await readAleemSiteState();
  if (!session.data.unlocked) {
    return { unlocked: false as const, dashboardHtml: null as string | null, savedState, bookings: NO_BOOKINGS };
  }
  return { unlocked: true as const, dashboardHtml: getAleemDashboardHtml(), savedState, bookings: await listAleemBookings() };
});

export const unlockAleemPanel = createServerFn({ method: "POST" })
  .inputValidator((data: { pin: string }) => ({ pin: String(data?.pin ?? "").slice(0, 64) }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    const expected = process.env["ALEEM_PANEL_PIN"];
    if (!expected) throw new Error("ALEEM_PANEL_PIN is not set");
    const { getAleemDashboardHtml, listAleemBookings, matchesAleemPin } = await import("./panel.server");
    if (!matchesAleemPin(data.pin, expected)) {
      return { ok: false as const, dashboardHtml: null as string | null, bookings: NO_BOOKINGS };
    }
    const session = await useSession<AleemPanelSession>(sessionConfig());
    await session.update({ unlocked: true });
    return { ok: true as const, dashboardHtml: getAleemDashboardHtml(), bookings: await listAleemBookings() };
  });

export const lockAleemPanel = createServerFn({ method: "POST" }).handler(async () => {
  setResponseHeader("cache-control", "private, no-store");
  const session = await useSession<AleemPanelSession>(sessionConfig());
  await session.clear();
  return { ok: true as const };
});

export const saveAleemSiteState = createServerFn({ method: "POST" })
  .inputValidator((data: { value: string }) => ({ value: typeof data?.value === "string" ? data.value : "" }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    const session = await useSession<AleemPanelSession>(sessionConfig());
    if (!session.data.unlocked) {
      return { ok: false as const, error: "unauthorized" as const };
    }
    const { writeAleemSiteState } = await import("./panel.server");
    return writeAleemSiteState(data.value);
  });

/** Public: a visitor's booking request. It is stored privately and never returned to visitors. */
export const submitAleemBooking = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    const booking = parseAleemBooking(data);
    if (!booking) throw new Error("Invalid booking request");
    return booking;
  })
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    const { addAleemBooking } = await import("./panel.server");
    return { ok: await addAleemBooking(data) };
  });

export const clearAleemBookingLog = createServerFn({ method: "POST" }).handler(async () => {
  setResponseHeader("cache-control", "private, no-store");
  const session = await useSession<AleemPanelSession>(sessionConfig());
  if (!session.data.unlocked) return { ok: false as const, bookings: NO_BOOKINGS };
  const { clearAleemBookings, listAleemBookings } = await import("./panel.server");
  const ok = await clearAleemBookings();
  return { ok, bookings: await listAleemBookings() };
});
