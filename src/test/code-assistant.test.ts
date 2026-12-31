import { afterEach, describe, expect, it, vi } from "vitest";
import { serveCodeAssistant } from "../lib/code-assistant.server";
import { requireApiUser } from "../lib/auth-request.server";
vi.mock("../lib/auth-request.server", () => ({ requireApiUser: vi.fn() }));

const ask = () => new Request("https://site.example/api/public/ai-proxy", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "مرحبا" }] }) });
const signedIn = (admin: boolean) => vi.mocked(requireApiUser).mockResolvedValue({ ok: true, userId: "u", client: { rpc: vi.fn().mockResolvedValue({ data: admin, error: null }) } } as never);
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

describe("owner-only coding assistant", () => {
  it("refuses a signed-in member who is not the owner without contacting DeepSeek", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    signedIn(false);
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await serveCodeAssistant(ask())).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("refuses visitors who are not signed in", async () => {
    vi.mocked(requireApiUser).mockResolvedValue({ ok: false, response: Response.json({ error: "x" }, { status: 401 }) });
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await serveCodeAssistant(ask())).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("answers the owner and keeps the key out of the reply", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    signedIn(true);
    const fetcher = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "أهلًا" } }] }));
    vi.stubGlobal("fetch", fetcher);
    const res = await serveCodeAssistant(ask());
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ reply: "أهلًا" });
    expect(text).not.toContain("test-key");
    const sent = JSON.parse(fetcher.mock.calls[0]?.[1]?.body as string) as { messages: { role: string }[] };
    expect(sent.messages[0]?.role).toBe("system");
  });
  it("says the assistant is not connected when no key is saved", async () => {
    signedIn(true);
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await serveCodeAssistant(ask())).status).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
