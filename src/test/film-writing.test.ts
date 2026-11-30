import { describe, expect, it } from "vitest";
import { filmWritingInput, filmWritingOutput, filmWritingPrompt } from "@/lib/film-writing";

describe("film writing validation", () => {
  it("requires supplied facts rather than generating a plot from a title", () => {
    expect(filmWritingInput.safeParse({ title: "فيلم", description: "" }).success).toBe(false);
    expect(filmWritingInput.safeParse({ title: "فيلم", description: "فيلم عن رحلة عائلية في البحر." }).success).toBe(true);
  });
  it("keeps user text as data in the prompt", () => {
    expect(JSON.parse(filmWritingPrompt({ title: "عنوان", description: 'نص " مقتبس' }))).toEqual({ title: "عنوان", suppliedFacts: 'نص " مقتبس' });
  });
  it("rejects suggestions exceeding the existing description field capacity", () => {
    expect(filmWritingOutput.safeParse({ description: "أ".repeat(401) }).success).toBe(false);
    expect(filmWritingOutput.safeParse({ description: "أ".repeat(400) }).success).toBe(true);
  });
});