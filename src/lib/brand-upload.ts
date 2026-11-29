import { supabase } from "@/integrations/supabase/client";

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function uploadBrandImage(
  rawFile: File,
  id: string,
  opts?: { squareIcon?: boolean; background?: string },
): Promise<{ url: string; path: string; previewUrl: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(rawFile.type) || rawFile.size > MAX_IMAGE_BYTES) {
    throw new Error("اختر صورة PNG أو JPG أو WebP لا تتجاوز 5 ميجابايت");
  }
  let file = rawFile;
  if (opts?.squareIcon) {
    const image = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("تعذّر تجهيز الأيقونة");
      const scale = Math.min(512 / image.width, 512 / image.height);
      ctx.fillStyle = opts.background || "#090307";
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(
        image,
        (512 - image.width * scale) / 2,
        (512 - image.height * scale) / 2,
        image.width * scale,
        image.height * scale,
      );
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("تعذّر تجهيز الأيقونة"))),
          "image/png",
        ),
      );
      file = new File([blob], "icon.png", { type: "image/png" });
    } finally {
      image.close();
    }
  }
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `brand/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("site-brand-media")
    .upload(path, file, { upsert: false });
  if (error) throw new Error("تعذّر رفع الصورة");
  return {
    url: `/api/public/brand-media?id=${id}&v=${Date.now()}`,
    path,
    previewUrl: URL.createObjectURL(file),
  };
}