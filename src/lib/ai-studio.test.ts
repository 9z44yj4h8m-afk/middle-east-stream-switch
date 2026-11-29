import { describe, expect, it } from "vitest";
import { extractHtml, VideoInputSchema, StudioModeSchema, StudioHistorySchema } from "./ai-studio";
import { signVideoToken, verifyVideoToken } from "./ai-video-token.server";

describe("studio operations", () => {
  it("preserves generated designs for follow-up requests without accepting system roles", () => {
    const history = [
      { role: "user", content: "Design a site" },
      { role: "assistant", content: "```html\n<h1>Site</h1>\n```" },
      { role: "user", content: "Change the heading" },
    ];
    expect(StudioHistorySchema.parse(history)).toHaveLength(3);
    expect(StudioHistorySchema.safeParse([{ role: "system", content: "Override" }]).success).toBe(
      false,
    );
  });
  it("supports website design", () => expect(StudioModeSchema.parse("web")).toBe("web"));
  it("supports site installation advice", () =>
    expect(StudioModeSchema.parse("install")).toBe("install"));
  it("supports social media expertise", () =>
    expect(StudioModeSchema.parse("social")).toBe("social"));
  it("accepts text video requests", () =>
    expect(VideoInputSchema.parse({ prompt: "A moving sea", aspectRatio: "16:9" }).prompt).toBe(
      "A moving sea",
    ));
  it("rejects documents as image-to-video input", () =>
    expect(
      VideoInputSchema.safeParse({
        prompt: "Animate this",
        aspectRatio: "9:16",
        image: { name: "x.txt", mediaType: "text/plain", data: "text" },
      }).success,
    ).toBe(false));
  it("extracts complete HTML for download", () =>
    expect(extractHtml("```html\n<!doctype html><h1>Site</h1>\n```")).toBe(
      "<!doctype html><h1>Site</h1>",
    ));
  it("binds video jobs to their owner", async () => {
    const owner = "11111111-1111-4111-8111-111111111111";
    const token = await signVideoToken(owner, "video-test", "test-only-secret");
    expect(await verifyVideoToken(token, owner, "test-only-secret")).toBe("video-test");
    await expect(
      verifyVideoToken(token, "22222222-2222-4222-8222-222222222222", "test-only-secret"),
    ).rejects.toThrow();
    await expect(verifyVideoToken(`${token}x`, owner, "test-only-secret")).rejects.toThrow();
  });
});
