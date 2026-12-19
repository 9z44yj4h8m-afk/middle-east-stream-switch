import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { STUDIO_BUCKET } from "./design-studio";
import { summarizeStudioFile } from "./design-studio.server";

export type StudioAnalysis = { status: "ready" | "failed" };

/** Runs after an upload finishes, apart from the chat message, and stores what the model may read of the file. */
export const analyzeStudioFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ fileId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }): Promise<StudioAnalysis> => {
    const { supabase } = context;
    const { data: file } = await supabase.from("studio_files").select("id,name,size,mime,path").eq("id", data.fileId).maybeSingle();
    if (!file) return { status: "failed" };
    await supabase.from("studio_files").update({ status: "processing" }).eq("id", file.id);
    try {
      const signed = await supabase.storage.from(STUDIO_BUCKET).createSignedUrl(file.path, 300);
      if (signed.error || !signed.data) throw new Error("signed url");
      const summary = await summarizeStudioFile({ name: file.name, size: Number(file.size), mime: file.mime }, signed.data.signedUrl);
      const { error } = await supabase.from("studio_files").update({ status: "ready", summary }).eq("id", file.id);
      if (error) throw error;
      return { status: "ready" };
    } catch (error) {
      console.error("studio file analysis", error instanceof Error ? error.message : error);
      await supabase.from("studio_files").update({ status: "failed", summary: `الملف: ${file.name} — تعذّر تحليل محتواه.` }).eq("id", file.id);
      return { status: "failed" };
    }
  });
