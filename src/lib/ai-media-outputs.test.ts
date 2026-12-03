import { describe, expect, it } from "vitest";
import {
  AI_CHAT_TOOLS,
  buildGeneratedFile,
  CreateImageArgsSchema,
  CreateVideoArgsSchema,
  sanitizeOutputFilename,
} from "./ai-media-outputs";

describe("ai-media-outputs", () => {
  it("exposes tools for creating files, images, and videos", () => {
    expect(AI_CHAT_TOOLS.map((t) => t.name)).toEqual([
      "create_file",
      "create_image",
      "create_video",
    ]);
  });

  it("sanitizes generated filenames against path traversal and enforces matching extensions", () => {
    expect(sanitizeOutputFilename("../../secret/report", "text/csv")).toBe("secret-report.csv");
    expect(sanitizeOutputFilename("design.html", "text/html")).toBe("design.html");
    expect(sanitizeOutputFilename("...", "text/plain")).toBe("almoghani-file.txt");
  });

  it("validates generated files and rejects unsafe MIME types", () => {
    const valid = buildGeneratedFile(
      {
        filename: "summary.md",
        mimeType: "text/markdown",
        content: "# تقرير\nمحتوى",
        description: "ملخص سريع",
      },
      "out-1",
    );
    expect(valid?.name).toBe("summary.md");
    expect(
      buildGeneratedFile(
        {
          filename: "run.exe",
          mimeType: "application/x-msdownload",
          content: "bad",
          description: "bad",
        },
        "out-2",
      ),
    ).toBeNull();
  });

  it("validates image and video tool parameters strictly", () => {
    expect(
      CreateImageArgsSchema.safeParse({
        prompt: "شعار ذهبي أنيق",
        size: "1024x1024",
        editAttachedImage: false,
      }).success,
    ).toBe(true);
    expect(
      CreateImageArgsSchema.safeParse({
        prompt: "شعار",
        size: "512x512",
        editAttachedImage: false,
      }).success,
    ).toBe(false);
    expect(
      CreateVideoArgsSchema.safeParse({
        prompt: "موج بحر هادئ وقت الغروب",
        aspectRatio: "16:9",
        useAttachedImage: false,
      }).success,
    ).toBe(true);
  });
});