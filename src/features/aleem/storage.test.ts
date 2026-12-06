import { describe, expect, it } from "vitest";
import { encodeAleemState, readAleemSave } from "./storage";

describe("isolated Aleem state bridge", () => {
  it("accepts only the page-specific state message", () => {
    const value = JSON.stringify({ plots: [], texts: { companyName: "عليم" } });
    expect(readAleemSave({ type: "aleem:save", value })).toBe(value);
    expect(readAleemSave({ type: "other", value })).toBeNull();
  });
  it("rejects invalid and oversized state", () => {
    expect(readAleemSave({ type: "aleem:save", value: "broken" })).toBeNull();
    expect(readAleemSave({ type: "aleem:save", value: "a".repeat(4_000_001) })).toBeNull();
    expect(readAleemSave({ type: "aleem:save", value: "{}" })).toBeNull();
  });
  it("prevents stored text from breaking out of the bootstrap script", () => {
    const text = '</script><script>alert(1)</script>';
    const encoded = encodeAleemState(text);
    expect(encoded.includes("</script>")).toBe(false);
    expect(JSON.parse(encoded)).toBe(text);
  });
});