import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader, useSession } from "@tanstack/react-start/server";
import { matchesWatchPin } from "./sport-watch";

type SportWatchSession = { unlocked?: boolean };

function sessionConfig() {
  const password = process.env["SPORT_WATCH_SESSION_SECRET"];
  if (!password) throw new Error("SPORT_WATCH_SESSION_SECRET is not set");
  return {
    password,
    name: "sport-watch",
    maxAge: 60 * 60 * 12,
    // The preview runs in an iframe, which drops Lax cookies.
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, path: "/" },
  };
}

export const getSportWatchState = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("cache-control", "private, no-store");
  const session = await useSession<SportWatchSession>(sessionConfig());
  return { unlocked: session.data.unlocked === true };
});

export const unlockSportWatch = createServerFn({ method: "POST" })
  .inputValidator((data: { pin: string }) => ({ pin: String(data?.pin ?? "").slice(0, 32) }))
  .handler(async ({ data }) => {
    setResponseHeader("cache-control", "private, no-store");
    if (!matchesWatchPin(data.pin, process.env["SPORT_WATCH_PIN"])) return { ok: false as const };
    const session = await useSession<SportWatchSession>(sessionConfig());
    await session.update({ unlocked: true });
    return { ok: true as const };
  });
