import { afterEach, describe, expect, it, vi } from "vitest";
import { serveCodeAssistant } from "../lib/code-assistant.server";
import { streamResponse } from "@lovable.dev/ai-gateway";
import { requireApiUser } from "../lib/auth-request.server";
vi.mock("@lovable.dev/ai-gateway", async (original) => ({ ...(await original<typeof import("@lovable.dev/ai-gateway")>()), streamResponse: vi.fn() }));
vi.mock("../lib/auth-request.server", () => ({ requireApiUser: vi.fn() }));

const ask = () => new Request("https://site.example/api/public/ai-proxy", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "مرحبا" }] }) });
const signedIn = (admin: boolean) => vi.mocked(requireApiUser).mockResolvedValue({ ok: true, userId: "u", client: { rpc: vi.fn().mockResolvedValue({ data: admin, error: null }) } } as never);
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

describe("owner-only coding assistant", () => {
  it("refuses a signed-in member who is not the owner without calling the AI", async () => {
    signedIn(false);
    expect((await serveCodeAssistant(ask())).status).toBe(403);
    expect(streamResponse).not.toHaveBeenCalled();
  });
  it("refuses visitors who are not signed in", async () => {
    vi.mocked(requireApiUser).mockResolvedValue({ ok: false, response: Response.json({ error: "x" }, { status: 401 }) });
    expect((await serveCodeAssistant(ask())).status).toBe(401);
    expect(streamResponse).not.toHaveBeenCalled();
  });
  it("answers the owner with the generated text", async () => {
    signedIn(true);
    vi.mocked(streamResponse).mockResolvedValue((async function* () {
      yield { type: "response.output_text.delta", delta: "أه" };
      yield { type: "response.output_text.delta", delta: "لًا" };
    })() as never);
    const res = await serveCodeAssistant(ask());
    expect(await res.json()).toEqual({ reply: "أهلًا" });
    expect(vi.mocked(streamResponse).mock.calls[0]?.[0]).toMatchObject({ input: [{ role: "user", content: "مرحبا" }] });
  });
});
