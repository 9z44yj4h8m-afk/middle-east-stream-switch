import { queryOptions } from "@tanstack/react-query";
import { getRoyalConfig, getSiteShellMode } from "./royal-config.functions";
export const royalConfigQuery = queryOptions({
  queryKey: ["almoghani-platform"],
  queryFn: () => getRoyalConfig(),
  staleTime: 30_000,
});
export const siteShellModeQuery = queryOptions({
  queryKey: ["site-shell-mode"],
  queryFn: () => getSiteShellMode(),
  staleTime: 30_000,
});
