import { fireEvent, render, screen, cleanup } from "@testing-library/react";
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
  it("opens the live viewer in the stage without navigating when no fallback channel is configured", () => {
    render(<RoyalHome />);
    fireEvent.click(screen.getByRole("button", { name: "تشغيل البث المباشر" }));
    expect(screen.getByTitle("البث المباشر")).toHaveAttribute("src", "/live");
    fireEvent.click(screen.getByRole("button", { name: "إيقاف المعاينة" }));
    expect(screen.queryByTitle("البث المباشر")).toBeNull();
  });

  it("plays the selected section in the main stage without navigating or opening a second player", () => {
    render(<RoyalHome />);
    fireEvent.click(screen.getByRole("button", { name: "تشغيل الذكاء الاصطناعي هنا" }));
    expect(screen.getByTitle("الذكاء الاصطناعي")).toHaveAttribute("src", "/ai");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("link", { name: "فتح الذكاء الاصطناعي في صفحته" })).toHaveAttribute("href", "/ai");
    fireEvent.click(screen.getByRole("button", { name: "تشغيل البث الشخصي هنا" }));
    expect(screen.queryByTitle("الذكاء الاصطناعي")).toBeNull();
    expect(screen.getByTitle("البث الشخصي")).toHaveAttribute("src", "/bth");
  });
  it("plays the selected section when its title is pressed", () => {
    render(<RoyalHome />);
    fireEvent.click(screen.getByRole("button", { name: "عرض الذكاء الاصطناعي" }));
    expect(screen.getByTitle("الذكاء الاصطناعي")).toHaveAttribute("src", "/ai");
  });
});
