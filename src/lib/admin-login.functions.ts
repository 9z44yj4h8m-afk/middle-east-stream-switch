import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { validAiAdminUsername } from "./ai-admin-access";

export const loginOwner = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ password: z.string().min(1).max(128), username: z.string().max(80).optional() }).parse(data))
  .handler(async ({ data }) => {
    if (!validAiAdminUsername(data.username)) return { ok: false as const };
    const { ownerSignIn } = await import("./admin-login.server");
    const owner = await ownerSignIn(data.password);
    if (!owner) return { ok: false as const };
    return { ok: true as const, access_token: owner.session.access_token, refresh_token: owner.session.refresh_token };
  });
