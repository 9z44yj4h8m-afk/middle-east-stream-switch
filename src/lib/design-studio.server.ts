import {
  STUDIO_ARCHIVE_READ_BYTES, STUDIO_PDF_MAX_BYTES, STUDIO_VISION_MAX_BYTES,
  formatBytes, isStudioTextName, listZipEntries, studioFileKind,
} from "./design-studio";

const SUMMARY_CHARS = 60_000;

export const STUDIO_INSTRUCTIONS = `You are "استوديو المغني", the AI designer and developer of almoghani.net. You design interfaces, write code and solve requests.
Reply in the language the user writes in (Arabic by default). Be brief and concrete.

You build static web projects made of .html, .css and .js files that run directly in a browser with no build step. Pages are Arabic and right-to-left (lang="ar" dir="rtl") unless the user asks otherwise, responsive from phone to desktop, accessible, and polished like a senior product designer's work.
Every design is written fresh for this request. Never reuse a stock layout: decide the structure, palette, type and spacing from what the user asked for and from their attachments.
You may load web fonts from Google Fonts with <link>. Do not invent image URLs: draw visuals with CSS, gradients and inline SVG, unless the user gives image links.
Never claim something works that the code does not do (no fake payments, logins or saved data). Do not put secrets in code.

When the user attaches an image or screenshot of a design, study it first: extract its color system, typography, spacing rhythm, corner radii, shadows and card style, name them briefly in your reply, then build a new interface in the same spirit or evolve it as asked. Do not copy logos or brand names from it.
When attached file contents or file listings are given, use them as the source of truth for content and structure.
When the user asks for a change, edit the current project files you are given and keep everything they did not ask to change.

Answer in exactly this format, with each marker on its own line:
@@@REPLY
A short explanation for the user in plain text (no code blocks).
@@@TITLE
A title of at most six words for this conversation.
@@@FILE index.html
the COMPLETE new content of the file
@@@END
Repeat @@@FILE path ... @@@END for every file you create or change, always with complete content and never inside code fences. The entry page is index.html. Use at most 8 files. If the user only asks a question, write only @@@REPLY and @@@TITLE.`;

type Row = { name: string; size: number; mime: string };

async function fetchBytes(url: string, range?: [number, number]): Promise<Uint8Array> {
  const response = await fetch(url, range ? { headers: { Range: `bytes=${range[0]}-${range[1]}` } } : {});
  if (!response.ok) throw new Error(`storage ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

const decode = (bytes: Uint8Array) => new TextDecoder("utf-8", { fatal: false }).decode(bytes).replaceAll("\0", "");

/** Turns one uploaded file into bounded text the model can use; large files are read by range, never whole. */
export async function summarizeStudioFile(file: Row, signedUrl: string): Promise<string> {
  const kind = studioFileKind(file.name, file.mime);
  const head = `الملف: ${file.name} — النوع: ${file.mime || "غير معروف"} — الحجم: ${formatBytes(file.size)}`;
  if (kind === "image")
    return file.size <= STUDIO_VISION_MAX_BYTES ? `${head}\nصورة تُعرض على النموذج مباشرة لتحليلها.` : `${head}\nالصورة أكبر من حد التحليل البصري (${formatBytes(STUDIO_VISION_MAX_BYTES)})؛ أُرسلت بياناتها الوصفية فقط.`;
  if (kind === "pdf")
    return file.size <= STUDIO_PDF_MAX_BYTES ? `${head}\nملف PDF يُعرض على النموذج مباشرة لقراءته.` : `${head}\nملف PDF أكبر من حد القراءة (${formatBytes(STUDIO_PDF_MAX_BYTES)})؛ أُرسلت بياناته الوصفية فقط.`;
  if (kind === "text") {
    const bytes = await fetchBytes(signedUrl, [0, Math.min(file.size, 200_000) - 1]);
    const text = decode(bytes).slice(0, SUMMARY_CHARS);
    return `${head}\n${file.size > bytes.byteLength ? "أول جزء من المحتوى" : "المحتوى"}:\n${text}`;
  }
  if (kind === "document" || kind === "archive") {
    if (file.size <= STUDIO_ARCHIVE_READ_BYTES) {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(await fetchBytes(signedUrl));
      if (kind === "document") {
        const xml = await zip.file("word/document.xml")?.async("string");
        if (!xml) return `${head}\nتعذّر قراءة نص المستند.`;
        const text = xml.replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
        return `${head}\nنص المستند:\n${text.slice(0, SUMMARY_CHARS)}`;
      }
      const entries = Object.values(zip.files).filter((entry) => !entry.dir && !/(^|\/)(node_modules|\.git|__MACOSX)\//.test(entry.name));
      let out = `${head}\nمحتويات الأرشيف (${entries.length} ملف):\n${entries.slice(0, 300).map((entry) => `- ${entry.name}`).join("\n")}`;
      for (const entry of entries) {
        if (out.length >= SUMMARY_CHARS) break;
        if (!isStudioTextName(entry.name) || /(^|\/)\.env/.test(entry.name)) continue;
        const text = (await entry.async("string")).replaceAll("\0", "").slice(0, 20_000);
        out += `\n\n--- ${entry.name} ---\n${text}`;
      }
      return out.slice(0, SUMMARY_CHARS);
    }
    const tailSize = Math.min(file.size, 1024 * 1024);
    const entries = listZipEntries(await fetchBytes(signedUrl, [file.size - tailSize, file.size - 1]), file.size - tailSize);
    if (!entries) return `${head}\nأرشيف كبير؛ تعذّر قراءة فهرسه، فأُرسلت بياناته الوصفية فقط.`;
    return `${head}\nأرشيف كبير؛ قُرئ فهرسه فقط دون فك محتواه (${entries.length} ملف${entries.length >= 300 ? " أو أكثر" : ""}):\n${entries.map((entry) => `- ${entry.name} (${formatBytes(entry.size)})`).join("\n")}`.slice(0, SUMMARY_CHARS);
  }
  return `${head}\nنوع لا يُقرأ محتواه؛ أُرسلت بياناته الوصفية فقط.`;
}
