import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireApiUser, streamResponse, from } = vi.hoisted(() => ({
  requireApiUser: vi.fn(), streamResponse: vi.fn(), from: vi.fn(),
}));
vi.mock("@/lib/auth-request.server", () => ({ requireApiUser }));
vi.mock("@lovable.dev/ai-gateway", () => ({ streamResponse }));

import { Route } from "@/routes/api/public/studio-chat";

type PostHandler = (ctx: { request: Request }) => Promise<Response>;
const post = (Route.options.server as unknown as { handlers: { POST: PostHandler } }).handlers.POST;

describe("studio paid generation shutdown", () => {
  beforeEach(() => vi.clearAllMocks());

  it("blocks authenticated requests before reading files, writing history or calling a model", async () => {
    requireApiUser.mockResolvedValue({ ok: true, userId: "owner", client: { from } });
    const request = new Request("http://localhost:8080/api/public/studio-chat", {
      method: "POST", body: JSON.stringify({ prompt: "صمم صفحة جديدة" }),
    });
    const read = vi.spyOn(request, "json");
    const response = await post({ request });
    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe("STUDIO_GENERATION_PAUSED");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(read).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
    expect(streamResponse).not.toHaveBeenCalled();
  });

  it("keeps authentication required while generation is paused", async () => {
    requireApiUser.mockResolvedValue({ ok: false, response: new Response(null, { status: 401 }) });
    const response = await post({ request: new Request("http://localhost:8080/api/public/studio-chat", { method: "POST" }) });
    expect(response.status).toBe(401);
    expect(from).not.toHaveBeenCalled();
    expect(streamResponse).not.toHaveBeenCalled();
  });
});