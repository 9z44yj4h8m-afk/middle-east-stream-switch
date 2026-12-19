import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BthLogoEditor, BthLogoOverlay } from "./bth-logo";
const mocks = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn(), notify: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.read }) }), upsert: mocks.write }) } }));
vi.mock("@/lib/bth-webrtc", () => ({ notifyBthPublicRefresh: mocks.notify }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function mount() {
 mocks.read.mockResolvedValue({ data: { value: { image: "data:image/png;base64,YQ==", position: "top-right", size: 60, corner: "rounded" } }, error: null });
 mocks.write.mockResolvedValue({ error: null });
 const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
 render(<QueryClientProvider client={client}><BthLogoEditor /><BthLogoOverlay /></QueryClientProvider>);
}
it("saves the selected corner and updates the public player overlay", async () => {
 mount();
 await screen.findByRole("img", { name: "شعار البث" });
 fireEvent.change(screen.getByRole("combobox", { name: "مكان الشعار" }), { target: { value: "bottom-left" } });
 fireEvent.click(screen.getByRole("button", { name: "حفظ شعار البث" }));
 await screen.findByText("تم حفظ شعار البث.");
 expect(mocks.write).toHaveBeenCalledWith(expect.objectContaining({ key: "bth_screen_logo", value: expect.objectContaining({ position: "bottom-left" }) }));
 expect(screen.getByRole("img", { name: "شعار البث" }).style.left).toBe("12px");
 expect(screen.getByRole("img", { name: "شعار البث" }).style.bottom).toBe("12px");
});
it("removes the public overlay only after saving deletion", async () => {
 mount();
 await screen.findByRole("img", { name: "شعار البث" });
 fireEvent.click(screen.getByRole("button", { name: "حذف الشعار" }));
 expect(screen.getByRole("img", { name: "شعار البث" })).toBeTruthy();
 fireEvent.click(screen.getByRole("button", { name: "حفظ شعار البث" }));
 await waitFor(() => expect(screen.queryByRole("img", { name: "شعار البث" })).toBeNull());
});
