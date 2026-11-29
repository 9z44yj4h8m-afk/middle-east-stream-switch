import { queryOptions } from "@tanstack/react-query";
import { getRoyalConfig } from "./royal-config.functions";
export const royalConfigQuery = queryOptions({
  queryKey: ["almoghani-platform"],
  queryFn: () => getRoyalConfig(),
  staleTime: 30_000,
});
