import { describe, expect, it, vi } from "vitest";
vi.mock("@/components/broadcast-page", () => ({ BroadcastPage: () => null }));
vi.mock("@/lib/royal-config-query", () => ({ royalConfigQuery: { queryKey: ["platform"] } }));
import { Route } from "@/routes/index";
import { Route as BroadcastRoute } from "@/routes/bth";

describe("Homepage broadcast entry", () => {
  it("renders the same broadcast page directly without redirecting the root URL", () => {
    expect(Route.options.beforeLoad).toBeUndefined();
    expect(Route.options.component).toBeDefined();
    expect(Route.options.component).toBe(BroadcastRoute.options.component);
  });
});
