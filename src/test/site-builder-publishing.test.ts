import { describe, expect, it } from "vitest";
import { defaultSiteOptions } from "@/lib/site-builder";
import { builderPageResponse, builderSiteUrl, prepareBuilderPublication } from "@/lib/site-builder-publishing";

describe("نشر مواقع الزوار", () => {
  it("gives each site a distinct link on almoghani.net", () => {
    expect(builderSiteUrl("aabbccdd11223344")).toBe("https://almoghani.net/sites/aabbccdd11223344");
    expect(builderSiteUrl("aabbccdd11223345")).not.toBe(builderSiteUrl("aabbccdd11223344"));
    expect(() => builderSiteUrl("../admin")).toThrow();
  });
  it("publishes the chosen design and preserves the same site identity for updates", () => {
    const id = "aabbccdd-1122-4334-8334-aabbccddeeff";
    const first = prepareBuilderPublication({ id, publish: true, options: { ...defaultSiteOptions, title: "شركة الندى" } });
    const update = prepareBuilderPublication({ id, publish: true, options: { ...defaultSiteOptions, title: "شركة الندى الجديدة" } });
    expect(first.html).toContain("<title>شركة الندى</title>");
    expect(update.html).toContain("<title>شركة الندى الجديدة</title>");
    expect(update.id).toBe(first.id);
  });
  it("unpublishes without removing the editable design", () => {
    const result = prepareBuilderPublication({ id: null, publish: false, options: { ...defaultSiteOptions, title: "موقعي الخاص" } });
    expect(result.html).toBe("");
    expect(result.options.title).toBe("موقعي الخاص");
  });
  it("isolates published pages and does not cache outdated or unpublished content", async () => {
    const response = builderPageResponse("<h1>موقعي</h1>");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("<h1>موقعي</h1>");
    expect(response.headers.get("Content-Security-Policy")).toContain("sandbox allow-scripts allow-forms allow-popups;");
    expect(response.headers.get("Content-Security-Policy")).not.toContain("allow-same-origin");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(builderPageResponse(null).status).toBe(404);
    expect(builderPageResponse(null, true).status).toBe(503);
  });
  it("never turns a visitor's typed text into executable code when publishing", () => {
    const result = prepareBuilderPublication({ id: null, publish: true, options: { ...defaultSiteOptions, title: '<script>alert(1)</script>' } });
    expect(result.html).not.toContain("<script>");
    expect(result.html).toContain("&lt;script&gt;");
  });
});
