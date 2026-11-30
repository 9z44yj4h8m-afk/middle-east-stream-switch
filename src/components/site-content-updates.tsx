import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { refreshSiteContent } from "@/lib/content-updates";
/** Subscribe to a tiny public counter, never catalog rows or private records. */
export function SiteContentUpdates() {
  const client = useQueryClient();
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastRevision: number | null = null;
    let stopped = false;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { void refreshSiteContent(client).then(() => router.invalidate()); }, 300);
    };
    const readRevision = async () => {
      const { data, error } = await supabase.from("site_content_revision").select("revision").eq("id", "catalog").maybeSingle();
      if (stopped || error || !data) return;
      if (lastRevision !== null && lastRevision !== data.revision) refresh();
      lastRevision = data.revision;
    };
    const channel = supabase.channel(`content-updates-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "site_content_revision", filter: "id=eq.catalog" }, refresh)
      .subscribe((status) => { if (status === "SUBSCRIBED") void readRevision(); });
    void readRevision();
    const onVisible = () => { if (document.visibilityState === "visible") void readRevision(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", readRevision);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("online", readRevision); void supabase.removeChannel(channel); };
  }, [client, router]);
  return null;
}