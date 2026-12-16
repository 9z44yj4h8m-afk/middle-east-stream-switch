import { afterEach, describe, expect, it, vi } from "vitest";
import { privatePlaybackUrl, servePrivateBroadcast } from "../lib/bth-private.server";
import { openRelayToken } from "../lib/iptv/relay-token.server";
import { requireApiUser } from "../lib/auth-request.server";
vi.mock("../lib/auth-request.server", () => ({ requireApiUser: vi.fn() }));
const secret = "private-viewing-test-key";
const bearer = "owner-test-bearer-token";
const source = "http://provider.example/private-account/private-key/video.m3u8";
function request() { return new Request(new URL(privatePlaybackUrl(source, bearer, secret), "https://site.example")); }
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetAllMocks(); });
describe("owner-only broadcast", () => {
  it("conceals the subscription and owner token", () => {
    const link = privatePlaybackUrl(source, bearer, secret);
    expect(link).toMatch(/^\/api\/bth-private-stream\.m3u8\?t=/);
    expect(link).not.toContain("private-key");
    expect(link).not.toContain(bearer);
    expect(openRelayToken(new URL(link, "https://site.example").searchParams.get("t")!, secret).url).toBe(source);
  });
  it("rejects missing capabilities without contacting the provider", async () => {
    vi.stubEnv("SITE_GATE_SECRET", secret);
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await servePrivateBroadcast(new Request("https://site.example/api/bth-private-stream.m3u8"))).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("denies a valid signed-in non-owner before contacting the provider", async () => {
    vi.stubEnv("SITE_GATE_SECRET", secret);
    vi.mocked(requireApiUser).mockResolvedValue({ ok: true, userId: "member", client: { rpc: vi.fn().mockResolvedValue({ data: false, error: null }) } } as never);
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await servePrivateBroadcast(request())).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rewrites segments and encryption keys without revealing credentials", async () => {
    vi.stubEnv("SITE_GATE_SECRET", secret);
    vi.mocked(requireApiUser).mockResolvedValue({ ok: true, userId: "owner", client: { rpc: vi.fn().mockResolvedValue({ data: true, error: null }) } } as never);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="key.bin"\n#EXTINF:5,\npart.ts', { headers: { "content-type": "application/vnd.apple.mpegurl" } })));
    const response = await servePrivateBroadcast(request());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const text = await response.text();
    expect(text).not.toContain("private-key");
    expect(text).not.toContain(bearer);
    expect(text.match(/\/api\/bth-private-stream\.m3u8\?t=/g)).toHaveLength(2);
  });
  it("blocks private-network redirects", async () => {
    vi.stubEnv("SITE_GATE_SECRET", secret);
    vi.mocked(requireApiUser).mockResolvedValue({ ok: true, userId: "owner", client: { rpc: vi.fn().mockResolvedValue({ data: true, error: null }) } } as never);
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: "http://127.0.0.1/private" } }));
    vi.stubGlobal("fetch", fetcher);
    expect((await servePrivateBroadcast(request())).status).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
