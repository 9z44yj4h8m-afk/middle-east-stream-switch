import { fireEvent, render, screen, cleanup, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultRoyalConfig } from "@/lib/royal-config";

vi.mock("@tanstack/react-start", () => ({ useServerFn: () => vi.fn() }));
vi.mock("@/lib/ai-workspace.functions", () => ({ submitAiContact: vi.fn() }));

vi.mock("@tanstack/react-query", () => ({ useSuspenseQuery: () => ({ data: defaultRoyalConfig }) }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => <a href={to} {...props}>{children}</a> }));
vi.mock("@/lib/royal-config-query", () => ({ royalConfigQuery: {} }));
vi.mock("@/lib/site-config", () => ({ useCatalog: () => [], useSiteConfig: () => ({ data: null }) }));
vi.mock("@/components/live-player", () => ({ LivePlayer: () => <div /> }));
vi.mock("@/components/site-live-chrome", () => ({ SiteLiveTicker: () => null, SitePromoBanners: () => null, royalBroadcastStageStyle: () => ({}) }));
vi.mock("@/components/site-templates/studio-glass-app", () => ({ SiteTemplateRenderer: () => null }));

import { RoyalHome } from "@/components/royal-home";

afterEach(cleanup);

describe("royal room inline playback", () => {
  it("keeps restore available after successful floating playback in the owner preview", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(document, "pictureInPictureEnabled");
    Object.defineProperty(document, "pictureInPictureEnabled", { configurable: true, value: true });
    try {
      const { container } = render(<RoyalHome />);
      const stage = container.querySelector(".player");
      if (!stage) throw new Error("Missing preview stage");
      const video = document.createElement("video");
      const request = vi.fn().mockResolvedValue({});
      video.requestPictureInPicture = request;
      stage.appendChild(video);
      fireEvent.click(screen.getByRole("button", { name: "تصغير الشاشة" }));
      await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
      expect(screen.getByRole("button", { name: "إعادة العرض" })).toBeTruthy();
      fireEvent(video, new Event("leavepictureinpicture"));
      expect(screen.getByRole("button", { name: "تصغير الشاشة" })).toBeTruthy();
    } finally {
      if (descriptor) Object.defineProperty(document, "pictureInPictureEnabled", descriptor);
      else Reflect.deleteProperty(document, "pictureInPictureEnabled");
    }
  });

  it("opens the live viewer in the stage without navigating when no fallback channel is configured", () => {
    render(<RoyalHome />);
    fireEvent.click(screen.getByRole("button", { name: "تشغيل البث المباشر" }));
    expect(screen.getByTitle("البث المباشر")).toHaveAttribute("src", "/live");
    fireEvent.click(screen.getByRole("button", { name: "إيقاف المعاينة" }));
    expect(screen.queryByTitle("البث المباشر")).toBeNull();
  });

  it("keeps the editable buttons below the player controls without the old sections grid", () => {
    render(<RoyalHome />);
    expect(screen.queryByRole("heading", { name: "الأقسام والروابط المباشرة" })).toBeNull();
    expect(screen.getByLabelText("مشغل البث")).toContainElement(screen.getByRole("navigation", { name: "أزرار الروابط" }));
    fireEvent.click(screen.getByRole("link", { name: "الذكاء الاصطناعي" }));
    expect(screen.getByTitle("الذكاء الاصطناعي")).toHaveAttribute("src", "/ai");
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "البث الشخصي" }));
    expect(screen.queryByTitle("الذكاء الاصطناعي")).toBeNull();
    expect(screen.getByTitle("البث الشخصي")).toHaveAttribute("src", "/bth");
  });
});
