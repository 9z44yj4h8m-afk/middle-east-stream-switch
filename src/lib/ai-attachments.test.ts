import { describe, expect, it } from "vitest";
import { AiAttachmentsSchema, attachmentInput, readAiAttachment } from "./ai-attachments";

describe("AI attachments", () => {
  it("accepts a PNG and sends it as image input", () => {
    const file = {
      name: "photo.png",
      mediaType: "image/png" as const,
      data: `data:image/png;base64,${btoa("\x89PNG\r\n\x1a\nexample")}`,
    };
    expect(AiAttachmentsSchema.safeParse([file]).success).toBe(true);
    expect(attachmentInput(file)).toEqual({
      type: "input_image",
      image_url: file.data,
      detail: "auto",
    });
  });
  it("sends PDF data rather than an external file URL", () => {
    const file = {
      name: "notes.pdf",
      mediaType: "application/pdf" as const,
      data: `data:application/pdf;base64,${btoa("%PDF-1.4\n")}`,
    };
    expect(AiAttachmentsSchema.safeParse([file]).success).toBe(true);
    expect(attachmentInput(file)).toEqual({
      type: "input_file",
      filename: "notes.pdf",
      file_data: file.data,
    });
  });
  it("rejects external URLs and files disguised as images", () => {
    expect(
      AiAttachmentsSchema.safeParse([
        { name: "image.png", mediaType: "image/png", data: "https://example.com/private" },
      ]).success,
    ).toBe(false);
    expect(
      AiAttachmentsSchema.safeParse([
        {
          name: "image.png",
          mediaType: "image/png",
          data: `data:image/png;base64,${btoa("not an image")}`,
        },
      ]).success,
    ).toBe(false);
  });
  it("rejects more than three attachments and oversized text", () => {
    const file = { name: "notes.txt", mediaType: "text/plain", data: "hello" };
    expect(AiAttachmentsSchema.safeParse([file, file, file, file]).success).toBe(false);
    expect(AiAttachmentsSchema.safeParse([{ ...file, data: "a".repeat(40001) }]).success).toBe(
      false,
    );
  });
  it("reads text files for the assistant", async () => {
    const file = await readAiAttachment(
      new File(["test document"], "notes.txt", { type: "text/plain" }),
    );
    expect(attachmentInput(file)).toEqual({
      type: "input_text",
      text: "ملف مرفق: notes.txt\ntest document",
    });
  });

  it("accepts HTML and SVG code files as text attachments", async () => {
    const htmlFile = await readAiAttachment(
      new File(["<h1>مرحبا</h1>"], "landing.html", { type: "text/html" }),
    );
    expect(htmlFile.mediaType).toBe("text/plain");
    expect(htmlFile.name).toBe("landing.html");
  });
});
