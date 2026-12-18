import { describe, expect, it } from "vitest";
import {
  encodePointerMessage,
  normalizedPointer,
  parsePointerMessage,
  pointerPixel,
  videoContentBox,
} from "./share-pointer";

describe("screen-share laser pointer", () => {
  it("keeps a pointer position inside the shared picture", () => {
    const box = { left: 10, top: 20, width: 200, height: 100 };
    expect(normalizedPointer(box, 110, 70)).toEqual({ x: 0.5, y: 0.5 });
  });

  it("ignores a touch outside the shared picture", () => {
    const box = { left: 10, top: 20, width: 200, height: 100 };
    expect(normalizedPointer(box, 5, 70)).toBeNull();
    expect(normalizedPointer(box, 300, 70)).toBeNull();
  });

  it("letterboxes the picture so the pointer follows the video, not the bars", () => {
    expect(videoContentBox({ width: 1920, height: 1080 }, { width: 800, height: 800 }))
      .toEqual({ left: 0, top: 175, width: 800, height: 450 });
    expect(pointerPixel({ left: 0, top: 175, width: 800, height: 450 }, 0.5, 0.5))
      .toEqual({ left: 400, top: 400 });
  });

  it("reads back only well-formed pointer and status messages", () => {
    expect(parsePointerMessage(encodePointerMessage({ kind: "pointer", x: 0.25, y: 0.75 })))
      .toEqual({ kind: "pointer", x: 0.25, y: 0.75 });
    expect(parsePointerMessage(encodePointerMessage({ kind: "sharing", sharing: false })))
      .toEqual({ kind: "sharing", sharing: false });
    expect(parsePointerMessage(encodePointerMessage({ kind: "pointer-off" })))
      .toEqual({ kind: "pointer-off" });
    expect(parsePointerMessage("{not json")).toBeNull();
    expect(parsePointerMessage(JSON.stringify({ kind: "pointer", x: 5, y: 0.5 }))).toBeNull();
    expect(parsePointerMessage(JSON.stringify({ kind: "pointer", x: "0.5", y: 0.5 }))).toBeNull();
    expect(parsePointerMessage(JSON.stringify({ kind: "click", x: 0.5, y: 0.5 }))).toBeNull();
  });
});
