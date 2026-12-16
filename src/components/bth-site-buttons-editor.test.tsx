import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultRoyalConfig } from "@/lib/royal-config";
import { BthSiteButtonsEditor } from "./bth-site-buttons-editor";

const mocks = vi.hoisted(() => ({ save: vi.fn(), read: vi.fn(), notify: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/royal-config.functions", () => ({ saveRoyalConfig: mocks.save, getRoyalConfig: mocks.read, getSiteShellMode: vi.fn() }));
vi.mock("@/lib/bth-webrtc", () => ({ notifyBthPublicRefresh: mocks.notify }));

beforeEach(() => {
  mocks.read.mockResolvedValue(defaultRoyalConfig);
  mocks.save.mockResolvedValue({ saved: true });
  mocks.notify.mockResolvedValue(undefined);
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function mount(group: "bthSiteButtons" | "bthExtraButtons" = "bthSiteButtons") {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><BthSiteButtonsEditor config={defaultRoyalConfig} group={group} /></QueryClientProvider>);
}

describe("owner-created broadcast buttons", () => {
  it.each(["bthSiteButtons", "bthExtraButtons"] as const)("saving %s preserves the other group", async (group) => {
    const other = group === "bthSiteButtons" ? "bthExtraButtons" : "bthSiteButtons";
    const existing = [{ id: "saved", title: "السابق", href: "/ai" }];
    mocks.read.mockResolvedValue({ ...defaultRoyalConfig, [other]: existing });
    mount(group);
    fireEvent.click(screen.getByRole("button", { name: "إضافة زر" }));
    fireEvent.change(screen.getByLabelText("اسم الزر 1"), { target: { value: "الجديد" } });
    fireEvent.change(screen.getByLabelText("رابط الزر 1"), { target: { value: "/ai" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ الأزرار" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ data: expect.objectContaining({ [other]: existing, [group]: [{ id: expect.any(String), title: "الجديد", href: "/ai" }] }) }));
  });
  it("saves the owner's names and links without overwriting legacy links", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "إضافة زر" }));
    fireEvent.change(screen.getByLabelText("اسم الزر 1"), { target: { value: "موقعي" } });
    fireEvent.change(screen.getByLabelText("رابط الزر 1"), { target: { value: "https://almoghani.net/contact" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ الأزرار" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ data: expect.objectContaining({ buttons: defaultRoyalConfig.buttons, bthSiteButtons: [{ id: expect.any(String), title: "موقعي", href: "https://almoghani.net/contact" }] }) }));
    await waitFor(() => expect(mocks.notify).toHaveBeenCalled());
  });
  it("removes an unsaved button before saving", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "إضافة زر" }));
    fireEvent.click(screen.getByRole("button", { name: "حذف الزر 1" }));
    fireEvent.click(screen.getByRole("button", { name: "حفظ الأزرار" }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ data: expect.objectContaining({ bthSiteButtons: [] }) }));
  });
});
