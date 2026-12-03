import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireApiUser, voiceMonologue, speakWithFallback } = vi.hoisted(() => ({
  requireApiUser: vi.fn(),
  voiceMonologue: vi.fn(),
  speakWithFallback: vi.fn(),
}));

vi.mock("@/lib/auth-request.server", () => ({ requireApiUser }));
vi.mock("@/lib/chat-bots.functions", () => ({ voiceMonologue }));
vi.mock("@/lib/voice-config", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/voice-config")>();
  return { ...mod, speakWithFallback };
});

import { Route } from "@/routes/api/public/bot-voice-turn";

type PostHandler = (ctx: { request: Request }) => Promise<Response>;
const postHandler = (Route.options.server as unknown as { handlers: { POST: PostHandler } }).handlers.POST;

describe("POST /api/public/bot-voice-turn auth guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated callers before generating speech", async () => {
    requireApiUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "سجّل الدخول أولًا للمتابعة." }, { status: 401 }),
    });

    const req = new Request("http://localhost:8080/api/public/bot-voice-turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ heard: "مرحبا" }),
    });
    const res = await postHandler({ request: req });

    expect(res.status).toBe(401);
    expect(voiceMonologue).not.toHaveBeenCalled();
    expect(speakWithFallback).not.toHaveBeenCalled();
  });

  it("rejects oversized or malformed payloads for signed-in callers", async () => {
    requireApiUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
      client: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }) },
    });

    const req = new Request("http://localhost:8080/api/public/bot-voice-turn", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer valid-token" },
      body: JSON.stringify({ heard: "x".repeat(600) }),
    });
    const res = await postHandler({ request: req });

    expect(res.status).toBe(400);
    expect(voiceMonologue).not.toHaveBeenCalled();
    expect(speakWithFallback).not.toHaveBeenCalled();
  });
});