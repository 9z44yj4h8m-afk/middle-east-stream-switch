import { isRedirect } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { Route } from "@/routes/index";

describe("Homepage broadcast entry", () => {
  it("opens the existing broadcast page without adding a return loop", () => {
    let result: unknown;
    try {
      Route.options.beforeLoad?.({} as never);
    } catch (error) {
      result = error;
    }
    expect(isRedirect(result)).toBe(true);
    expect(result).toMatchObject({ options: { to: "/bth", replace: true } });
  });
});
