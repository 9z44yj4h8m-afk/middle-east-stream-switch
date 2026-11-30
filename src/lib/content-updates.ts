import type { QueryClient } from "@tanstack/react-query";
export const contentQueryKeys = [["site-config"], ["hidden-movies"], ["almoghani-platform"], ["site-shell-mode"], ["channel-schedules"], ["owner-channel-import"], ["ai-page-config"]] as const;
export async function refreshSiteContent(client: QueryClient) {
  await Promise.all(contentQueryKeys.map((queryKey) => client.invalidateQueries({ queryKey })));
}