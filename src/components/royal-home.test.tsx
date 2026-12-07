import { fireEvent, render, screen, cleanup, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultRoyalConfig } from "@/lib/royal-config";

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

  it("opens the uploaded design's quick view, then keeps the selected content in the stage when closed", () => {
    render(<RoyalHome />);
    fireEvent.click(screen.getByRole("button", { name: "تشغيل الذكاء الاصطناعي هنا" }));
    const dialog = screen.getByRole("dialog", { name: "الذكاء الاصطناعي" });
    expect(within(dialog).getByTitle("معاينة الذكاء الاصطناعي")).toHaveAttribute("src", "/ai");
    fireEvent.click(within(dialog).getByRole("button", { name: "إغلاق المعاينة" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTitle("الذكاء الاصطناعي")).toHaveAttribute("src", "/ai");
    expect(screen.getByRole("link", { name: "فتح الذكاء الاصطناعي في صفحته" })).toHaveAttribute("href", "/ai");
    fireEvent.click(screen.getByRole("button", { name: "تشغيل البث الشخصي هنا" }));
    expect(screen.getByRole("dialog", { name: "البث الشخصي" })).toBeInTheDocument();
    expect(screen.queryByTitle("الذكاء الاصطناعي")).toBeNull();
    expect(screen.getByTitle("البث الشخصي")).toHaveAttribute("src", "/bth");
  });
  it("opens the same quick view when the card title is pressed", () => {
    render(<RoyalHome />);
    fireEvent.click(screen.getByRole("button", { name: "عرض الذكاء الاصطناعي" }));
    expect(screen.getByRole("dialog", { name: "الذكاء الاصطناعي" })).toBeInTheDocument();
  });
});